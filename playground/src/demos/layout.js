const chapters = [
  "山间的清晨",
  "穿过云层",
  "雪线之上",
  "松林小径",
  "午后的微风",
  "湖边的木屋",
  "日落之前",
  "最后一班渡船",
  "蓝调时刻",
  "星光与倒影",
];
const list = (el, cls) =>
  el(
    "ol",
    cls("chapter-list"),
    ...chapters.map((title, i) => el("li", { key: title }, el("small", {}, String(i + 1).padStart(2, "0")), title)),
  );

export const layout = [
  {
    id: "Sheet",
    title: "底部面板",
    icon: "M3 5h18v15H3zM3 11h18M10 14h4",
    hint: "打开面板，拖动顶部把手切换高度或下滑关闭",
    note: "snapPoints 设置两个停靠高度。提供显式关闭按钮，支持键盘退出。",
    binding: ["open", "false"],
    initial: { open: false },
    react:
      '<>\n  <button onClick={() => setOpen(true)}>查看章节</button>\n  <Sheet title="章节" open={open} onOpenChange={setOpen} snapPoints={[0.48, 0.86]} closeButton>山间的清晨</Sheet>\n</>',
    vue: '<button @click="open=true">查看章节</button>\n<Sheet title="章节" v-model:open="open" :snap-points="[0.48,0.86]" close-button>山间的清晨</Sheet>',
    render({ C, lib, el, cls, wrap, ui, set }) {
      return wrap(
        "stack",
        el(lib.Button, { onClick: () => set({ open: true }) }, "查看章节"),
        el(
          C,
          {
            open: ui.open,
            onOpenChange: (open) => set({ open }),
            title: "旅行手记",
            snapPoints: [0.48, 0.86],
            handle: true,
            closeButton: true,
          },
          list(el, cls),
        ),
      );
    },
  },
  {
    id: "Modal",
    title: "复合弹窗",
    icon: "M3 4h18v16H3zM3 10h18M16 7h1",
    hint: "打开阅读窗口，滚动长内容后关闭",
    note: "标题和操作位于独立区域，正文支持滚动。通过 open 和关闭事件管理弹窗。",
    binding: ["open", "false"],
    initial: { open: false },
    react:
      '<>\n  <button onClick={() => setOpen(true)}>查看目录</button>\n  <Modal title="旅行手记" open={open} onOpenChange={setOpen}>山间的清晨</Modal>\n</>',
    vue: '<button @click="open=true">查看目录</button>\n<Modal title="旅行手记" v-model:open="open">山间的清晨</Modal>',
    render({ C, lib, ui, set, el, wrap, cls }) {
      return wrap(
        "stack",
        el(lib.Button, { onClick: () => set({ open: true }) }, "查看目录"),
        el(C, { title: "旅行手记", size: "sm", open: ui.open, onOpenChange: (open) => set({ open }) }, list(el, cls)),
      );
    },
  },
  {
    id: "ContextMenu",
    title: "上下文菜单",
    icon: "M4 3l6 17 3-7 7-3zM14 4h6m-3-3v6",
    hint: "右键或长按卡片，聚焦后也可按 Shift + F10",
    note: "传入上下文相关的操作。禁用项保留在菜单中。",
    initial: { action: "山间来信" },
    react:
      '<ContextMenu tabIndex={0} aria-label="照片操作" items={[{label:"收藏",onSelect:()=>console.log("收藏")}]}>山间来信</ContextMenu>',
    vue: '<ContextMenu tabindex="0" aria-label="照片操作" :items="[{label:\'收藏\',onSelect:save}]">山间来信</ContextMenu>',
    setup: { vue: 'function save(){ console.log("收藏"); }' },
    render({ C, lib, ui, set, el, glyph, cls }) {
      return el(
        C,
        {
          "aria-label": "照片操作",
          items: [
            { label: "收藏", icon: glyph("heart"), onSelect: () => set({ action: "已收藏" }) },
            { label: "移出收藏", onSelect: () => set({ action: "已移出" }) },
            "separator",
            { label: "共享", disabled: true },
          ],
        },
        el(lib.Glass, { ...cls("badge-host"), tabIndex: 0, "aria-haspopup": "menu" }, glyph("book"), ui.action),
      );
    },
  },
  {
    id: "Toolbar",
    title: "工具栏",
    icon: "M2 6h20v12H2zM7 9v6m5-6v6m5-6v6",
    hint: "选择工具，观察当前操作的切换",
    note: "用数组对工具分组，pressed 标记已选中的工具。",
    initial: { chosen: "查看" },
    react: '<Toolbar items={[[{label:"收藏",onSelect:()=>console.log("收藏")},{label:"分享",disabled:true}]]} />',
    vue: "<Toolbar :items=\"[[{label:'收藏',onSelect:save},{label:'分享',disabled:true}]]\" />",
    setup: { vue: 'function save(){ console.log("收藏"); }' },
    render({ C, el, wrap, ui, glyph, set, hint }) {
      const tools = [
        ["查看", "book"],
        ["搜索", "search"],
        ["收藏", "heart"],
        ["布局", "layout"],
      ];
      return wrap(
        "stack wide",
        el(C, {
          items: [
            tools.map(([label, name]) => ({
              label,
              icon: glyph(name),
              pressed: ui.chosen === label,
              onSelect: () => set({ chosen: label }),
            })),
          ],
        }),
        hint("当前工具 · " + ui.chosen),
      );
    },
  },
  {
    id: "ScrollArea",
    title: "滚动区域",
    icon: "M7 8l5-5 5 5m0 8-5 5-5-5M12 4v16",
    hint: "滚动章节列表，或拖动右边的玻璃滑块",
    note: "指定高度后，溢出内容会显示可拖动的玻璃滑块。聚焦列表可用键盘滚动，强制颜色模式下沿用系统滚动条。",
    initial: {},
    react:
      "<ScrollArea style={{height:200}} tabIndex={0}>{Array.from({length:20},(_,i)=><p key={i}>第 {i+1} 章</p>)}</ScrollArea>",
    vue: '<ScrollArea style="height:200px" tabindex="0"><p v-for="i in 20" :key="i">第 {{ i }} 章</p></ScrollArea>',
    render({ C, lib, el, cls }) {
      return el(lib.Glass, cls("scroll-demo"), el(C, { tabIndex: 0, "aria-label": "章节列表" }, list(el, cls)));
    },
  },
  {
    id: "Sidebar",
    title: "侧栏",
    icon: "M3 4h18v16H3zM10 4v16M6 8h1m-1 4h1",
    hint: "切换栏目，用侧栏按钮收起或展开目录",
    note: "SidebarProvider 共享展开状态，SidebarTrigger 控制显隐。小屏可使用覆盖式侧栏。",
    imports: "SidebarProvider, Sidebar, SidebarInset, SidebarTrigger, SidebarContent",
    initial: { section: "照片" },
    react:
      "<SidebarProvider>\n  <Sidebar><SidebarContent>照片</SidebarContent></Sidebar>\n  <SidebarInset><SidebarTrigger />山间来信</SidebarInset>\n</SidebarProvider>",
    vue: "<SidebarProvider>\n  <Sidebar><SidebarContent>照片</SidebarContent></Sidebar>\n  <SidebarInset><SidebarTrigger />山间来信</SidebarInset>\n</SidebarProvider>",
    render({ C, lib, ui, el, glyph, cls, set, wrap }) {
      const items = [
        ["照片", "layout"],
        ["收藏", "heart"],
        ["消息", "chat"],
      ];
      return wrap(
        "sidebar-demo",
        el(
          lib.SidebarProvider,
          { shortcut: false, breakpoint: 420 },
          el(
            C,
            { collapsible: "icon", value: ui.section, onValueChange: (section) => set({ section }) },
            el(
              lib.SidebarContent,
              {},
              el(
                lib.SidebarMenu,
                {},
                ...items.map(([title, icon]) =>
                  el(
                    lib.SidebarMenuItem,
                    { key: title },
                    el(lib.SidebarMenuButton, { value: title, tooltip: title }, glyph(icon), el("span", {}, title)),
                  ),
                ),
              ),
            ),
          ),
          el(
            lib.SidebarInset,
            {},
            el(lib.SidebarTrigger, { "aria-label": "切换侧栏" }),
            el("strong", { ...cls("section-title"), key: ui.section }, ui.section),
          ),
        ),
      );
    },
  },
];
