const samples = [0.34, 0.73, 0.85, 0.6, 0.27, 0.52, 0.91, 0.68, 0.5, 0.35, 0.82, 0.22];
export type Note = { mode: "idle" | "recording" | "paused" | "ready" | "sending" | "sent"; step: number };
export const blank: Note = { mode: "idle", step: 0 };
export function noteView({ mode, step }: Note) {
  const labels = {
    idle: "等待录制",
    recording: "正在录制",
    paused: "已暂停",
    ready: "已录满 6 秒",
    sending: "正在发送",
    sent: "已送达",
  };
  const actions = {
    idle: "模拟录制",
    recording: "暂停",
    paused: "继续录制",
    ready: "重新录制",
    sending: "取消发送",
    sent: "再录一条",
  };
  return {
    label: labels[mode],
    action: actions[mode],
    levels: samples.map((value, i) => (i < step ? value : 0)),
    canSend: step > 0 && !["sent", "sending"].includes(mode),
    canClear: !["idle", "sent", "sending"].includes(mode),
  };
}
export function toggleNote(note: Note): Note {
  switch (note.mode) {
    case "recording":
      return { ...note, mode: "paused" };
    case "paused":
      return { ...note, mode: "recording" };
    case "sending":
      return { ...note, mode: note.step >= samples.length ? "ready" : "paused" };
    default:
      return { mode: "recording", step: 0 };
  }
}
export function scheduleNote(note: Note, update: (next: Note) => void) {
  if (note.mode !== "recording" && note.mode !== "sending") return;
  const timer = setTimeout(
    () => {
      if (note.mode === "sending") update({ ...note, mode: "sent" });
      else {
        const step = note.step + 1;
        update({ mode: step >= samples.length ? "ready" : "recording", step });
      }
    },
    note.mode === "sending" ? 1200 : 500,
  );
  return () => clearTimeout(timer);
}
