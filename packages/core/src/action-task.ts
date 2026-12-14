import type { FeedbackState, ActionOptions } from "./contracts";

export function actionView(p: ActionOptions, state: FeedbackState) {
  const busy = state === "pending";
  const text = {
    idle: p.label,
    pending: p.pendingLabel ?? "正在提交",
    success: p.successLabel ?? "已完成",
    cancelled: p.cancelledLabel ?? "已取消，重试",
    error: p.retryLabel ?? "提交失败，重试",
  };
  return {
    text: text[state],
    cancel: busy && p.cancelable ? (p.cancelLabel ?? "取消") : undefined,
    blocked: !!p.disabled || state === "success" || (busy && !p.cancelable),
  };
}
export const actionGlyph = {
  idle: "",
  pending: "M4 12a8 8 0 1 1 8 8",
  success: "M3 12l6 6L21 6",
  error: "M5 9a8 8 0 1 1 0 7M5 3v6h6",
  cancelled: "M5 12h14",
};

type TaskOptions = ActionOptions & {
  onStateChange?: (state: FeedbackState) => void;
  onActionError?: (error: unknown) => void;
};

export function actionTask(read: () => TaskOptions, render: (s: FeedbackState) => void) {
  let state: FeedbackState = "idle",
    active: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  function set(next: FeedbackState) {
    if (disposed) return;
    state = next;
    render(next);
    read().onStateChange?.(state);
  }
  async function activate() {
    const options = read();
    if (disposed || actionView(options, state).blocked) return;
    if (active) {
      const old = active;
      active = undefined;
      set("cancelled");
      old.abort();
      return;
    }
    const run = (active = new AbortController());
    set("pending");
    if (active !== run) return;
    try {
      await options.action(run.signal);
    } catch (error) {
      if (active !== run) return;
      active = undefined;
      set("error");
      if (!disposed) read().onActionError?.(error);
      return;
    }
    if (active !== run) return;
    active = undefined;
    const ms = read().successDuration;
    timer = setTimeout(() => set("idle"), ms != null && Number.isFinite(ms) ? Math.min(60000, Math.max(0, ms)) : 1600);
    set("success");
  }
  function dispose() {
    disposed = true;
    clearTimeout(timer);
    const old = active;
    active = undefined;
    old?.abort();
  }
  return { activate, dispose };
}
