
import {
  defineConfig,
  devices,
} from "@playwright/test";

import {
  E2E_BASE_URL,
  E2E_DATABASE_URL,
  E2E_APP_DATABASE_URL,
} from "./tests/e2e/config";

export default defineConfig({
  testDir: "./tests/e2e",

  testMatch: "**/*.e2e.ts",

  fullyParallel: false,

  workers: 1,

  retries: 0,

  forbidOnly: Boolean(process.env.CI),

  timeout: 60_000,

  expect: {
    timeout: 10_000,
  },

  reporter: [
    ["list"],
    ["html", { open: "never" }],
  ],

  use: {
    baseURL: E2E_BASE_URL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],

  webServer: {
    command:
      "npm run dev -- --hostname 127.0.0.1 --port 3100",

    url: E2E_BASE_URL,

    reuseExistingServer: false,

    timeout: 120_000,

    env: {
      DATABASE_URL: E2E_APP_DATABASE_URL,
      APP_ORIGIN: E2E_BASE_URL,
    },
  },
});
