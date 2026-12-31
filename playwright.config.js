// Browsertests. Umgebung und Handhabung der Vergleichsbilder: tests/README.md
import { defineConfig } from 'playwright/test';

const PORT = 8137;
export default defineConfig({
  testDir: 'tests/browser', testMatch: '*.spec.js',
  outputDir: 'test-results', snapshotPathTemplate: 'tests/__screenshots__/{arg}{ext}',
  fullyParallel: true, workers: 3, retries: 0, reporter: [['list']], timeout: 120000,
  expect: { timeout: 10000, toHaveScreenshot: { threshold: 0.1, maxDiffPixelRatio: 0.02, animations: 'disabled', caret: 'hide', scale: 'css' } },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`, actionTimeout: 15000, viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'de-DE', timezoneId: 'Europe/Berlin', trace: 'off', screenshot: 'only-on-failure',
    // Immer der Software-Zeichner: So sehen die Vergleichsbilder auf jedem Rechner gleich aus, mit und ohne Grafikkarte.
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'] },
  },
  webServer: { command: `node tests/server.mjs ${PORT}`, url: `http://127.0.0.1:${PORT}/index.html`, reuseExistingServer: true },
});
