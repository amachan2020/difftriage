import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      // Resolve the workspace package to source so tests do not depend on a
      // prior build step (tests run before build in CI).
      "@amachan2020/difftriage-core": fileURLToPath(
        new URL("./packages/core/src/index.ts", import.meta.url)
      )
    }
  },
  test: {
    globals: true,
    environment: "node",
    include: ["packages/**/src/**/*.{test,spec}.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["packages/**/src/**/*.ts"],
      exclude: ["packages/**/src/**/*.{test,spec}.ts"]
    }
  }
});
