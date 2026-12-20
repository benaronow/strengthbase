import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["__tests__/**/*.test.ts"],
    globalSetup: ["__tests__/globalSetup.ts"],
  },
});
