const sections = [
  { label: "概览", value: "summary" },
  { label: "手记", value: "notes" },
  { label: "轨迹", value: "trail" },
];
const places = ["白沙湾", "望潮台", "青屿灯塔", "观星坡", "杉林小径", "西岸码头", "石桥", "山湖营地"];
const menuSetup = {
  react:
    'const [saved,setSaved]=useState(false);\nconst items = [{label:saved?"移出收藏":"收藏",onSelect:()=>setSaved(!saved)}];',
  vue: 'const saved=ref(false);\nconst items = [{label:"切换收藏",onSelect:()=>{saved.value=!saved.value}}];',
};
export const actions = [
  {
    id: "Tabs",
    title: "标签面板",
    icon: "M3 5h18v14H3zM3 10h18m-12-5v5m6-5v5",
    hint: "在手记中输入文字，切换标签后再回来。方向键移动，Home 和 End 跳转",
    note: "items 包含 value、label 和可选 disabled。默认首次激活时挂载并保留面板。将 activation 设为 manual 可用方向键移动焦点、回车确认。",
    initial: { tab: "summary", manual: false },
    setup: "const items=" + JSON.stringify(sections) + ";",
    binding: ["tab", '"summary"'],
    react:
      '<Tabs items={items} value={tab} onValueChange={setTab}>\n  {value => value==="notes" ? <textarea aria-label="手记"/> : <p>{value==="trail"?"海岸步道":"山湖一日"}</p>}\n</Tabs>',
    vue: '<Tabs :items="items" v-model:value="tab" v-slot="{value}">\n  <textarea v-if="value===\'notes\'" aria-label="手记"/>\n  <p v-else>{{value===\'trail\'?"海岸步道":"山湖一日"}}</p>\n</Tabs>',
    render({ C, ui, el, set, wrap, btn, lib, cls, glyph }) {
      function panel(slot) {
        const value = typeof slot === "string" ? slot : slot.value;
        if (value === "notes")
          return el(lib.TextArea, {
            label: "旅行手记",
            placeholder: "写下沿途见闻…",
            rows: 3,
            maxRows: 4,
            maxLength: 120,
          });
        const summary = value === "summary";
        return el(
          lib.Glass,
          cls("tg-plaque journey-card"),
          glyph(summary ? "compass" : "map"),
          el("strong", {}, summary ? "山湖一日" : "沿岸步道"),
          el("span", {}, summary ? "8 处停靠点 · 约 2 小时" : "白沙湾  →  青屿灯塔  →  山湖营地"),
        );
      }
      return wrap(
        "stack wide",
        el(
          C,
          {
            items: sections,
            label: "行程",
            value: ui.tab,
            activation: ui.manual ? "manual" : "auto",
            onValueChange: (tab) => set({ tab }),
          },
          panel,
        ),
        btn(ui.manual ? "改为自动激活" : "改为回车激活", () => set({ manual: !ui.manual })),
      );
    },
  },
  {
    id: "Tooltip",
    title: "文字提示",
    icon: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-4l-3 4-3-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM12 8h.01M12 11v3",
    hint: "悬停或用 Tab 聚焦按钮，按 Esc 关闭提示",
    note: "用 Tooltip 包住一个控件。text 作为描述关联到原控件，delay 单位为毫秒，键盘聚焦时立即显示。可交互内容请使用 Popover。",
    initial: { saved: false },
    imports: "Tooltip, Button",
    react: '<Tooltip text="将此行程保存到收藏夹"><Button>收藏行程</Button></Tooltip>',
    vue: '<Tooltip text="将此行程保存到收藏夹"><Button>收藏行程</Button></Tooltip>',
    render({ C, ui, lib, el, set, glyph }) {
      return el(
        C,
        { text: ui.saved ? "从收藏夹移除此行程" : "将此行程保存到收藏夹" },
        el(
          lib.Button,
          { icon: glyph("heart"), size: "lg", onClick: () => set({ saved: !ui.saved }) },
          ui.saved ? "已收藏" : "收藏行程",
        ),
      );
    },
  },
  {
    id: "LongPressMenu",
    title: "长按操作菜单",
    icon: "M7 12V5a2 2 0 0 1 4 0v6m0-2h6a3 3 0 0 1 3 3v4l-3 5H9l-6-7q-1-3 2-3l2 1Z",
    hint: "按住按钮滑向菜单，松手选中。也可以点按或用方向键打开",
    note: "items 与 Menu 共用。默认长按 440 毫秒，移动过早则取消。支持分隔线、禁用项、键盘选择、Esc 和焦点返回。",
    initial: { saved: false, pinned: false },
    usesState: true,
    setup: menuSetup,
    react: '<LongPressMenu label="行程操作" items={items}>{saved?"已收藏":"山湖一日"}</LongPressMenu>',
    vue: '<LongPressMenu label="行程操作" :items="items">{{saved?"已收藏":"山湖一日"}}</LongPressMenu>',
    render({ C, el, set, wrap, ui, glyph, hint }) {
      const items = [
        {
          label: ui.saved ? "移出收藏" : "收藏行程",
          icon: glyph("heart"),
          onSelect: () => set({ saved: !ui.saved }),
        },
        {
          label: ui.pinned ? "取消置顶" : "置顶行程",
          icon: glyph("home"),
          onSelect: () => set({ pinned: !ui.pinned }),
        },
        "separator",
        {
          label: "清除标记",
          icon: glyph("reset"),
          disabled: !ui.saved && !ui.pinned,
          onSelect: () => set({ saved: false, pinned: false }),
        },
      ];
      return wrap(
        "stack wide",
        el(C, { label: "行程操作", items }, "山湖一日"),
        hint([ui.saved && "已收藏", ui.pinned && "已置顶"].filter(Boolean).join(" · ") || "尚未标记"),
      );
    },
  },
  {
    id: "PressSurface",
    title: "弹性按压",
    icon: "M5 9a7 7 0 0 1 14 0m-9 9a4 4 0 0 1-4-4V9a6 6 0 0 1 12 0v6M10 13V9a2 2 0 1 1 4 0v6a6 6 0 0 1-4 6",
    hint: "按住后向不同方向轻拖，松开观察回弹",
    note: "用原生按钮承载自定义内容，支持 disabled、click 和键盘。按压力度沿用 --tg-motion，勿嵌套其他可点击控件。",
    initial: { saved: false },
    binding: ["saved", "false"],
    react:
      '<PressSurface aria-pressed={saved} onClick={()=>setSaved(!saved)}>{saved?"已收藏":"收藏行程"}</PressSurface>',
    vue: '<PressSurface :aria-pressed="saved" @click="saved=!saved">{{saved?"已收藏":"收藏行程"}}</PressSurface>',
    render({ C, ui, el, set, glyph, cls }) {
      return el(
        C,
        { ...cls("press-demo"), "aria-pressed": ui.saved, onClick: () => set({ saved: !ui.saved }) },
        glyph("heart"),
        el("span", {}, el("strong", {}, "山湖一日"), el("small", {}, ui.saved ? "已加入收藏" : "收藏行程")),
      );
    },
  },
  {
    id: "EdgeStretch",
    title: "边界拉伸",
    icon: "M4 4h16M4 20h16M12 7v10m-3-7 3-3 3 3m-6 4 3 3 3-3",
    hint: "在顶部向下拖或在底部向上拖，松开后列表回到原位",
    note: "仅在垂直滚动边界施加阻力。maxDistance 设置位移上限，--tg-list-height 控制视口高度。支持触摸、鼠标、滚轮和减少动态效果。",
    initial: {},
    setup: "const stops=" + JSON.stringify(places) + ";",
    react: '<EdgeStretch label="停靠点">{stops.map(name=><p key={name}>{name}</p>)}</EdgeStretch>',
    vue: '<EdgeStretch label="停靠点"><p v-for="name in stops" :key="name">{{name}}</p></EdgeStretch>',
    render({ C, el, wrap, cls }) {
      return wrap(
        "stack wide",
        el(
          C,
          { label: "沿途停靠点" },
          ...places.map((name, i) =>
            el(
              "div",
              { key: name, ...cls("stop-row") },
              el("small", {}, String(i + 1).padStart(2, "0")),
              name,
              el("small", {}, (i * 700) / 1000 + " km"),
            ),
          ),
        ),
      );
    },
  },
];
