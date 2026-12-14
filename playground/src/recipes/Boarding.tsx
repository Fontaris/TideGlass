import { useState, useEffect } from "react";
import { Checkbox, ScanFeedback, LockFeedback, PressSurface, type FeedbackState } from "@tideglass/react";
import "./feedback.css";

export default function Boarding() {
  const [scan, read] = useState<FeedbackState>("idle");
  const [gate, unlock] = useState<FeedbackState>("idle");
  const [blurred, blur] = useState(false);
  useEffect(() => {
    if (scan === "pending") {
      const timer = window.setTimeout(() => {
        read(blurred ? "error" : "success");
        if (!blurred) unlock("pending");
      }, 1600);
      return () => clearTimeout(timer);
    }
    if (gate === "pending") {
      const timer = window.setTimeout(() => unlock("success"), 1100);
      return () => clearTimeout(timer);
    }
  }, [scan, gate, blurred]);
  function action() {
    if (gate === "success") {
      unlock("idle");
      read("idle");
      return;
    }
    if (scan === "error") blur(false);
    read(scan === "pending" ? "cancelled" : "pending");
  }
  return (
    <div className="tg-flow">
      <div className="tg-flow-row">
        <strong>白沙湾 · 电子船票</strong>
        <span>09:40</span>
      </div>
      <div className="tg-flow-pair">
        <ScanFeedback state={scan} />
        <LockFeedback state={gate} />
      </div>
      <div className="tg-flow-row">
        <label className="tg-flow-check">
          <Checkbox checked={blurred} disabled={scan === "pending" || scan === "success"} onCheckedChange={blur} />
          模拟模糊票码
        </label>
        <PressSurface disabled={gate === "pending"} onClick={action}>
          {scan === "pending"
            ? "停止扫描"
            : scan === "error"
              ? "重新识别"
              : gate === "success"
                ? "重新上锁"
                : gate === "pending"
                  ? "正在开闸"
                  : "模拟验票"}
        </PressSurface>
      </div>
    </div>
  );
}
