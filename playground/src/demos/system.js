export const system = [
  {
    id: "Brightness",
    title: "亮度调节",
    icon: "M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
    hint: "上下拖动调节预览亮度，不改变设备设置",
    note: "上下拖动或用方向键调节亮度。组件只输出数值，由应用决定如何应用亮度。",
    initial: { brightness: 68 },
    binding: ["value", "65"],
    react: '<Brightness value={value} onValueChange={setValue} label="亮度" />',
    vue: '<Brightness v-model:value="value" label="亮度" />',
    render({ C, ui, el, wrap, set }) {
      return wrap(
        "bright-controls",
        el(C, { value: ui.brightness, onValueChange: (brightness) => set({ brightness }) }),
        el("output", {}, ui.brightness + "%"),
      );
    },
  },
  {
    id: "TideLens",
    title: "回弹透镜",
    icon: "M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0ZM7 12a5 5 0 0 1 5-5",
    hint: "拖动透镜，松手观察回弹",
    note: "拖动玻璃透镜，松手回到中心。将图片路径换成自己的同源图片。在父元素设置 --tg-motion 和 --tg-zoom。",
    initial: {},
    react:
      '<div style={{ position: "relative", height: 240 }}>\n  <img data-tideglass-backdrop="" alt="" src="/photo.jpg"\n    style={{ width: "100%", height: "100%", objectFit: "cover" }} />\n  <TideLens label="拖动透镜">✦</TideLens>\n</div>',
    vue: '<div style="position:relative;height:240px">\n  <img data-tideglass-backdrop alt="" src="/photo.jpg"\n    style="width:100%;height:100%;object-fit:cover">\n  <TideLens label="拖动透镜">✦</TideLens>\n</div>',
    render({ C, el, cls }) {
      return el(C, { label: "拖动透镜" }, el("span", cls("grip")));
    },
  },
];
