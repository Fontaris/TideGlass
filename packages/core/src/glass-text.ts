import { imageLettering } from "./glyph-canvas";
import { glyphField } from "./glyph-field";
import { GLASS, findBackdrop, onBackdropChange, onMoved, onThemeChange } from "./refraction";
import { flat, type Lens } from "./lens";
import { createOpticLens, drawsWhole } from "./optics";

const digits: Record<string, string> = {
  "0": "M38 8Q8 8 8 40V160Q8 192 38 192T68 160V40Q68 8 38 8Z",
  "1": "M8 30L38 8H44V192",
  "2": "M8 38Q8 8 38 8T68 38V48C68 93 8 117 8 177V192H68",
  "3": "M8 36Q8 8 38 8T68 38V65Q68 96 38 96H30H38Q68 96 68 126V162Q68 192 38 192T8 162",
  "4": "M55 192V8H50L8 128V135H69",
  "5": "M66 8H11V94C26 72 68 75 68 111V162Q68 192 38 192T8 162",
  "6": "M65 28C54 -6 8 4 8 42V158C8 203 68 203 68 158V119C68 76 8 76 8 119",
  "7": "M8 8H68V12L18 192",
  "8": "M38 96Q8 96 8 66V38Q8 8 38 8T68 38V66Q68 96 38 96Q8 96 8 126V162Q8 192 38 192T68 162V126Q68 96 38 96Z",
  "9": "M11 172C22 206 68 196 68 158V42C68 -3 8 -3 8 42V81C8 124 68 124 68 81",
};

const advance = (c: string) => (c === ":" ? 37 : 83);
const units = (s: string) => Array.from(s).reduce((width, c) => width + advance(c), 0);
export function clockWidth(text: string, face?: string) {
  return face === "clock" && /^[0-9:]+$/.test(text) ? units(text) / 200 + "em" : undefined;
}
function drawClock(ctx: CanvasRenderingContext2D, text: string) {
  ctx.scale(ctx.canvas.width / units(text), ctx.canvas.height / 200);
  ctx.lineWidth = 11.5;
  ctx.lineJoin = "round";
  for (const c of text) {
    if (c === ":") {
      for (const y of [60, 140]) {
        ctx.beginPath();
        ctx.arc(18.5, y, 7.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    } else {
      ctx.save();
      ctx.translate(3.5, 0);
      ctx.stroke(new Path2D(digits[c]!));
      ctx.restore();
    }
    ctx.translate(advance(c), 0);
  }
}

function rasterize(element: HTMLElement, width: number, height: number) {
  const text = element.textContent;
  if (!text?.trim()) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx?.getImageData) return null;
  if (element.hasAttribute("data-clock") && typeof Path2D !== "undefined") {
    drawClock(ctx, text);
  } else {
    const css = getComputedStyle(element);
    const scale = height / element.offsetHeight;
    ctx.font = [css.fontStyle, css.fontWeight, parseFloat(css.fontSize) * scale + "px", css.fontFamily].join(" ");
    if (css.letterSpacing !== "normal" && "letterSpacing" in ctx)
      ctx.letterSpacing = parseFloat(css.letterSpacing) * scale + "px";
    ctx.textAlign = "center";
    ctx.direction = css.direction === "rtl" ? "rtl" : "ltr";
    const metrics = ctx.measureText(text);
    const base = (height + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
    ctx.fillText(text, width / 2, base, width);
  }
  return glyphField(ctx.getImageData(0, 0, width, height));
}

export function attachGlassText(element: HTMLElement): () => void {
  let source: HTMLElement | null = null;
  let lens: Pick<Lens, "refit" | "destroy"> | undefined;
  const glyph = (w: number, h: number) => rasterize(element, w, h);
  let previous = "";
  function find(rebuild = false) {
    const next = flat(element) ? null : findBackdrop(element);
    if (next === source && !rebuild) {
      lens?.refit();
      return;
    }
    lens?.destroy();
    lens = undefined;
    source = next;
    if (!next) return;
    if (drawsWhole(next)) {
      const gpu = createOpticLens(element, next, GLASS, { glyph });
      gpu.setActive(true);
      lens = gpu;
    } else if (next instanceof HTMLImageElement) {
      lens = imageLettering(element, next, glyph);
    }
  }
  const move = onMoved(() => {
    const rect = element.getBoundingClientRect();
    const scene = source?.getBoundingClientRect();
    const key = [rect.x, rect.y, rect.width, rect.height, scene?.x, scene?.y, scene?.width, scene?.height].join("|");
    if (previous === key) return;
    previous = key;
    find();
  });
  const backdrop = onBackdropChange(() => find());
  const theme = onThemeChange(() => lens?.refit());
  const fonts = () => find(true);
  document.fonts?.addEventListener?.("loadingdone", fonts);
  const changes = new MutationObserver(fonts);
  changes.observe(element, { attributes: true, attributeFilter: ["style", "class", "data-clock"] });
  find();
  return () => {
    move();
    backdrop();
    theme();
    changes.disconnect();
    document.fonts?.removeEventListener?.("loadingdone", fonts);
    lens?.destroy();
  };
}
