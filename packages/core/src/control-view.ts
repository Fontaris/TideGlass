import { controlParts, type Panel } from "./control-parts";
import {
  focusModes,
  names,
  pageOrder,
  percent,
  rooms,
  controls,
  footprint,
  overflows,
  type CenterItem,
  type Detail,
} from "./control-model";
import { controlWidgets } from "./control-widgets";

export type { CenterParts } from "./control-parts";

export function centerView<N>(panel: Panel<N>): N {
  const { parts, edition, settings: s, state, send, action } = panel;
  const { element: h, surface } = parts;
  const ui = controlParts(panel);
  const { node, div, text, icon, button, patch, active, flip, go, open, close, run, on, drawing } = ui;
  const { network, player, fader, widget } = controlWidgets(panel, ui);
  const { page, editing } = state;
  const detail = state.detail ?? state.departing;
  const obscured = state.detail ? true : undefined;
  const layout = state.favorites[edition];

  function shortcut(item: CenterItem): N {
    const enlarged = layout.enlarged.includes(item);
    const { wide, tall } = footprint(item, enlarged);
    const cmd = (type: "remove" | "select" | "resize") => send({ type, item, edition });
    const attrs = {
      key: item,
      class: "tg-cc-slot",
      "data-item": item,
      "data-wide": wide ? "" : undefined,
      "data-tall": tall ? "" : undefined,
      "data-enlarged": enlarged ? "" : undefined,
    };
    const content = h("div", { class: "tg-cc-widget", inert: editing ? true : undefined }, widget(item, enlarged));
    if (!editing) return h("div", attrs, content);
    return h(
      "div",
      attrs,
      content,
      button("移动" + names[item], () => cmd("select"), null, {
        "data-move": "",
        "aria-pressed": String(state.selected === item),
      }),
      button("移除" + names[item], () => cmd("remove"), icon("minus"), { class: "tg-cc-remove" }),
      button((enlarged ? "缩小" : "放大") + names[item], () => cmd("resize"), icon("resize"), {
        class: "tg-cc-resize",
        "data-resize": "",
      }),
    );
  }
  function favorites(): N {
    if (!layout.items.length)
      return div(
        "tg-cc-empty",
        button("选择控制", () => open("add"), div("tg-cc-pair", icon("plus"), text("添加控制"))),
      );
    return div("tg-cc-grid", ...layout.items.map(shortcut));
  }

  function home(): N {
    const all = rooms.every((key) => active(key));
    return div(
      "tg-cc-rooms",
      drawing(
        "tg-cc-house",
        icon("home"),
        text("我的家"),
        node("small", "", rooms.filter((key) => active(key)).length + " 台设备已开启"),
        button(
          all ? "全部关闭" : "全部开启",
          () => patch({ living: !all, desk: !all, bedroom: !all, fan: !all }),
          all ? "全部关闭" : "全部开启",
        ),
      ),
      ...rooms.map((key) =>
        surface(
          { class: "tg-cc-glass tg-cc-room", key },
          button(
            names[key],
            () => flip(key),
            div(
              "tg-cc-device",
              icon(key === "fan" ? "fan" : "lamp"),
              text(names[key]),
              node("small", "", active(key) ? "已开启" : "已关闭"),
            ),
            { ...on(key) },
          ),
        ),
      ),
    );
  }
  function details(key: Detail): N {
    const row = (label: string, fn: () => void, checked?: boolean) =>
      button(label, fn, div("tg-cc-row", text(label), checked ? icon("check") : null), {
        key: label,
        "aria-pressed": checked === undefined ? undefined : String(checked),
      });
    if (key === "add") {
      const missing = controls.filter((item) => !layout.items.includes(item));
      return div(
        "tg-cc-library",
        ...missing.map((item) =>
          button(
            "添加" + names[item],
            () => send({ type: "add", edition, item }),
            div("tg-cc-row", icon(item), text(names[item]), icon("plus")),
            { key: item },
          ),
        ),
        missing.length ? null : text("已添加全部控制"),
      );
    }
    if (key === "focus")
      return div(
        "tg-cc-options",
        ...focusModes.map((mode) => {
          const chosen = s.focus && (s.focusMode ?? focusModes[0]) === mode;
          return row(
            mode,
            () => {
              patch({ focus: !chosen, focusMode: mode });
              close();
            },
            chosen,
          );
        }),
      );
    if (key === "camera")
      return div(
        "tg-cc-options",
        ...(["selfie", "video", "portrait", "camera"] as const).map((k) =>
          row(k === "camera" ? "拍照" : names[k], () => run(k)),
        ),
      );
    if (key === "output" || key === "mirror") {
      const field = key === "output" ? "speaker" : "mirror";
      return div(
        "tg-cc-options",
        ...([false, true] as const).map((v) =>
          row(
            key === "output" ? (v ? "客厅音箱" : "本机") : v ? "客厅电视" : "停止镜像",
            () => {
              patch({ [field]: v });
              close();
            },
            active(field) === v,
          ),
        ),
      );
    }
    if (key === "power" || key === "off")
      return div(
        "tg-cc-shutdown",
        icon("power"),
        text(key === "off" ? "预览已关闭" : "仅影响本次预览"),
        button(
          key === "off" ? "重新开启" : "关闭预览",
          () => {
            if (key === "off") close();
            else {
              action?.("power");
              open("off");
            }
          },
          key === "off" ? "重新开启" : "关闭预览",
        ),
      );
    const choices =
      key === "brightness" ? (["darkMode", "nightShift", "trueTone"] as const) : (["hearing", "silent"] as const);
    return div(
      "tg-cc-adjust",
      node("output", "", percent(s[key]) + "%"),
      fader(key, true),
      div("tg-cc-chips", ...choices.map((k) => button(names[k], () => flip(k), names[k], { key: k, ...on(k) }))),
    );
  }

  const top = h(
    "div",
    { class: "tg-cc-header", inert: obscured },
    button(editing ? "完成编辑" : "编辑控制中心", () => send({ type: "edit" }), icon(editing ? "check" : "plus"), {
      class: "tg-cc-edit",
    }),
    editing
      ? div(
          "tg-cc-edits",
          button("添加控制", () => open("add"), div("tg-cc-pair", icon("plus"), text("添加控制"))),
          button("恢复排列", () => send({ type: "reset", edition }), "恢复排列"),
        )
      : div(
          "tg-cc-status",
          active("airplane") ? icon("airplane") : icon("bars"),
          active("wifi") ? icon("wifi") : null,
          node("span", "tg-cc-battery", "81"),
        ),
    button("电源", () => open("power"), icon("power"), { class: "tg-cc-power", "data-hold": "power" }),
  );
  const nav = h(
    "nav",
    { "aria-label": "控制分组", class: "tg-cc-pages", inert: obscured },
    ...pageOrder.map((id) =>
      button(names[id], () => go(id), icon(id), {
        key: id,
        "data-page-link": id,
        "aria-current": page === id ? "true" : undefined,
      }),
    ),
  );
  const body =
    page === "favorites"
      ? favorites()
      : page === "media"
        ? player(true)
        : page === "connections"
          ? network(true)
          : home();
  const card = detail
    ? h(
        "section",
        {
          class: "tg-cc-detail",
          key: "detail-" + detail,
          ...(state.detail ? { role: "dialog", "aria-label": names[detail] } : { inert: true, "aria-hidden": "true" }),
        },
        drawing(
          "tg-cc-popover",
          div("tg-cc-heading", node("strong", "", names[detail]), button("返回控制中心", close, icon("close"))),
          details(detail),
        ),
      )
    : null;
  return div(
    "tg-cc-frame",
    top,
    h(
      "div",
      {
        key: page,
        class: "tg-cc-page",
        inert: obscured,
        "data-overflow": page === "favorites" && overflows(layout) ? "" : undefined,
        role: "group",
        "aria-label": names[page],
      },
      body,
    ),
    editing ? null : nav,
    card,
    h("div", { role: "status", class: "tg-cc-message" }, state.announcement ?? null),
  );
}
