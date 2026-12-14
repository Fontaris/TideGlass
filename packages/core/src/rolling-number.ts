import type { RollingNumberOptions } from "./contracts";
interface Character {
  text: string;
  key: string;
  digit: boolean;
}
let lastFormatter: Intl.NumberFormat | undefined;
let options = "";
function format(locale: string, decimals: number, grouping: boolean) {
  const key = [locale, decimals, grouping].join(";");
  if (lastFormatter && key === options) return lastFormatter;
  const settings: Intl.NumberFormatOptions = {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: grouping,
  };
  try {
    lastFormatter = new Intl.NumberFormat(locale, settings);
  } catch {
    lastFormatter = new Intl.NumberFormat("zh-CN", settings);
  }
  options = key;
  return lastFormatter;
}

export function numberView({
  value,
  locale = "zh-CN",
  decimals = 0,
  grouping = true,
  duration = 395,
}: RollingNumberOptions) {
  const places = Number.isFinite(decimals) ? Math.max(0, Math.min(12, Math.trunc(decimals))) : 0;
  const fmt = format(locale, places, grouping);
  const parts = Number.isFinite(value) ? fmt.formatToParts(value) : [{ type: "literal", value: "—" }];
  const chars: Character[] = [];
  let index = 0,
    remaining = parts.reduce((n, p) => (p.type === "integer" ? n + Array.from(p.value).length : n), 0);
  for (const part of parts) {
    if (part.type === "integer" || part.type === "fraction") {
      let decimal = 0;
      for (const text of Array.from(part.value)) {
        chars.push({ text, key: part.type === "integer" ? "i" + --remaining : "f" + decimal++, digit: true });
      }
    } else chars.push({ text: part.value, key: "s" + index++, digit: false });
  }
  const ms = Number.isFinite(duration) ? Math.min(2000, Math.max(0, duration)) : 395;
  return { chars, text: chars.map((c) => c.text).join(""), value, duration: ms };
}
type View = ReturnType<typeof numberView>;
export function rollNumber(host: HTMLElement, from: View, to: View) {
  if (!to.duration || !Number.isFinite(from.value) || !Number.isFinite(to.value) || from.value === to.value) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches || document.hidden || typeof host.animate !== "function") return;
  const old = new Map(from.chars.map((c) => [c.key, c.text]));
  const animations = new Map<Animation, HTMLElement>();
  const direction = to.value > from.value ? 1 : -1;
  const cleanup = () => {
    reduced.removeEventListener?.("change", stop);
    document.removeEventListener("visibilitychange", stop);
  };
  function settle(a: Animation) {
    const reel = animations.get(a);
    if (!reel) return;
    animations.delete(a);
    delete reel.dataset.from;
    reel.style.removeProperty("--tg-from");
    if (!animations.size) cleanup();
  }
  function stop() {
    for (const a of animations.keys()) {
      settle(a);
      a.cancel();
    }
  }
  for (const reel of host.querySelectorAll<HTMLElement>(".tg-reel")) {
    const before = old.get(reel.dataset.place!);
    if (!before || before === reel.textContent) continue;
    reel.dataset.from = before;
    reel.style.setProperty("--tg-from", -direction * 100 + "%");
    const a = reel.animate([{ transform: "translateY(" + direction * 100 + "%)" }, { transform: "translateY(0%)" }], {
      duration: to.duration,
      easing: "cubic-bezier(.26,.91,.29,1.12)",
    });
    animations.set(a, reel);
    a.onfinish = a.oncancel = () => settle(a);
  }
  if (!animations.size) return;
  reduced.addEventListener?.("change", stop);
  document.addEventListener("visibilitychange", stop);
  return stop;
}
