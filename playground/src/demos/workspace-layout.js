const pages = [
  { id: "home", title: "旅行手记", description: "你的山湖、手记和收藏都在这里。", links: ["album", "profile"] },
  { id: "album", title: "相册", description: "沿着湖岸一路走到日落，18 张精选照片。", links: ["detail"] },
  { id: "detail", title: "山间的清晨", description: "雪峰倒映在安静的湖面上。向后返回会保留前一页。" },
  { id: "profile", title: "个人空间", description: "管理你的手记和旅行偏好。" },
];
const items = [
  { id: "files", label: "文件", description: "旅行手记 · 照片与资料", area: "left" },
  { id: "note", label: "手记", description: "在清晨，沿着湖岸写下第一篇手记。", area: "center" },
  { id: "photos", label: "相册", description: "18 张湖畔照片，4 个收藏。", area: "center" },
  { id: "details", label: "属性", description: "标题、创建时间与收藏状态。", area: "right" },
];
export const workspaceLayout = [
  {
    id: "Resizable",
    title: "可调分栏",
    icon: "M3 4h18v16H3zM12 4v16M9 12h-4M15 12h4",
    hint: "拖动中间握柄或按方向键，改变左右栏宽度",
    note: "支持水平和垂直分栏；value 为第一栏的百分比。可设置 min、max 限制大小。",
    initial: { ratio: 40 },
    binding: ["ratio", "40"],
    react: "<Resizable first={<div>左栏</div>} second={<div>右栏</div>} value={ratio} onValueChange={setRatio} />",
    vue: '<Resizable v-model:value="ratio"><template #first>左栏</template><template #second>右栏</template></Resizable>',
    render({ C, lib, ui, el, wrap, set }) {
      const panel = (title, description) =>
        el(
          lib.Glass,
          { style: { padding: "18px", borderRadius: "16px", minHeight: "145px" } },
          el("strong", {}, title),
          el("p", {}, description),
        );
      return wrap(
        "stack wide",
        el(C, {
          first: panel("目录", "旅行手记 · 相册"),
          second: panel("山间来信", "远山与湖泊，光线在水波上跳动。"),
          value: ui.ratio,
          onValueChange: (ratio) => set({ ratio }),
        }),
        el("output", {}, Math.round(ui.ratio) + "% / " + Math.round(100 - ui.ratio) + "%"),
      );
    },
  },
  {
    id: "NavStack",
    title: "导航堆栈",
    icon: "M4 4h16v16H4zM8 12h9m-9 0 4-4m-4 4 4 4",
    hint: "进入相册或详情后，点击返回逐级导航",
    note: "pages 声明可导航的页面 ID、标题和 links，可通过 renderPage 或 Vue page 插槽渲染自己的内容。",
    initial: {},
    setup:
      'const pages=[{id:"home",title:"首页",links:["detail"]},{id:"detail",title:"详情",description:"点击返回保持页面栈"}];',
    react: "<NavStack pages={pages}/>",
    vue: '<NavStack :pages="pages" />',
    render({ C, el, wrap }) {
      return wrap("stack wide", el(C, { pages }));
    },
  },
  {
    id: "DateRangePicker",
    title: "日期范围",
    icon: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 15h8",
    hint: "选择开始和结束日期，可跨月份并用键盘移动光标",
    note: "value 为 start/end 两个 ISO 日期，支持 min/max。反向结束日期自动排序。",
    initial: { range: { start: "2026-12-14", end: "2026-12-19" } },
    binding: ["range", '{"start":"2026-12-14","end":"2026-12-19"}'],
    react: "<DateRangePicker value={range} onValueChange={setRange}/>",
    vue: '<DateRangePicker v-model:value="range"/>',
    render({ C, ui, el, wrap, set }) {
      return wrap("stack", el(C, { value: ui.range, onValueChange: (range) => set({ range }) }));
    },
  },
  {
    id: "DockLayout",
    title: "停靠工作区",
    icon: "M3 4h18v16H3zM8 4v16M16 4v16M8 9h8",
    hint: "将手记或相册标签拖到其他区域，也可用下拉选择移动；拖划分隔把手",
    note: "DockLayout 管理真实标签区域和选中项，区别于程序坞 Dock；可用 value 持久化布局并通过 renderPanel 或 panel 插槽自定义面板。",
    initial: {},
    setup: {
      react:
        'const items=[{id:"files",label:"文件",area:"left" as const},{id:"editor",label:"编辑器",area:"center" as const},{id:"info",label:"属性",area:"right" as const}];',
      vue: 'const items=[{id:"files",label:"文件",area:"left" as const},{id:"editor",label:"编辑器",area:"center" as const},{id:"info",label:"属性",area:"right" as const}];',
    },
    react: "<DockLayout items={items}/>",
    vue: '<DockLayout :items="items"/>',
    render({ C, el }) {
      return el("div", { style: { width: "min(860px, 92cqw)", maxWidth: "100%" } }, el(C, { items }));
    },
  },
];
