export type HoldState = "idle" | "holding" | "armed" | "confirmed";

export function attachConfirmation(
  button: HTMLButtonElement,
  duration: number,
  report: (s: HoldState) => void,
  confirm: () => void,
) {
  const events = new AbortController(),
    { signal } = events;
  const span = Number.isFinite(duration) ? Math.max(300, Math.min(10000, duration)) : 900;
  let phase: HoldState = "idle",
    start = 0,
    frame = 0;
  let timer: number | undefined, owner: string | number | undefined;
  function paint(value: number) {
    button.style.setProperty("--tg-charge", String(value));
  }
  function change(next: HoldState) {
    phase = next;
    report(next);
  }
  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = 0;
    const pointer = owner;
    owner = undefined;
    if (typeof pointer === "number" && button.hasPointerCapture?.(pointer)) button.releasePointerCapture(pointer);
  }
  function reset() {
    stop();
    paint(0);
    if (phase !== "idle") change("idle");
  }
  function finish() {
    if (button.disabled || !button.isConnected || document.hidden) return reset();
    if (phase !== "holding" && phase !== "armed") return;
    stop();
    paint(1);
    change("confirmed");
    timer = window.setTimeout(reset, 1350);
    confirm();
  }
  function progress(now: number) {
    if (phase !== "holding") return;
    paint(Math.min(1, Math.max(0, (now - start) / span)));
    frame = requestAnimationFrame(progress);
  }
  function begin(id: number | string) {
    if (phase !== "idle" || button.disabled) return;
    owner = id;
    start = performance.now();
    change("holding");
    timer = window.setTimeout(finish, span);
    frame = requestAnimationFrame(progress);
  }
  button.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.isPrimary === false) {
        if (phase === "holding") reset();
        return;
      }
      if (phase === "armed") reset();
      begin(e.pointerId);
      if (e.pointerId === owner) button.setPointerCapture?.(e.pointerId);
    },
    { signal },
  );
  button.addEventListener(
    "pointermove",
    (e) => {
      if (owner !== e.pointerId) return;
      const box = button.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) reset();
    },
    { signal },
  );
  for (const type of ["pointerup", "pointercancel", "lostpointercapture", "pointerleave"] as const) {
    button.addEventListener(
      type,
      (e) => {
        if (owner === e.pointerId) reset();
      },
      { signal },
    );
  }
  button.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && phase !== "idle") {
        e.preventDefault();
        e.stopPropagation();
        reset();
      }
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      if (!e.repeat) begin(e.key);
    },
    { signal },
  );
  button.addEventListener(
    "keyup",
    (e) => {
      if (e.key !== owner) return;
      e.preventDefault();
      reset();
    },
    { signal },
  );
  button.addEventListener(
    "click",
    (e) => {
      e.preventDefault();
      if (button.disabled || e.detail !== 0 || phase === "holding" || phase === "confirmed") return;
      if (phase === "armed") finish();
      else change("armed");
    },
    { signal },
  );
  button.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
  function cancel() {
    if (phase !== "confirmed") reset();
  }
  button.addEventListener("blur", cancel, { signal });
  window.addEventListener("blur", cancel, { signal });
  document.addEventListener("visibilitychange", cancel, { signal });
  return () => {
    events.abort();
    stop();
    button.style.removeProperty("--tg-charge");
  };
}
