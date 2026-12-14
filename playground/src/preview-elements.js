import { createElement as R } from "react";
import { h } from "vue";
import * as react from "@tideglass/react";
import * as vue from "@tideglass/vue";
import { paths } from "./icons.js";

export function previewElements(kit) {
  const v = kit === "vue",
    lib = v ? vue : react;
  const el = (type, props, ...children) =>
    v
      ? h(
          type,
          props,
          typeof type === "string"
            ? children
            : children.length
              ? { default: typeof children[0] === "function" ? children[0] : () => children }
              : undefined,
        )
      : R(type, props, ...children);
  const cls = (c) => (v ? { class: c } : { className: c });
  const wrap = (c, ...children) => el("div", cls(c), ...children);
  const hint = (t) => el("span", cls("hint"), t);
  const glyph = (name, path = paths[name]) =>
    el(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: 22,
        height: 22,
        fill: "none",
        stroke: "currentColor",
        "aria-hidden": "true",
        ...(v
          ? { "stroke-width": 1.9, "stroke-linecap": "round", "stroke-linejoin": "round" }
          : { strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" }),
      },
      el("path", { d: path }),
    );
  return { v, lib, el, cls, wrap, hint, glyph };
}
