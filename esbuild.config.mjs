import esbuild from 'esbuild';

const isProd = process.argv[2] === 'production';
// `preview` builds only what the preview loads, which carries no engine: VGraph's
// tests use it without an optimized engine to bundle.
const previewOnly = process.argv[3] === 'preview';

// Single extension-host bundle. Runs in VS Code's extension host (Node).
// It produces SVG strings that the markdown-it plugin embeds directly
// into the preview HTML — no webview-side WASM, so the markdown preview's
// strict CSP is irrelevant.
//
// .wasm files are inlined as Uint8Array constants via esbuild's binary
// loader. The bundle ends up ~8 MB and ships as one file in the .vsix.
const config = {
    entryPoints: ['src/extension.ts'],
    bundle: true,
    external: ['vscode'],
    format: 'cjs',
    platform: 'node',
    target: 'node18',
    sourcemap: isProd ? false : 'inline',
    treeShaking: true,
    outfile: 'out/extension.js',
    loader: {
        '.wasm': 'binary',
    },
    logLevel: 'info',
    logOverride: {
        // BridgeJS-generated quirks (see obsidian-vithanco/esbuild.config.mjs).
        'empty-import-meta': 'silent',
        'duplicate-object-key': 'silent',
    },
};

// Runs in the preview webview, which the extension host cannot reach.
const previewConfig = {
    entryPoints: ['src/preview.ts'],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    sourcemap: isProd ? false : 'inline',
    outfile: 'out/preview.js',
    logLevel: 'info',
};

const fontsConfig = {
    entryPoints: ['src/fonts.css'],
    bundle: true,
    loader: { '.woff2': 'dataurl' },
    outfile: 'out/fonts.css',
    logLevel: 'info',
};

const previewConfigs = [previewConfig, fontsConfig];
const configs = previewOnly ? previewConfigs : [config, ...previewConfigs];

if (isProd) {
    await Promise.all(configs.map((c) => esbuild.build(c)));
    console.log('Build complete.');
} else {
    const contexts = await Promise.all(configs.map((c) => esbuild.context(c)));
    await Promise.all(contexts.map((ctx) => ctx.watch()));
    console.log('Watching for changes...');
}
