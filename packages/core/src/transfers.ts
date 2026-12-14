import type { TransferState, TransferAction, TransferInfo, FileRejection, UploadOptions } from "./contracts";
import { percent } from "@tideglass/motion/feedback";

const labels: Record<TransferState, string> = {
  ready: "等待开始",
  queued: "排队中",
  uploading: "正在上传",
  pausing: "正在暂停",
  paused: "已暂停",
  verifying: "正在确认",
  success: "上传成功",
  error: "上传失败",
  cancelled: "已取消",
};
export const actions: Record<TransferAction, string> = {
  start: "开始",
  pause: "暂停",
  resume: "继续",
  cancel: "取消",
  retry: "重试",
  remove: "移除",
};
const choices: Record<TransferState, TransferAction[]> = {
  ready: ["start", "remove"],
  queued: ["cancel"],
  uploading: ["pause", "cancel"],
  pausing: ["cancel"],
  paused: ["resume", "cancel"],
  verifying: ["cancel"],
  success: ["remove"],
  error: ["retry", "remove"],
  cancelled: ["retry", "remove"],
};
export const rejection: Record<FileRejection["reason"], string> = {
  type: "不支持此文件类型",
  size: "文件过大",
  limit: "已达到数量上限",
  duplicate: "文件已在列表中",
};
export const transferPaths: Record<TransferAction, string> = {
  start: "M7 4L20 12L7 20Z",
  resume: "M7 4L20 12L7 20Z",
  pause: "M8 5V19M16 5V19",
  cancel: "M6 6L18 18M18 6L6 18",
  remove: "M4 6H20M9 3H15M6 6L7 21H17L18 6M10 10V17M14 10V17",
  retry: "M4 4V10H10M4 10A8 8 0 1 1 5 17",
};
export function sizeText(bytes: number) {
  const n = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  const pow = Math.min(4, Math.floor(Math.log(Math.max(1, n)) / Math.log(1024)));
  const digits = +(n / 1024 ** pow).toFixed(pow ? 1 : 0);
  return digits + " " + ["B", "KiB", "MiB", "GiB", "TiB"][pow];
}
export function transferModel(info: TransferInfo, allowed: readonly TransferAction[]) {
  const state = info.state;
  const value =
    state === "success" || state === "verifying" ? 100 : Number.isFinite(info.value) ? percent(info.value!) : undefined;
  return {
    text: labels[state],
    value,
    meter: state === "uploading" || state === "paused" || state === "pausing" || state === "verifying",
    buttons: choices[state].filter((a) => allowed.includes(a)),
    size: info.bytes == null ? undefined : sizeText(info.bytes),
  };
}
export const queueActions = (pausable: boolean): TransferAction[] =>
  pausable
    ? ["start", "pause", "resume", "cancel", "retry", "remove"]
    : ["start", "resume", "cancel", "retry", "remove"];
export function accepts(file: File, accept = "") {
  const tokens = accept
    .toLowerCase()
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const mime = file.type.toLowerCase();
  return (
    !tokens.length ||
    tokens.some((t) => {
      if (t === "*/*") return true;
      if (t.startsWith(".")) return file.name.toLowerCase().endsWith(t);
      if (t.endsWith("/*")) return mime.startsWith(t.slice(0, -1));
      return t === mime;
    })
  );
}
export function fileLimit(p: UploadOptions) {
  return p.multiple ? Math.max(1, Math.floor(Number.isFinite(p.maxFiles) ? p.maxFiles! : 10)) : 1;
}
export function uploadHint(p: UploadOptions) {
  return [
    p.accept?.trim() || "不限类型",
    p.maxSize != null && Number.isFinite(p.maxSize) ? "每个最多 " + sizeText(p.maxSize) : null,
    "最多 " + fileLimit(p) + " 个",
  ]
    .filter(Boolean)
    .join(" · ");
}
