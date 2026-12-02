const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  testDir: "./test",
  testMatch: "**/*.spec.cjs",
  use: {
    browserName: process.env.TEST_BROWSER || "chromium",
    baseURL: "http://127.0.0.1:3173/gym-control/",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "npm run serve",
    url: "http://127.0.0.1:3173/gym-control/",
  },
  workers: 2,
});
