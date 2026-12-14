import { bounded, listen, type Component } from "./component";
import { drag, type Drag } from "./pointer";
import type { MagnifierOptions, ColorPickerOptions } from "./contracts";

export function coverPixel(w: number, h: number, iw: number, ih: number, x: number, y: number) {
  const ratio = Math.max(w / iw, h / ih);
  return [
    Math.floor(bounded(iw / 2 + (x - w / 2) / ratio, 0, iw - 1)),
    Math.floor(bounded(ih / 2 + (y - h / 2) / ratio, 0, ih - 1)),
  ] as const;
}

type Picture = MagnifierOptions & Partial<Pick<ColorPickerOptions, "onError" | "onPick">>;
interface State {
  choice: string;
  error: "load" | "sample" | null;
}
function picture(pick: boolean): Component<Picture, State> {
  return {
    name: pick ? "ColorPicker" : "Magnifier",
    initial: () => ({ choice: "", error: null }),
    render({ p, h, glass, state, set, id }) {
      const image = (copy: boolean) =>
        p.src
          ? h("img", {
              src: p.src,
              alt: copy ? "" : (p.alt ?? ""),
              draggable: false,
              crossOrigin: pick ? "anonymous" : undefined,
              onError: copy
                ? undefined
                : () => {
                    set({ error: "load" });
                    p.onError?.("load");
                  },
            })
          : h("div", { class: "tg-loupe-text" }, p.text ?? "");
      const size = bounded(p.diameter ?? (pick ? 112 : 136), 60, 250);
      return h(
        "div",
        { class: "tg-picture", style: { "--tg-diameter": size + "px" } },
        h(
          "div",
          {
            class: "tg-loupe-field tg-key",
            role: "button",
            tabIndex: 0,
            "aria-label": (pick ? "取色" : "放大") + (p.alt ?? p.text ?? ""),
            "aria-describedby": id,
            "aria-pressed": "false",
          },
          h("div", { class: "tg-loupe-source" }, image(false)),
          glass(
            { class: "tg-loupe", "aria-hidden": true },
            h("div", { class: "tg-loupe-window" }, h("div", { class: "tg-loupe-copy" }, image(true))),
            pick ? h("i", { class: "tg-cross" }) : null,
          ),
          pick ? h("span", { class: "tg-sample-point", "aria-hidden": true }) : null,
        ),
        h("span", { class: "tg-assist", id }, "按回车进入，方向键移动，回车确认，Esc 取消"),
        pick
          ? glass(
              { class: "tg-picked", role: "status" },
              h("i", { class: "tg-swatch", style: { backgroundColor: state.choice || "transparent" } }),
              h(
                "span",
                {},
                state.error === "load" ? "无法加载图片" : state.error ? "无法取样" : state.choice || "点按图片取色",
              ),
            )
          : null,
      );
    },
    mount(root, read, set) {
      const { signal, dispose } = listen();
      const field = root.querySelector<HTMLElement>(".tg-loupe-field")!;
      const output = root.querySelector<HTMLElement>(".tg-picked span");
      let canvas: CanvasRenderingContext2D | null | undefined;
      let current = read().p.src;
      let active = false,
        keyboard = false,
        nx = 0.5,
        ny = 0.5;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let hex = "";
      function sample(x: number, y: number, w: number, h: number) {
        const img = field.querySelector<HTMLImageElement>(".tg-loupe-source img");
        if (!img?.naturalWidth || !img.naturalHeight) return "";
        canvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        if (!canvas) return "";
        const [sx, sy] = coverPixel(w, h, img.naturalWidth, img.naturalHeight, x, y);
        try {
          canvas.clearRect(0, 0, 1, 1);
          canvas.drawImage(img, sx, sy, 1, 1, 0, 0, 1, 1);
          const color = canvas.getImageData(0, 0, 1, 1).data;
          return (
            "#" +
            Array.from(color.slice(0, 3), (v) => v.toString(16).padStart(2, "0"))
              .join("")
              .toUpperCase()
          );
        } catch {
          canvas = undefined;
          return "";
        }
      }
      function place() {
        if (!active) return;
        const w = field.clientWidth,
          h = field.clientHeight;
        if (!w || !h) return;
        const size = Math.min(w, bounded(read().p.diameter ?? (pick ? 112 : 136), 60, 250));
        const x = w * nx,
          y = h * ny,
          k = bounded(read().p.zoom ?? (pick ? 4 : 2.2), 1, 10);
        const lensX = bounded(x, size / 2, w - size / 2);
        const lensY = Math.max(-size * 0.22, y - size * 0.62);
        const originX = bounded(x * k - size / 2, 0, w * k - size);
        const originY = bounded(y * k - size / 2, 0, h * k - size);
        const style = field.style;
        for (const [name, n] of Object.entries({
          x,
          y,
          lensX,
          lensY,
          w,
          h,
          originX,
          originY,
          sampleX: x * k - originX,
          sampleY: y * k - originY,
        })) {
          style.setProperty("--tg-" + name, n.toFixed(2) + "px");
        }
        style.setProperty("--tg-zoom", String(k));
        if (pick) {
          hex = sample(x, y, w, h);
          style.setProperty("--tg-picked", hex || "transparent");
          if (output) output.textContent = hex || "无法取样";
        }
      }
      function open() {
        active = true;
        place();
        field.setAttribute("aria-pressed", "true");
      }
      function close(commit = false) {
        clearTimeout(timer);
        timer = undefined;
        keyboard = false;
        if (!active) return;
        active = false;
        field.setAttribute("aria-pressed", "false");
        const { p, state } = read();
        if (commit && pick && hex) {
          set({ choice: hex, error: null });
          p.onPick?.(hex);
        } else if (commit && pick && !state.error) {
          set({ error: "sample" });
          p.onError?.("sample");
        } else if (output)
          output.textContent =
            state.error === "load" ? "无法加载图片" : state.error ? "无法取样" : state.choice || "点按图片取色";
      }
      function move(point: Drag) {
        const b = field.getBoundingClientRect();
        nx = bounded((point.x - b.left) / b.width, 0, 1);
        ny = bounded((point.y - b.top) / b.height, 0, 1);
        place();
      }
      const binding = drag(field, {
        start(pos) {
          close();
          move(pos);
          if (pick) open();
          else timer = setTimeout(open, 280);
        },
        move,
        end(pos) {
          move(pos);
          close(true);
        },
        cancel: () => close(),
      });
      field.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
      field.addEventListener("blur", () => close(), { signal });
      field.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "Escape") {
            close();
            return;
          }
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (e.repeat) return;
            if (active) close(true);
            else {
              keyboard = true;
              open();
            }
            return;
          }
          if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          keyboard = true;
          const n = e.shiftKey ? 1 : 12;
          const dx = e.key === "ArrowRight" ? n : e.key === "ArrowLeft" ? -n : 0;
          const dy = e.key === "ArrowDown" ? n : e.key === "ArrowUp" ? -n : 0;
          nx = bounded(nx + dx / Math.max(1, field.clientWidth), 0, 1);
          ny = bounded(ny + dy / Math.max(1, field.clientHeight), 0, 1);
          open();
        },
        { signal },
      );
      field.addEventListener(
        "click",
        (e) => {
          if (e.detail !== 0) return;
          if (keyboard) close(true);
          else {
            keyboard = true;
            open();
          }
        },
        { signal },
      );
      const observer = new ResizeObserver(place);
      observer.observe(field);
      return {
        sync() {
          if (current !== read().p.src) {
            current = read().p.src;
            binding.abort();
            close();
            canvas = undefined;
            set({ choice: "", error: null });
          }
          place();
        },
        dispose() {
          clearTimeout(timer);
          binding.dispose();
          observer.disconnect();
          dispose();
        },
      };
    },
  };
}

export const magnifier: Component<MagnifierOptions, State> = picture(false);
export const colorPicker: Component<ColorPickerOptions, State> = picture(true);
