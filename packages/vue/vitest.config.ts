import vue from "@vitejs/plugin-vue";
import vueJsx from "@vitejs/plugin-vue-jsx";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [vue(), vueJsx()],
  test: {
    minWorkers: 1,
    maxWorkers: 3,
    testTimeout: 20_000,
    projects: [
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["test/**/*.test.ts"],
          exclude: ["test/ssr.test.ts"],
          setupFiles: ["test/setup.ts"],
          css: true,
        },
      },
      {
        extends: true,
        test: {
          name: "ssr",
          environment: "node",
          include: ["test/ssr.test.ts"],
        },
      },
    ],
  },
});
