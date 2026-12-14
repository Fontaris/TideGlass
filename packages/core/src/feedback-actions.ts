import type { DownloadState, DownloadAction } from "./contracts";
import { percent } from "@tideglass/motion/feedback";
import type { HoldState } from "./confirm";

export const reactionArt = {
  heart: { name: "喜欢", path: "M12 21 3.7 13A5.7 5.7 0 0 1 12 5.2 5.7 5.7 0 0 1 20.3 13Z" },
  star: { name: "星标", path: "M12 2 15 8.5 22 9.2 17 14.4 18.2 21.4 12 18 5.8 21.4 7 14.4 2 9.2 9 8.5Z" },
  bookmark: { name: "收藏", path: "M5 5Q5 3 7 3H17Q19 3 19 5V21L12 17 5 21Z" },
};

export function holdText(state: HoldState, label = "按住确认", confirmed = "已确认") {
  return { idle: label, holding: "继续按住", armed: "再次激活以确认", confirmed }[state];
}
interface DownloadStep {
  label: string;
  action?: DownloadAction;
  path: string;
}
const retry = "M5 9a8 8 0 1 1 0 7M5 4v5h5";
const phases: Record<DownloadState, DownloadStep> = {
  idle: { label: "下载", action: "start", path: "M12 3v11m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4" },
  downloading: { label: "暂停下载", action: "pause", path: "M9 7v10m6-10v10" },
  paused: { label: "继续下载", action: "resume", path: "M9 6l9 6-9 6z" },
  verifying: { label: "正在确认", path: "M12 5v7l4 3" },
  success: { label: "打开文件", action: "open", path: "M5 12l5 5 9-10" },
  error: { label: "重试下载", action: "retry", path: retry },
  cancelled: { label: "重新下载", action: "retry", path: retry },
};
export function downloadStep(state: DownloadState, value?: number) {
  const pending = state === "downloading" || state === "paused";
  const progress = pending && Number.isFinite(value) ? percent(value!) : undefined;
  return { ...phases[state], meter: pending, progress };
}
