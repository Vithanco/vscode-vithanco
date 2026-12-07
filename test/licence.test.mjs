import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The engine this ships carries Graphviz, which has been quoted under the wrong licence before.
test('the README names Graphviz as EPL-2.0, and only that', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const statements = readme.split('\n').filter((l) => /Graphviz/.test(l) && /EPL|Eclipse/.test(l));
  assert.ok(statements.length > 0, 'no Graphviz licence statement');
  for (const line of statements) assert.match(line, /EPL-2\.0|Eclipse Public License,? v?(ersion )?2\.0/i);
});
