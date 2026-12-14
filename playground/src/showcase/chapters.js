import { listening, conversation, trail } from "./journey";

const shapes = [
  { value: "0", label: "分离" },
  { value: "58", label: "相接" },
  { value: "100", label: "融合" },
];
function water({ el, wrap, lib, refresh }) {
  let level = 100;
  function change(next) {
    level = Number(next);
    refresh();
  }
  return () =>
    wrap(
      "water",
      el(
        lib.Ripple,
        { label: "轻触水面，分合液滴", onClick: () => change(level > 50 ? 0 : 100) },
        el(lib.GlassText, { text: "TideGlass" }),
      ),
      el(lib.LiquidMerge, { value: level, onValueChange: change }),
      el(lib.SegmentedControl, {
        size: "lg",
        "aria-label": "液滴状态",
        items: shapes,
        value: level < 30 ? "0" : level < 80 ? "58" : "100",
        onValueChange: change,
      }),
    );
}

const notes = [
  { id: "light", title: "日出提醒", detail: "山顶第一束光将在 8 分钟后出现", icon: "bell", time: "现在" },
  { id: "day", title: "青屿步道", detail: "湖畔栈道已开放", icon: "photo", time: "刚刚" },
  { id: "mix", title: "清晨电台", detail: "为你准备了新的播放列表", icon: "music", time: "06:10" },
];

function wake({ lib, el, wrap, cls, after, refresh }) {
  let items = notes,
    face = "idle";
  function scan() {
    if (face === "scanning") return;
    face = "scanning";
    refresh();
    after(1230, () => {
      face = "success";
      refresh();
    });
  }
  function remove(id) {
    items = items.filter((item) => item.id !== id);
    refresh();
    if (!items.length) after(540, scan);
  }
  return () =>
    wrap(
      "morning",
      wrap("today", "6 月 16 日　星期二"),
      el(lib.GlassText, { text: "06:18", face: "clock" }),
      wrap(
        "morning-panel",
        face === "idle"
          ? el(lib.NotificationCenter, {
              items,
              onDismiss: remove,
              onSelect: remove,
              onClear: () => {
                items = [];
                refresh();
                after(540, scan);
              },
            })
          : el(
              "button",
              { ...cls("recognise"), type: "button", onClick: scan, "aria-label": "重播面容验证动效" },
              el(lib.FaceFeedback, { state: face }),
              el("span", {}, face === "success" ? "已解锁" : "正在验证"),
            ),
      ),
    );
}

function controls({ el, lib, wrap, refresh, glyph, cls }) {
  let light = 64,
    quiet = false,
    active = true;
  const change = (next) => {
    light = next;
    refresh();
  };
  return () =>
    wrap(
      "settings",
      wrap(
        "light",
        el(lib.Brightness, { value: light, onValueChange: change }),
        wrap("light-text", el(lib.RollingNumber, { value: light, duration: 130 }), "%"),
      ),
      wrap(
        "adjust",
        el(
          lib.Popover,
          { label: quiet ? "静音模式" : "声音与提醒", title: "声音与提醒" },
          wrap(
            "setting-line",
            "静音模式",
            el(lib.Switch, {
              "aria-label": "静音模式",
              checked: quiet,
              onCheckedChange: (v) => {
                quiet = v;
                refresh();
              },
            }),
          ),
          wrap(
            "setting-line",
            "通知提醒",
            el(lib.Switch, {
              "aria-label": "通知提醒",
              checked: active,
              onCheckedChange: (v) => {
                active = v;
                refresh();
              },
            }),
          ),
        ),
        el(
          lib.Glass,
          { ...cls("setting-card"), variant: "clear" },
          glyph(
            "sun",
            "M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
          ),
          el("strong", {}, "屏幕亮度"),
          el(lib.Slider, { "aria-label": "屏幕亮度", value: light, onValueChange: change }),
        ),
      ),
    );
}

export const chapters = [
  {
    id: "water",
    label: "水滴",
    path: "M12 2C10 6 4.7 10 4.7 15a7.3 7.3 0 0 0 14.6 0C19.3 10 14 6 12 2Zm-3.6 13a4 4 0 0 0 3.6 3.5",
    create: water,
  },
  {
    id: "wake",
    label: "晨间",
    path: "M1.5 16.5h21M5 21h14m-13-5a6 6 0 1 1 12 0M12 2v4M3 6l2.5 2.5M21 6l-2.5 2.5M1 12l1 .4M23 12l-1 .4",
    create: wake,
  },
  {
    id: "controls",
    label: "调节",
    path: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0ZM18.2 17a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0Z",
    create: controls,
  },
  {
    id: "sound",
    label: "音乐",
    path: "M9 17V5l11-2v12M9 9l11-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    create: listening,
  },
  { id: "chat", label: "消息", create: conversation },
  { id: "trip", label: "行程", path: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15", create: trail },
];
