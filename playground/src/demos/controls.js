const periods = [
  { value: "day", label: "日" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
];

export const controls = [
  {
    id: "Button",
    title: "玻璃按钮",
    icon: "M19 11V8q0-3-3-3H5Q2 5 2 8v6q0 3 3 3h5m2-6 10 4-4 1.5L16 21Z",
    hint: "按住并拖动按钮，松开后查看保存反馈",
    note: "支持玻璃、填充、加载和禁用状态。按住后拖动可感受玻璃拉伸。",
    initial: { saving: false, saved: false },
    binding: ["busy", "false"],
    action: "save",
    react: "<Button loading={busy} onClick={save}>保存</Button>",
    vue: '<Button :loading="busy" @click="save">保存</Button>',
    render({ C, ui, el, set, schedule }) {
      return el(
        C,
        {
          variant: "glass",
          size: "lg",
          loading: ui.saving,
          onClick: () => {
            set({ saving: true, saved: false });
            schedule(() => {
              set({ saving: false, saved: true });
              schedule(() => set({ saved: false }), 1700);
            }, 1200);
          },
        },
        ui.saved ? "✓ 已保存" : ui.saving ? "保存中" : "保存修改",
      );
    },
  },
  {
    id: "Slider",
    title: "滑杆",
    icon: "M2 12h9m8 0h3m-3 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    hint: "拖动滑块，或使用方向键调节音量",
    note: "拖动滑块或用方向键调节数值。支持 min、max、step 与 disabled。",
    initial: { volume: 65 },
    binding: ["value", "45"],
    react: '<Slider value={value} onValueChange={setValue} aria-label="音量" />',
    vue: '<Slider v-model:value="value" aria-label="音量" />',
    render({ C, lib, v, ui, el, cls, set }) {
      return el(
        lib.Glass,
        { variant: "clear", ...cls("volume") },
        el(
          "svg",
          { width: 26, height: 26, viewBox: "0 0 24 24", "aria-hidden": "true", fill: "currentColor" },
          el("path", { d: "M3 8h4l5-4q1-.7 1 1v14q0 1.7-1 1l-5-4H3q-1 0-1-1V9q0-1 1-1" }),
          el("path", {
            fill: "none",
            stroke: "currentColor",
            ...(v ? { "stroke-width": 1.8, "stroke-linecap": "round" } : { strokeWidth: 1.8, strokeLinecap: "round" }),
            d:
              ui.volume === 0
                ? "m17 10 5 5m-5 0 5-5"
                : ui.volume < 50
                  ? "M16 9q3 3 0 6"
                  : "M16 9q3 3 0 6M19 6q6 6 0 12",
          }),
        ),
        el(C, { "aria-label": "音量", value: ui.volume, onValueChange: (volume) => set({ volume }) }),
        el("output", {}, ui.volume + "%"),
      );
    },
  },
  {
    id: "Switch",
    title: "开关",
    icon: "M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6Zm10 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
    hint: "按住滑块，左右拖动观察轨道在玻璃中的弯折",
    note: "轻点或拖动切换状态。控件需要一个清楚的可访问名称。",
    initial: { notification: true },
    binding: ["enabled", "true"],
    react: '<Switch checked={enabled} onCheckedChange={setEnabled} aria-label="通知" />',
    vue: '<Switch v-model:checked="enabled" aria-label="通知" />',
    render({ C, ui, el, wrap, hint, set }) {
      return wrap(
        "stack switch-demo",
        el(C, {
          checked: ui.notification,
          onCheckedChange: (notification) => set({ notification }),
          "aria-label": "通知",
        }),
        hint(ui.notification ? "通知已开启" : "通知已关闭"),
      );
    },
  },
  {
    id: "SegmentedControl",
    title: "分段选择",
    icon: "M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3Zm4 0v14m6-14v14",
    hint: "点击选项，或按住选中项左右滑动",
    note: "在少量互斥选项之间切换，按住选择器可在选项间滑动。",
    initial: { period: "week" },
    binding: ["period", '"week"'],
    setup: 'const items = [{ value: "day", label: "日" }, { value: "week", label: "周" }];',
    react: '<SegmentedControl items={items} value={period} onValueChange={setPeriod} aria-label="周期" />',
    vue: '<SegmentedControl :items="items" v-model:value="period" aria-label="周期" />',
    render({ C, ui, el, set }) {
      return el(C, {
        items: periods,
        value: ui.period,
        onValueChange: (period) => set({ period }),
        "aria-label": "周期",
        size: "lg",
      });
    },
  },
  {
    id: "Stepper",
    title: "步进器",
    icon: "M2 12h6m7 0h7m-3.5-3.5v7M12 5v14",
    hint: "点按或长按加减按钮，调整份数",
    note: "单击或长按增减按钮。min 和 max 决定可选范围。",
    initial: { count: 3 },
    binding: ["value", "3"],
    react: '<Stepper min={0} max={10} value={value} onValueChange={setValue} aria-label="份数" />',
    vue: '<Stepper :min="0" :max="10" v-model:value="value" aria-label="份数" />',
    render({ C, ui, el, wrap, set }) {
      return wrap(
        "stack",
        el("output", {}, ui.count + " 份"),
        el(C, {
          min: 0,
          max: 10,
          value: ui.count,
          onValueChange: (count) => set({ count }),
          "aria-label": "份数",
          size: "lg",
        }),
      );
    },
  },
  {
    id: "Dialog",
    title: "对话框",
    icon: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm-2 5h18m-5 7h2",
    hint: "打开对话框，按 Esc 或点击外部关闭",
    note: "使用受控开关。确认、取消、点击外部或按 Escape 都能关闭对话框。",
    initial: { dialog: false, confirmed: false },
    binding: ["open", "false"],
    imports: "Button, Dialog",
    react:
      '<>\n  <Button onClick={() => setOpen(true)}>打开对话框</Button>\n  <Dialog open={open} onOpenChange={setOpen} title="保存修改？"\n    actions={<Button onClick={() => setOpen(false)}>确认</Button>} />\n</>',
    vue: '<Button @click="open = true">打开对话框</Button>\n<Dialog v-model:open="open" title="保存修改？">\n  <template #actions>\n    <Button @click="open = false">确认</Button>\n  </template>\n</Dialog>',
    render({ C, lib, ui, el, cls, wrap, hint, set }) {
      const actions = el(
        "div",
        cls("inline"),
        el(lib.Button, { onClick: () => set({ dialog: false }) }, "取消"),
        el(lib.Button, { variant: "filled", onClick: () => set({ dialog: false, confirmed: true }) }, "确认"),
      );
      return wrap(
        "stack",
        el(lib.Button, { size: "lg", onClick: () => set({ dialog: true, confirmed: false }) }, "打开对话框"),
        ui.confirmed ? hint("已确认") : null,
        el(C, {
          open: ui.dialog,
          title: "保存当前预设？",
          description: "这里只演示确认与取消交互。",
          actions,
          onOpenChange: (dialog) => set({ dialog }),
        }),
      );
    },
  },
];
