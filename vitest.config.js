import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.test.js"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "src/adapters/**/*.js",
        "src/observers/**/*.js",
        "src/utils/**/*.js",
        "src/errors/**/*.js"
      ],
      exclude: ["src/__tests__/**"]
    }
  }
});
