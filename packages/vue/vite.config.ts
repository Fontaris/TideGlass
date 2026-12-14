import { resolve } from "node:path";
import vue from "@vitejs/plugin-vue";
import vueJsx from "@vitejs/plugin-vue-jsx";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue(), vueJsx()],
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      name: "TideGlassVue",
      formats: ["es"],
      fileName: "tideglass-vue",
    },
    rollupOptions: {
      external: ["vue"],
    },
  },
});
