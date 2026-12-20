import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// What a user installs. Anything else in the .vsix is a leftover of a build or a test run.
const SHIPS = ['CHANGELOG.md', 'LICENSE', 'NOTICE', 'README.md', 'package.json', 'styles.css', 'out/fonts.css', 'out/extension.js', 'out/preview.js'];

const root = fileURLToPath(new URL('..', import.meta.url));
const files = execFileSync('node_modules/.bin/vsce', ['ls'], { cwd: root, encoding: 'utf8' }).trim().split('\n');

test('the .vsix carries the changelog, which VS Code shows in its own tab', () => {
  assert.ok(files.includes('CHANGELOG.md'));
});

test('the .vsix holds only what the extension needs', () => {
  assert.deepEqual(files.filter((f) => !SHIPS.includes(f)), []);
});
