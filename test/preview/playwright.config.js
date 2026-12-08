// The preview's markup, script and styles in Chromium, WebKit and a touch phone.
// Run with `npm run test:preview`, after `npx playwright install chromium webkit`.

import { defineConfig, devices } from '@playwright/test';

const viewport = { width: 800, height: 600 };

export default defineConfig({
  testDir: '.',
  reporter: 'list',
  outputDir: '../../test-results',
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport }, testIgnore: /touch\.spec\.js/ },
    // zoom.ts is shared with the Obsidian plugin, which on iOS runs in WebKit.
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport }, testIgnore: /touch\.spec\.js/ },
    { name: 'iphone', use: { ...devices['iPhone 13'] }, testMatch: /touch\.spec\.js/ },
  ],
});
