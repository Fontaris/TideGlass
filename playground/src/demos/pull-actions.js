const actions = [
  { id: "capture", label: "拍摄", icon: "camera" },
  { id: "album", label: "照片", icon: "photo" },
  { id: "draft", label: "手记", icon: "pencil" },
  { id: "send", label: "分享", icon: "send" },
];
export const pullActions = [
  {
    id: "FloatingMenu",
    title: "液态悬浮菜单",
    icon: "M12 6v12M6 12h12M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0",
    hint: "点按加号展开四颗水滴，选择操作或按 Esc 收回",
    note: "图标跟随玻璃分离和聚拢。方向键在可用操作间移动，关闭时焦点回到触发器。",
    initial: { choice: "" },
    setup:
      'const items = [{id:"capture",label:"拍摄",icon:"camera"},{id:"draft",label:"手记",icon:"pencil"}] as const;',
    react: "<FloatingMenu items={items} onSelect={id => console.log(id)} />",
    vue: '<FloatingMenu :items="items" @select="id => console.log(id)" />',
    render({ C, el, ui, set, wrap, hint }) {
      return wrap(
        "stack",
        el(C, { items: actions, onSelect: (id) => set({ choice: actions.find((a) => a.id === id).label }) }),
        hint(ui.choice ? "已选择 · " + ui.choice : "新建旅行记录"),
      );
    },
  },
  {
    id: "LiquidBadge",
    title: "水滴未读角标",
    icon: "M4 5h10M4 5v15h16V11M17 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
    hint: "拖动右上角的数字，近处松手回弹，拉远后松手清除",
    note: "count 由应用提供。达到距离后松手触发 dismiss，键盘可直接确认。",
    initial: { count: 8 },
    binding: ["count", "8"],
    react: "<LiquidBadge count={count} onDismiss={()=>setCount(0)}>消息</LiquidBadge>",
    vue: '<LiquidBadge :count="count" @dismiss="count=0">消息</LiquidBadge>',
    render({ C, el, ui, set, wrap, lib, cls, glyph, btn }) {
      return wrap(
        "stack tg-bead-demo",
        el(
          C,
          { count: ui.count, onDismiss: () => set({ count: 0 }) },
          el(lib.Glass, cls("tg-inbox-demo"), glyph("chat"), "消息"),
        ),
        btn(ui.count ? "再来一条" : "恢复未读", () => set({ count: ui.count + 1 })),
      );
    },
  },
  {
    id: "SwipeConfirm",
    title: "滑动确认",
    icon: "M7 5h10a7 7 0 0 1 0 14H7A7 7 0 0 1 7 5Zm0 7h8m-3-3 3 3-3 3",
    hint: "拖动透明滑块到最右侧后松手，或聚焦后按回车",
    note: "默认滑过轨道的 90% 才确认。回调只代表用户确认，业务是否成功由应用决定。",
    initial: { n: 0 },
    react: '<SwipeConfirm label="滑动归档" onConfirm={()=>console.log("归档")} />',
    vue: '<SwipeConfirm label="滑动归档" @confirm="() => console.log(1)" />',
    render({ C, el, ui, set, wrap, hint }) {
      return wrap(
        "stack",
        el(C, { label: "滑动归档", onConfirm: () => set({ n: ui.n + 1 }) }),
        hint(ui.n ? "已归档 " + ui.n + " 篇手记" : "旅行手记 · 待归档"),
      );
    },
  },
];
