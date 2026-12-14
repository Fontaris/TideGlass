const scenes = ["山间的清晨", "穿过云层", "午后的微风", "日落之前", "星光与倒影"];
export const content = [
  {
    id: "PageControl",
    title: "分页指示",
    icon: "M4 12h.1m4.9 0h6m5 0h.1",
    hint: "点按或左右拖动圆点，也可以用方向键切换页面",
    note: "页码从 1 开始。最多显示九个页点，支持 Home 和 End 跳转。",
    initial: { page: 2 },
    binding: ["page", "2"],
    react: "<PageControl count={5} value={page} onValueChange={setPage} />",
    vue: '<PageControl :count="5" v-model:value="page" />',
    render({ C, ui, wrap, el, set }) {
      return wrap(
        "stack wide",
        el("output", {}, scenes[ui.page - 1]),
        el(C, { count: scenes.length, value: ui.page, onValueChange: (page) => set({ page }) }),
      );
    },
  },
  {
    id: "Card",
    title: "内容卡片",
    icon: "M3 4h18v16H3zM3 11h18M7 15h4",
    hint: "点击收藏，检查卡片内的独立操作",
    note: "可传入 cover 和 coverAlt 设置封面。标题、说明、正文和操作区共享同一层玻璃。",
    initial: { saved: false },
    react: '<Card title="山间来信" subtitle="旅行手记 · 8 张照片">沿着湖岸一直走到日落。</Card>',
    vue: '<Card title="山间来信" subtitle="旅行手记 · 8 张照片">沿着湖岸一直走到日落。</Card>',
    render({ C, lib, ui, el, glyph, set }) {
      return el(
        C,
        { title: "山间来信", subtitle: "旅行手记 · 8 张照片" },
        el("p", {}, "日落前最后一班渡船经过湖心，远处雪峰的倒影晃了晃。"),
        el(
          lib.Button,
          { "aria-pressed": ui.saved, onClick: () => set({ saved: !ui.saved }) },
          glyph("heart"),
          ui.saved ? "已收藏" : "收藏",
        ),
      );
    },
  },
  {
    id: "Accordion",
    title: "折叠面板",
    icon: "M4 5h16M4 19h16M8 10l4 4 4-4",
    hint: "点击标题或按空格键展开和收起",
    note: "用 open 控制展开状态，或通过 defaultOpen 设置非受控初值。收起后保留内容状态。",
    initial: { expanded: false },
    react: '<Accordion title="照片信息">12 月 14 日 · 07:30</Accordion>',
    vue: '<Accordion title="照片信息">12 月 14 日 · 07:30</Accordion>',
    render({ C, ui, wrap, el, set }) {
      return wrap(
        "stack wide",
        el(
          C,
          { title: "照片信息", open: ui.expanded, onOpenChange: (expanded) => set({ expanded }) },
          el("div", {}, "12 月 14 日 · 07:30"),
          el("div", {}, "山湖 · 4032 × 3024 · 4.2 MB"),
        ),
      );
    },
  },
  {
    id: "Badge",
    title: "角标",
    icon: "M20 12a8 8 0 1 1-8-8M17 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z",
    hint: "切换未读数量，查看圆点、零值和溢出状态",
    note: "省略 value 显示圆点。默认隐藏零值，超过 max 时显示上限加号。",
    initial: { count: 6 },
    react: '<Badge value={6} label="6 条未读" />',
    vue: '<Badge :value="6" label="6 条未读" />',
    render({ C, lib, ui, wrap, el, glyph, btn, cls, set }) {
      return wrap(
        "stack wide",
        el(
          lib.Glass,
          cls("badge-host"),
          glyph("chat"),
          "消息",
          el(C, {
            key: String(ui.count),
            value: ui.count,
            label: ui.count == null ? "有新消息" : ui.count + " 条未读",
          }),
        ),
        wrap(
          "inline",
          btn("圆点", () => set({ count: undefined })),
          btn("清零", () => set({ count: 0 })),
          btn("新增", () => set({ count: (ui.count ?? 0) + 1 })),
          btn("溢出", () => set({ count: 125 })),
        ),
      );
    },
  },
  {
    id: "Banner",
    title: "常驻提示",
    icon: "M2 6h20v12H2zM6 10v4m4-2h8",
    hint: "关闭提示，或再次模拟离线",
    note: "常驻信息由应用控制显示时机，dismissible 提供关闭操作。",
    initial: { visible: true },
    binding: ["visible", "true"],
    react: '<>{visible && <Banner message="当前处于离线模式" dismissible onDismiss={() => setVisible(false)} />}</>',
    vue: '<Banner v-if="visible" message="当前处于离线模式" dismissible @dismiss="visible = false" />',
    render({ C, ui, wrap, el, set, btn }) {
      return wrap(
        "stack wide",
        ui.visible
          ? el(C, {
              message: "当前离线，更改将在联网后同步",
              dismissible: true,
              onDismiss: () => set({ visible: false }),
            })
          : btn("再次模拟离线", () => set({ visible: true })),
      );
    },
  },
];
