import { lettering } from "./lettering.js";

export const glass = [
  lettering,
  {
    id: "TabBar",
    title: "底部导航",
    icon: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm3 6h.1m4.9 0h.1m4.9 0h.1",
    hint: "按住导航项左右拖动，松手切换标签",
    note: "按住并拖动选中项，玻璃透镜会折射下方的图标与标签。松开切换，也可用方向键选择。",
    initial: { tab: "home" },
    binding: ["tab", '"home"'],
    setup:
      'const items = [["home","首页","⌂"],["compass","探索","◎"],["heart","收藏","♡"],["chat","消息","◌"],["profile","我的","♙"]].map(([value,label,icon]) => ({value,label,icon}));',
    react: '<TabBar items={items} value={tab} onValueChange={setTab} aria-label="底部导航" />',
    vue: '<TabBar :items="items" v-model:value="tab" aria-label="底部导航" />',
    render({ C, ui, el, glyph, set }) {
      const tabs = [
        ["home", "首页"],
        ["compass", "探索"],
        ["heart", "收藏"],
        ["chat", "消息"],
        ["profile", "我的"],
      ];
      return el(C, {
        "aria-label": "底部导航",
        items: tabs.map(([value, label]) => ({ value, label, icon: glyph(value) })),
        value: ui.tab,
        onValueChange: (tab) => set({ tab }),
      });
    },
  },
  {
    id: "Menu",
    title: "下拉菜单",
    icon: "M4 5h16M4 11h16M4 17h8m4-1 3 3 3-3",
    hint: "点击省略号展开菜单，拖动选择或按 Esc 收起",
    note: "按下省略号展开玻璃菜单。支持图标、分组、禁用项和键盘操作。",
    initial: { command: "" },
    setup: { vue: 'function show() { console.log("查看详情"); }' },
    react:
      '<Menu aria-label="更多操作" items={[{ label: "查看详情", onSelect: () => console.log("查看详情") }, "separator", { label: "发送消息", disabled: true }]} />',
    vue: "<Menu aria-label=\"更多操作\" :items=\"[{ label: '查看详情', onSelect: show }, 'separator', { label: '发送消息', disabled: true }]\" />",
    render({ C, ui, el, cls, wrap, glyph, set }) {
      const action = (label, name, disabled = false) => ({
        label,
        icon: glyph(name),
        disabled,
        onSelect: () => set({ command: label }),
      });
      return wrap(
        "menu-anchor",
        el(C, {
          "aria-label": "更多操作",
          items: [
            action("查看详情", "book"),
            action("添加收藏", "heart"),
            "separator",
            action("列表排序", "sort"),
            action("切换布局", "layout"),
            "separator",
            action("发送消息", "chat", true),
          ],
        }),
        el("span", { ...cls("command"), role: "status" }, ui.command ? "已选择 · " + ui.command : ""),
      );
    },
  },
  {
    id: "Glass",
    title: "玻璃容器",
    icon: "M12 2 2 7l10 5 10-5-10-5ZM2 12l10 5 10-5M2 17l10 5 10-5",
    hint: "按住并移动，观察边缘折射与高光",
    note: "可复用的透明表面。使用同源图片并加上 data-tideglass-backdrop，便于玻璃准确采样。",
    initial: {},
    react: '<Glass variant="clear" interactive style={{ borderRadius: 32, padding: 48 }}>TideGlass</Glass>',
    vue: '<Glass variant="clear" interactive style="border-radius:32px;padding:48px">TideGlass</Glass>',
    render({ C, el, cls, glyph }) {
      return el(
        C,
        { variant: "clear", interactive: true, ...cls("glass-tile") },
        glyph("Glass"),
        el("strong", {}, "TideGlass"),
      );
    },
  },
];
