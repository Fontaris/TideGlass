import { icon } from "../icons";
import { paintRibbons } from "../aurora";
import { scenes } from "./scenes";
import { formats, prepareImage, saveImage } from "./local-image";
import "./picker.css";

const tick = icon("check", "m5 12 5 5L20 7");
const chevron = icon("chevron", "m6 14 6-6 6 6");

function thumbnail(scene) {
  if (scene.palette) {
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 150;
    const ctx = canvas.getContext("2d");
    if (ctx) paintRibbons(ctx, 240, 150, 0.18, scene.palette, scene.dark);
    else canvas.style.background = "linear-gradient(140deg," + scene.palette.join(",") + ")";
    return canvas;
  }
  const image = new Image();
  image.alt = "";
  image.draggable = false;
  image.src = scene.src;
  return image;
}

export function createPicker(local, choose, toggle) {
  const tools = document.getElementById("backgroundTools");
  tools.innerHTML = `
    <button id="changeBackground" aria-keyshortcuts="ArrowLeft ArrowRight" aria-haspopup="dialog" aria-controls="wallpapers" aria-expanded="false">
      <i aria-hidden="true"></i><span></span>${chevron}
    </button>
    <button id="drift" hidden></button>`;
  const change = tools.querySelector("#changeBackground");
  const pause = tools.querySelector("#drift");
  pause.onclick = toggle;
  const dialog = document.createElement("dialog");
  dialog.id = "wallpapers";
  dialog.setAttribute("aria-labelledby", "wallpaperTitle");
  dialog.innerHTML = `
    <div class="wp-heading">
      <h2 id="wallpaperTitle">选择背景</h2>
      <button aria-label="关闭背景选择">${icon("close")}</button>
    </div>
    <div class="wp-options" role="group" aria-label="预览背景"></div>
    <div class="wp-local" hidden>
      <button>更换图片</button><button>移除</button>
    </div>
    <input type="file" accept="${formats.join(",")}" hidden>
    <p role="status"></p>`;
  document.body.append(dialog);
  const $ = (selector) => dialog.querySelector(selector);
  const grid = $(".wp-options");
  const input = $("input");
  const message = $("p");
  const options = [...scenes, local];
  let current,
    request = 0,
    temporary = false;

  function showStatus() {
    message.textContent = temporary ? "浏览器限制了存储，图片仅在当前页面可用" : "本地图片仅在当前标签页使用，不会上传";
  }
  function paintTile(button, scene) {
    const preview = document.createElement("i");
    preview.setAttribute("aria-hidden", "true");
    if (scene.src || scene.palette) preview.append(thumbnail(scene));
    else preview.innerHTML = icon("plus");
    if (scene.palette) preview.insertAdjacentHTML("beforeend", "<b>" + icon("play") + "</b>");
    preview.insertAdjacentHTML("beforeend", "<em>" + tick + "</em>");
    button.replaceChildren(preview, scene.title);
  }
  function build() {
    for (const scene of options) {
      const button = document.createElement("button");
      button.dataset.scene = scene.id;
      button.onclick = () => {
        if (scene === local && !local.src) return input.click();
        if (scene !== current) choose(scene);
        dialog.close();
      };
      paintTile(button, scene);
      grid.append(button);
    }
  }
  function sync() {
    for (const button of grid.children) {
      button.setAttribute("aria-pressed", String(button.dataset.scene === current.id));
    }
    $(".wp-local").hidden = !local.src;
  }
  function position() {
    if (!dialog.open) return;
    const anchor = change.getBoundingClientRect();
    const top = anchor.top > innerHeight / 2 ? anchor.top - dialog.offsetHeight - 18 : anchor.bottom + 14;
    const left = anchor.left + (anchor.width - dialog.offsetWidth) / 2;
    dialog.style.left = Math.max(10, Math.min(left, innerWidth - dialog.offsetWidth - 10)) + "px";
    dialog.style.top = Math.max(10, Math.min(top, innerHeight - dialog.offsetHeight - 10)) + "px";
  }
  change.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const count = local.src ? options.length : scenes.length;
    const step = event.key === "ArrowLeft" ? -1 : 1;
    choose(options[(options.indexOf(current) + step + count) % count]);
  };
  change.onclick = () => {
    if (!grid.firstChild) build();
    sync();
    showStatus();
    change.setAttribute("aria-expanded", "true");
    dialog.showModal();
    position();
    $('[aria-pressed="true"]').focus({ preventScroll: true });
  };
  window.addEventListener("resize", position);
  new ResizeObserver(position).observe(dialog);
  $(".wp-heading button").onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  };
  dialog.onclose = () => {
    request++;
    change.setAttribute("aria-expanded", "false");
    change.focus({ preventScroll: true });
  };
  grid.onkeydown = (event) => {
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[event.key];
    if (!offset) return;
    event.preventDefault();
    const index = Array.from(grid.children).indexOf(event.target);
    grid.children[(index + offset + options.length) % options.length].focus();
  };

  $(".wp-local button").onclick = () => input.click();
  $(".wp-local button:last-child").onclick = () => {
    request++;
    if (current === local) choose(scenes[0]);
    local.src = undefined;
    saveImage();
    temporary = false;
    paintTile(grid.lastElementChild, local);
    sync();
    showStatus();
    grid.lastElementChild.focus();
  };
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = "";
    const id = ++request;
    message.textContent = "正在读取图片…";
    try {
      const src = await prepareImage(file);
      if (request !== id || !dialog.open) return;
      temporary = !saveImage(src);
      local.src = src;
      paintTile(grid.lastElementChild, local);
      choose(local);
      dialog.close();
    } catch (error) {
      if (request === id) message.textContent = error.message;
    }
  };

  return (scene, canPlay, paused) => {
    if (current !== scene || scene === local) {
      change.querySelector("i").replaceChildren(thumbnail(scene));
      change.querySelector("span").textContent = scene === local ? "本地" : scene.title;
      change.setAttribute("aria-label", "切换背景，当前为" + scene.title);
      change.title = "切换背景 · 聚焦后按 ← → 快速对比";
    }
    current = scene;
    sync();
    pause.hidden = !canPlay;
    pause.setAttribute("aria-pressed", String(paused));
    pause.title = paused ? "播放背景动效" : "暂停背景动效";
    pause.setAttribute("aria-label", pause.title);
    pause.innerHTML = icon(paused ? "play" : "pause");
  };
}
