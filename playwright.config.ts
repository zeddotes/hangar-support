import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  webServer: [
    {
      command: "npm run start -w @hangar/server",
      url: "http://localhost:3011/api/metrics",
      timeout: 120_000,
      reuseExistingServer: false,
      env: { ...process.env, ALLOW_RESET: "true", PORT: "3011" },
    },
    {
      command: "npm run dev -w @hangar/client",
      url: "http://localhost:5173",
      timeout: 120_000,
      reuseExistingServer: false,
    },
  ],
})
