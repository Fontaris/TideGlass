const sampleUpload = [
  "const upload: UploadHandler = async (_file, { signal, progress, checkpoint, verifying }) => {",
  "  for (let part = 1; part <= 20; part++) {",
  "    await checkpoint();",
  "    signal.throwIfAborted();",
  "    await new Promise(resolve => setTimeout(resolve, 160));",
  "    progress(part * 5);",
  "  }",
  "  verifying();",
  "  await new Promise(resolve => setTimeout(resolve, 500));",
  "  signal.throwIfAborted();",
  "};",
].join("\n");

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal.addEventListener("abort", abort, { once: true });
  });
}

function queueDemo({ C, lib, ui, set, wrap, el, btn, cls }) {
  ui.samples ??= [
    new File(["TideGlass\n".repeat(300)], "潮汐手记.txt", { type: "text/plain" }),
    new File(["# Lake\n".repeat(240)], "山湖色谱.md", { type: "text/markdown" }),
  ];
  const items = [
    { value: "queue", label: "传输队列" },
    { value: "done", label: "已完成 " + ui.done.length },
  ];
  async function upload(_file, { signal, checkpoint, progress, verifying }) {
    for (let part = 1; part <= 20; part++) {
      await checkpoint();
      await pause(220, signal);
      if (ui.fail && part >= 8) {
        set({ fail: false });
        throw new Error("模拟连接中断");
      }
      progress(part * 5);
    }
    verifying();
    await pause(740, signal);
  }
  function change(rows) {
    const done = rows.filter((r) => r.state === "success").map((r) => r.name);
    if (done.length !== ui.done.length || done.some((name, i) => name !== ui.done[i])) set({ done });
  }
  function panel({ value }) {
    if (value === "queue")
      return wrap(
        "queue-panel",
        el(C, {
          multiple: true,
          maxFiles: 5,
          maxSize: 10 * 1024 * 1024,
          pausable: true,
          concurrency: 1,
          defaultFiles: ui.samples,
          upload,
          onChange: change,
        }),
        wrap(
          "queue-tools",
          el("small", {}, "本地模拟 · 不发送文件"),
          btn(ui.fail ? "取消模拟" : "模拟中断", () => set({ fail: !ui.fail })),
        ),
      );
    return el(
      lib.Glass,
      cls("tg-plaque files-done"),
      el("strong", {}, ui.done.length ? "已完成的文件" : "还没有完成的任务"),
      ...ui.done.map((name, i) => el("div", { key: i, dir: "auto" }, "✓  " + name)),
      ui.done.length
        ? el(lib.CopyFeedback, { text: ui.done.join("\n"), label: "复制文件清单" })
        : btn("返回队列", () => set({ tab: "queue" })),
    );
  }
  return wrap(
    "files-demo",
    el(lib.Tabs, { label: "传输任务", value: ui.tab, items, onValueChange: (tab) => set({ tab }) }, (slot) =>
      panel(typeof slot === "string" ? { value: slot } : slot),
    ),
  );
}

function transferDemo({ C, ui, wrap, el, set, schedule, cancel, btn }) {
  function next() {
    if (ui.state !== "uploading") return;
    const value = Math.min(100, (ui.value ?? 0) + 4);
    if (value === 100) {
      set({ state: "verifying", value });
      schedule(() => set({ state: "success" }), 1100);
    } else {
      set({ value });
      schedule(next, 160);
    }
  }
  function start() {
    set({ state: "uploading", value: 0, message: "" });
    schedule(next, 160);
  }
  function handle(action) {
    cancel();
    if (action === "cancel") set({ state: "cancelled" });
    if (action === "pause") set({ state: "paused" });
    if (action === "resume") {
      set({ state: "uploading" });
      schedule(next, 160);
    }
    if (action === "retry" || action === "start") start();
  }
  const present = (state, value, message = "") => {
    cancel();
    set({ state, value, message });
  };
  return wrap(
    "stack wide",
    el(C, {
      name: "日落航线.mov",
      bytes: 18454938,
      ...ui,
      actions: ["start", "pause", "resume", "cancel", "retry"],
      onAction: handle,
    }),
    wrap(
      "inline",
      btn("未知进度", () => present("uploading")),
      btn("模拟失败", () => present("error", ui.value, "连接中断")),
      btn("重新开始", start),
    ),
  );
}

export const files = [
  {
    id: "FileUpload",
    title: "文件上传",
    icon: "M12 16V3m-5 5 5-5 5 5M4 14v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4",
    hint: "点按文件右侧的开始按钮，或从电脑拖入文件。可模拟中断、重试、查看完成清单",
    note: "预览在本地模拟传输。upload 返回 Promise，成功确认后再完成。接入真实服务时请将 signal 传给传输层。仅在能分块暂停时开启 pausable，并在各分块前等待 checkpoint。默认手动开始。",
    initial: { done: [], fail: false, tab: "queue" },
    transient: true,
    imports: "FileUpload, type UploadHandler",
    setup: sampleUpload,
    react: "<FileUpload upload={upload} multiple pausable maxFiles={5} maxSize={10485760}/>",
    vue: '<FileUpload :upload="upload" multiple pausable :max-files="5" :max-size="10485760"/>',
    render: queueDemo,
  },
  {
    id: "TransferStatus",
    title: "传输进度",
    icon: "M3 8h17m-4-4 4 4-4 4M21 16H4l4 4m-4-4 4-4",
    hint: "继续当前任务，观察从 100% 到确认完成的状态变化",
    note: "省略 value 显示未知进度。通过 state 传入任务状态，actions 提供业务支持的操作。action 返回用户选择，不会自行发起请求。",
    initial: { state: "paused", value: 36 },
    transient: true,
    react: '<TransferStatus name="日落航线.mov" bytes={18454938} state="uploading" value={36}/>',
    vue: '<TransferStatus name="日落航线.mov" :bytes="18454938" state="uploading" :value="36"/>',
    render: transferDemo,
  },
  {
    id: "CopyFeedback",
    title: "复制反馈",
    icon: "M8 8h12v13H8zM4 16V3h12",
    hint: "复制示例文字，或模拟剪贴板不可用时的手动复制",
    note: "默认写入系统剪贴板，也可用 write 传入异步写入函数。result 在操作完成后报告成功或失败，失败时保留手动复制入口。",
    initial: { fail: false },
    react: '<CopyFeedback text="TideGlass by fontaris" label="复制署名"/>',
    vue: '<CopyFeedback text="TideGlass by fontaris" label="复制署名"/>',
    render({ C, ui, set, el, wrap, btn }) {
      const text = "TideGlass by fontaris";
      const fail = async () => {
        throw new Error("模拟写入被拒绝");
      };
      return wrap(
        "stack wide",
        el("output", {}, text),
        el(C, { key: String(ui.fail), text, label: "复制署名", write: ui.fail ? fail : undefined }),
        btn(ui.fail ? "恢复系统剪贴板" : "模拟写入被拒绝", () => set({ fail: !ui.fail })),
      );
    },
  },
];
