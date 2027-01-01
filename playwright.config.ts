import { defineConfig } from '@playwright/test';

const port = Number(process.env.PORT ?? 4320);

// On a laptop the tests use the Chrome that is already there. CI installs the full Chromium. The smaller one, which
// Playwright takes by itself, puts the pasted page and the tool into one process, and no person’s browser does that.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 15_000,
  // On GitHub, a failed test is also shown to people who aren’t signed in.
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    actionTimeout: 5_000,
    reducedMotion: 'reduce',
    channel: process.env.CI ? 'chromium' : 'chrome',
  },
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});
