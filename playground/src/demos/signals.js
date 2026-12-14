const scenes = [
  [
    "SendFeedback",
    "消息送达",
    "m3 10 18-7-7 18-4-7Zm7 4L21 3",
    "发送消息时纸飞机起飞，对方确认接收后再显示双勾。发送失败可就地重试。",
  ],
  [
    "SaveFeedback",
    "自动保存",
    "M6 18a5 5 0 0 1-1-10 7 7 0 0 1 14 0 5 5 0 0 1-1 10M9 15l3-3 3 3m-3-3v9",
    "编辑文档后显示云端写入状态，只有保存接口确认后才显示已保存。",
  ],
  [
    "SyncFeedback",
    "双向同步",
    "M3 10a9 9 0 0 1 17-2l1-5M20 8l-5-1M21 14a9 9 0 0 1-17 2l-1 5M4 16l5 1",
    "同步期间双箭头转动，收到结果后停下。可放在刷新按钮或文件列表旁。",
  ],
  [
    "NetworkFeedback",
    "网络恢复",
    "M2 8q10-9 20 0M5 12q7-6 14 0M9 16q3-3 6 0M12 20h.01",
    "重新连接时信号由近及远。请用业务服务的实际连接结果更新状态。",
  ],
  [
    "ValidationFeedback",
    "输入校验",
    "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM7 12l4 4 6-7",
    "异步校验返回后呈现结果。用 label 给出具体原因，输入修正后可以再次校验。",
  ],
  [
    "LockFeedback",
    "解锁反馈",
    "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
    "解锁成功时锁梁抬起，失败时保持闭合。演示不读取凭证或操作设备。",
  ],
  [
    "ScanFeedback",
    "扫描识别",
    "M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M4 12h16",
    "扫描时指示线来回经过定位框，识别后缩紧并描出勾号。演示不调用摄像头。",
  ],
  [
    "DeleteFeedback",
    "移入回收站",
    "M4 7h16m-14 3 1 11h10l1-11M9 7V3h6v4m-5 4v6m4-6v6",
    "纸张落入回收站并合盖。适合与 UndoNotice 组合，示例不移除真实文件。",
  ],
  [
    "NotificationFeedback",
    "通知提醒",
    "M4 17h16c-4-2 1-12-8-12S8 15 4 17ZM10 21h4M12 3v2M2 6l2-3M22 6l-2-3",
    "收到新提醒时铃铛摆动一次，静音后显示斜杠。演示不发声、不申请通知权限。",
  ],
];
const phases = { idle: "待机", pending: "进行中", success: "成功", error: "失败", cancelled: "取消" };
const layouts = { badge: "独立", inline: "行内", icon: "图标" };
const initial = {
  state: "pending",
  layout: "badge",
  replay: 0,
  paused: false,
  playing: false,
  remaining: 0,
  due: 0,
};
function source(id, { state, layout, paused }) {
  const tag = "<" + id + ' state="' + state + '" layout="' + layout + '"' + (paused ? " paused" : "") + " />";
  return { react: tag, vue: tag };
}
function renderSignal({ C, el, wrap, ui, set, schedule, cancel, glyph, options }) {
  function phase(state) {
    cancel();
    set({ state, playing: false, paused: false, replay: ui.replay + 1, remaining: 0, due: 0 });
  }
  function playFor(ms, replay) {
    schedule(() => phase("success"), ms);
    set({ state: "pending", playing: true, paused: false, replay, due: performance.now() + ms });
  }
  function cycle() {
    playFor(1540, ui.replay + 1);
  }
  function togglePause() {
    if (!ui.playing) return set({ paused: !ui.paused });
    if (ui.paused) return playFor(ui.remaining, ui.replay);
    cancel();
    set({ paused: true, remaining: Math.max(0, ui.due - performance.now()) });
  }
  const mark = el(C, { state: ui.state, layout: ui.layout, replayKey: ui.replay, paused: ui.paused });
  const actions = wrap(
    "signal-replay",
    el("button", { type: "button", onClick: cycle }, glyph("play"), ui.playing ? "从头播放" : "播放过程"),
    el("button", { type: "button", onClick: () => phase(ui.state) }, glyph("reset"), "重播"),
    el(
      "button",
      {
        type: "button",
        onClick: togglePause,
      },
      glyph(ui.paused ? "play" : "pause"),
      ui.paused ? "继续" : "暂停",
    ),
  );
  return wrap(
    "signal-body",
    wrap("signal-stage", ui.layout === "badge" ? mark : wrap("signal-context", mark)),
    options("反馈状态", phases, ui.state, phase),
    actions,
  );
}
export const signals = scenes.map(([id, title, icon, note]) => ({
  id,
  title,
  icon,
  hint: note,
  note: note + " 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。",
  initial,
  transient: true,
  layouts,
  keepPreviewOnKitChange: true,
  render: renderSignal,
  ...source(id, initial),
  codeFor: (ui) => source(id, ui),
}));
