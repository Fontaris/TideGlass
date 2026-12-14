const PAINTED = /color$|^fill$|^stroke$|shadow$/;
const OURS = '[class^="lg-"], [class*=" lg-"]';

function together(): void {
  for (const animation of document.getAnimations?.() ?? []) {
    const property = (animation as CSSTransition).transitionProperty;
    if (!property || !PAINTED.test(property)) continue;
    const target = (animation.effect as KeyframeEffect | null)?.target;
    if (target?.closest(OURS)) animation.finish();
  }
}

const repaints = new Set<() => void>();
let unwatch: (() => void) | undefined;
let watchMaterials: (() => void) | undefined;

export function onThemeChange(repaint: () => void): () => void {
  repaints.add(repaint);
  if (!unwatch) {
    const roots = new WeakMap<Element, string>();
    const signature = (root: Element) =>
      (root.getAttribute("style") ?? "")
        .split(";")
        .filter((declaration) => /^\s*--tg-/.test(declaration))
        .join(";");
    const run = () => {
      styles.takeRecords();
      themes.takeRecords();
      scan(true);
      together();
      repaints.forEach((each) => each());
    };
    const themes = new MutationObserver(run);
    const styles = new MutationObserver((records) => {
      if (
        records.some(({ target }) => {
          const root = target as Element;
          return root.hasAttribute("data-tideglass-material") && roots.get(root) !== signature(root);
        })
      )
        run();
    });
    function scan(refresh = false) {
      for (const root of document.querySelectorAll("[data-tideglass-material]")) {
        if (!roots.has(root)) styles.observe(root, { attributes: true, attributeFilter: ["style"] });
        else if (!refresh) continue;
        roots.set(root, signature(root));
      }
    }
    let queued = false;
    const schedule = () => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (watchMaterials === schedule) scan();
      });
    };
    scan();
    watchMaterials = schedule;
    themes.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-tideglass-material"],
      subtree: true,
    });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener?.("change", run);
    unwatch = () => {
      themes.disconnect();
      styles.disconnect();
      watchMaterials = undefined;
      scheme.removeEventListener?.("change", run);
    };
  }
  watchMaterials?.();
  return () => {
    repaints.delete(repaint);
    if (repaints.size) return;
    unwatch?.();
    unwatch = undefined;
  };
}
