// The engine's diagrams ask for DM Sans by name; the extension carries it.

import { test, expect } from '@playwright/test';
import { openPreview } from './helpers.js';

const loadedFaces = (page, font, text) => page.evaluate(
  async ([font, text]) => (await document.fonts.load(font, text)).map((f) => f.status), [font, text]);

for (const [use, font] of [
  ['a label', '400 14px "DM Sans"'],
  ['a node type', '600 14px "DM Sans"'],
  ['bold text', '700 14px "DM Sans"'],
  ['an edge label', 'italic 400 14px "DM Sans"'],
]) {
  test(`${use} is drawn in DM Sans, Polish letters too, with nothing fetched`, async ({ page }) => {
    const fetched = [];
    page.on('request', (r) => { if (/^https?:/.test(r.url())) fetched.push(r.url()); });
    await openPreview(page, []);

    expect(await loadedFaces(page, font, 'Plan')).toEqual(['loaded']);
    expect(await loadedFaces(page, font, 'łą')).toEqual(['loaded']);
    expect(fetched).toEqual([]);
  });
}
