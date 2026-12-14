export const route = "M16 59C41 58 39 28 64 33S82 61 112 60S142 17 164 26S184 52 208 51S231 18 264 18";
export const points = [
  [16, 59],
  [112, 60],
  [208, 51],
  [264, 18],
];
export type MapFile = {
  state: "idle" | "downloading" | "paused" | "verifying" | "success" | "error" | "cancelled";
  mb: number;
  fail: boolean;
  open: boolean;
};
export const initialFile: MapFile = { state: "idle", mb: 0, fail: false, open: false };
export function mapView({ state, mb, open }: MapFile) {
  const labels = {
    idle: "可供下载",
    downloading: "下载中",
    paused: "已暂停",
    verifying: "正在校验",
    success: open ? "地图已打开" : "可离线使用",
    error: "校验失败，请重试",
    cancelled: "已取消",
  };
  return {
    label: labels[state],
    progress: (mb / 24) * 100,
    active: ["downloading", "paused", "verifying"].includes(state),
  };
}
export function updateMap(file: MapFile, action: "start" | "pause" | "resume" | "open" | "retry" | "cancel"): MapFile {
  switch (action) {
    case "cancel":
      return { ...initialFile, state: "cancelled" };
    case "pause":
      return { ...file, state: "paused" };
    case "resume":
      return { ...file, state: "downloading" };
    case "open":
      return { ...file, open: true };
    case "start":
    case "retry":
      return { ...initialFile, state: "downloading", fail: file.fail };
  }
}
export function scheduleMap(file: MapFile, change: (next: MapFile) => void) {
  if (file.state !== "downloading" && file.state !== "verifying") return;
  const timer = setTimeout(
    () => {
      if (file.state === "verifying") {
        change(file.fail ? { ...initialFile, state: "error" } : { ...file, state: "success" });
      } else {
        const mb = file.mb + 2;
        change({ ...file, mb, state: mb === 24 ? "verifying" : "downloading" });
      }
    },
    file.state === "verifying" ? 1050 : 380,
  );
  return () => clearTimeout(timer);
}
