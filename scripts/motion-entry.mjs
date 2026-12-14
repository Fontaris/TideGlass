import { readFile, writeFile } from "node:fs/promises";
const pkg = JSON.parse(await readFile("package.json", "utf8"));
const react = pkg.name === "@tideglass/react";
import { motionNames as list } from "./motion-components.mjs";
const values = list.join(", ");
const types = [
  "VoiceCancelReason",
  "PlaybackSymbol",
  "CueEffect",
  "MotionCueOptions",
  "FlightOptions",
  "ActionOptions",
  "RollingNumberOptions",
  "ReactionSymbol",
  "DownloadState",
  "DownloadAction",
  "FeedbackState",
  "FeedbackLayout",
  "FeedbackOptions",
  "TransferState",
  "TransferAction",
  ...(react ? list.map((name) => name + "Props") : []),
]
  .map((name) => "type " + name)
  .join(", ");
const prefix = react ? '"use client";\n' : "";
await writeFile(
  "dist/motion.js",
  prefix + "export { " + values + ' } from "' + pkg.module.replace("./dist/", "./") + '";\n',
);
const declaration = "export { " + values + ", " + types + ' } from "./index.js";\n';
await writeFile("dist/motion.d.ts", declaration);
if (react) {
  await writeFile(
    "dist/motion.cjs",
    prefix +
      'const ui = require("./index.cjs");\n' +
      list.map((n) => "exports." + n + " = ui." + n + ";").join("\n") +
      "\n",
  );
  await writeFile("dist/motion.d.cts", declaration.replace("./index.js", "./index.cjs"));
}
