import { attachControlDetail } from "./control-detail";
import { layoutMotion } from "./layout-motion";
import { pageOrder, percent, type CenterCommand, type Detail, type Edition, type CenterItem } from "./control-model";

type Fader = "brightness" | "volume";
export function attachCenter(
  root: HTMLElement,
  send: (command: CenterCommand) => void,
  adjust: (key: Fader, value: number) => void,
) {
  const grid = layoutMotion(root, ".tg-cc-slot");
  let fader: { field: Fader; box: DOMRect; previous: number } | undefined;
  function setLevel(y: number) {
    if (!fader || !fader.box.height) return;
    const value = percent((100 * (fader.box.bottom - y)) / fader.box.height);
    if (fader.previous === value) return;
    fader.previous = value;
    adjust(fader.field, value);
  }
  let pointer: { id: number; x: number; y: number; slider: boolean; grip?: HTMLElement; resize?: boolean } | undefined;
  let rail = false;
  let timer = 0;
  let suppress = false;
  const edition = () => root.dataset.layout as Edition;
  const detail = () => root.dataset.detail;
  const editing = () => root.hasAttribute("data-editing");
  const stop = () => {
    clearTimeout(timer);
    if (pointer?.grip) {
      const tile = pointer.grip.closest<HTMLElement>(".tg-cc-slot");
      if (tile) {
        if (tile.hasAttribute("data-moving")) grid.capture();
        tile.style.removeProperty("translate");
        tile.removeAttribute("data-moving");
      }
      root.querySelector("[data-target]")?.removeAttribute("data-target");
    }
    if (pointer && root.hasPointerCapture?.(pointer.id)) root.releasePointerCapture(pointer.id);
    pointer = undefined;
    rail = false;
    fader = undefined;
  };
  function deferRange(e: TouchEvent) {
    if (fader && e.cancelable && e.target instanceof HTMLInputElement) e.preventDefault();
  }
  function down(e: PointerEvent) {
    if (e.button !== 0 || e.isPrimary === false || pointer) return;
    suppress = false;
    const target = e.target as HTMLElement;
    if (detail()) return;
    const grip = target.closest<HTMLElement>("[data-move],[data-resize]") ?? undefined;
    if (!grip && editing()) return;
    if (grip) grid.cancel();
    rail = !!target.closest(".tg-cc-pages");
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      slider: target.tagName === "INPUT",
      grip,
      resize: grip?.hasAttribute("data-resize"),
    };
    const hold = target.closest<HTMLElement>("[data-hold]")?.dataset.hold;
    if (!hold || grip) return;
    if ((hold === "brightness" || hold === "volume") && target instanceof HTMLInputElement) {
      e.preventDefault();
      const box = target.getBoundingClientRect();
      target.focus({ preventScroll: true });
      root.setPointerCapture?.(e.pointerId);
      fader = { field: hold, box, previous: target.valueAsNumber };
    }
    timer = window.setTimeout(() => {
      suppress = true;
      stop();
      if (hold === "connections" || hold === "media") send({ type: "page", page: hold });
      else send({ type: "open", detail: hold as Detail });
    }, 420);
  }
  function move(e: PointerEvent) {
    if (!pointer || pointer.id !== e.pointerId) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (!suppress && Math.hypot(dx, dy) < 8) return;
    clearTimeout(timer);
    if (fader) {
      suppress = true;
      setLevel(e.clientY);
      return;
    }
    if (pointer.slider) return;
    if (rail) {
      if (!root.hasPointerCapture?.(e.pointerId)) root.setPointerCapture?.(e.pointerId);
      suppress = true;
      const buttons = [...root.querySelectorAll<HTMLElement>("[data-page-link]")];
      const distances = buttons.map((button) => {
        const box = button.getBoundingClientRect();
        return Math.abs(e.clientY - box.y - box.height / 2);
      });
      const page = pageOrder[distances.indexOf(Math.min(...distances))];
      if (page && page !== root.dataset.page) send({ type: "page", page });
      return;
    }
    if (!pointer.grip && root.querySelector("[data-overflow]")) return;
    const { grip } = pointer;
    if (grip) {
      const tile = grip.closest<HTMLElement>(".tg-cc-slot");
      if (!tile) return;
      if (!root.hasPointerCapture?.(e.pointerId)) root.setPointerCapture?.(e.pointerId);
      suppress = true;
      tile.dataset.moving = "";
      if (pointer.resize) return;
      tile.style.translate = dx + "px " + dy + "px";
      root.querySelector("[data-target]")?.removeAttribute("data-target");
      const under = document
        .elementsFromPoint(e.clientX, e.clientY)
        .find((el) => !tile.contains(el) && root.contains(el) && el.matches(".tg-cc-slot[data-item]"));
      under?.setAttribute("data-target", "");
    } else if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx) * 1.25) {
      suppress = true;
      if (!root.hasPointerCapture?.(e.pointerId)) root.setPointerCapture?.(e.pointerId);
    }
  }
  function up(e: PointerEvent) {
    if (!pointer || pointer.id !== e.pointerId) return;
    if (fader) {
      setLevel(e.clientY);
      return stop();
    }
    if (rail) return stop();
    const { x, y, slider, grip, resize } = pointer;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    const item = grip?.closest<HTMLElement>("[data-item]")?.dataset.item as CenterItem | undefined;
    const other = root.querySelector<HTMLElement>("[data-target]")?.dataset.item as CenterItem | undefined;
    stop();
    if (item && suppress) {
      const drag = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (resize && Math.abs(drag) > 13 && drag > 0 !== grip?.closest("[data-item]")?.hasAttribute("data-enlarged"))
        send({ type: "resize", edition: edition(), item });
      else if (other && item !== other) send({ type: "swap", edition: edition(), item, other });
    } else if (
      !grip &&
      !slider &&
      !root.querySelector("[data-overflow]") &&
      Math.abs(dy) > 38 &&
      Math.abs(dy) > Math.abs(dx) * 1.25
    ) {
      suppress = true;
      send({ type: "advance", delta: dy > 0 ? -1 : 1 });
    }
  }
  function click(e: MouseEvent) {
    if (!suppress || !e.detail) {
      if (editing()) grid.capture();
      return;
    }
    suppress = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function key(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    if (e.key === "Escape" && (detail() || editing())) {
      e.preventDefault();
      e.stopPropagation();
      send({ type: "close" });
      return;
    }
    const hold = target.closest<HTMLElement>("[data-hold]")?.dataset.hold;
    if (hold && ((e.altKey && e.key === "Enter") || (e.shiftKey && e.key === "F10"))) {
      e.preventDefault();
      if (hold === "media" || hold === "connections") send({ type: "page", page: hold });
      else send({ type: "open", detail: hold as Detail });
    }
    if (!target.hasAttribute("data-page-link")) return;
    const index = pageOrder.findIndex((id) => id === root.dataset.page);
    const to =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? pageOrder.length - 1
          : e.key === "ArrowUp"
            ? index - 1
            : e.key === "ArrowDown"
              ? index + 1
              : null;
    if (to === null) return;
    e.preventDefault();
    const page = pageOrder[(to + pageOrder.length) % pageOrder.length]!;
    send({ type: "page", page });
    root.querySelector<HTMLElement>('[data-page-link="' + page + '"]')?.focus({ preventScroll: true });
  }
  function context(e: Event) {
    if ((e.target as Element).closest("[data-hold]")) e.preventDefault();
  }
  const detachDetail = attachControlDetail(root, (detail) => send({ type: "departed", detail }));
  root.addEventListener("pointerdown", down);
  root.addEventListener("touchstart", deferRange, { passive: false });
  root.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", stop);
  window.addEventListener("blur", stop);
  root.addEventListener("contextmenu", context);
  root.addEventListener("click", click, true);
  root.addEventListener("keydown", key);
  return () => {
    stop();
    grid.cancel();
    detachDetail();
    root.removeEventListener("pointerdown", down);
    root.removeEventListener("touchstart", deferRange);
    root.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", stop);
    window.removeEventListener("blur", stop);
    root.removeEventListener("contextmenu", context);
    root.removeEventListener("click", click, true);
    root.removeEventListener("keydown", key);
  };
}
