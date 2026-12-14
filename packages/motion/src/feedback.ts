export function percent(n: number): number {
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
}

export const marks = {
  face: "M31 35v7m34-7v7M50 33v15q0 5-6 5m-12 9q16 15 32 0",
  corners: "M13 32v-9q0-10 10-10h9m32 0h9q10 0 10 10v9m0 32v9q0 10-10 10h-9m-32 0h-9q-10 0-10-10v-9",
  check: "M25 49l15 15 31-33",
  cross: "M31 31l34 34m0-34L31 65",
  rays: "M24 3v5m0 32v5M3 24h5m32 0h5M9 9l4 4m22 22 4 4M39 9l-4 4M13 35l-4 4",
} as const;

export const captions = {
  idle: "等待验证",
  scanning: "正在验证",
  success: "验证成功",
  error: "验证失败",
} as const;

export function revealState(visible: boolean, ready: boolean, error: boolean) {
  if (!visible) return "loading";
  return error ? "error" : ready ? "success" : "loading";
}

export function enterOnce(el: Element, margin: string, enter: () => void): () => void {
  let active = true;
  let observer: IntersectionObserver | undefined;
  const stop = () => {
    active = false;
    observer?.disconnect();
  };
  const arrived = () => {
    if (active) {
      stop();
      enter();
    }
  };
  if (typeof IntersectionObserver === "undefined") arrived();
  else {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) arrived();
      },
      { rootMargin: margin },
    );
    observer.observe(el);
  }
  return stop;
}
