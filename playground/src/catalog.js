import { panels } from "./demos/panels.js";
import { feedbackTools } from "./demos/feedback-tools.js";
import { inspection } from "./demos/inspection.js";
import { pullActions } from "./demos/pull-actions.js";
import { motionNames } from "../../scripts/motion-components.mjs";
import { glass } from "./demos/glass.js";
import { controls } from "./demos/controls.js";
import { forms } from "./demos/forms.js";
import { motion } from "./demos/motion.js";
import { results } from "./demos/results.js";
import { system } from "./demos/system.js";
import { media } from "./demos/media.js";
import { layout } from "./demos/layout.js";
import { indicators } from "./demos/indicators.js";
import { content } from "./demos/content.js";
import { panel, pickers, gestures } from "./demos/interactions.js";
import { mobile } from "./demos/mobile.js";
import { surfaces } from "./demos/surfaces.js";
import { fields } from "./demos/fields.js";
import { motionTools } from "./demos/motion-tools.js";
import { communication } from "./demos/communication.js";
import { signals } from "./demos/signals.js";
import { browse } from "./demos/browse.js";
import { files } from "./demos/files.js";
import { actions } from "./demos/actions.js";

import { advancedControls } from "./demos/advanced-controls.js";
import { workspaceLayout } from "./demos/workspace-layout.js";
import { dataComponents } from "./demos/data-components.js";
import { messageChart } from "./demos/message-chart.js";

export const groups = [
  ["新增基础控件", advancedControls, "advanced-controls"],
  ["工作区与导航", workspaceLayout, "workspace-layout"],
  ["数据与目录", dataComponents, "data-components"],
  ["消息与图表", messageChart, "message-chart"],
  ["窗口与系统", panels, "panels"],
  ["手势与转场", feedbackTools, "transitions"],
  ["图像与定位", inspection, "images"],
  ["水滴操作", pullActions, "pull-actions"],
  ["动效反馈", signals, "feedback"],
  ["动效工具", motionTools, "motion-tools"],
  ["操作与消息", communication, "messages"],
  ["浏览与收藏", browse, "browse"],
  ["文件与传输", files, "files"],
  ["导航与手势", actions, "navigation"],
  ["输入与列表", fields, "fields"],
  ["液态与形变", surfaces, "liquid"],
  ["移动与媒体", mobile, "mobile"],
  ["控制与手势", [panel, ...pickers, ...gestures], "gestures"],
  ["玻璃交互", glass, "glass"],
  ["基础控件", controls, "controls"],
  ["输入与选择", forms, "forms"],
  ["系统与媒体", media, "media"],
  ["信息与导航", content, "content"],
  ["面板与布局", layout, "layout"],
  ["加载与状态", indicators, "indicators"],
  ["加载与结果", [...motion, ...results], "loading"],
  ["交互体验", system, "system"],
];
export const entries = groups.flatMap(([, items]) => items);

function declarations(item, kit) {
  const react = kit === "react";
  const lines = [typeof item.setup === "string" ? item.setup : item.setup?.[kit]];
  if (item.binding) {
    const [key, initial] = item.binding;
    const setter = "set" + key[0].toUpperCase() + key.slice(1);
    lines.push(
      react
        ? "const [" + key + ", " + setter + "] = useState(" + initial + ");"
        : "const " + key + " = ref(" + initial + ");",
    );
  }
  if (item.action) {
    const busy = (value) => (react ? "setBusy(" + value + ");" : "busy.value = " + value + ";");
    lines.push(
      "async function " +
        item.action +
        "() {\n  " +
        busy(true) +
        "\n  try { await new Promise(resolve => setTimeout(resolve, 900)); }" +
        "\n  finally { " +
        busy(false) +
        " }\n}",
    );
  }
  return lines.filter(Boolean).join("\n");
}

export function snippet(item, kit) {
  const react = kit === "react";
  const path = "@tideglass/" + kit + (motionNames.includes(item.id) ? "/motion" : "");
  const lib = "import { " + (item.imports || item.id) + ' } from "' + path + '";';
  const decl = declarations(item, kit);
  const needs = item.binding || item.usesState;
  const indent = (s, n) =>
    s
      .split("\n")
      .map((l) => " ".repeat(n) + l)
      .join("\n");
  if (react) {
    const ui = "<div>\n" + indent(item.react, 2) + "\n</div>";
    return (
      (needs ? 'import { useState } from "react";\n' : "") +
      lib +
      "\n\nexport default function Demo() {\n" +
      (decl ? indent(decl, 2) + "\n" : "") +
      "  return (\n" +
      indent(ui, 4) +
      "\n  );\n}"
    );
  }
  const view = "<div>\n" + indent(item.vue, 2) + "\n</div>";
  return (
    '<script setup lang="ts">\n' +
    (needs ? 'import { ref } from "vue";\n' : "") +
    lib +
    "\n" +
    (decl ? "\n" + decl + "\n" : "") +
    "</script>\n\n<template>\n" +
    indent(view, 2) +
    "\n</template>"
  );
}
