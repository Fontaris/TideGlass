import { dirname, resolve } from "node:path";
import { Features, bundle } from "lightningcss";
import { defineConfig, type UserConfig } from "tsdown";

const targets = { safari: 16 << 16, chrome: 111 << 16, firefox: 113 << 16 };

const inlineCss = {
  name: "inline-css",
  resolveId(source: string, importer: string | undefined) {
    if (source.endsWith(".css?inline") && importer) return resolve(dirname(importer), source);
  },
  load(id: string) {
    if (!id.endsWith(".css?inline")) return;
    const file = id.slice(0, -"?inline".length);
    const { code } = bundle({ filename: file, minify: true, targets, exclude: Features.DirSelector });
    return `export default ${JSON.stringify(code.toString())};`;
  },
};

const config: UserConfig = defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  platform: "neutral",
  dts: true,
  hash: false,
  deps: { alwaysBundle: [/^@tideglass\//] },
  plugins: [inlineCss],
  banner: ({ fileName }) => (/^index\.c?js$/.test(fileName) ? '"use client";' : undefined),
});

export default config;
