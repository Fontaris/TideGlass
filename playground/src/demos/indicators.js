const cases = {
  empty: ["收藏的照片会显示在这里", "添加照片"],
  search: ["试试其他关键词，或清除筛选条件。", "清除筛选"],
  error: ["网络连接中断，请稍后重试。", "重新加载"],
};
export const indicators = [
  {
    id: "ProgressRing",
    title: "环形进度",
    icon: "M12 2a10 10 0 1 1-7 3M12 7v5l3 2",
    hint: "在等待、传输和完成之间切换",
    note: "省略 value 时表示进度未知，传入 0 至 100 时显示百分比。同一个圆环内切换状态，尺寸保持不变。",
    initial: { progress: 64 },
    react: '<ProgressRing value={64} label="离线下载" />',
    vue: '<ProgressRing :value="64" label="离线下载" />',
    render({ C, ui, el, wrap, btn, set, schedule, cancel }) {
      const show = (progress) => {
        cancel();
        set({ progress });
      };
      function play() {
        let n = 0;
        function tick() {
          show(n);
          if (n < 100) {
            n += 5;
            schedule(tick, 150);
          }
        }
        tick();
      }
      return wrap(
        "stack wide",
        el(C, { value: ui.progress, label: "离线下载" }),
        wrap(
          "inline",
          btn("等待", () => show(undefined)),
          btn("播放进度", play),
          btn("完成", () => show(100)),
        ),
      );
    },
  },
  {
    id: "Skeleton",
    title: "骨架屏",
    icon: "M3 5h7v7H3zM14 6h7m-7 5h7M3 17h18",
    hint: "切换占位行数，模拟内容就绪",
    note: "可选头像和 1 至 10 行占位。系统开启减少动态效果后停止呼吸动画。",
    initial: { ready: false, lines: 3 },
    react: '<Skeleton lines={3} avatar label="正在加载个人资料" />',
    vue: '<Skeleton :lines="3" avatar label="正在加载个人资料" />',
    render({ C, lib, ui, wrap, el, btn, set }) {
      return wrap(
        "stack wide",
        ui.ready
          ? el(lib.Card, { title: "fontaris", subtitle: "TideGlass · 组件设计" })
          : el(C, { lines: ui.lines, avatar: true }),
        wrap(
          "inline",
          btn(ui.ready ? "重新加载" : "显示内容", () => set({ ready: !ui.ready })),
          btn(ui.lines === 3 ? "五行占位" : "三行占位", () => set({ lines: ui.lines === 3 ? 5 : 3, ready: false })),
        ),
      );
    },
  },
  {
    id: "EmptyState",
    title: "空状态",
    icon: "M3 10l4-6h10l4 6v9H3zM3 11h5l2 3h4l2-3h5",
    hint: "切换空状态，点卡片上的操作恢复内容",
    note: "kind 可选 empty、search 或 error。通过 actionLabel 和回调提供下一步操作。",
    initial: { kind: "search", ready: false },
    react: '<EmptyState kind="search" description="试试其他关键词" />',
    vue: '<EmptyState kind="search" description="试试其他关键词" />',
    render({ C, ui, lib, el, wrap, btn, set }) {
      const [description, actionLabel] = cases[ui.kind];
      return wrap(
        "stack wide",
        ui.ready
          ? el(lib.Card, { title: "山间来信", subtitle: "已显示 1 张照片" })
          : el(C, { kind: ui.kind, description, actionLabel, onAction: () => set({ ready: true }) }),
        wrap(
          "inline",
          ...["空相册", "无结果", "失败"].map((s, i) =>
            btn(s, () => set({ kind: Object.keys(cases)[i], ready: false })),
          ),
        ),
      );
    },
  },
  {
    id: "Progress",
    title: "基础进度条",
    icon: "M3 9h18v6H3zM6 12h7",
    hint: "自定义总数为 8，逐项标记完成",
    note: "value 与 max 表示完成数和总数。省略 value 使用不定进度。",
    initial: { done: 3 },
    react: '<Progress value={3} max={8} aria-label="导入照片" />',
    vue: '<Progress :value="3" :max="8" aria-label="导入照片" />',
    render({ C, ui, el, wrap, btn, set }) {
      return wrap(
        "stack wide",
        el("output", {}, ui.done == null ? "准备中" : ui.done + " / 8"),
        el(C, { value: ui.done, max: 8, "aria-label": "导入照片" }),
        wrap(
          "inline",
          btn("等待", () => set({ done: undefined })),
          btn(ui.done === 8 ? "重新开始" : "导入一张", () => set({ done: ui.done === 8 ? 0 : (ui.done ?? 0) + 1 })),
        ),
      );
    },
  },
  {
    id: "Spinner",
    title: "小型加载指示",
    icon: "M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
    hint: "切换小、中、大三种尺寸",
    note: "为加载指示提供可读名称。任务结束后由应用移除。",
    initial: { size: "lg" },
    react: '<Spinner size="lg" aria-label="正在同步" />',
    vue: '<Spinner size="lg" aria-label="正在同步" />',
    render({ C, ui, lib, el, wrap, cls, btn, set }) {
      return wrap(
        "stack wide",
        el(lib.Glass, cls("badge-host"), el(C, { size: ui.size, "aria-label": "正在同步" }), "正在同步"),
        wrap("inline", ...["小", "中", "大"].map((s, i) => btn(s, () => set({ size: ["sm", "md", "lg"][i] })))),
      );
    },
  },
];
