import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    maxWorkers: 6,
    environment: "jsdom",
    setupFiles: ["test/setup.ts"],
    css: { include: [/styles\.css/] },
  },
});
