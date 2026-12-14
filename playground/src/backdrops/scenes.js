import { updatePreviewLinks } from "../preview-links.js";
import lake from "../lake.png?inline";
import coast from "./coast.webp?inline";
import forest from "./forest.webp?inline";
import dunes from "./dunes.webp?inline";
import harbor from "./harbor.webp?inline";

export const scenes = [
  { id: "lake", title: "山湖", src: lake },
  { id: "coast", title: "海岸", src: coast },
  { id: "forest", title: "雾林", src: forest },
  { id: "dunes", title: "沙丘", src: dunes },
  { id: "harbor", title: "夜港", src: harbor },
  {
    id: "aurora",
    title: "流光",
    palette: ["#d3e8e3", "#badde8", "#9db7dc", "#929ee0", "#d3b4d2", "#eccbc1"],
  },
  {
    id: "coral",
    title: "珊瑚",
    palette: ["#fff1c9", "#ffca9d", "#ff946c", "#ec6279", "#b44074", "#6f4b99"],
  },
  {
    id: "ink",
    title: "墨蓝",
    dark: true,
    palette: ["#030f2e", "#0b335b", "#12799c", "#173b86", "#271a64", "#100d2e"],
  },
];

const key = "tideglass:studio:backdrop";
const usingLocal = key + ":use-local";
const pauseKey = key + ":paused";

export function driftPaused() {
  try {
    return sessionStorage.getItem(pauseKey) === "1";
  } catch {
    return false;
  }
}

export function rememberPause(paused) {
  try {
    if (paused) sessionStorage.setItem(pauseKey, "1");
    else sessionStorage.removeItem(pauseKey);
  } catch {}
}

export function selectedScene(local) {
  let saved, useLocal;
  try {
    saved = localStorage.getItem(key);
    useLocal = sessionStorage.getItem(usingLocal);
  } catch {}
  const requested = new URLSearchParams(location.search).get("backdrop");
  const preferred = requested ?? (useLocal && local.src ? "local" : saved);
  if (preferred === "local" && local.src) return local;
  return scenes.find(({ id }) => id === preferred) ?? scenes[0];
}

export function rememberScene(id) {
  try {
    if (id === "local") sessionStorage.setItem(usingLocal, "1");
    else {
      sessionStorage.removeItem(usingLocal);
      localStorage.setItem(key, id);
    }
  } catch {}

  updatePreviewLinks((url) => url.searchParams.set("backdrop", id));

  const url = new URL(location.href);
  if (url.searchParams.has("backdrop") && url.searchParams.get("backdrop") !== id) {
    url.searchParams.set("backdrop", id);
    try {
      history.replaceState(history.state, "", url);
    } catch {}
  }
}
