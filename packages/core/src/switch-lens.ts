import type { Lens, LensOptions } from "./lens";
import { createOpticLens, drawsWhole, type Optic } from "./optics";
import { findBackdrop, onBackdropChange } from "./backdrop";

export function switchLens(thumb: HTMLElement, options: LensOptions, optic: Optic): Lens {
  const locate = () => {
    const media = findBackdrop(thumb);
    return media && drawsWhole(media) ? media : null;
  };
  let source = locate();
  let current = createOpticLens(thumb, source, options, optic);
  let active = false;
  const stop = onBackdropChange(() => {
    const next = locate();
    if (next === source) return;
    current.destroy();
    current = createOpticLens(thumb, (source = next), options, optic);
    current.setActive(active);
  });
  return {
    setActive(next) {
      active = next;
      current.setActive(next);
    },
    update: (amount) => current.update(amount),
    refit: () => current.refit(),
    destroy() {
      stop();
      current.destroy();
    },
  };
}
