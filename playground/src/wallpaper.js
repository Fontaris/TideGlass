import { paintRibbons } from "./aurora";
import { drift } from "./backdrops/drift";
import { selectedScene, rememberScene, scenes, driftPaused, rememberPause } from "./backdrops/scenes";
import { loadImage } from "./backdrops/local-image";
import { createPicker } from "./backdrops/picker";

function artwork(scene) {
  const paper = document.createElement("canvas");
  const scale = Math.min(1.5, devicePixelRatio, 2400 / Math.max(innerWidth, innerHeight));
  paper.width = Math.max(1, Math.round(innerWidth * scale));
  paper.height = Math.max(1, Math.round(innerHeight * scale));
  const ctx = paper.getContext("2d");
  if (!ctx) return null;
  paintRibbons(ctx, paper.width, paper.height, scale, scene.palette, scene.dark);
  return paper;
}

export function setupStage(container) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const local = { id: "local", title: "本地图片", src: loadImage() };
  const canvas = document.createElement("canvas");
  const update = createPicker(local, choose, toggle);
  let scene,
    renderer,
    fade,
    frame,
    resize,
    paused = driftPaused(),
    elapsed = 0,
    last = 0,
    revision = 0;

  function tick(now) {
    if (now - last > 32) {
      elapsed += last ? (now - last) * 0.001 : 0;
      last = now;
      renderer.draw(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }

  function canPlay() {
    return !!scene.palette && !motion.matches && !!renderer;
  }
  function play() {
    cancelAnimationFrame(frame);
    last = 0;
    if (canPlay() && !document.hidden && !paused) frame = requestAnimationFrame(tick);
  }

  function mount(surface) {
    const previous = container.lastElementChild;
    if (previous === surface) return;
    fade?.cancel();
    surface.setAttribute("data-tideglass-backdrop", "");
    if (previous && !motion.matches && surface.animate) {
      previous.removeAttribute("data-tideglass-backdrop");
      container.replaceChildren(previous, surface);
      fade = surface.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 290, easing: "ease-out" });
      fade.onfinish = () => {
        previous.remove();
        fade = null;
      };
    } else container.replaceChildren(surface);
  }

  function still(src) {
    const image = new Image();
    image.alt = "";
    image.draggable = false;
    const id = revision;
    image.onerror = () => {
      if (id === revision && scene !== scenes[0]) choose(scenes[0]);
    };
    image.src = src;
    if (!container.childElementCount || !image.decode) return mount(image);
    image.decode().then(() => {
      if (id === revision) mount(image);
    }, image.onerror);
  }

  function display() {
    revision++;
    if (scene.palette) {
      const paper = artwork(scene);
      if (!motion.matches && renderer === undefined) renderer = drift(canvas);
      if (paper && canPlay()) {
        renderer.upload(paper);
        renderer.draw(elapsed);
        if (paused) still(canvas.toDataURL());
        else mount(canvas);
      } else still(paper ? paper.toDataURL() : scenes[0].src);
    } else still(scene.src);
    update(scene, canPlay(), paused);
    play();
  }
  function choose(next) {
    if (next.palette && canvas === container.lastElementChild && !motion.matches) {
      const snapshot = document.createElement("canvas");
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext("2d")?.drawImage(canvas, 0, 0);
      canvas.replaceWith(snapshot);
    }
    scene = next;
    rememberScene(scene.id);
    display();
  }
  function toggle() {
    if (!canPlay()) return;
    paused = !paused;
    rememberPause(paused);
    revision++;
    if (paused) still(canvas.toDataURL());
    else mount(canvas);
    update(scene, true, paused);
    play();
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    renderer = null;
    if (scene.palette) display();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    renderer = undefined;
    if (scene.palette) display();
  });
  document.addEventListener("visibilitychange", play);
  motion.addEventListener("change", () => {
    if (scene.palette) display();
  });
  window.addEventListener("resize", () => {
    clearTimeout(resize);
    resize = setTimeout(() => {
      if (scene.palette) display();
    }, 160);
  });
  choose(selectedScene(local));
}
