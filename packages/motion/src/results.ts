import { marks } from "./feedback";

export const results = {
  success: { label: "操作成功", path: marks.check },
  error: { label: "操作失败", path: marks.cross },
  cancelled: { label: "已取消", path: "M28 48h40" },
} as const;
