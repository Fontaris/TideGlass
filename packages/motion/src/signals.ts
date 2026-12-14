export type SignalName = keyof typeof signals;
type Scene = {
  messages: readonly [idle: string, pending: string, success: string, error: string, cancelled: string];
  parts: Record<string, string>;
};
export const signals = {
  SendFeedback: {
    messages: ["待发送", "正在发送", "已送达", "发送失败", "已取消发送"],
    parts: {
      wake: "M5 27h9 M10 36h8 M20 52l3-5",
      plane: "M9 25 55 8 39 55 29 35Z M29 35 55 8",
      sent: "M8 34 20 46 45 17 M31 41 36 46 58 21",
    },
  },
  SaveFeedback: {
    messages: ["有未保存的更改", "正在保存", "已保存", "保存失败", "已停止保存"],
    parts: {
      cloud: "M16 48C2 46 1 25 15 23 21 5 44 6 49 23 63 25 63 46 49 48",
      upload: "M32 51V27 M22 37 32 27 42 37",
      saved: "M20 39 29 48 45 31",
    },
  },
  SyncFeedback: {
    messages: ["等待同步", "正在同步", "已同步", "同步中断", "已取消同步"],
    parts: {
      orbit: "M12 24A22 22 0 0 1 52 21 L53 10 M52 21 41 20 M52 40A22 22 0 0 1 12 43L11 54 M12 43 23 44",
      pair: "M27 32h.01 M37 32h.01",
      synced: "M23 32 30 39 42 26",
    },
  },
  NetworkFeedback: {
    messages: ["等待连接", "正在重新连接", "网络已恢复", "网络不可用", "已停止连接"],
    parts: {
      far: "M5 21Q32 -1 59 21",
      middle: "M13 31Q32 14 51 31",
      near: "M22 40Q32 31 42 40",
      point: "M32 51h.02",
      offline: "M9 8 55 55",
    },
  },
  ValidationFeedback: {
    messages: ["等待校验", "正在校验", "校验通过", "请检查输入内容", "已取消校验"],
    parts: {
      ring: "M32 8a24 24 0 1 1-.01 0",
      waiting: "M32 20V32L40 38",
      valid: "M20 32 29 41 45 24",
    },
  },
  LockFeedback: {
    messages: ["已锁定", "正在解锁", "已解锁", "解锁失败", "已取消解锁"],
    parts: {
      shackle: "M20 29V20C20 3 44 3 44 20V29",
      body: "M18 28H46Q52 28 52 34V50Q52 56 46 56H18Q12 56 12 50V34Q12 28 18 28Z",
      keyhole: "M32 40V45",
    },
  },
  ScanFeedback: {
    messages: ["等待扫描", "正在扫描", "已识别", "未能识别", "已停止扫描"],
    parts: {
      corners: "M8 20V15Q8 8 15 8H20 M44 8H49Q56 8 56 15V20 M56 44V49Q56 56 49 56H44 M20 56H15Q8 56 8 49V44",
      pattern: "M18 18h9v9h-9zM37 18h9v9h-9zM18 37h9v9h-9z M37 37h.01 M46 37v9h-9",
      line: "M11 32H53",
      scanned: "M19 32 29 42 46 24",
    },
  },
  DeleteFeedback: {
    messages: ["等待移除", "正在移除", "已移入回收站", "移除失败", "已保留原内容"],
    parts: {
      paper: "M25 10h14v16H25z",
      lid: "M9 19H55 M24 19V13Q24 9 28 9H36Q40 9 40 13V19",
      bin: "M15 26 18 49Q18 55 24 55H40Q46 55 46 49L49 26",
      slats: "M26 30L27 44M38 30 37 44",
      removed: "M24 37 30 43 41 32",
    },
  },
  NotificationFeedback: {
    messages: ["暂无提醒", "正在等待通知", "收到新通知", "通知未送达", "提醒已静音"],
    parts: {
      bell: "M13 45Q10 45 13 41C19 34 13 14 32 14S45 34 51 41Q54 45 51 45Z M32 9V14 M26 52Q32 59 38 52",
      echo: "M9 15Q4 21 5 28M55 15Q60 21 59 28",
      mute: "M9 9 55 55",
    },
  },
} as const satisfies Record<string, Scene>;

const phase = { idle: 0, pending: 1, success: 2, error: 3, cancelled: 4 } as const;
export function signalLabel(name: SignalName, state: keyof typeof phase) {
  return signals[name].messages[phase[state] ?? 0];
}

const cross = "M23 23 41 41M41 23 23 41";
const stop = "M20 32H44";
export function signalParts(name: SignalName, state: keyof typeof phase) {
  const paths: [string, string][] = Object.entries(signals[name].parts);
  if (state === "error" || state === "cancelled") {
    if (name === "NetworkFeedback" || name === "NotificationFeedback") {
      if (state === "error") paths.push(["issue", "M53 10v10m0 6v.1"]);
    } else {
      paths.push(["outcome", state === "error" ? cross : stop]);
    }
  }
  return paths;
}
