const request = "await new Promise(resolve => setTimeout(resolve, 900));";
const lazySetup = {
  react:
    "const [ready, setReady] = useState(false);\nconst [error, setError] = useState(false);\nasync function load() {\n  setError(false);\n  try {\n    " +
    request +
    "\n    setReady(true);\n  } catch { setError(true); }\n}",
  vue:
    "const ready = ref(false);\nconst error = ref(false);\nasync function load() {\n  error.value = false;\n  try {\n    " +
    request +
    "\n    ready.value = true;\n  } catch { error.value = true; }\n}",
};

export const motion = [
  {
    id: "LiquidLoader",
    title: "液滴加载",
    icon: "M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3",
    hint: "暂停或继续播放，观察液滴的聚合与分离",
    note: "无明确结束时间的等待动画。paused 可暂停旋转与液滴聚合。",
    initial: { paused: false },
    react: '<LiquidLoader label="正在同步" paused={false} />',
    vue: '<LiquidLoader label="正在同步" :paused="false" />',
    render({ C, ui, el, wrap, btn, set }) {
      return wrap(
        "stack",
        el(C, { paused: ui.paused, label: "正在同步" }),
        btn(ui.paused ? "继续播放" : "暂停动画", () => set({ paused: !ui.paused })),
      );
    },
  },
  {
    id: "LiquidProgress",
    title: "液态进度条",
    icon: "M6 8h12a4 4 0 0 1 0 8H6a4 4 0 0 1 0-8Zm0 4h7",
    hint: "播放上传进度，或切换到不定进度",
    note: "value 以百分比表示，超出范围时自动截断。省略 value 即显示等待动画。",
    initial: { progress: 64 },
    binding: ["value", "60"],
    react: '<LiquidProgress value={value} label="上传" />',
    vue: '<LiquidProgress :value="value" label="上传" />',
    render({ C, ui, el, wrap, btn, set, schedule, cancel }) {
      function play() {
        let n = 0;
        function next() {
          set({ progress: n });
          if (n < 100) {
            n += 5;
            schedule(next, 135);
          }
        }
        cancel();
        next();
      }
      return wrap(
        "stack wide",
        el("output", {}, ui.progress == null ? "等待中" : ui.progress + "%"),
        el(C, { value: ui.progress, label: "上传进度" }),
        wrap(
          "inline",
          btn("播放进度", play),
          btn("不定进度", () => {
            cancel();
            set({ progress: undefined });
          }),
        ),
      );
    },
  },
  {
    id: "LazyReveal",
    title: "懒加载显现",
    icon: "M4 5h6m4 0h6M4 12h10m4 0h2M4 19h3m4 0h9",
    hint: "模拟成功或失败，观察同一块玻璃里的内容切换。失败后可点重试",
    note: "进入视口时触发一次加载。骨架、内容和失败提示共用同一块玻璃。ready 控制内容挂载，error 优先。重试由应用重新发起请求。",
    initial: { lazy: "pending" },
    setup: lazySetup,
    usesState: true,
    react:
      "<LazyReveal ready={ready} error={error} onEnter={load} onRetry={load}>\n  <strong>内容已加载</strong>\n</LazyReveal>",
    vue: '<LazyReveal :ready="ready" :error="error" @enter="load" @retry="load">\n  <strong>内容已加载</strong>\n</LazyReveal>',
    render({ C, lib, ui, el, cls, wrap, hint, set, schedule, cancel }) {
      function load() {
        set({ lazy: "pending" });
        schedule(() => set({ lazy: "ready" }), 1850);
      }
      function simulate(outcome) {
        cancel();
        if (ui.lazy !== outcome) {
          set({ lazy: outcome });
          return;
        }
        set({ lazy: "pending" });
        schedule(() => set({ lazy: outcome }), 650);
      }
      const loaded = wrap(
        "loaded",
        el(
          lib.Glass,
          { ...cls("tg-result-mark"), "data-tg-lens": "", variant: "clear", "aria-hidden": "true" },
          el("svg", { viewBox: "0 0 96 96" }, el("path", { pathLength: 1, d: "M25 49l15 15 31-33" })),
        ),
        wrap("caption", el("strong", {}, "TideGlass"), hint("内容已加载")),
      );
      return wrap(
        "stack wide",
        el(
          C,
          {
            ready: ui.lazy === "ready",
            error: ui.lazy === "error",
            onRetry: load,
            onEnter: () => {
              if (ui.lazy === "pending") schedule(() => set({ lazy: "ready" }), 1850);
            },
          },
          loaded,
        ),
        wrap(
          "inline lazy-actions",
          el(lib.Button, { onClick: load }, "重新加载"),
          el(lib.Button, { onClick: () => simulate("ready") }, "模拟成功"),
          el(lib.Button, { onClick: () => simulate("error") }, "模拟失败"),
        ),
      );
    },
  },
  {
    id: "FaceFeedback",
    title: "面容验证",
    icon: "M3 9V6q0-3 3-3h3m6 0h3q3 0 3 3v3m0 6v3q0 3-3 3h-3m-6 0H6q-3 0-3-3v-3M8 9v2m8-2v2m-7 4q3 3 6 0",
    hint: "选择验证结果，预览扫描和反馈动画",
    note: "由应用提供验证状态。组件只显示动画，不请求摄像头权限，也不收集生物特征。",
    initial: { face: "success" },
    setup: 'const state = "success";',
    react: "<FaceFeedback state={state} />",
    vue: '<FaceFeedback :state="state" />',
    render({ C, lib, ui, el, cls, wrap, set, schedule }) {
      const replay = (outcome) => {
        set({ face: "scanning" });
        schedule(() => set({ face: outcome }), 1450);
      };
      return wrap(
        "stack",
        el(C, { state: ui.face }),
        el(
          "span",
          { ...cls("hint"), "aria-hidden": "true" },
          { success: "验证成功", scanning: "正在验证…", error: "验证失败" }[ui.face],
        ),
        wrap(
          "inline",
          el(lib.Button, { onClick: () => replay("success") }, "模拟成功"),
          el(lib.Button, { onClick: () => replay("error") }, "模拟失败"),
        ),
      );
    },
  },
];
