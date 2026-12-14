const places = [
  ["A", "阿尔卑斯", "安纳西"],
  ["B", "冰川湾", "白马村"],
  ["C", "长白山", "茶卡盐湖"],
  ["D", "大理", "稻城"],
  ["F", "富士山", "翡翠湖"],
  ["H", "禾木", "海螺沟"],
  ["J", "九寨沟", "金泽"],
  ["K", "喀纳斯", "库克山"],
  ["L", "泸沽湖", "洛杉矶"],
  ["S", "塞里木湖", "上高地"],
  ["X", "西湖", "雪乡"],
  ["Y", "玉龙雪山", "伊犁"],
];
const alphabet = places.map((item) => item[0]);
const photo = { alt: "雪山与湖畔的晚霞" };
export const inspection = [
  {
    id: "Magnifier",
    title: "水滴放大镜",
    icon: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6M7 10h6m-3-3v6",
    hint: "按住图片或文字移动，松开收回。键盘用回车和方向键",
    note: "传入 src 与 alt 或 text。zoom 控制放大倍数，diameter 控制透镜大小。",
    initial: { text: false },
    react: '<Magnifier src="/photo.jpg" alt="雪山" zoom={2.4} />',
    vue: '<Magnifier src="/photo.jpg" alt="雪山" :zoom="2.4" />',
    render({ C, el, ui, set, wrap, btn, lake }) {
      return wrap(
        "stack wide",
        el(
          C,
          ui.text
            ? { text: "山间手记   06 · 16\n落日浸入山谷，风从湖面吹来。\n雪线之下，云影随水波缓缓散开。" }
            : { src: lake, ...photo, zoom: 2.4 },
        ),
        btn(ui.text ? "查看图片" : "放大文字", () => set({ text: !ui.text })),
      );
    },
  },
  {
    id: "ColorPicker",
    title: "玻璃取色器",
    icon: "M5 14 16 3l5 5L10 19l-7 2zM12 5l7 7M7 13l4 4",
    hint: "拖动查看像素，松手保留色值。按住 Shift 可微调",
    note: "取样来自图片原始像素。请使用同源或已允许跨域的图片，读取失败时触发 error。",
    initial: { hex: "" },
    react: '<ColorPicker src="/photo.jpg" alt="雪山" onPick={hex => console.log(hex)} />',
    vue: '<ColorPicker src="/photo.jpg" alt="雪山" @pick="hex => console.log(hex)" />',
    render({ C, el, lake, set }) {
      return el(C, { src: lake, ...photo, onPick: (hex) => set({ hex }) });
    },
  },
  {
    id: "ImageCompare",
    title: "图片对比",
    icon: "M12 2v20m-3-3H3V5h6m6 0h6v14h-6M6 12l2-2m-2 2 2 2m10-2-2-2m2 2-2 2",
    hint: "拖动玻璃分隔钮比较两侧，也可以使用方向键",
    note: "before 和 after 可分别传入图片地址。示例在左侧预览同一画面的黑白效果。",
    initial: { value: 47 },
    binding: ["amount", "47"],
    react: '<ImageCompare before="/before.jpg" after="/after.jpg" value={amount} onValueChange={setAmount} />',
    vue: '<ImageCompare before="/before.jpg" after="/after.jpg" v-model:value="amount" />',
    render({ C, el, ui, set, lake, wrap, btn }) {
      return wrap(
        "stack wide",
        el(C, {
          before: lake,
          after: lake,
          beforeLabel: "黑白",
          afterLabel: "原片",
          value: ui.value,
          onValueChange: (value) => set({ value }),
        }),
        wrap(
          "inline",
          ...[
            ["黑白", 100],
            ["居中", 50],
            ["原片", 0],
          ].map(([name, value]) => btn(name, () => set({ value }))),
        ),
      );
    },
  },
  {
    id: "ScrollIndicator",
    title: "液态滚动指示器",
    icon: "M7 3h5v18H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm12 0v18m-1-15h2v6h-2Z",
    hint: "滚动旅行清单，也可以拖动右侧的玻璃滑块",
    note: "保留原生触摸与键盘滚动。alwaysVisible 可保持滑块常驻。强制颜色模式下还原系统滚动条。",
    initial: { always: false },
    react:
      '<ScrollIndicator label="旅行清单" height={240}>{Array.from({length:32},(_,i)=><p key={i}>第 {i+1} 站</p>)}</ScrollIndicator>',
    vue: '<ScrollIndicator label="旅行清单" :height="240"><p v-for="i in 32" :key="i">第 {{i}} 站</p></ScrollIndicator>',
    render({ C, lib, el, wrap, cls, ui, set, btn, glyph }) {
      return wrap(
        "stack wide",
        el(
          lib.Glass,
          cls("tg-route-demo"),
          el(
            C,
            { label: "旅行清单", height: 238, alwaysVisible: ui.always },
            ...places.map(([, a, b], i) =>
              el(
                "div",
                { ...cls("tg-stop-demo"), key: a },
                glyph(i % 2 ? "map" : "compass"),
                el("span", {}, a),
                el("small", {}, b),
              ),
            ),
          ),
        ),
        btn(ui.always ? "空闲隐藏" : "始终显示", () => set({ always: !ui.always })),
      );
    },
  },
  {
    id: "IndexBar",
    title: "快速索引",
    icon: "M4 5h10M4 12h7M4 19h10m5-16v18m-2-9h4",
    hint: "拖动右侧字母快速定位，或用键盘输入首字母",
    note: "items 支持任意短标签。选中时触发 valueChange，可同步列表分组。",
    initial: { letter: "H" },
    binding: ["letter", '"H"'],
    setup: "const items=" + JSON.stringify(alphabet) + ";",
    react: "<IndexBar items={items} value={letter} onValueChange={setLetter}/>",
    vue: '<IndexBar :items="items" v-model:value="letter" />',
    render({ C, lib, el, ui, cls, wrap, set }) {
      const [key, a, b] = places[alphabet.indexOf(ui.letter)];
      return wrap(
        "tg-index-demo",
        el(
          lib.Glass,
          cls("tg-place-demo"),
          el("div", { key }, el("strong", {}, key), el("span", {}, a), el("span", {}, b)),
        ),
        el(C, { items: alphabet, value: ui.letter, onValueChange: (letter) => set({ letter }) }),
      );
    },
  },
];
