const cues = {
  bounce: "回弹",
  shake: "轻震",
  pulse: "脉动",
  lift: "跃起",
  wiggle: "摇摆",
  squish: "挤压",
};
function cueCode({ effect, intensity = 1 }) {
  return {
    react: `<MotionCue effect="${effect}" trigger={count} intensity={${intensity}}>
  <PressSurface onClick={()=>setCount(n=>n+1)}>轻触</PressSurface>
</MotionCue>`,
    vue: `<MotionCue effect="${effect}" :trigger="count" :intensity="${intensity}">
  <PressSurface @click="count++">轻触</PressSurface>
</MotionCue>`,
  };
}
function numberCode({ decimals, cents = 99900, duration = 395 }) {
  const step = decimals ? "0.01" : "1";
  return {
    binding: ["count", String(cents / 100)],
    react: `<RollingNumber value={count} decimals={${decimals}} duration={${duration}} announce />
<PressSurface onClick={()=>setCount(n=>n+${step})}>增加</PressSurface>`,
    vue: `<RollingNumber :value="count" :decimals="${decimals}" :duration="${duration}" announce />
<PressSurface @click="count+=${step}">增加</PressSurface>`,
  };
}
function flightCode({ reversed, slow }) {
  const end = reversed ? "start" : "end";
  const start = reversed ? "end" : "start";
  const duration = slow ? 2100 : 780;
  return {
    react: `<div style={{display:"grid",gap:120}}>
  <span id="trip-count" style={{justifySelf:"${end}"}}>行程 <RollingNumber value={count} announce /></span>
  <div style={{justifySelf:"${start}"}}>
    <FlyToTarget targetId="trip-count" trigger={count} size={48} duration={${duration}}>
      <PressSurface onClick={()=>setCount(n=>n+1)}>加入行程</PressSurface>
    </FlyToTarget>
  </div>
</div>`,
    vue: `<div style="display:grid;gap:120px">
  <span id="trip-count" style="justify-self:${end}">行程 <RollingNumber :value="count" announce /></span>
  <div style="justify-self:${start}">
    <FlyToTarget target-id="trip-count" :trigger="count" :size="48" :duration="${duration}">
      <PressSurface @click="count++">加入行程</PressSurface>
    </FlyToTarget>
  </div>
</div>`,
  };
}
const taskSource =
  "function submit(signal:AbortSignal) {\n  return new Promise<void>((resolve, reject)=>{\n    const timer=setTimeout(resolve, 1600);\n    signal.addEventListener('abort',()=>{\n      clearTimeout(timer);\n      reject(signal.reason);\n    }, {once:true});\n  });\n}";
function submitDemo(signal, fail) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => (fail ? reject(new Error("模拟中断")) : resolve()), 1600);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}
export const motionTools = [
  {
    id: "MotionCue",
    title: "通用动效",
    icon: "M2 12h4l4-8 4 16 4-8h4",
    hint: "点按中央按钮，或切换六种反馈。试试连续点击，观察回弹和轻震",
    note: "用 MotionCue 包裹已有控件，每次改变 trigger 就播放一次。effect 选择动作，intensity 控制幅度，范围 0 到 1.5。保留内层的焦点、输入和变换。",
    initial: { count: 0, effect: "bounce", intensity: 1 },
    imports: "MotionCue, PressSurface",
    binding: ["count", "0"],
    ...cueCode({ effect: "bounce" }),
    codeFor: cueCode,
    render({ C, lib, el, wrap, ui, set, cls, glyph }) {
      const play = (effect) => set({ effect, count: ui.count + 1 });
      return wrap(
        "cue-demo",
        el(
          C,
          { trigger: ui.count, effect: ui.effect, intensity: ui.intensity },
          el(lib.PressSurface, { onClick: () => play(ui.effect) }, glyph("heart"), "轻触"),
        ),
        el(
          "div",
          { ...cls("cue-presets"), role: "group", "aria-label": "反馈动作" },
          ...Object.entries(cues).map(([key, label]) =>
            el("button", { type: "button", key, "aria-pressed": ui.effect === key, onClick: () => play(key) }, label),
          ),
        ),
        el(
          "div",
          { ...cls("cue-strength"), role: "group", "aria-label": "动作幅度" },
          ...[
            [0.5, "轻柔"],
            [1, "自然"],
            [1.5, "明显"],
          ].map(([n, text]) =>
            el(
              "button",
              {
                type: "button",
                key: n,
                "aria-pressed": ui.intensity === n,
                onClick: () => set({ intensity: n, count: ui.count + 1 }),
              },
              text,
            ),
          ),
        ),
      );
    },
  },
  {
    id: "RollingNumber",
    title: "数字滚动",
    icon: "M6 7l3-2v14m5-12c3-3 8-2 6 3l-6 9h7M2 4v16",
    hint: "从 999 开始加减，查看进位和退位。切换到小数后还能按分位调整",
    note: "按数位滚动。duration 指定毫秒数，0 可关闭滚动。decimals 控制小数位，locale 和 grouping 控制数字格式。announce 只播报最终文本，频繁刷新的读数建议保持关闭。",
    initial: { cents: 99900, decimals: 0, duration: 395 },
    imports: "RollingNumber, PressSurface",
    ...numberCode({ decimals: 0 }),
    codeFor: numberCode,
    render({ C, ui, el, wrap, btn, set, lib, glyph, cls, options }) {
      const amount = ui.decimals ? 1 : 100;
      const add = (n) => set({ cents: Math.max(-9999900, Math.min(9999900, ui.cents + n)) });
      return wrap(
        "stack feedback-demo number-demo",
        el(
          lib.Glass,
          cls("tg-plaque number-board"),
          el("span", {}, ui.decimals ? "今日里程 · km" : "徒步步数"),
          el(C, { value: ui.cents / 100, decimals: ui.decimals, duration: ui.duration, announce: true }),
        ),
        wrap(
          "inline",
          el(lib.PressSurface, { "aria-label": "减少", onClick: () => add(-amount) }, glyph("minus")),
          btn("＋100", () => add(10000)),
          el(lib.PressSurface, { "aria-label": "增加", onClick: () => add(amount) }, glyph("plus")),
        ),
        options("滚动时长", { 0: "即时", 135: "快速", 395: "自然" }, String(ui.duration), (duration) =>
          set({ duration: Number(duration) }),
        ),
        btn(ui.decimals ? "显示整数" : "保留两位小数", () =>
          set({
            decimals: ui.decimals ? 0 : 2,
            cents: ui.decimals ? Math.round(ui.cents / 100) * 100 : ui.cents + 99,
          }),
        ),
      );
    },
  },
  {
    id: "FlyToTarget",
    title: "水滴飞入",
    icon: "M2 18q4-22 17-9m-6 1 7 1-1-7M4 20a2 2 0 1 1 0-4 2 2 0 1 1 0 4ZM19 20h3",
    hint: "将地点加入行程，水滴会飞向右上角的计数器。也可以切换目标方向",
    note: "将组件放在触发按钮外，targetId 指向同一页面内的目标，trigger 改变时起飞。duration 和 size 可调整时长与直径。动画会在滚动、重置或目标消失时停止。",
    initial: { count: 0, reversed: false, slow: false },
    binding: ["count", "0"],
    imports: "FlyToTarget, RollingNumber, PressSurface",
    ...flightCode({ reversed: false, slow: false }),
    codeFor: flightCode,
    render({ C, ui, el, wrap, lib, cls, glyph, set, btn }) {
      const names = ["白沙湾", "青屿灯塔", "望潮台", "山湖营地", "西岸码头"];
      return wrap(
        "stack feedback-demo",
        el(
          "div",
          { ...cls("flight-demo"), "data-reversed": ui.reversed ? "yes" : "no" },
          el(
            lib.Glass,
            { ...cls("tg-plaque"), id: "trip-count" },
            glyph("map"),
            "行程",
            el(lib.RollingNumber, { value: ui.count, announce: true }),
          ),
          el(
            C,
            { trigger: ui.count, targetId: "trip-count", size: 48, duration: ui.slow ? 2100 : 780 },
            el(
              lib.PressSurface,
              { onClick: () => set({ count: ui.count + 1 }) },
              glyph("plus"),
              "加入" + names[ui.count % names.length],
            ),
          ),
        ),
        wrap(
          "inline",
          btn("交换方向", () => set({ reversed: !ui.reversed })),
          btn(ui.slow ? "正常速度" : "慢动作", () => set({ slow: !ui.slow })),
        ),
      );
    },
  },
  {
    id: "ActionButton",
    title: "异步操作按钮",
    icon: "M12 3a9 9 0 1 0 9 9M8 11l4 4 9-10",
    hint: "提交行程，等待中可取消。勾选模拟失败后再次点击即可重试",
    note: "action 接收 AbortSignal 并返回 Promise。成功以任务完成为准，失败保留重试入口。默认拦截重复提交，显式传入 cancelable 时允许取消。示例仅模拟耗时。",
    initial: { fail: false, state: "idle" },
    transient: true,
    setup: taskSource,
    react: '<ActionButton label="提交行程" action={submit} successLabel="已提交" cancelable />',
    vue: '<ActionButton label="提交行程" :action="submit" success-label="已提交" cancelable />',
    render({ C, lib, el, ui, set, cls, wrap }) {
      return wrap(
        "stack feedback-demo action-demo",
        el(C, {
          label: "提交行程",
          successLabel: "已提交",
          cancelable: true,
          action: (signal) => submitDemo(signal, ui.fail),
          onStateChange: (state) => set(state === "error" ? { state, fail: false } : { state }),
        }),
        el(
          "label",
          cls("mini tg-flow-check"),
          el(lib.Checkbox, {
            checked: ui.fail,
            disabled: ui.state === "pending",
            onCheckedChange: (fail) => set({ fail }),
          }),
          "模拟下次失败",
        ),
      );
    },
  },
];
