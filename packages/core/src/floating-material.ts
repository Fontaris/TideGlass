import { onThemeChange } from "./material-observer";

const properties = [
  "blur",
  "bend",
  "curvature",
  "glint",
  "dispersion",
  "diffusion",
  "opacity",
  "shadow",
  "tint",
  "dye",
  "wash",
  "adaptive",
];

export function floatingMaterial(trigger: HTMLElement | null, layer: HTMLElement) {
  if (!trigger) return () => {};
  const selector = "[data-tideglass-material]";
  let mirrored = false;
  const sync = () => {
    const root = trigger.closest<HTMLElement>(selector);
    const theme = trigger.closest<HTMLElement>("[data-theme]")?.dataset.theme;
    const inherited = layer.parentElement?.closest<HTMLElement>("[data-theme]")?.dataset.theme;
    const target = theme === inherited ? undefined : theme;
    if (target !== layer.dataset.theme) {
      if (target) layer.dataset.theme = target;
      else delete layer.dataset.theme;
    }
    if (!root || root === layer.parentElement?.closest(selector)) {
      if (!mirrored) return;
      mirrored = false;
      delete layer.dataset.tideglassMaterial;
      for (const name of properties) layer.style.removeProperty("--tg-" + name);
      return;
    }
    mirrored = true;
    const name = root.dataset.tideglassMaterial;
    if (name !== layer.dataset.tideglassMaterial) layer.dataset.tideglassMaterial = name;
    const source = getComputedStyle(root);
    for (const key of properties) {
      const property = "--tg-" + key;
      const value = source.getPropertyValue(property).trim();
      if (layer.style.getPropertyValue(property).trim() !== value) layer.style.setProperty(property, value);
    }
  };
  sync();
  return onThemeChange(sync);
}
