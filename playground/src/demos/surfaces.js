import { cover } from "./studio-assets.js";
const tools = [
  ["home", "首页"],
  ["compass", "探索"],
  ["heart", "收藏"],
  ["chat", "消息"],
  ["profile", "我的"],
];
const list = JSON.stringify(tools.map(([value, label]) => ({ value, label })));
export const surfaces = [
  {
    id: "Dock",
    title: "弹性 Dock 栏",
    icon: "M2 8h20v10H2zM6 12v2m6-5v5m6-2v2",
    hint: "移动指针观察相邻图标，点按切换，也可用方向键选择",
    note: "items 包含 value、label 和可选 icon。value 表示当前项目，select 返回选中的标识。方向键移动焦点，按回车确认。",
    initial: { selected: "compass" },
    binding: ["selected", '"compass"'],
    setup: "const items=" + list + ";",
    react: "<Dock items={items} value={selected} onSelect={setSelected}/>",
    vue: '<Dock :items="items" :value="selected" @select="selected=$event"/>',
    render({ C, ui, el, wrap, set, glyph }) {
      const items = tools.map(([value, label]) => ({ value, label, icon: glyph(value) }));
      return wrap("stack wide", el(C, { items, value: ui.selected, onSelect: (selected) => set({ selected }) }));
    },
  },
  {
    id: "RangeSlider",
    title: "区间滑杆",
    icon: "M2 12h3m6 0h2m6 0h3M5 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0m8 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
    hint: "分别拖动两个端点，或按 Tab 后用方向键调整",
    note: "value 是一对有序数值。支持 min、max、step 和 disabled。两个滑块分别具有动态边界，重合后仍能向两侧拖开。",
    initial: { pair: [18, 74] },
    usesState: true,
    setup: {
      react: "const [pair,setPair]=useState<[number,number]>([18,74]);",
      vue: "const pair=ref<[number,number]>([18,74]);",
    },
    react: "<RangeSlider value={pair} onValueChange={setPair} step={2} />",
    vue: '<RangeSlider v-model:value="pair" :step="2"/>',
    render({ C, ui, el, wrap, set, btn }) {
      return wrap(
        "stack wide",
        el("output", {}, ui.pair.join("  –  ")),
        el(C, { value: ui.pair, step: 2, onValueChange: (pair) => set({ pair }) }),
        wrap(
          "inline",
          btn("重合", () => set({ pair: [50, 50] })),
          btn("全部", () => set({ pair: [0, 100] })),
        ),
      );
    },
  },
  {
    id: "TimerDial",
    title: "计时圆盘",
    icon: "M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M9 2h6m-3 4V2m6 6 2-2m-8 8 3-4",
    hint: "沿圆周设定时间，开始后可暂停或重置",
    note: "duration 和 max 均按秒传入。调整时长或上限会重置计时。结束时触发一次 finish。演示中的圆盘一圈为 5 分钟。",
    initial: { duration: 90, run: 0 },
    react: '<TimerDial duration={90} max={300} onFinish={()=>console.log("计时结束")}/>',
    vue: '<TimerDial :duration="90" :max="300" @finish="done"/>',
    setup: { vue: 'function done(){ console.log("计时结束") }' },
    render({ C, ui, el, wrap, set, btn }) {
      const choose = (n) => set({ duration: n, run: ui.run + 1 });
      return wrap(
        "stack wide",
        el(C, { duration: ui.duration, max: 300, key: ui.run }),
        wrap(
          "inline",
          btn("5 秒", () => choose(5)),
          btn("1 分钟", () => choose(60)),
          btn("3 分钟", () => choose(180)),
        ),
      );
    },
  },
  {
    id: "LiquidMerge",
    title: "液滴融合",
    icon: "M10 8a5 5 0 1 0 0 8q2-2 4 0a5 5 0 1 0 0-8q-2 2-4 0Z",
    hint: "将水滴向中间拖动，观察接触处的折射变化",
    note: "value 为 0 时分离、100 时完全融合。请将 /photo.jpg 替换成可读取的同源背景，使用 data-tideglass-backdrop 标记。无法取样时回退到透明模糊。",
    initial: { amount: 58 },
    binding: ["amount", "58"],
    react:
      '<div style={{position:"relative",width:"min(420px,100%)"}}>\n  <img src="/photo.jpg" alt="" data-tideglass-backdrop="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>\n  <LiquidMerge value={amount} onValueChange={setAmount}/>\n</div>',
    vue: '<div style="position:relative;width:min(420px,100%)">\n  <img src="/photo.jpg" alt="" data-tideglass-backdrop style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"/>\n  <LiquidMerge v-model:value="amount"/>\n</div>',
    render({ C, ui, el, wrap, set, btn }) {
      return wrap(
        "stack merge-demo",
        el(C, { value: ui.amount, onValueChange: (amount) => set({ amount }) }),
        wrap(
          "inline",
          btn("分离", () => set({ amount: 0 })),
          btn("相接", () => set({ amount: 58 })),
          btn("融合", () => set({ amount: 100 })),
        ),
      );
    },
  },
  {
    id: "Popover",
    title: "悬浮气泡",
    icon: "M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
    hint: "点按打开气泡，切换选项，点击外部或按 Esc 关闭",
    note: "气泡跟随触发器，在空间不足时换向。label 是按钮名，title 是浮层标题，子内容可放任意控件。",
    initial: { notify: true },
    react: '<Popover label="提醒偏好" title="通知">仅接收重要提醒</Popover>',
    vue: '<Popover label="提醒偏好" title="通知">仅接收重要提醒</Popover>',
    render({ C, ui, el, lib, wrap, set }) {
      return el(
        C,
        { label: ui.notify ? "提醒已开启" : "提醒已关闭", title: "提醒偏好" },
        wrap(
          "alert-row",
          "活动通知",
          el(lib.Switch, {
            "aria-label": "活动通知",
            checked: ui.notify,
            onCheckedChange: (notify) => set({ notify }),
          }),
        ),
      );
    },
  },
  {
    id: "SharedSurface",
    title: "跨容器形变",
    icon: "M3 13h8v8H3zM5 9V3h16v16h-6M10 14l7-7m-6 0h6v6",
    hint: "点击缩略卡片展开详情，关闭时回到原位",
    note: "通过 label、title、artwork 定义触发卡片和详情。展开前测量两个容器的位置，减少动态效果时直接切换。",
    initial: { favorite: false },
    binding: ["saved", "false"],
    react:
      '<SharedSurface label="潮汐来信" artwork="/photo.jpg">\n  <button onClick={()=>setSaved(!saved)}>{saved?"移出收藏":"收藏"}</button>\n</SharedSurface>',
    vue: '<SharedSurface label="潮汐来信" artwork="/photo.jpg">\n  <button @click="saved=!saved">{{saved?"移出收藏":"收藏"}}</button>\n</SharedSurface>',
    render({ C, ui, el, lib, wrap, set, glyph }) {
      return el(
        C,
        { label: "潮汐来信", artwork: cover(0) },
        wrap(
          "story-body",
          el("p", {}, "傍晚六点，最后一班渡船驶出港口。海面上还留着一条橘色的光。"),
          el(
            lib.Button,
            { onClick: () => set({ favorite: !ui.favorite }) },
            glyph("heart"),
            ui.favorite ? "已收藏" : "收藏",
          ),
        ),
      );
    },
  },
];
