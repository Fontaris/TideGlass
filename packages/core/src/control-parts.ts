import type { ControlAction, ControlPage, ControlSettings } from "./contracts";
import { controlIcons, filled, type ControlIcon } from "./control-icons";
import {
  checked,
  names,
  toggle,
  type CenterCommand,
  type CenterState,
  type Detail,
  type Edition,
  type Toggle,
} from "./control-model";

type Child<N> = N | string | null;
type Props = Record<string, unknown>;
export interface CenterParts<N> {
  element: (tag: string, props: Props, ...children: Child<N>[]) => N;
  surface: (props: Props, ...children: Child<N>[]) => N;
  pool: (value: number) => N;
  slider: (label: string, value: number, change: (next: number) => void) => N;
  input: (props: Props, change: (value: number) => void) => N;
}
export interface Panel<N> {
  parts: CenterParts<N>;
  edition: Edition;
  settings: ControlSettings;
  state: CenterState;
  send: (cmd: CenterCommand) => void;
  change: (next: ControlSettings) => void;
  action?: (key: ControlAction) => void;
}

export function controlParts<N>({ parts, settings: s, send, change, action }: Panel<N>) {
  const { element: h, surface } = parts;
  const node = (tag: string, cls: string, ...children: Child<N>[]) => h(tag, { class: cls }, ...children);
  const div = (cls: string, ...children: Child<N>[]) => node("div", cls, ...children);
  const text = (title: string) => node("span", "tg-cc-label", title);
  const icon = (name: ControlIcon) =>
    h(
      "svg",
      {
        class: filled(name) ? "tg-cc-icon tg-cc-solid" : "tg-cc-icon",
        viewBox: "0 0 24 24",
        "aria-hidden": "true",
        "data-symbol": name,
      },
      h("path", { d: controlIcons[name] }),
    );
  const button = (label: string, run: () => void, content: Child<N>, props: Props = {}) =>
    h(
      "button",
      {
        type: "button",
        "aria-label": label,
        title: label,
        onClick: run,
        ...props,
      },
      content,
    );
  const patch = (value: Partial<ControlSettings>) => change({ ...s, ...value });
  const active = (key: Toggle) => checked(s, key);
  const flip = (key: Toggle) => patch(toggle(s, key));
  const go = (page: ControlPage) => send({ type: "page", page });
  const open = (detail: Detail) => send({ type: "open", detail });
  const close = () => send({ type: "close" });
  const run = (key: ControlAction) => {
    close();
    action?.(key);
    send({ type: "message", text: names[key] });
  };
  const on = (key: Toggle) => ({ "data-control": key, "aria-pressed": String(active(key)) });
  const drawing = (style: string, ...children: Child<N>[]) => surface({ class: "tg-cc-glass " + style }, ...children);
  return { node, div, text, icon, button, patch, active, flip, go, open, close, run, on, drawing };
}

export type Controls<N> = ReturnType<typeof controlParts<N>>;
