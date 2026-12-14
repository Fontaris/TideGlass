const tracks = ["潮汐序曲", "深海来信", "日落航线", "夜航灯塔"].map((label, i) => ({
  id: String(i + 1),
  label,
}));
const chapters = [
  "清晨入港",
  "穿过浅滩",
  "沿岸骑行",
  "午后小憩",
  "潮间带",
  "风起时",
  "无人岛",
  "返航",
  "金色海面",
  "灯塔",
  "满天星斗",
  "夜潮",
];
const edit = (text, key) =>
  key === "Backspace" ? text.slice(0, -1) : key === "Clear" ? "" : (text + (key === "Enter" ? "\n" : key)).slice(-60);
const keyboardSetup =
  'function edit(text:string,key:string) {\n  if (key==="Backspace") return text.slice(0,-1);\n  if (key==="Clear") return "";\n  return text + (key==="Enter"?"\\n":key);\n}';
export const fields = [
  {
    id: "LiquidKeyboard",
    title: "液态键盘",
    icon: "M2 5h20v14H2zM5 9h1m3 0h1m3 0h1m3 0h1M6 12h1m3 0h1m3 0h1m-7 3h8",
    hint: "点按输入，⇧ 切换下一键的大小写",
    note: "layout 支持 text 和 numeric。key 事件返回字符、空格或 Backspace、Enter、Clear，由业务端处理输入。",
    initial: { text: "TideGlass", numeric: false },
    binding: ["text", '""'],
    setup: keyboardSetup,
    react:
      '<output style={{whiteSpace:"pre-wrap"}}>{text}</output>\n<LiquidKeyboard onKey={key=>setText(t=>edit(t,key))}/>',
    vue: '<output style="white-space:pre-wrap">{{text}}</output>\n<LiquidKeyboard @key="text=edit(text,$event)"/>',
    render({ C, ui, el, set, wrap, btn, cls }) {
      return wrap(
        "stack keyboard-demo",
        el("output", cls("typed"), ui.text || "点按按键"),
        el(C, {
          key: String(ui.numeric),
          layout: ui.numeric ? "numeric" : "text",
          onKey: (key) => set({ text: edit(ui.text, key) }),
        }),
        btn(ui.numeric ? "字母键盘" : "数字键盘", () => set({ numeric: !ui.numeric, text: "" })),
      );
    },
  },
  {
    id: "PasscodeInput",
    title: "数字密码",
    icon: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
    hint: "用示例数字试输 6 位，请勿填写真实密码",
    note: "length 支持 4 至 8 位数字。keypad 显示数字键盘。填满时触发 complete，组件只负责输入和遮挡，验证由应用处理。",
    initial: {},
    react: "<PasscodeInput length={6} keypad/>",
    vue: '<PasscodeInput :length="6" keypad/>',
    render({ C, el }) {
      return el(C, { length: 6, keypad: true });
    },
  },
  {
    id: "Calendar",
    title: "月历",
    icon: "M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-8 7h1m3 0h1m3 0h1m-9 4h1m3 0h1",
    hint: "翻月查看，点选日期或用方向键移动后按回车",
    note: "日期为本地 YYYY-MM-DD。min 和 max 包含边界，PageUp 和 PageDown 可跨月。今天按钮会直接选中今天。",
    initial: {},
    react: '<Calendar defaultValue="2028-02-29"/>',
    vue: '<Calendar default-value="2028-02-29"/>',
    render({ C, el }) {
      return el(C, {});
    },
  },
  {
    id: "TextArea",
    title: "多行输入",
    icon: "M3 5h18v14H3zM7 9h10M7 13h6m3 3h2",
    hint: "换行时自动增高，超过六行后可内部滚动",
    note: "rows 和 maxRows 设定行数范围，maxLength 启用原生长度上限和计数。支持 readOnly 和 disabled。",
    initial: { value: "海边手记\n", readOnly: false },
    binding: ["value", '""'],
    react:
      '<TextArea value={value} onValueChange={setValue} maxRows={6} maxLength={200} placeholder="写下此刻的想法…"/>',
    vue: '<TextArea v-model:value="value" :max-rows="6" :max-length="200" placeholder="写下此刻的想法…"/>',
    render({ C, ui, el, set, wrap, btn }) {
      return wrap(
        "stack wide",
        el(C, {
          ...ui,
          maxRows: 6,
          maxLength: 200,
          placeholder: "写下此刻的想法…",
          onValueChange: (value) => set({ value }),
        }),
        btn(ui.readOnly ? "继续编辑" : "切换只读", () => set({ readOnly: !ui.readOnly })),
      );
    },
  },
  {
    id: "Pagination",
    title: "分页",
    icon: "M6 8l-4 4 4 4m12-8 4 4-4 4M10 9h4v6h-4z",
    hint: "切换页码，试试在末页缩减总页数",
    note: "total 表示总页数，页码从 1 开始。页数为零时显示空状态，最多同时展示五个页码。",
    initial: { value: 6, total: 12 },
    binding: ["page", "1"],
    react: "<Pagination total={12} value={page} onValueChange={setPage}/>",
    vue: '<Pagination :total="12" v-model:value="page"/>',
    render({ C, ui, el, set, wrap, btn }) {
      const total = ui.total === 12 ? 3 : 12;
      return wrap(
        "stack wide",
        el("output", {}, chapters[ui.value - 1]),
        el(C, { ...ui, onValueChange: (value) => set({ value }) }),
        btn("改为 " + total + " 页", () => set({ total, value: Math.min(ui.value, total) })),
      );
    },
  },
  {
    id: "LoadMore",
    title: "加载更多",
    icon: "M5 4h14M5 9h14M5 14h6m5 0v7m-4-4 4 4 4-4",
    hint: "从顶部下拉载入更早的章节，也可切换到底部加载",
    note: "load 返回 Promise。pull 启用顶部下拉，默认滚动接近末尾加载。失败后可重试，done 标识已到末页。演示使用本地模拟数据。",
    initial: { pull: true, count: 6, fail: false },
    binding: ["count", "6"],
    setup: {
      react:
        "async function load() {\n  await new Promise(resolve=>setTimeout(resolve,600));\n  setCount(n=>Math.min(12,n+3));\n}",
      vue: "async function load() {\n  await new Promise(resolve=>setTimeout(resolve,600));\n  count.value=Math.min(12,count.value+3);\n}",
    },
    react:
      "<LoadMore load={load} done={count>=12}>\n  {Array.from({length:count},(_,i)=><p key={i}>章节 {i+1}</p>)}\n</LoadMore>",
    vue: '<LoadMore :load="load" :done="count>=12">\n  <p v-for="n in count" :key="n">章节 {{n}}</p>\n</LoadMore>',
    render({ C, ui, el, set, wrap, btn, schedule, cancel, cls }) {
      const { pull, count } = ui;
      const load = () =>
        new Promise((resolve, reject) =>
          schedule(() => {
            if (ui.fail) {
              set({ fail: false });
              reject(new Error("模拟加载失败"));
              return;
            }
            set({ count: Math.min(12, count + 3) });
            resolve();
          }, 700),
        );
      const start = pull ? 12 - count : 0;
      return wrap(
        "stack wide",
        el(
          C,
          { key: String(pull), pull, load, done: count === 12 },
          ...chapters
            .slice(start, start + count)
            .map((name, i) =>
              el(
                "div",
                { ...cls("chapter"), key: name },
                el("small", {}, String(i + start + 1).padStart(2, "0")),
                name,
              ),
            ),
        ),
        wrap(
          "inline",
          btn(pull ? "底部加载" : "下拉加载", () => {
            cancel();
            set({ pull: !pull, count: 6, fail: false });
          }),
          count < 12 ? btn(ui.fail ? "取消模拟" : "下次失败", () => set({ fail: !ui.fail })) : null,
        ),
      );
    },
  },
  {
    id: "ReorderList",
    title: "拖拽排序",
    icon: "M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1",
    hint: "拖动左侧手柄，松开保存，按 Esc 取消",
    note: "每项包含唯一 id 和 label。支持上下移动按钮，手柄聚焦后也能用方向键、Home 和 End 排序。返回新的数组。",
    initial: { value: tracks },
    binding: ["tracks", JSON.stringify(tracks)],
    react: "<ReorderList value={tracks} onValueChange={setTracks}/>",
    vue: '<ReorderList v-model:value="tracks"/>',
    render({ C, ui, el, set, wrap }) {
      return wrap("stack wide", el(C, { value: ui.value, onValueChange: (value) => set({ value }) }));
    },
  },
  {
    id: "Ripple",
    title: "水波折射",
    icon: "M12 11c-3 0-5 1-5 2.5s2 2.5 5 2.5 5-1 5-2.5-2-2.5-5-2.5ZM6 8c-6 2-6 8 0 10q6 2 12 0c6-2 6-8 0-10M12 3v4",
    hint: "在画面不同位置连续点按，观察背景纹理的偏移",
    note: "用 data-tideglass-backdrop 标记同源图片或可读取的画布。请替换示例中的 /photo.jpg。取样失败时使用透明模糊，减少动态模式下保留点击。",
    initial: {},
    react:
      '<div style={{position:"relative"}}>\n  <img src="/photo.jpg" alt="" data-tideglass-backdrop="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>\n  <Ripple label="点按水面"/>\n</div>',
    vue: '<div style="position:relative">\n  <img src="/photo.jpg" alt="" data-tideglass-backdrop style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"/>\n  <Ripple label="点按水面"/>\n</div>',
    render({ C, el, wrap }) {
      return wrap("ripple-demo", el(C, { label: "点按水面" }));
    },
  },
];
