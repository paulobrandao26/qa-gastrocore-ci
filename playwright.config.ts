import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,

  // Configuração para CI
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,

  reporter: isCI
    ? [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'results.json' }], ['github']]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: process.env.BASE_URL || 'https://lab.gastrocore.cesic.com.br',
    // Evidências em caso de falha
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    // Câmera lenta opcional para estudo local: SLOWMO=1000
    launchOptions: { slowMo: Number(process.env.SLOWMO || 0) },
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
