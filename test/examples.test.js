import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { apis, commands } from '../cli/lib.js';

const run = promisify(execFile);
const dir = new URL('../examples/javascript/', import.meta.url);
const mock = new URL('./mock-fetch.mjs', import.meta.url).href;
const scripts = readdirSync(dir).filter((f) => f !== 'form-d-preview.mjs'); // that one needs the network

test('JavaScript examples', { concurrency: 4 }, async (t) => {
  await Promise.all(scripts.map((file) => t.test(file, async () => {
    const { stdout } = await run(process.execPath, ['--import', mock, fileURLToPath(new URL(file, dir))], {
      env: { ...process.env, RAPIDAPI_KEY: 'test-key' },
    });
    assert.doesNotMatch(stdout, /undefined/, 'example reads a field that is not in the response');
    const host = readFileSync(new URL(file, dir), 'utf8').match(/^const HOST = '(.+)'/m)?.[1];
    for (const cmd of Object.values(commands).filter((c) => apis[c.api].host === host)) {
      assert.ok(stdout.includes(`called ${cmd.path}\n`), `${cmd.path} is not covered`);
    }
  })));
});
