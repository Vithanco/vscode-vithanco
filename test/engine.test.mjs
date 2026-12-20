// The extension draws with the engine published as @vithanco/vgraph, pinned to
// one release, so its version says which engine it ships.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const json = (file) => JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'));

test('package.json pins @vithanco/vgraph to one released engine', () => {
    const pin = json('package.json').dependencies?.['@vithanco/vgraph'];
    assert.match(pin ?? 'missing', /^\d+\.\d+\.\d+$/);
    assert.equal(json('node_modules/@vithanco/vgraph/package.json').version, pin, 'run npm ci');
});

test('the renderer draws a diagram with the pinned engine', async () => {
    const outfile = path.join(mkdtempSync(path.join(tmpdir(), 'vscode-vithanco-')), 'renderer.mjs');
    await esbuild.build({
        entryPoints: [path.join(ROOT, 'src/renderer.ts')],
        bundle: true, format: 'esm', platform: 'node', target: 'node18', outfile,
        loader: { '.wasm': 'binary' }, logLevel: 'silent',
    });
    const { getRenderer, engineVersion } = await import(pathToFileURL(outfile).href);
    const render = await getRenderer();
    for (const darkMode of [false, true]) {
        const svg = await render('vgraph t: IBIS "T" { node q1: Question "Which database?"; }', darkMode);
        assert.match(svg, /<svg/);
        assert.doesNotMatch(svg, /@import|url\(['"]?https?:/, 'a preview must not fetch anything to show a diagram');
    }
    assert.equal(await engineVersion(), json('package.json').dependencies['@vithanco/vgraph']);
});
