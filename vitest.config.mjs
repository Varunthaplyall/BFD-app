import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.js"],
    // Unit tests only. e2e/ is driven by Playwright, not Vitest.
    include: ["lib/**/*.test.js", "models/**/*.test.js"],
    coverage: {
      provider: "v8",
      all: true,
      include: ["lib/**/*.js", "models/**/*.js"],
      exclude: ["**/*.test.js"],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
});
