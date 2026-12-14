const outcomes = { success: "已保存", error: "保存失败", cancelled: "已取消" };

export const results = [
  {
    id: "ResultFeedback",
    title: "结果反馈",
    icon: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7",
    hint: "切换结果，观察当前图形如何替换上一次反馈",
    note: "state 支持 success、error 和 cancelled。message 可覆盖默认文案。",
    initial: { outcome: "success", replay: 0 },
    react: '<ResultFeedback state="success" message="已保存" />',
    vue: '<ResultFeedback state="success" message="已保存" />',
    render({ C, lib, ui, el, wrap, set }) {
      const choose = (outcome) => set({ outcome, replay: ui.replay + Number(outcome === ui.outcome) });
      return wrap(
        "stack",
        el(C, { key: ui.replay, state: ui.outcome, message: outcomes[ui.outcome] }),
        wrap(
          "inline",
          el(lib.Button, { onClick: () => choose("success") }, "成功"),
          el(lib.Button, { onClick: () => choose("error") }, "失败"),
          el(lib.Button, { onClick: () => choose("cancelled") }, "取消"),
        ),
      );
    },
  },
  {
    id: "RetryState",
    title: "失败重试",
    icon: "M4 5v6h6M4 11a8 8 0 1 1 1 6",
    hint: "重试期间保留失败原因，连续点击只触发一次",
    note: "应用管理请求和 pending，成功后替换失败提示。示例用计时器模拟请求。",
    initial: { busy: false, done: false },
    binding: ["busy", "false"],
    action: "retry",
    react: '<RetryState message="连接中断" pending={busy} onRetry={retry} />',
    vue: '<RetryState message="连接中断" :pending="busy" @retry="retry" />',
    render({ C, lib, ui, el, wrap, btn, set, schedule }) {
      if (ui.done)
        return wrap(
          "stack",
          el(lib.ResultFeedback, { state: "success", message: "上传完成" }),
          btn("再次模拟失败", () => set({ done: false })),
        );
      const retry = () => {
        if (ui.busy) return;
        set({ busy: true });
        schedule(() => set({ busy: false, done: true }), 1300);
      };
      return el(C, { message: "连接中断，上传未完成", pending: ui.busy, onRetry: retry });
    },
  },
];
