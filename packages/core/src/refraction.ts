import {
  extent,
  findBackdrop,
  onBackdropChange,
  onMoved,
  reach,
  refractsBackdrop,
  standsWithin,
  visibleBox,
} from "./backdrop";
import { createDrawnLens, drawsLens } from "./drawn";
import { paintRim, rimless } from "./glass-rim";
import { createLens, fitBackdropLens, flat, type Lens, type LensOptions } from "./lens";
import { onThemeChange } from "./material-observer";
import { createOpticLens, drawsWhole } from "./optics";
import { fitSelection } from "./selection-filter";
import { refitting, NONE, type Fitting } from "./refraction-fit";

export { findBackdrop, onBackdropChange, onMoved, refractsBackdrop } from "./backdrop";
export { alongRimMap, rimMap } from "./glass-rim";
export { onThemeChange } from "./material-observer";
export { kindOf, rehearsing, type Rehearsal } from "./rehearsal";

export const GLASS: LensOptions = {
  strength: 2,
  strengthProperty: "--lg-glass-bend",
  dispersion: 0.6,
  dispersionProperty: "--lg-glass-dispersion",
  depth: 0.3,
  maxDepth: 36,
  dome: 0,
  splay: 1,
  relative: true,
  bezel: true,
  paintsLight: true,
};

const followed = new Map<HTMLElement, Set<Lens>>();
let following = 0;

function follow(): void {
  for (const lenses of followed.values()) lenses.values().next().value?.update();
  following = followed.size ? requestAnimationFrame(follow) : 0;
}

function bend(element: HTMLElement, source: HTMLElement): Fitting {
  const whole = drawsWhole(source);
  const filter = (): Lens => {
    const made = createLens(element, source, GLASS);
    let lenses = followed.get(source);
    if (!lenses) followed.set(source, (lenses = new Set()));
    lenses.add(made);
    following ||= requestAnimationFrame(follow);
    return {
      setActive: made.setActive,
      update: made.update,
      refit: made.refit,
      destroy() {
        const lenses = followed.get(source);
        lenses?.delete(made);
        if (lenses && !lenses.size) followed.delete(source);
        made.destroy();
      },
    };
  };
  const plain = () => (drawsLens() ? createDrawnLens(element, source, GLASS) : filter());
  const group = element.hasAttribute("data-tg-optic-thumb") ? element.closest("[data-tg-optic-group]") : null;
  const layers = group ? [...group.querySelectorAll<HTMLElement>("[data-tg-optic-layer]")] : [];
  const lens = whole
    ? createOpticLens(element, source, GLASS, {
        instead: plain,
        ...(layers.length
          ? {
              layers: () => layers,
              tune: { depth: 0.58, bend: 1.7, dispersion: 0, blur: 0.45, zoom: 1.32, saturate: 1 },
            }
          : {}),
      })
    : plain();
  let started = false;
  if (whole && element.offsetWidth) {
    started = true;
    lens.setActive(true);
  }
  const fitting = refitting(
    element,
    () => {
      paintRim(element);
      if (started) return lens.refit();
      started = true;
      lens.setActive(true);
    },
    ["--lg-rim"],
    () => rimless(element),
    () => paintRim(element, true),
  );
  return {
    refit: fitting.refit,
    stop: () => {
      fitting.stop();
      lens.destroy();
    },
  };
}

const VAST = 80_000;

function glassUnder(element: HTMLElement): HTMLElement | null {
  for (let at = element.parentElement; at; at = at.parentElement) {
    if (at.classList.contains("lg-glass")) return at;
    if (at.hasAttribute("popover") || at.matches("dialog, .lg-menu-card, .lg-combobox-card, .lg-context-menu-card"))
      return null;
  }
  return null;
}

export function attachRefraction(
  element: HTMLElement,
  selection: boolean,
  bendsBackdrop: boolean,
  refit: { current: (() => void) | null },
): () => void {
  if (selection) fitSelection(element, bendsBackdrop && refractsBackdrop());
  else {
    element.toggleAttribute("data-within", !element.hasAttribute("data-tg-lens") && !!glassUnder(element));
    paintRim(element);
  }
  if (selection) {
    const stop = refractSelection(element, bendsBackdrop);
    refit.current = () => fitSelection(element, bendsBackdrop && refractsBackdrop());
    return () => {
      refit.current = null;
      stop();
    };
  }
  let across = 0;
  let down = 0;
  const whole = extent(element) ?? element;
  const over = (source: HTMLElement | null) =>
    source
      ? bend(element, source)
      : refitting(
          element,
          () => {
            paintRim(element);
            if (
              bendsBackdrop &&
              !flat(element) &&
              refractsBackdrop() &&
              whole.offsetWidth * whole.offsetHeight <= VAST
            ) {
              fitBackdropLens(element, GLASS, whole);
              across = whole.offsetWidth;
              down = whole.offsetHeight;
            } else {
              element.style.removeProperty("--lg-filter");
              across = down = 0;
            }
          },
          ["--lg-filter", "--lg-rim"],
          () => rimless(element),
          () => {
            paintRim(element, true);
            if (across && (element.offsetWidth > across + 1 || element.offsetHeight > down + 1)) {
              element.style.removeProperty("--lg-filter");
              across = down = 0;
            }
          },
          true,
          whole !== element,
        );
  const sheet = element.classList.contains("lg-sheet-panel");
  const behind = () => {
    if (flat(element) || element.hasAttribute("data-within") || element.closest("dialog[data-over]")) return null;
    if (bendsBackdrop) return findBackdrop(element);
    if (!sheet || !element.closest("[data-tideglass-material]")) return null;
    const media = findBackdrop(element);
    return media && drawsWhole(media) ? media : null;
  };
  let source: HTMLElement | null = null;
  let left: HTMLElement | null = null;
  let fitting = NONE;
  let bare = false;
  let stopStanding: (() => void) | undefined;
  let stood: number[] = [];
  const still = () => {
    const content = source ?? left!;
    const box = reach(element);
    const from = visibleBox(content);
    const now = [box.x, box.y, box.width, box.height, from.x, from.y, from.width, from.height];
    if (now.every((value, index) => value === stood[index])) return;
    stood = now;
    if (!source && !content.getClientRects().length) return void ((left = null), hold(null));
    if (standsWithin(box, content) !== !!source) find();
  };
  const hold = (next: HTMLElement | null) => {
    if (source) grown.unobserve(source);
    left = next ? null : (source ?? left);
    if (!left?.isConnected || flat(element)) left = null;
    source = next;
    if (source) grown.observe(source);
    stood = [];
    if (!(source ?? left)) stopStanding = void stopStanding?.();
    else stopStanding ??= onMoved(still);
  };
  const find = () => {
    const found = behind();
    if (found === source && !bare) return void (left && !left.isConnected && hold(source));
    bare = false;
    fitting.stop();
    hold(found);
    fitting = over(found);
    paintRim(element);
  };
  const laid = element.getBoundingClientRect();
  let placed = false;
  let looking = 0;
  const grown = new ResizeObserver(() => {
    const box = element.getBoundingClientRect();
    const moved =
      !placed &&
      !source &&
      (box.left !== laid.left || box.top !== laid.top || box.width !== laid.width || box.height !== laid.height);
    if (moved) placed = true;
    if (source && !standsWithin(reach(element, box), source)) {
      fitting.stop();
      fitting = NONE;
      hold(null);
      bare = true;
      paintRim(element);
    }
    if (moved || bare) {
      cancelAnimationFrame(looking);
      looking = requestAnimationFrame(find);
    }
  });
  hold(behind());
  fitting = over(source);
  refit.current = () => fitting.refit();
  grown.observe(element);
  let material = element.closest("[data-tideglass-material]");
  const stopWatching = onThemeChange(() => {
    paintRim(element, false, true);
    const next = element.closest("[data-tideglass-material]");
    if (sheet && next !== material) find();
    if (next || material) fitting.refit();
    material = next;
  });
  let level = flat(element);
  const stopFinding = onBackdropChange(() => {
    find();
    if (level === flat(element)) return;
    level = !level;
    fitting.refit();
  });
  return () => {
    refit.current = null;
    grown.disconnect();
    cancelAnimationFrame(looking);
    stopWatching();
    stopFinding();
    stopStanding?.();
    fitting.stop();
    element.removeAttribute("data-rim");
  };
}

const SELECTION_PROPERTIES = ["--lg-filter", "--lg-rim", "--lg-rim-bright"];

export function refractSelection(element: HTMLElement, bendsBackdrop: boolean): () => void {
  const properties = bendsBackdrop
    ? SELECTION_PROPERTIES
    : SELECTION_PROPERTIES.filter((name) => name !== "--lg-filter");
  const fit = () => fitSelection(element, bendsBackdrop && refractsBackdrop());
  const fitting = refitting(element, fit, properties, () => element.style.getPropertyValue("--lg-rim") || fit());
  const bar = element.closest<HTMLElement>(".lg-tab-bar,.lg-segmented");
  let source: HTMLElement | null = null;
  let lens: Lens | undefined;
  let level = flat(element);
  const sync = () => {
    if (!bar) return;
    const lifted = bar.hasAttribute("data-lensing");
    const media = !flat(element) && bar.closest("[data-tideglass-material]") ? findBackdrop(bar) : null;
    if (media !== source) {
      lens?.destroy();
      source = media;
      lens =
        media && drawsWhole(media)
          ? createOpticLens(element, media, GLASS, {
              tune: { depth: 0.68, bend: 1.5, blur: 0.45, dispersion: 0.22, zoom: 1.12, saturate: 1.04 },
            })
          : undefined;
    }
    const active = lifted || bar.classList.contains("lg-tab-bar");
    lens?.setActive(active);
    if (active) lens?.refit();
  };
  const lifted = new MutationObserver(sync);
  if (bar) lifted.observe(bar, { attributes: true, attributeFilter: ["data-lensing"] });
  const stopTheme = onThemeChange(sync);
  const stopWatching = onBackdropChange(() => {
    sync();
    if (!bendsBackdrop || level === flat(element)) return;
    level = !level;
    fitting.refit();
  });
  sync();
  return () => {
    lifted.disconnect();
    lens?.destroy();
    stopTheme();
    stopWatching();
    fitting.stop();
  };
}
