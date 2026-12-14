import { version } from "../package.json";
import { copyController } from "@tideglass/core/copy";
import { snippet } from "./catalog.js";
import { recipeFor } from "./recipes/index.js";
import { materialSnippet } from "./material.js";
import { enter } from "./gallery-motion.js";
import { setupStudioDialog } from "./studio-dialog.js";

const $ = (selector) => document.querySelector(selector);
const pretty = { react: "React", vue: "Vue" };
const dialog = $("#source");
const openDialog = setupStudioDialog(dialog, $("#dismiss"));

export function showCode(kit, item, state) {
  const recipe = item && state?.layout === "scene" ? recipeFor(item.id, kit) : undefined;
  const files = $("#sourceFiles");
  const example = $("#exampleTab");
  const material = $("#materialTab");
  const pre = $("#source pre");
  let file = 0;
  if (item?.codeFor && !recipe) item = { ...item, ...item.codeFor(state) };
  $("#sourceTitle").textContent = item
    ? (recipe ? item.title : item.id) + " · " + pretty[kit] + (recipe ? " 场景" : "")
    : "接入指南 · " + pretty[kit];
  example.textContent = recipe ? "场景代码" : item ? "组件代码" : "本地安装";
  const description = recipe
    ? "将这 " + recipe.files.length + " 个文件放在同一目录。示例使用模拟数据。"
    : item
      ? item.note
      : "将安装包放在项目根目录，并在该目录执行下方命令。请先准备 " +
        (kit === "vue" ? "Vue 3.5 或更新的 3.x 版本。" : "React 和 React DOM 18 或更新版本。");
  const code = () =>
    recipe
      ? recipe.files[file].code
      : item
        ? snippet(item, kit)
        : "npm install ./tideglass-" + kit + "-" + version + ".tgz";
  const buttons = (recipe?.files ?? []).map(({ file: name }, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = name;
    btn.onclick = () => {
      file = index;
      show(false);
    };
    return btn;
  });
  files.replaceChildren(...buttons);
  function show(global) {
    if ($("#source").open) enter(pre, 5);
    codeCopy.cancel();
    files.hidden = global || !recipe;
    example.setAttribute("aria-pressed", String(!global));
    material.setAttribute("aria-pressed", String(global));
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === file)));
    $("#description").textContent = global
      ? "在应用的浏览器入口执行一次。所有组件都会继承这里的设置。给背后的图片、视频或画布加上 data-tideglass-backdrop 即可取样。"
      : description;
    $("#source code").textContent = global ? materialSnippet(kit) : code();
    $("#copy span").textContent = global
      ? "复制全局配置"
      : !item
        ? "复制命令"
        : recipe?.files[file].file.endsWith(".css")
          ? "复制样式"
          : "复制代码";
    $("#copy").disabled = false;
    $("#msg").textContent = "";
    pre.scrollTop = pre.scrollLeft = 0;
    $(".source-content").scrollTop = 0;
  }
  example.onclick = () => show(false);
  material.onclick = () => show(true);
  show(false);
  openDialog(kit);
}

const codeCopy = copyController(
  () => ({ text: $("#source code").textContent }),
  (phase) => {
    $("#copy").disabled = phase === "pending";
    const message = { idle: "", pending: "复制中", success: "已复制", manual: "已选中文字，请手动复制" };
    if (phase === "manual") {
      const range = document.createRange();
      range.selectNodeContents($("#source code"));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    $("#msg").textContent = message[phase];
  },
);
$("#copy").onclick = codeCopy.copy;
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  codeCopy.cancel();
  $("#copy").disabled = false;
});
