import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  timeout: 15_000,
  expect: { timeout: 3_000 },
  use: { baseURL: process.env["BASE_URL"], actionTimeout: 3_000 },
});
