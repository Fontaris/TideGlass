import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { stylesheet } from "./stylesheet.mjs";
import { vue35Declaration } from "./vue-declarations.mjs";
import * as react from "@tideglass/react";
import * as vue from "@tideglass/vue";

const require = createRequire(import.meta.url);
const reactCjs = require("@tideglass/react");
const version = JSON.parse(readFileSync("package.json", "utf8")).version;
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
for (const path of ["playground", ...readdirSync("packages").map((key) => "packages/" + key)]) {
  const pkg = JSON.parse(readFileSync(path + "/package.json", "utf8"));
  assert.equal(pkg.version, version, path + " has a different workspace version");
  assert.equal(lock.packages[path].version, version, path + " has a stale lockfile version");
  for (const [name, spec] of Object.entries(pkg.devDependencies || {})) {
    if (name.startsWith("@tideglass/")) assert.equal(spec, version, "Wrong workspace dependency in " + path);
  }
}
const names = Object.keys(react).sort();
assert.deepEqual(names, Object.keys(reactCjs).sort(), "React CJS and ESM exports diverged");
assert.deepEqual(names, Object.keys(vue).sort(), "adapter exports diverged");
assert.ok(names.includes("TideLens"));
for (const family of ["vue", "react"]) {
  const dir = "packages/" + family + "/";
  const meta = JSON.parse(readFileSync(dir + "package.json", "utf8"));
  for (const pattern of meta.files) {
    const declarations =
      pattern.includes("*") || pattern === "dist"
        ? readdirSync(dir + pattern.split("/*")[0], { recursive: true })
            .filter((f) => /\.d\.c?ts$/.test(f))
            .map((f) => pattern.split("/*")[0] + "/" + f)
        : [pattern];
    for (const file of declarations) {
      const data = readFileSync(dir + file, "utf8");
      if (family === "vue" && file.endsWith(".d.ts")) {
        assert.equal(vue35Declaration(file, data), data, file + " exceeds the Vue 3.5.0 type parameters");
      }
      if (/\.d\.c?ts$/.test(file)) assert.doesNotMatch(data, /@tideglass\/(core|styles|motion)\b/, file);
    }
  }
  for (const path of new Set([meta.types, meta.module, meta.main, meta.exports["./styles.css"]])) {
    const contents = readFileSync(dir + path, "utf8");
    assert.ok(contents.length > 1000, path + " unexpectedly small");
    if (path === meta.types) {
      for (const name of names) assert.match(contents, new RegExp("\\b" + name + "\\b"), name + " has no public type");
    }
    if (path.endsWith(".css")) {
      assert.doesNotMatch(contents, /@import\b/, "Unresolved CSS import");
      assert.equal(contents.replaceAll("\r\n", "\n"), stylesheet().replaceAll("\r\n", "\n"));
    }
    assert.doesNotMatch(contents, /(?:from\s*|require\()["']@tideglass\//, "private dependency in package entry");
  }
}
console.log("Public entries, shared stylesheet and " + names.length + " matching exports validated.");

import * as reactMotion from "@tideglass/react/motion";
import * as vueMotion from "@tideglass/vue/motion";
import { motionNames } from "./motion-components.mjs";
for (const [ui, motion] of [
  [react, reactMotion],
  [reactCjs, require("@tideglass/react/motion")],
  [vue, vueMotion],
]) {
  assert.deepEqual(Object.keys(motion).sort(), motionNames);
  for (const name of motionNames) assert.equal(ui[name], motion[name]);
}
console.log("Motion entry points share all implementations with their main packages.");

import { createElement } from "react";
import { renderToString as renderReact } from "react-dom/server";
import { h } from "vue";
import { renderToString as renderVue } from "vue/server-renderer";

const serverCases = [
  ["VoiceRecorder", { label: "Hold to speak" }, "Hold to speak"],
  ["MessageBubble", { text: "Waiting", status: "sending" }, "Waiting"],
  ["MagneticDrop", { targetLabel: "Album" }, "Album"],
  ["LiquidSteps", { items: ["Pick", "Save"], value: 1 }, 'aria-current="step"'],
  ["CollectButton", { checked: true }, 'aria-pressed="true"'],
  ["MorphButton", { value: "play" }, 'data-symbol="play"'],
  ["RippleTransition", { trigger: "ready" }, 'data-feature="RippleTransition"'],
  ["Dissolve", { hidden: true }, 'aria-hidden="true"'],
  ["SendFeedback", { state: "success", layout: "icon" }, "已送达"],
  ["TypingIndicator", { label: "正在输入" }, "正在输入"],
  ["RollingNumber", { value: 1000, locale: "en-US" }, "1,000"],
  [
    "ActionButton",
    {
      label: "保存",
      action: async () => {
        throw Error("SSR started work");
      },
    },
    "保存",
  ],
  ["DownloadButton", { state: "paused", value: 39, onAction() {} }, "39%"],
  ["HoldToConfirm", { onConfirm() {} }, "按住确认"],
  ["VoiceActivity", { levels: [0.2, 0.8, 0.5] }, 'aria-valuenow="80"'],
];
for (const [name, props, text] of serverCases) {
  const left = renderReact(createElement(reactMotion[name], props));
  const right = await renderVue(h(vueMotion[name], props));
  for (const html of [left, right]) assert.ok(html.includes(text), name + " missing initial content");
}
console.log("Server-rendered " + serverCases.length + " feedback examples per framework.");

for (const [name, props, expected] of [
  ["LockScreen", { date: "June", time: "08:42" }, "08:42"],
  ["NotificationCenter", { items: [{ id: "a", title: "Sunrise" }] }, "Sunrise"],
  ["SharePanel", { title: "Share", actions: [] }, "Share"],
  ["CommandPalette", { items: [{ id: "a", label: "Open" }] }, "Open"],
  ["FloatingMenu", { items: [{ id: "a", label: "Open" }] }, 'aria-expanded="false"'],
  ["ImageCompare", { before: "a", after: "b", value: 20 }, "20%"],
  ["IndexBar", { items: ["a", "b"], value: "b" }, 'aria-selected="true"'],
  ["GlassText", { text: "16:00", face: "clock" }, "16:00"],
  ["ControlPanel", { layout: "ios18" }, 'data-layout="ios18"'],
  ["ControlPanel", { layout: "ios26" }, 'data-layout="ios26"'],
  ["ControlPanel", { layout: "compact" }, "无线网络"],
]) {
  const left = renderReact(createElement(react[name], props));
  const right = await renderVue(h(vue[name], props));
  for (const html of [left, right]) assert.ok(html.includes(expected), name + " missing accessible markup");
}
console.log("Server-rendered navigation, panels, glass text and all control center layouts per framework.");
