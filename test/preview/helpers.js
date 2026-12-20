// A stand-in for VS Code's Markdown preview, which no test can open: what the
// extension contributes to it — the block markup, the preview script and the
// styles — in a plain page.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const pluginDir = path.resolve(here, '../..');
const { contributes } = JSON.parse(readFileSync(path.join(pluginDir, 'package.json'), 'utf8'));
const { svgHtml, placeholderHtml } = await import(path.join(pluginDir, 'src/html.ts'));

// The engine sets width and height to the viewBox's.
const diagram = (w, h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
  `<rect width="${w}" height="${h}" fill="#dde"/><circle cx="${w / 2}" cy="${h / 2}" r="${h / 3}" fill="#88a"/></svg>`;
const vgl = (graphId) => `vgraph ${graphId}: IBIS "${graphId}" {}`;
export const rendered = (graphId, w, h) => svgHtml(vgl(graphId), diagram(w, h));
export const rendering = (graphId) => placeholderHtml(vgl(graphId));

const WIDE_WIDTH = 1600;
export const wide = rendered('wide', WIDE_WIDTH, 400);
export const wideScale = (r) => r.width / WIDE_WIDTH;

// Lets the page scroll down, so zooming around a point can keep it under the pointer.
export const longText = '<p style="height: 2000px">Text below the diagrams.</p>';

export const block = (page, n = 0) => page.locator('.vgraph-rendered').nth(n);
export const zoomLabel = (page, n = 0) => block(page, n).locator('.vithanco-zoom-reset');
export const press = (page, which, n = 0) => block(page, n).locator(`.vithanco-zoom-${which}`).click();
export const rect = (page, n = 0) => block(page, n).locator('svg').evaluate((e) => e.getBoundingClientRect().toJSON());
export const overflow = (page, n = 0) =>
  block(page, n).locator('.vithanco-zoom-viewport').evaluate((e) => e.scrollWidth - e.clientWidth);

export function expectSameSpotUnder(point, before, after) {
  const spot = (r) => ({ x: (point.x - r.left) / r.width, y: (point.y - r.top) / r.height });
  expect(spot(after).x).toBeCloseTo(spot(before).x, 2);
  expect(spot(after).y).toBeCloseTo(spot(before).y, 2);
}

export async function openPreview(page, blocks) {
  await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body class="vscode-body"><div class="markdown-body">${blocks.join('')}</div></body></html>`);
  for (const css of contributes['markdown.previewStyles']) await page.addStyleTag({ path: path.join(pluginDir, css) });
  for (const js of contributes['markdown.previewScripts']) await page.addScriptTag({ path: path.join(pluginDir, js) });
}
