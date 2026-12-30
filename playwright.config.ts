import { defineConfig } from '@playwright/test'

const dev = 'http://127.0.0.1:5173'
const preview = 'http://127.0.0.1:4173'

export default defineConfig({
  testDir: './tests/browser',
  reporter: 'list',
  workers: 1,
  use: { channel: 'chrome', headless: true },
  webServer: [
    { command: 'npm run dev', url: dev, reuseExistingServer: process.env.LAST_MILE_REUSE_DEV === '1' },
    { command: 'npm run preview', url: preview },
  ],
  projects: [
    { name: 'dev-desktop', use: { baseURL: dev, viewport: { width: 1280, height: 800 } } },
    { name: 'preview-phone-width', use: { baseURL: preview, viewport: { width: 375, height: 812 } } },
  ],
})
