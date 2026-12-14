import { useEffect, useState } from "react";
import { DeleteFeedback, HoldToConfirm, PressSurface, UndoNotice, type FeedbackState } from "@tideglass/react";
import "./feedback.css";

export default function Remove() {
  const [state, change] = useState<FeedbackState>("idle");
  const [notice, show] = useState(false);
  useEffect(() => {
    if (state !== "pending") return;
    const timer = window.setTimeout(() => {
      change("success");
      show(true);
    }, 1150);
    return () => clearTimeout(timer);
  }, [state]);
  function restore() {
    change("cancelled");
    show(false);
  }
  return (
    <div className="tg-flow">
      <div className="tg-flow-row">
        <strong>沿岸漫步.txt</strong>
        <span>行程草稿</span>
      </div>
      <DeleteFeedback state={state} label={state === "cancelled" ? "已还原草稿" : undefined} />
      <div className="tg-flow-slot">
        {notice ? (
          <UndoNotice message="草稿已移除" onUndo={restore} onDismiss={() => show(false)} />
        ) : state === "success" ? (
          <PressSurface onClick={restore}>从回收站还原</PressSurface>
        ) : (
          <HoldToConfirm label="按住移除草稿" disabled={state === "pending"} onConfirm={() => change("pending")} />
        )}
      </div>
    </div>
  );
}
