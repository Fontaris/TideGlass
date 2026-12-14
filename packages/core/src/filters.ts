import type { FilterItem } from "./contracts";

function capacity(limit?: number) {
  return Number.isFinite(limit) ? Math.max(1, Math.floor(limit!)) : Infinity;
}

export function filters(items: readonly FilterItem[], selected: readonly string[], limit?: number) {
  const available = new Set(items.map((item) => item.value));
  const values = [...new Set(selected.filter((key) => available.has(key)))];
  const cap = capacity(limit);
  return items.map((item) => {
    const active = values.includes(item.value);
    const full = !active && cap > 1 && values.length >= cap;
    return {
      item,
      active,
      disabled: item.disabled || full,
      next: () =>
        active ? values.filter((v) => v !== item.value) : cap === 1 ? [item.value] : [...values, item.value],
    };
  });
}

const separator = /[,，、;；\n\r]+/;
const canonical = (s: string) => s.trim().normalize("NFKC").toLowerCase();

export function tokenize(previous: readonly string[], text: string, limit?: number) {
  const values = [...previous];
  const known = new Set(values.map(canonical));
  const overflow: string[] = [];
  let duplicate = false;
  for (const part of text.split(separator)) {
    const value = part.trim();
    if (!value) continue;
    const key = canonical(value);
    if (known.has(key)) {
      duplicate = true;
      continue;
    }
    known.add(key);
    if (values.length >= capacity(limit)) overflow.push(value);
    else values.push(value);
  }
  return { values, overflow: overflow.join("，"), duplicate };
}

type Edit = {
  values: readonly string[];
  limit?: number;
  disabled?: boolean;
  update: (values: string[]) => void;
  announce: (msg: string) => void;
};

export function attachTokens(host: HTMLElement, read: () => Edit) {
  const input = host.querySelector<HTMLInputElement>("input[type=text]")!;
  const events = new AbortController();
  const { signal } = events;
  const tokens = () => Array.from(host.querySelectorAll<HTMLButtonElement>("[data-token]"));
  let composing = false;
  function commit(text: string) {
    const { values, limit, update, announce } = read();
    const next = tokenize(values, text, limit);
    input.value = next.overflow;
    if (next.values.length > values.length) update(next.values);
    if (next.overflow) announce("最多输入 " + capacity(limit) + " 项，多出的内容已留在输入框");
    else if (next.duplicate) announce("已略过重复标签");
    else announce("已添加 " + (next.values.length - values.length) + " 项");
  }
  function remove(index: number) {
    const { values, update, announce } = read();
    if (index < 0 || index >= values.length) return;
    input.focus({ preventScroll: true });
    update(values.filter((_, i) => i !== index));
    announce("已移除 " + values[index]);
  }
  input.addEventListener(
    "compositionstart",
    () => {
      composing = true;
    },
    { signal },
  );
  input.addEventListener(
    "compositionend",
    () => {
      composing = false;
    },
    { signal },
  );
  input.addEventListener(
    "input",
    (e) => {
      if (read().disabled || composing || (e as InputEvent).isComposing) return;
      if (separator.test(input.value)) commit(input.value);
      else read().announce("");
    },
    { signal },
  );
  input.addEventListener(
    "paste",
    (e) => {
      if (read().disabled || composing) return;
      const text = e.clipboardData?.getData("text/plain");
      if (!text || !separator.test(text)) return;
      e.preventDefault();
      commit(
        input.value.slice(0, input.selectionStart ?? 0) +
          text +
          input.value.slice(input.selectionEnd ?? input.value.length),
      );
    },
    { signal },
  );
  host.addEventListener(
    "click",
    (e) => {
      if (read().disabled) return;
      const button = (e.target as Element).closest<HTMLButtonElement>("[data-token]");
      if (button) remove(tokens().indexOf(button));
      else if (e.target !== input) input.focus();
    },
    { signal },
  );
  host.addEventListener(
    "keydown",
    (e) => {
      if (composing || e.isComposing || e.keyCode === 229 || e.altKey || e.ctrlKey || e.metaKey || read().disabled)
        return;
      const previous = getComputedStyle(host).direction === "rtl" ? "ArrowRight" : "ArrowLeft";
      if (e.target === input) {
        if (e.key === "Enter" || separator.test(e.key)) {
          if (e.key === "Enter" && !input.value.trim()) return;
          e.preventDefault();
          commit(input.value);
        } else if (
          (e.key === "Backspace" && !input.value) ||
          (e.key === previous && !e.shiftKey && input.selectionStart === 0 && input.selectionEnd === 0)
        ) {
          const last = tokens().at(-1);
          if (last) {
            e.preventDefault();
            last.focus();
          }
        }
        return;
      }
      const buttons = tokens();
      const index = buttons.indexOf(e.target as HTMLButtonElement);
      if (index < 0) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove(index);
      } else if (e.key === "Escape" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        const target = e.key === "Escape" ? input : buttons[index + (e.key === previous ? -1 : 1)];
        (target ?? input).focus();
      }
    },
    { signal },
  );
  return () => events.abort();
}
