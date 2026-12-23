// Preloaded into the example scripts so they run offline. Fails on anything the APIs would not accept.
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const { apis, commands } = read('../cli/endpoints.json');
const fixtures = read('./fixtures.json');

globalThis.fetch = async (input, { method = 'GET', headers = {}, body } = {}) => {
  const url = new URL(input);
  const check = (ok, message) => {
    if (!ok) throw new Error(`${message}: ${method} ${url}`);
  };
  check(headers['x-rapidapi-key'] === 'test-key', 'wrong key header');
  check(headers['x-rapidapi-host'] === url.host, 'host header does not match URL');
  if (url.pathname === '/health') {
    check(Object.values(apis).some((a) => a.host === url.host), 'unknown host');
    return Response.json({ ok: true });
  }
  const cmd = Object.values(commands).find((c) => c.path === url.pathname);
  check(cmd && apis[cmd.api].host === url.host, 'path is not on this host');
  check(cmd.method === method, 'wrong method');
  const allowed = [...Object.keys(cmd.params), ...(cmd.arg.variadic ? [] : [cmd.arg.param, cmd.arg.digitsParam])];
  for (const name of url.searchParams.keys()) check(allowed.includes(name), `unknown parameter ${name}`);
  if (method === 'POST') check(Array.isArray(JSON.parse(body)[cmd.arg.param]), 'bad body');
  console.log(`called ${url.pathname}`);
  return Response.json(fixtures[url.pathname]);
};
