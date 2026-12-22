const people = [
  { name: "林溪", fallback: "林" },
  { name: "周舟", fallback: "周" },
  { name: "安晴", fallback: "安" },
  { name: "陈宇", fallback: "陈" },
  { name: "小禾", fallback: "禾" },
  { name: "知秋", fallback: "秋" },
];
const person = JSON.stringify(people, null, 2);
export const advancedControls = [
  {
    id: "Avatar",
    title: "头像",
    icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-9 8a9 9 0 0 1 18 0z",
    hint: "切换头像大小和人物，检查无照片时的姓名缩写",
    note: "头像带有可访问姓名标签，图像加载失败会回到文字占位。",
    initial: { person: 0, size: "lg" },
    react: '<Avatar name="林溪" size="lg" fallback="林" />',
    vue: '<Avatar name="林溪" size="lg" fallback="林" />',
    render({ C, el, ui, set, wrap, btn, hint }) {
      return wrap(
        "stack",
        el(C, { ...people[ui.person], size: ui.size }),
        hint(people[ui.person].name + " · " + ui.size),
        wrap(
          "row",
          btn("换一位", () => set({ person: (ui.person + 1) % people.length })),
          btn("切换大小", () => set({ size: ui.size === "lg" ? "sm" : "lg" })),
        ),
      );
    },
  },
  {
    id: "AvatarGroup",
    title: "头像组",
    icon: "M7 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6M17 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6M1 20a6 6 0 0 1 12 0m-2 0a6 6 0 0 1 12 0",
    hint: "增减展示人数，查看玻璃头像堆叠与溢出计数",
    note: "max 可限制展示数量，超出成员用 +N 表示。",
    initial: { max: 4 },
    binding: ["max", "4"],
    setup: "const people = " + person + ";",
    react: '<AvatarGroup items={people} max={max} aria-label="旅行成员" />',
    vue: '<AvatarGroup :items="people" :max="max" aria-label="旅行成员" />',
    render({ C, el, ui, set, wrap, btn, hint }) {
      return wrap(
        "stack",
        el(C, { items: people, max: ui.max, size: "lg", "aria-label": "旅行成员" }),
        hint("共 " + people.length + " 位旅行成员"),
        wrap(
          "row",
          btn("减少展示", () => set({ max: Math.max(1, ui.max - 1) })),
          btn("增加展示", () => set({ max: Math.min(people.length, ui.max + 1) })),
        ),
      );
    },
  },
  {
    id: "Rating",
    title: "星级评分",
    icon: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
    hint: "点击或使用方向键评分，观察星星的玻璃按压",
    note: "通过 value 控制评分，支持 roving focus、只读和禁用状态。",
    initial: { score: 3, readOnly: false },
    binding: ["value", "3"],
    react: '<Rating value={value} onValueChange={setValue} label="体验评分" />',
    vue: '<Rating v-model:value="value" label="体验评分" />',
    render({ C, el, ui, set, wrap, hint, btn }) {
      return wrap(
        "stack",
        el(C, {
          value: ui.score,
          readOnly: ui.readOnly,
          onValueChange: (score) => set({ score }),
          label: "体验评分",
          size: "lg",
        }),
        hint(`${ui.score} / 5 · ${ui.readOnly ? "只读" : "可编辑"}`),
        btn(ui.readOnly ? "允许评分" : "设为只读", () => set({ readOnly: !ui.readOnly })),
      );
    },
  },
  {
    id: "NumberInput",
    title: "数值输入",
    icon: "M4 6h16v12H4zM7 10h4m3 0h4m-2-2v4",
    hint: "输入小数、点击加减或按方向键，试试超过上限后的校正",
    note: "min/max 约束数值，step 设定步长，保留原生输入和表单语义。",
    initial: { value: 2.5 },
    binding: ["value", "2.5"],
    react: '<NumberInput value={value} onValueChange={setValue} min={0} max={10} step={0.5} label="缩放比例" />',
    vue: '<NumberInput v-model:value="value" :min="0" :max="10" :step="0.5" label="缩放比例" />',
    render({ C, el, ui, set, wrap, hint }) {
      return wrap(
        "stack",
        el(C, {
          value: ui.value,
          onValueChange: (value) => set({ value }),
          label: "缩放比例",
          min: 0,
          max: 10,
          step: 0.5,
          size: "lg",
        }),
        hint("缩放比例 · " + ui.value + "×"),
      );
    },
  },
  {
    id: "HoverCard",
    title: "悬浮信息卡",
    icon: "M4 4h16v13H8l-4 4zm4 4h8m-8 4h6",
    hint: "悬停或聚焦联系人显示详情，点击触屏或按 Escape 操作",
    note: "支持焦点、触摸、外部点击和延迟关闭，浮层可包含交互内容。",
    initial: { following: false },
    react: '<HoverCard trigger="林溪"><strong>林溪 · 旅行摄影</strong></HoverCard>',
    vue: '<HoverCard trigger="林溪"><strong>林溪 · 旅行摄影</strong></HoverCard>',
    render({ C, lib, el, ui, set, wrap }) {
      return wrap(
        "stack wide",
        el(
          C,
          { trigger: "林溪 · 查看资料" },
          el(
            "div",
            { style: { display: "grid", gap: "12px", textAlign: "left" } },
            el(lib.Avatar, { name: "林溪", fallback: "林", size: "lg" }),
            el("strong", {}, "林溪 · 旅行摄影"),
            el("span", {}, "分享山湖与日常，每天一张自然照片。"),
            el(lib.Button, { onClick: () => set({ following: !ui.following }) }, ui.following ? "已关注" : "关注"),
          ),
        ),
      );
    },
  },
];
