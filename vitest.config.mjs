import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  // Match the jsconfig.json "@/*" path alias so component/page tests can
  // import lib modules the same way the app does.
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  // Vite 8's oxc transform derives the parser language from the file
  // extension, so JSX inside a `.js` file is rejected by default. Components
  // and their tests are plain-JS `.js` files containing JSX, so force the
  // oxc parser to treat them as JSX. Test-only config; the project is
  // JavaScript throughout (no TypeScript to mis-parse).
  oxc: { lang: "jsx" },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.js"],
    // Unit tests only. e2e/ is driven by Playwright, not Vitest.
    include: [
      "lib/**/*.test.js",
      "models/**/*.test.js",
      "components/**/*.test.js",
      "app/**/*.test.js",
    ],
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
