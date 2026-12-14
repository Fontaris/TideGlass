import { createSpring } from "@tideglass/motion/spring";
import { listen } from "./component";

function followRail(root: HTMLElement, read: () => number[], paint: (positions: number[]) => void, ranged: boolean) {
  const { signal, dispose } = listen();
  const stops = read();
  const positions = [...stops];
  let contact: number | undefined;
  let direct = false;
  let origin = 0;
  const springs = stops.map((v, i) =>
    createSpring(v, 360, 27, (n) => {
      positions[i] = Math.max(0, Math.min(1, n));
      paint(positions);
    }),
  );
  const sync = () => {
    const next = read();
    next.forEach((v, i) => {
      if (stops[i] === v) return;
      stops[i] = v;
      springs[i]!.set(v, direct);
    });
  };
  root.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.isPrimary === false || contact !== undefined) return;
      contact = e.pointerId;
      origin = e.clientX;
    },
    { signal, capture: true },
  );
  root.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId === contact && !direct && Math.abs(e.clientX - origin) > 2) {
        direct = true;
        springs.forEach((s, i) => s.set(stops[i]!, true));
      }
    },
    { signal, capture: true },
  );
  const release = (e?: PointerEvent) => {
    if (e && contact !== e.pointerId) return;
    contact = undefined;
    direct = false;
  };
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    window.addEventListener(name, release, { signal });
  window.addEventListener("blur", () => release(), { signal });
  const values = new MutationObserver(sync);
  values.observe(root, { attributeFilter: ranged ? ["data-position"] : ["style"], subtree: ranged });
  paint(positions);
  return () => {
    dispose();
    values.disconnect();
    springs.forEach((s) => s.stop());
  };
}

export function sliderTravel(root: HTMLElement, update: () => void) {
  return followRail(
    root,
    () => [Number(root.style.getPropertyValue("--lg-progress")) || 0],
    (positions) => {
      root.style.setProperty("--tg-travel", String(positions[0]));
      update();
    },
    false,
  );
}

export function rangeTravel(root: HTMLElement, thumbs: NodeListOf<HTMLElement>) {
  return followRail(
    root,
    () => Array.from(thumbs, (t) => (Number(t.dataset.position) || 0) / 100),
    ([lo = 0, hi = 1]) => {
      const a = Math.min(lo, hi),
        b = Math.max(lo, hi);
      root.style.setProperty("--tg-lo", a * 100 + "%");
      root.style.setProperty("--tg-hi", b * 100 + "%");
      root.style.setProperty("--tg-span", (b - a) * 100 + "%");
    },
    true,
  );
}
