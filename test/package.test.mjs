import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// What a user installs. Anything else in the .vsix is a leftover of a build or a test run.
const SHIPS = ['LICENSE', 'NOTICE', 'README.md', 'package.json', 'styles.css', 'out/extension.js', 'out/preview.js'];

test('the .vsix holds only what the extension needs', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const files = execFileSync('node_modules/.bin/vsce', ['ls'], { cwd: root, encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(files.filter((f) => !SHIPS.includes(f)), []);
});
