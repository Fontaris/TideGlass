import { cover, soundtrack } from "./studio-assets.js";

const format = (n) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
export const mobile = [
  {
    id: "DynamicIsland",
    title: "灵动岛",
    icon: "M7 6h10a6 6 0 0 1 0 12H7A6 6 0 0 1 7 6ZM6 11v2m3-4v6m3-5v4m5-2h1",
    hint: "点按或长按胶囊，展开专注计时器",
    note: "label 和 status 组成紧凑摘要。展开区域接收自定义内容，按 Esc 收起。计时逻辑由应用提供。",
    initial: { left: 90, running: false },
    react: '<DynamicIsland label="专注" status="1:30"><p>本轮专注还剩 90 秒</p></DynamicIsland>',
    vue: '<DynamicIsland label="专注" status="1:30"><p>本轮专注还剩 90 秒</p></DynamicIsland>',
    render({ C, ui, el, wrap, set, btn, schedule, cancel }) {
      function toggle() {
        if (ui.running) {
          cancel();
          set({ running: false });
          return;
        }
        const end = Date.now() + (ui.left || 90) * 1000;
        function tick() {
          const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
          set({ left, running: left > 0 });
          if (left) schedule(tick, Math.max(32, end - Date.now() - (left - 1) * 1000));
        }
        tick();
      }
      return wrap(
        "stack wide",
        el(
          C,
          { label: ui.left ? "专注计时" : "已完成", status: format(ui.left) },
          wrap(
            "island-timer",
            el("progress", { max: 90, value: 90 - ui.left, "aria-label": "专注进度" }),
            wrap(
              "inline",
              btn(ui.running ? "暂停" : ui.left === 90 ? "开始" : ui.left ? "继续" : "再来一次", toggle),
              btn("重置", () => {
                cancel();
                set({ left: 90, running: false });
              }),
            ),
          ),
        ),
      );
    },
  },
  {
    id: "MusicPlayer",
    title: "音乐播放器",
    icon: "M9 18V6l11-3v12M9 18a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3",
    hint: "点播放试听两段短曲，拖动时间轴或切歌",
    note: "tracks 传入曲名、音频地址与可选封面，示例中的 /song.mp3 需要换成自己的音源。播放状态跟随 HTML 音频事件。",
    initial: {},
    react: '<MusicPlayer tracks={[{title:"潮汐来信",src:"/song.mp3",artist:"TideGlass"}]} />',
    vue: "<MusicPlayer :tracks=\"[{title:'潮汐来信',src:'/song.mp3',artist:'TideGlass'}]\" />",
    render: ({ C, el, wrap }) => wrap("stack wide", el(C, { tracks: soundtrack() })),
  },
  {
    id: "MediaScrubber",
    title: "媒体时间轴",
    icon: "M2 12h6m8 0h6m-6 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
    hint: "拖动预览位置，松开提交，方向键可微调",
    note: "value、buffered 和 duration 以秒计。拖动期间只预览，松开后触发 seek，取消则还原。",
    initial: { value: 42, buffered: 110 },
    binding: ["position", "42"],
    react: "<MediaScrubber duration={180} value={position} buffered={110} onSeek={setPosition}/>",
    vue: '<MediaScrubber :duration="180" :value="position" :buffered="110" @seek="position=$event"/>',
    render({ C, lib, wrap, el, ui, cls, set, btn }) {
      return wrap(
        "stack wide",
        el(lib.Glass, cls("tg-plaque time-demo"), el(C, { ...ui, duration: 180, onSeek: (value) => set({ value }) })),
        wrap(
          "inline",
          btn("回到开头", () => set({ value: 0 })),
          btn("缓冲 " + (ui.buffered === 110 ? "100%" : "61%"), () =>
            set({ buffered: ui.buffered === 110 ? 180 : 110 }),
          ),
        ),
      );
    },
  },
  {
    id: "SwipeActions",
    title: "滑动删除",
    icon: "M11 8l-5 4 5 4m-5-4h11M3 5v14M19 5h2v14h-2",
    hint: "左滑一行或点更多，确认删除后可撤销",
    note: "左滑显示操作，右滑或 Esc 收起。只有点击删除按钮才通知应用，列表和撤销记录由应用维护。",
    initial: { removed: [] },
    binding: ["visible", "true"],
    react:
      "{visible ? <SwipeActions onDelete={()=>setVisible(false)}>山间来信</SwipeActions> : <button onClick={()=>setVisible(true)}>撤销</button>}",
    vue: '<SwipeActions v-if="visible" @delete="visible=false">山间来信</SwipeActions><button v-else @click="visible=true">撤销</button>',
    render({ C, ui, el, wrap, set, btn }) {
      return wrap(
        "stack wide",
        ...["山间来信", "一场日落", "沿海公路"].map((s, i) =>
          ui.removed.includes(i)
            ? null
            : el(
                C,
                { key: i, onDelete: () => set({ removed: [...ui.removed, i] }) },
                el("strong", {}, s),
                el("span", {}, ["今天 · 08:20", "昨天 · 19:03", "星期六 · 16:30"][i]),
              ),
        ),
        ui.removed.length ? btn("撤销删除", () => set({ removed: ui.removed.slice(0, -1) })) : null,
      );
    },
  },
  {
    id: "ActionSheet",
    title: "底部操作抽屉",
    icon: "M3 4h18v16H3zM4 10h16M8 14h8M8 17h8",
    hint: "打开抽屉选择草稿操作，也可以下滑取消",
    note: "基于 Sheet 的操作抽屉，支持禁用项、危险操作、独立取消入口和下滑退出。选择结果交给应用处理。",
    initial: { open: false, result: "未保存的旅行手记" },
    binding: ["open", "false"],
    react:
      '<button onClick={()=>setOpen(true)}>处理草稿</button>\n<ActionSheet open={open} onOpenChange={setOpen} title="草稿" actions={[{label:"保存草稿",onSelect:()=>console.log("保存")}]} />',
    vue: '<button @click="open=true">处理草稿</button>\n<ActionSheet v-model:open="open" title="草稿" :actions="[{label:\'保存草稿\',onSelect:save}]" />',
    setup: { vue: 'function save(){console.log("保存")}' },
    render({ C, lib, ui, el, wrap, set, hint }) {
      return wrap(
        "stack wide",
        el(lib.Button, { onClick: () => set({ open: true }) }, "处理草稿"),
        hint(ui.result),
        el(C, {
          open: ui.open,
          onOpenChange: (open) => set({ open }),
          title: "结束编辑",
          message: "如何处理这篇旅行手记？",
          actions: [
            { label: "删除草稿", destructive: true, onSelect: () => set({ result: "已删除草稿" }) },
            { label: "保存草稿", onSelect: () => set({ result: "已保存草稿" }) },
          ],
        }),
      );
    },
  },
  {
    id: "ImageViewer",
    title: "图片查看器",
    icon: "M3 4h18v16H3zM4 16l5-5 4 4 3-3 5 5M15 8h.2",
    hint: "点开图片，左右滑动切换，双击放大或还原",
    note: "传入含 src 和 alt 的图片列表，替换 /photo.jpg。index 从 0 开始，支持方向键切图和 Esc 退出。",
    initial: { open: false, index: 0 },
    binding: ["open", "false"],
    setup: { react: "const [index,setIndex]=useState(0);", vue: "const index=ref(0);" },
    react:
      '<button onClick={()=>setOpen(true)}>查看图片</button>\n<ImageViewer open={open} onOpenChange={setOpen} index={index} onIndexChange={setIndex} images={[{src:"/photo.jpg",alt:"山湖"}]}/>',
    vue: '<button @click="open=true">查看图片</button>\n<ImageViewer v-model:open="open" v-model:index="index" :images="[{src:\'/photo.jpg\',alt:\'山湖\'}]"/>',
    render({ C, lib, ui, el, wrap, set, cls, lake }) {
      const images = [
        { src: cover(0), alt: "海上日落" },
        { src: lake, alt: "山间湖畔" },
        { src: cover(1), alt: "碧海初月" },
      ];
      return wrap(
        "stack wide",
        el(
          lib.Glass,
          cls("tg-plaque photo-strip"),
          ...images.map((img, index) =>
            el("button", { key: index, type: "button", onClick: () => set({ index, open: true }) }, el("img", img)),
          ),
        ),
        el(C, {
          images,
          ...ui,
          onOpenChange: (open) => set({ open }),
          onIndexChange: (index) => set({ index }),
        }),
      );
    },
  },
];
