const notices = [
  { id: "sun", icon: "bell", title: "日出提醒", detail: "明早 6:20，湖畔栈道集合", time: "现在" },
  { id: "camera", icon: "photo", title: "照片已整理", detail: "山湖一日 · 新增 18 张照片", time: "5 分钟" },
  { id: "list", icon: "folder", title: "行程已更新", detail: "沿岸步道已加入收藏夹", time: "12 分钟" },
  { id: "music", icon: "music", title: "离线可用", detail: "旅途歌单已保存到本机", time: "23 分钟" },
];
const people = ["阿远", "小禾", "小林", "苏晴", "知秋"].map((label, i) => ({ label, id: "user" + i }));
const actions = [
  { id: "copy", label: "复制链接", icon: "link" },
  { id: "save", label: "保存到相册", icon: "photo" },
  { id: "mail", label: "通过邮件分享", icon: "mail" },
  { id: "star", label: "加入收藏", icon: "star" },
];
const commands = [
  { id: "photo", label: "导入照片", icon: "camera", keywords: ["图片", "import", "相册"] },
  { id: "write", label: "新建手记", icon: "pencil", keywords: ["记录", "写作", "note"] },
  { id: "share", label: "分享行程", icon: "share", keywords: ["旅行"] },
  { id: "recent", label: "查看最近项目", icon: "folder", keywords: ["文件"] },
  { id: "muted", label: "离线同步", icon: "link", disabled: true },
  { id: "settings", label: "调整玻璃材质", icon: "settings", keywords: ["偏好", "设置", "glass"] },
  { id: "favorites", label: "打开收藏夹", icon: "star", keywords: ["喜欢"] },
];
export const panels = [
  {
    id: "NotificationCenter",
    title: "通知中心",
    icon: "M3 6h18v10H3Zm2 13h14M7 3h10",
    hint: "点按展开通知，左右滑动清除单条，或清空整组",
    note: "通知列表由应用维护。支持 Delete 删除，方向滑动与纵向滚动互不干扰。",
    initial: { items: notices, choice: "" },
    usesState: true,
    setup: {
      react: 'const [items,setItems]=useState([{id:"1",title:"日出提醒"},{id:"2",title:"照片已整理"}]);',
      vue: 'const items=ref([{id:"1",title:"日出提醒"},{id:"2",title:"照片已整理"}]);',
    },
    react:
      "<NotificationCenter items={items} onDismiss={id=>setItems(v=>v.filter(i=>i.id!==id))} onClear={()=>setItems([])}/>",
    vue: '<NotificationCenter :items="items" @dismiss="id=>items=items.filter(i=>i.id!==id)" @clear="items=[]" />',
    render({ C, ui, el, wrap, btn, set, hint }) {
      return wrap(
        "stack wide",
        el(C, {
          items: ui.items,
          onDismiss: (id) => set({ items: ui.items.filter((i) => i.id !== id), choice: "" }),
          onClear: () => set({ items: [], choice: "" }),
          onSelect: (id) => set({ choice: notices.find((i) => i.id === id).title }),
        }),
        ui.choice ? hint("已查看 · " + ui.choice) : null,
        btn("恢复通知", () => set({ items: notices, choice: "" })),
      );
    },
  },
  {
    id: "SharePanel",
    title: "分享面板",
    icon: "M5 8H3v13h18V8h-2M12 15V2m-5 5 5-5 5 5",
    hint: "打开面板，选择联系人或操作后收起",
    note: "面板只回传选项 ID，示例不会发送信息、图片或邮件。",
    initial: { selected: "" },
    transient: true,
    setup: 'const items=[{id:"copy",label:"复制链接"},{id:"save",label:"保存照片"}];',
    react: '<SharePanel title="山湖一日" actions={items} onSelect={id=>console.log(id)}/>',
    vue: '<SharePanel title="山湖一日" :actions="items" @select="id=>console.log(id)" />',
    render({ C, ui, el, set, wrap, hint }) {
      return wrap(
        "stack",
        el(C, {
          title: "山湖一日",
          detail: "18 张照片 · 旅行手记",
          contacts: people,
          actions,
          onSelect: (id) => set({ selected: [...people, ...actions].find((i) => i.id === id).label }),
        }),
        hint(ui.selected ? "选中了 " + ui.selected : "选择操作预览反馈"),
      );
    },
  },
  {
    id: "FloatingWindow",
    title: "悬浮小窗",
    icon: "M3 4h18v16H3ZM3 9h18M6 7h1m2 0h1M8 15h8",
    hint: "按住标题拖动，松手贴边。试试最小化和还原",
    note: "移动范围限制在容器内。聚焦标题时可用方向键微调，Home 和 End 停靠两侧。",
    initial: { playing: false },
    react: '<FloatingWindow title="播放中"><p>湖面上的风</p></FloatingWindow>',
    vue: '<FloatingWindow title="播放中"><p>湖面上的风</p></FloatingWindow>',
    render({ C, ui, set, el, lib, wrap, cls, glyph }) {
      return el(
        C,
        { title: "随身听" },
        wrap(
          "tg-player-mini",
          el("span", cls("tg-player-art"), glyph("heart")),
          wrap("tg-player-info", el("strong", {}, "湖面的风"), el("small", {}, ui.playing ? "正在播放" : "已暂停")),
          el(lib.MorphButton, {
            value: ui.playing ? "pause" : "play",
            onValueChange: () => set({ playing: !ui.playing }),
          }),
        ),
      );
    },
  },
  {
    id: "CollapsingHeader",
    title: "收缩标题栏",
    icon: "M3 4h18v6H3ZM6 15h12M6 19h8M12 7h6",
    hint: "滚动手记，看大标题平滑收起。点加号增加条目",
    note: "内容使用原生滚动，顶部玻璃和字号随滚动距离变化。",
    initial: { extra: 0 },
    react:
      '<CollapsingHeader title="旅行手记">{Array.from({length:18},(_,i)=><p key={i}>第 {i+1} 天</p>)}</CollapsingHeader>',
    vue: '<CollapsingHeader title="旅行手记"><p v-for="i in 18" :key="i">第 {{i}} 天</p></CollapsingHeader>',
    render({ C, ui, el, set, lib, cls }) {
      const titles = [
        "湖面初晴",
        "雪线上的晨光",
        "第一班渡船",
        "穿过针叶林",
        "沿岸村落",
        "最后一段上坡",
        "风过松林",
        "营地的星空",
      ];
      return el(
        C,
        {
          title: "旅行手记",
          subtitle: titles.length + ui.extra + " 篇记录",
          actionLabel: "新建手记",
          onAction: () => set({ extra: ui.extra + 1 }),
        },
        el(
          lib.Glass,
          cls("tg-diary"),
          ...[...Array.from({ length: ui.extra }, (_, i) => "新建手记 " + (ui.extra - i)), ...titles].map((v, i) =>
            el("div", { key: v }, el("small", {}, String(i + 1).padStart(2, "0")), v),
          ),
        ),
      );
    },
  },
  {
    id: "LockScreen",
    title: "玻璃锁屏",
    icon: "M5 10h14v11H5ZM8 10V6a4 4 0 1 1 8 0v4m-4 5v2",
    hint: "切换播放状态、轻点快捷操作，或从底部横条上滑",
    note: "时间、日期、媒体与通知由外部传入。action 仅报告用户意图，不调用设备权限。",
    initial: { playing: true, what: "", time: "16:00" },
    transient: true,
    react: '<LockScreen time="16:00" date="6 月 16 日 · 周二" track="湖面的风" onAction={name=>console.log(name)}/>',
    vue: '<LockScreen time="16:00" date="6 月 16 日 · 周二" track="湖面的风" @action="name=>console.log(name)" />',
    render({ C, ui, set, el, wrap, schedule }) {
      function flash(what) {
        set({ what });
        schedule(() => set({ what: "" }), 1050);
      }
      return wrap(
        "tg-lock-demo",
        el(C, {
          time: ui.time,
          date: "6月16日周二  ·  农历五月初二",
          notifications: notices.slice(0, 1),
          track: "湖面的风",
          artist: "TideGlass",
          playing: ui.playing,
          onAction: (k) => {
            if (k === "play" || k === "pause") set({ playing: k === "play" });
            else flash({ unlock: "已上滑", light: "手电筒", camera: "相机" }[k]);
          },
          onSelect: () => flash("日出提醒"),
        }),
        ui.what ? wrap("tg-lock-toast", ui.what) : null,
      );
    },
  },
  {
    id: "CommandPalette",
    title: "命令面板",
    icon: "M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3Z",
    hint: "点按或按 Ctrl / ⌘ + K，搜索命令后用方向键选择",
    note: "shortcut 显式开启后才注册快捷键。最近选择只在当前组件内保留。",
    initial: { picked: "" },
    transient: true,
    setup: 'const items=[{id:"note",label:"新建手记",keywords:["note"]},{id:"share",label:"分享"}];',
    react: "<CommandPalette items={items} shortcut onSelect={id=>console.log(id)}/>",
    vue: '<CommandPalette :items="items" shortcut @select="id=>console.log(id)" />',
    render({ C, el, wrap, ui, hint, set }) {
      return wrap(
        "stack",
        el(C, {
          items: commands,
          shortcut: true,
          onSelect: (id) => set({ picked: commands.find((i) => i.id === id).label }),
        }),
        hint(ui.picked ? "选中了 " + ui.picked : "试试输入「照片」或 glass"),
      );
    },
  },
];
