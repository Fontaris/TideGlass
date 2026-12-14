export type CopyState = "idle" | "pending" | "success" | "manual";
interface CopyOptions {
  text: string;
  disabled?: boolean;
  write?: (text: string) => Promise<void>;
}
export const copyLabels = { idle: "复制", pending: "复制中", success: "已复制", manual: "重新复制" };
export function copyController(read: () => CopyOptions, notify: (state: CopyState) => void) {
  let serial = 0,
    pending = false,
    timer: ReturnType<typeof setTimeout> | undefined;
  function cancel() {
    serial++;
    pending = false;
    clearTimeout(timer);
  }
  async function copy() {
    const { text, disabled, write } = read();
    if (pending || disabled || !text) return;
    cancel();
    const run = serial;
    pending = true;
    notify("pending");
    try {
      if (write) await write(text);
      else await navigator.clipboard.writeText(text);
    } catch {
      if (run !== serial) return;
      pending = false;
      notify("manual");
      return;
    }
    if (run !== serial) return;
    pending = false;
    notify("success");
    timer = setTimeout(() => {
      if (run === serial) notify("idle");
    }, 1800);
  }
  return { copy, cancel };
}
