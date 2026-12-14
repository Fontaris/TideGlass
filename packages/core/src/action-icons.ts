import type { ElementBuilder } from "./component";
import type { QuickIcon } from "./contracts";

const paths = {
  plus: "M5 12h14M12 5v14",
  camera:
    "M8 6l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  photo: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 16l5-5 4 4 4-6 5 7M9 7h.01",
  pencil: "M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4M4 16l4 4",
  send: "M3 10 21 3l-6 18-4-8-8-3ZM11 13 21 3",
  link: "M9 14a5 5 0 0 1 0-7l3-3a5 5 0 0 1 7 7l-1 1M15 10a5 5 0 0 1 0 7l-3 3a5 5 0 0 1-7-7l1-1",
  copy: "M9 8h10q2 0 2 2v9q0 2-2 2H9q-2 0-2-2v-9q0-2 2-2ZM16 5q0-2-2-2H5q-2 0-2 2v10q0 2 1 2",
  share: "M12 15V2m-4 4 4-4 4 4M7 9H5q-2 0-2 2v8q0 2 2 2h14q2 0 2-2v-8q0-2-2-2h-2",
  save: "M6 4q0-1 2-1h8q2 0 2 2v16l-6-4-6 4Z",
  music: "M9 17V5l11-2v12M9 9l11-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  star: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z",
  bell: "M5 18H3l2-3V9a7 7 0 0 1 14 0v6l2 3ZM10 21q2 2 4 0",
  folder: "M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2ZM3 10h18",
  mail: "M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM3 7l9 6 9-6",
  heart: "M12 21 4 13C-2 5 7 0 12 7c5-7 14-2 8 6Z",
  trash: "M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  person: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21c0-10 16-10 16 0Z",
  settings: "M4 7h8m4 0h4M4 17h4m4 0h8M12 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  close: "m6 6 12 12M6 18 18 6",
  check: "m4 12 5 5 11-11",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  back: "m14 5-7 7 7 7",
  minus: "M5 12h14",
  microphone: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4",
  bulb: "M6 3h12v5l-3 4v9H9v-9L6 8ZM6 7h12M12 14v2",
  lock: "M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM8 10V7a4 4 0 1 1 8 0v3",
  pause: "M8 5v14m8-14v14",
  play: "M6 4v16l13-8Z",
  expand: "M5 10V5h5M14 5h5v5M19 14v5h-5M10 19H5v-5",
  grip: "M7 8h10M7 12h10M7 16h10",
} satisfies Record<QuickIcon | string, string>;
export function glyph<T>(h: ElementBuilder<T>, name: keyof typeof paths): T {
  return h(
    "svg",
    {
      class: "tg-mark",
      "aria-hidden": "true",
      viewBox: "0 0 24 24",
      width: 24,
      height: 24,
      fill: "none",
      stroke: "currentColor",
    },
    h("path", { d: paths[name] ?? paths.plus }),
  );
}
