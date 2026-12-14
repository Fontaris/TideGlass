import { afterAll, beforeAll, vi } from "vitest";

export const CHROME = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

export const pointer = (type: string, init: Record<string, unknown> = {}) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  for (const [key, value] of Object.entries({
    pointerId: 1,
    isPrimary: true,
    button: 0,
    pointerType: "mouse",
    clientX: 0,
    clientY: 0,
    ...init,
  })) {
    Object.defineProperty(event, key, { value });
  }
  return event;
};

const realComputed = window.getComputedStyle.bind(window);

function cornerFromSheets(element: Element): string {
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSStyleRule)) continue;
      const value = rule.style.getPropertyValue("corner-top-left-shape");
      if (!value) continue;
      try {
        if (element.matches(rule.selectorText)) return value.trim();
      } catch {
        continue;
      }
    }
  }
  return "";
}

export function installComputedStyle(): void {
  vi.spyOn(window, "getComputedStyle").mockImplementation((element: Element) => {
    const style = realComputed(element);
    return new Proxy(style, {
      get(target, prop) {
        if (prop === "getPropertyValue") {
          return (name: string) => {
            if (name === "corner-top-left-shape") {
              const declared = cornerFromSheets(element);
              if (declared) return declared;
            }
            if (name.startsWith("--")) {
              const own = target.getPropertyValue(name);
              if (own) return own;
              let node = (element as HTMLElement).parentElement;
              while (node) {
                const inherited = node.style.getPropertyValue(name);
                if (inherited) return inherited;
                node = node.parentElement;
              }
              return own;
            }
            return target.getPropertyValue(name);
          };
        }
        const value = target[prop as keyof CSSStyleDeclaration];
        return typeof value === "function" ? (value as (...args: never[]) => unknown).bind(target) : value;
      },
    });
  });
}

beforeAll(() => {
  globalThis.requestIdleCallback ??= ((callback: IdleRequestCallback) => {
    callback({ didTimeout: false, timeRemaining: () => 50 });
    return 1;
  }) as typeof globalThis.requestIdleCallback;
  globalThis.cancelIdleCallback ??= (() => {}) as typeof globalThis.cancelIdleCallback;
});

afterAll(() => {
  Reflect.deleteProperty(globalThis, "requestIdleCallback");
  Reflect.deleteProperty(globalThis, "cancelIdleCallback");
});
