import { readFileSync } from 'node:fs';

// Hosts, paths, flags and summary layouts all live in endpoints.json.
// gc_api.py reads the same file, so a new endpoint only has to be added once.
export const { apis, commands } = JSON.parse(
  readFileSync(new URL('./endpoints.json', import.meta.url), 'utf8'),
);

const MAX_ROWS = 25;
const DEFAULT_TIMEOUT = 60;

export class UsageError extends Error {}
export class ApiError extends Error {}

const toFlag = (param) => '--' + param.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

export function parseArgs(argv) {
  const opts = { command: null, args: [], params: {}, json: false, dryRun: false, help: false, timeout: DEFAULT_TIMEOUT };
  const rest = [];
  const flags = [];
  let onlyPositional = false;

  // Booleans take no value, so we need the command before we can read its flags.
  const name = argv.find((a, i) => !a.startsWith('-') && argv[i - 1] !== '--timeout');
  if (name !== undefined && !Object.hasOwn(commands, name)) {
    throw new UsageError(`Unknown command "${name}". Run gc-api --help for the list.`);
  }
  const cmd = name === undefined ? null : commands[name];
  const known = new Map(Object.entries(cmd?.params ?? {}).map(([p, spec]) => [toFlag(p), { param: p, spec }]));

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (onlyPositional || !token.startsWith('-')) {
      rest.push(token);
      continue;
    }
    if (token === '--') {
      onlyPositional = true;
      continue;
    }
    if (token === '--json') { opts.json = true; continue; }
    if (token === '--dry-run') { opts.dryRun = true; continue; }
    if (token === '--help' || token === '-h') { opts.help = true; continue; }

    const eq = token.indexOf('=');
    const flag = eq === -1 ? token : token.slice(0, eq);
    const inline = eq === -1 ? undefined : token.slice(eq + 1);
    const readValue = () => {
      const value = inline ?? argv[++i];
      if (value === undefined || value === '' || (inline === undefined && value.startsWith('--'))) {
        throw new UsageError(`${flag} needs a value.`);
      }
      return value;
    };

    if (flag === '--timeout') {
      opts.timeout = toInteger(flag, readValue(), { min: 1, max: 600 });
      continue;
    }
    const negated = flag.startsWith('--no-') ? known.get('--' + flag.slice(5)) : undefined;
    if (negated?.spec.type === 'boolean' && inline === undefined) {
      flags.push([negated.param, false]);
      continue;
    }
    const match = known.get(flag);
    if (!match) throw new UsageError(`Unknown option ${flag}${name ? ` for "${name}"` : ''}.`);
    const { param, spec } = match;
    if (spec.type === 'boolean') {
      if (inline !== undefined && inline !== 'true' && inline !== 'false') {
        throw new UsageError(`${flag} takes true or false.`);
      }
      flags.push([param, inline !== 'false']);
    } else if (spec.type === 'integer') {
      flags.push([param, toInteger(flag, readValue(), spec)]);
    } else {
      const value = readValue();
      if (spec.enum && !spec.enum.includes(value)) {
        throw new UsageError(`${flag} must be one of: ${spec.enum.join(', ')}.`);
      }
      flags.push([param, value]);
    }
  }

  opts.command = name ?? null;
  opts.args = rest.slice(1);
  opts.params = Object.fromEntries(flags);
  return opts;
}

function toInteger(flag, value, { min = -Infinity, max = Infinity }) {
  const n = Number(value);
  if (!/^-?\d+$/.test(value) || n < min || n > max) {
    const range = max === Infinity ? `${min} or more` : `between ${min} and ${max}`;
    throw new UsageError(`${flag} must be a whole number, ${range}.`);
  }
  return n;
}

export function buildRequest({ command, args = [], params = {} }) {
  const cmd = commands[command];
  const { arg } = cmd;
  const query = {};
  let body;

  if (!arg && args.length) throw new UsageError(`"${command}" takes no arguments.`);
  if (arg && !arg.variadic && args.length > 1) {
    throw new UsageError(`"${command}" takes one ${arg.name}, got ${args.length}. Quote values that contain spaces.`);
  }
  if (arg && !args.length) {
    if (arg.required) throw new UsageError(`"${command}" needs a ${arg.name}. Example: gc-api ${cmd.example}`);
    if (arg.orFlags && !arg.orFlags.every((f) => params[f] !== undefined)) {
      const alt = arg.orFlags.map(toFlag).join(' and ');
      throw new UsageError(`"${command}" needs a ${arg.name}, or ${alt}. Example: gc-api ${cmd.example}`);
    }
  }
  if (arg?.variadic) {
    if (args.length > arg.max) throw new UsageError(`"${command}" takes at most ${arg.max} domains, got ${args.length}.`);
    body = { [arg.param]: args };
  } else if (args.length) {
    const param = arg.digitsParam && /^\d+$/.test(args[0]) ? arg.digitsParam : arg.param;
    query[param] = args[0];
  }
  Object.assign(query, params);

  const api = apis[cmd.api];
  const url = new URL(cmd.path, `https://${api.host}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
  return { method: cmd.method, url: url.href, host: api.host, apiName: api.name, keyless: Boolean(api.keyless), body };
}

export async function send(request, { key, timeout = DEFAULT_TIMEOUT, fetch = globalThis.fetch } = {}) {
  const headers = { accept: 'application/json' };
  if (!request.keyless) {
    headers['x-rapidapi-key'] = key;
    headers['x-rapidapi-host'] = request.host;
  }
  if (request.body) headers['content-type'] = 'application/json';

  let status, text, retryAfter;
  try {
    const res = await fetch(request.url, {
      method: request.method,
      headers,
      body: request.body && JSON.stringify(request.body),
      signal: AbortSignal.timeout(timeout * 1000),
    });
    status = res.status;
    retryAfter = res.headers.get('retry-after');
    text = await res.text();
  } catch (err) {
    if (err.name === 'TimeoutError') throw new ApiError(`No response from ${request.host} after ${timeout}s.`);
    throw new ApiError(`Could not reach ${request.host}: ${err.cause?.code ?? err.cause?.message ?? err.message}`);
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = undefined;
  }
  if (status < 200 || status > 299) throw new ApiError(explainError(status, data, request, retryAfter));
  if (data === undefined) throw new ApiError(`${request.host} answered ${status} but the body was not JSON.`);
  return data;
}

export function explainError(status, data, request, retryAfter) {
  // The gateway sends {"message": "..."}, the APIs send {"error": {"code", "message"}}.
  const detail = data?.error?.message ?? data?.message;
  const hints = {
    401: 'RapidAPI rejected the key. Check RAPIDAPI_KEY.',
    403: `Either your RapidAPI account is not subscribed to "${request.apiName}", or this endpoint or option needs a higher plan.`,
    429: `Rate limit or monthly quota reached.${retryAfter ? ` Retry after: ${retryAfter}.` : ' Wait, or check your usage on RapidAPI.'}`,
  };
  return [`HTTP ${status}${detail ? `: ${detail}` : ''}`, hints[status]].filter(Boolean).join('\n');
}

const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
const isEmpty = (v) =>
  v === null || v === undefined || v === '' || (typeof v === 'object' && Object.keys(v).length === 0);

function inline(value) {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (Array.isArray(value)) return value.map(inline).join(', ');
  if (value && typeof value === 'object') {
    return Object.entries(value).filter(([, v]) => !isEmpty(v)).map(([k, v]) => `${k}=${inline(v)}`).join(', ');
  }
  // API data comes from third-party pages, so drop control characters before printing it.
  return String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ').trim();
}

const row = (item, columns) => columns.map((c) => get(item, c)).filter((v) => !isEmpty(v)).map(inline).join('  |  ');

export function summarize(command, data) {
  const { fields, lists, text } = commands[command].summary;
  const lines = [];
  const shown = fields.map(([label, path]) => [label, get(data, path)]).filter(([, v]) => !isEmpty(v));
  const width = Math.max(0, ...shown.map(([label]) => label.length));

  for (const [label, value] of shown) {
    if (typeof value === 'object' && !Array.isArray(value)) {
      lines.push(`${label}:`);
      for (const [k, v] of Object.entries(value)) if (!isEmpty(v)) lines.push(`  ${inline(k)}: ${inline(v)}`);
    } else {
      lines.push(`${label.padEnd(width)}  ${inline(value)}`);
    }
  }
  for (const list of lists) {
    const items = get(data, list.path) ?? [];
    lines.push('', `${list.title} (${items.length})`);
    for (const item of items.slice(0, MAX_ROWS)) {
      lines.push(`  ${row(item, list.columns)}`);
      if (list.nested) {
        for (const sub of get(item, list.nested.path) ?? []) lines.push(`      ${row(sub, list.nested.columns)}`);
      }
    }
    if (items.length > MAX_ROWS) lines.push(`  ... ${items.length - MAX_ROWS} more, use --json to see all`);
  }
  if (text && get(data, text)) {
    lines.push('', String(get(data, text)).replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, ''));
  }
  return lines.join('\n').trim() || 'Nothing to summarize. Use --json to see the raw response.';
}

function usageLine(name) {
  const { arg } = commands[name];
  if (!arg) return name;
  const label = arg.name + (arg.variadic ? '...' : '');
  return `${name} ${arg.required ? `<${label}>` : `[${label}]`}`;
}

export function helpText(name) {
  const globals = [
    'Global options:',
    '  --json          Print the raw JSON response',
    '  --dry-run       Print the request without sending it',
    `  --timeout <s>   Give up after this many seconds (default ${DEFAULT_TIMEOUT})`,
    '  -h, --help      Show help, also per command',
  ];
  if (!name) {
    const names = Object.keys(commands);
    const width = Math.max(...names.map((n) => usageLine(n).length));
    return [
      'Usage: gc-api <command> [argument] [options]',
      '',
      'Commands:',
      ...names.map((n) => `  ${usageLine(n).padEnd(width)}  ${commands[n].description}`),
      '',
      ...globals,
      '',
      'Set RAPIDAPI_KEY to your RapidAPI key before running.',
    ].join('\n');
  }
  const cmd = commands[name];
  const options = Object.entries(cmd.params).map(([p, spec]) => {
    const hint = spec.type === 'boolean' ? '' : spec.enum ? ` <${spec.enum.join('|')}>` : spec.type === 'integer' ? ' <n>' : ' <value>';
    const flag = spec.default === true ? toFlag(p).replace('--', '--[no-]') : toFlag(p);
    return [flag + hint, spec.description + (spec.default === true ? ' (on by default)' : '')];
  });
  const width = Math.max(0, ...options.map(([o]) => o.length));
  return [
    `Usage: gc-api ${usageLine(name)} [options]`,
    '',
    `${cmd.description}. Calls ${cmd.method} ${cmd.path} on ${apis[cmd.api].host}`,
    ...(options.length ? ['', 'Options:', ...options.map(([o, d]) => `  ${o.padEnd(width)}  ${d}`)] : []),
    '',
    ...globals,
    '',
    `Example: gc-api ${cmd.example}`,
  ].join('\n');
}

// Exit codes: 0 ok, 1 the request failed, 2 bad usage or missing key.
export async function main(argv, { env = process.env, fetch = globalThis.fetch, out = console.log, err = console.error } = {}) {
  try {
    const opts = parseArgs(argv);
    if (opts.help || !opts.command) {
      (opts.help ? out : err)(helpText(opts.command));
      return opts.help ? 0 : 2;
    }
    const request = buildRequest(opts);
    if (opts.dryRun) {
      out(`${request.method} ${request.url}`);
      if (!request.keyless) out(`x-rapidapi-host: ${request.host}\nx-rapidapi-key: $RAPIDAPI_KEY`);
      if (request.body) out(`content-type: application/json\n\n${JSON.stringify(request.body)}`);
      return 0;
    }
    const key = env.RAPIDAPI_KEY?.trim();
    if (!key && !request.keyless) {
      throw new UsageError('RAPIDAPI_KEY is not set. Get a key at https://rapidapi.com and export it, see the README.');
    }
    const data = await send(request, { key, timeout: opts.timeout, fetch });
    out(opts.json ? JSON.stringify(data, null, 2) : summarize(opts.command, data));
    return 0;
  } catch (e) {
    if (e instanceof UsageError || e instanceof ApiError) {
      err(`gc-api: ${e.message}`);
      return e instanceof UsageError ? 2 : 1;
    }
    throw e;
  }
}
