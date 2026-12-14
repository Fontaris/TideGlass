import { mkdtemp, writeFile, unlink, rmdir, readdir, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import assert from "node:assert/strict";
import { entries, snippet } from "../playground/src/catalog.js";

const vue = createRequire(new URL("../packages/vue/package.json", import.meta.url));
const compiler = vue.resolve("vue-tsc/bin/vue-tsc.js");
const folder = await mkdtemp(".tideglass-examples-");
const generated = [];
async function create(file, text) {
  const path = join(folder, file);
  await writeFile(path, text, { flag: "wx" });
  generated.push(path);
  return path;
}

const variants = {
  ControlPanel: { mode: "compare" },
  GlassText: { type: true },
  ReactionButton: { liked: true, symbol: "bookmark" },
  DownloadButton: { state: "paused", value: 37 },
  TypingIndicator: { paused: true },
  VoiceActivity: { levels: [0, 0.38, 0.91, 0] },
  MotionCue: { effect: "shake", intensity: 0.5 },
  RollingNumber: { decimals: 2, cents: 99999, duration: 135 },
  FlyToTarget: { slow: true, reversed: true },
};
let variantCount = 0;
try {
  for (const item of entries) {
    assert.match(item.id, /^[A-Z][A-Za-z0-9]*$/);
    await create(item.id + ".tsx", snippet(item, "react"));
    await create(item.id + ".vue", snippet(item, "vue"));
    if (item.codeFor) {
      const ui = {
        ...item.initial,
        ...(variants[item.id] ?? { state: "error", layout: "icon", paused: true }),
      };
      const changed = { ...item, ...item.codeFor(ui) };
      for (const [kit, ext] of [
        ["react", ".tsx"],
        ["vue", ".vue"],
      ]) {
        assert.equal(
          snippet({ ...item, ...item.codeFor(item.initial) }, kit),
          snippet(item, kit),
          item.id + " initial preview is stale",
        );
        const code = snippet(changed, kit);
        assert.notEqual(code, snippet(item, kit), item.id + " alternate preview is stale");
        await create(item.id + "Variant" + ext, code);
        variantCount++;
      }
    }
  }
  const recipes = new URL("../playground/src/recipes/", import.meta.url);
  const flows = (await readdir(recipes)).filter((name) => /\.(?:tsx|vue)$/.test(name));
  assert.deepEqual(
    flows
      .filter((x) => x.endsWith(".tsx"))
      .map((x) => x.slice(0, -4))
      .sort(),
    flows
      .filter((x) => x.endsWith(".vue"))
      .map((x) => x.slice(0, -4))
      .sort(),
    "Missing React or Vue recipe",
  );
  const shared = (await readdir(recipes)).filter((name) => name.endsWith("-model.ts"));
  for (const file of shared) assert.ok(flows.includes(file.replace("-model.ts", ".tsx")), "Missing recipe for " + file);
  for (const file of [...flows, ...shared]) await create(file, await readFile(new URL(file, recipes), "utf8"));
  await create("style.d.ts", 'declare module "*.css";');
  const guides = ["feedback", "transfer", "control-center", "README"];
  let guideCount = 0;
  for (const guide of guides) {
    const path = guide === "README" ? "../README.md" : "../docs/" + guide + ".md";
    const body = await readFile(new URL(path, import.meta.url), "utf8");
    for (const [, language, code] of body.matchAll(/```(tsx|vue|ts)\r?\n([\s\S]*?)```/g)) {
      await create(guide + "Guide" + ++guideCount + "." + language, code);
    }
  }
  const config = await create(
    "tsconfig.json",
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "Bundler",
        strict: true,
        noEmit: true,
        jsx: "react-jsx",
        types: ["react"],
      },
      include: ["*.tsx", "*.vue", "*.ts"],
    }),
  );
  const result = spawnSync(process.execPath, [compiler, "--project", config], { stdio: "inherit" });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, "A gallery example does not compile");
  console.log(
    "Compiled " +
      entries.length * 2 +
      " React and Vue examples plus " +
      flows.length +
      " recipes with " +
      shared.length +
      " shared models, " +
      variantCount +
      " configured variants and " +
      guideCount +
      " guide snippets.",
  );
} finally {
  await Promise.all(generated.map((path) => unlink(path)));
  await rmdir(folder);
}
