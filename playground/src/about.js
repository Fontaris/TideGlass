import { copyController } from "@tideglass/core/copy";
import { icon } from "./icons.js";
import { setupStudioPage } from "./studio-page.js";
import { mountGlass } from "./studio-surface.js";
import { setupStudioDialog } from "./studio-dialog.js";
import license from "../../LICENSE?raw";
import portrait from "./fontaris.jpg?inline";
import "./about.css";

const $ = (selector) => document.querySelector(selector);
const kit = setupStudioPage();
const unmount = mountGlass($("article"), kit);

const showLicense = setupStudioDialog($("#license"), $("#license-dismiss"));
for (const paragraph of license.trim().split(/\r?\n\r?\n/)) {
  const p = document.createElement("p");
  p.textContent = paragraph;
  $("#license-text").append(p);
}
$("#license-trigger").onclick = () => {
  showLicense(kit);
  $("#license-text").scrollTop = 0;
};

function loadAvatar() {
  const avatar = $("#avatar");
  avatar.src = portrait;
  if (navigator.onLine === false) return;
  const fresh = new Image(avatar.width, avatar.height);
  fresh.alt = avatar.alt;
  fresh.id = avatar.id;
  fresh.referrerPolicy = "no-referrer";
  fresh.onload = () => avatar.replaceWith(fresh);
  fresh.src = "https://q1.qlogo.cn/g?b=qq&nk=" + $("#qq").textContent + "&s=640";
}
loadAvatar();

const messages = { pending: "复制中", success: "已复制", manual: "已选中，请手动复制", idle: "" };
function contactCopy(row) {
  const button = row.querySelector("button");
  const value = row.querySelector("dd > :first-child");
  const status = row.querySelector('[role="status"]');
  const action = copyController(
    () => ({ text: value.textContent }),
    (phase) => {
      button.disabled = phase === "pending";
      button.innerHTML = icon(phase === "success" ? "check" : "copy");
      status.textContent = messages[phase];
      if (phase === "manual") getSelection()?.selectAllChildren(value);
    },
  );
  button.onclick = action.copy;
  return action.cancel;
}
const clearCopies = Array.from(document.querySelectorAll(".contact"), contactCopy);
window.addEventListener("pagehide", (event) => {
  if (event.persisted) return;
  unmount();
  for (const cancel of clearCopies) cancel();
});
