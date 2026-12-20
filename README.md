# Vithanco for VS Code

Render [Vithanco Graph Language (VGL)](https://vithanco.com/tools/VGL_GUIDE/index.html) diagrams inside VS Code's built-in Markdown preview.

Any fenced block tagged `vgl` is replaced with the rendered SVG when you open the preview. It fits the preview's width; hover it for − and + (or pinch on a trackpad, or ctrl+scroll) to zoom, and click the percentage to fit it again.

````markdown
```vgl
vgraph decision: IBIS "Should we ship?" {
  node q1: Question "Should we ship?";
  node a1: Answer "Yes, soon";
  node p1: Pro "Users have asked for it";
  node c1: Con "Docs are still thin";
  edge q1 -> a1;
  edge a1 -> p1;
  edge a1 -> c1;
}
```
````

## How it works

Two extension points do the heavy lifting:

- `markdown.markdownItPlugins` — the extension host renders each `vgl` fence to SVG with the VGraph WASM engine and embeds it in the preview's HTML. It runs there because the preview's Content Security Policy forbids compiling WebAssembly.
- `markdown.previewScripts` — a small script in the preview binds each diagram's zoom controls and keeps its zoom while the preview re-renders on every edit.

The engine comes from [`@vithanco/vgraph`](https://www.npmjs.com/package/@vithanco/vgraph), pinned to one release in `package.json`; its WebAssembly is embedded directly into the extension bundle (esbuild `binary` loader). Graphviz layout runs inside that module, so nothing else is bundled for it. **No CDN dependencies, no per-document "allow content" prompts.**

## Build

```bash
npm ci
npm run build            # esbuild → out/extension.js + out/preview.js + out/fonts.css
npm run package          # → vithanco-x.y.z.vsix
```

`just build` does all of that and runs the tests.

## Install locally

```bash
code --install-extension vithanco-*.vsix
```

Reload VS Code, open a markdown file containing a ```vgl block, and run **Markdown: Open Preview to the Side**.

## Layout

```
vscode-vithanco/
├── src/
│   ├── extension.ts     # markdown-it plugin (host side)
│   ├── renderer.ts      # engine init + render (host side)
│   ├── html.ts          # what a vgl fence becomes in the preview
│   ├── preview.ts       # binds the zoom controls (webview side)
│   ├── zoom.ts          # zoom, identical in obsidian-vithanco
│   └── fonts.css        # DM Sans, identical in obsidian-vithanco
├── test/                # the extension draws with the pinned engine; preview/: the
│                        # preview in Chromium, WebKit and a touch phone (Playwright)
├── scripts/publish.sh   # tag, GitHub release, Marketplace
├── styles.css           # contributed via markdown.previewStyles
├── esbuild.config.mjs   # bundles host (CJS) and preview (IIFE)
└── package.json
```

## Releasing

The extension has its own version. A new engine arrives as a Dependabot PR bumping `@vithanco/vgraph`; merge it like any other change. Whatever users of the extension would notice, from a new engine too, gets a line under `## Unreleased` in [CHANGELOG.md](CHANGELOG.md); `just release` refuses without one.

```bash
just release minor       # or patch, major, X.Y.Z: the version on main, pushed for CI to check
just publish             # once CI has passed: tag, GitHub release with the .vsix, Marketplace
```

`just publish` skips each step already done, so a run that stops half-way is simply run again. The Marketplace needs a token in `VSCE_PAT` or a stored `vsce login vithanco`.

## Limitations

- Reading view only. Editing a `vgl` block in source view shows the raw fence; switch to the preview to see the rendered diagram.
- Desktop VS Code only (the Wasm module assumes a desktop runtime, like the sibling Obsidian plugin).

## Acknowledgements

- [Graphviz](https://graphviz.org/) (EPL-2.0) — layout engine, compiled into the WebAssembly module via [SwiftGraphviz](https://github.com/Vithanco/swiftGraphviz)
- The [Swift](https://swift.org) runtime (Apache-2.0 with Runtime Library Exception) — linked into the WebAssembly module
- [DM Sans](https://github.com/googlefonts/dm-fonts) (SIL OFL 1.1) — the typeface the diagrams use, bundled

## Source and licence

Engine source (Swift, MCP server, CLI): https://github.com/Vithanco/VGraph

Apache-2.0 — see [LICENSE](LICENSE). Third-party components are listed in [NOTICE](NOTICE).
