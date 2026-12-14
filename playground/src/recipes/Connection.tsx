import { useEffect, useState } from "react";
import { NetworkFeedback, SyncFeedback, PressSurface, type FeedbackState } from "@tideglass/react";
import "./feedback.css";

export default function Connection() {
  const [network, connect] = useState<FeedbackState>("error");
  const [sync, update] = useState<FeedbackState>("idle");
  useEffect(() => {
    if (network === "pending") {
      const timer = window.setTimeout(() => {
        connect("success");
        update("pending");
      }, 1250);
      return () => clearTimeout(timer);
    }
    if (sync === "pending") {
      const timer = window.setTimeout(() => update("success"), 1850);
      return () => clearTimeout(timer);
    }
  }, [network, sync]);
  function toggle() {
    if (network === "success") {
      connect("error");
      if (sync === "pending") update("error");
    } else connect(network === "pending" ? "cancelled" : "pending");
  }
  return (
    <div className="tg-flow">
      <strong>旅行相册</strong>
      <div className="tg-flow-row">
        <NetworkFeedback layout="inline" state={network} />
        <PressSurface onClick={toggle}>
          {network === "pending" ? "取消连接" : network === "success" ? "模拟断网" : "重新连接"}
        </PressSurface>
      </div>
      <div className="tg-flow-row">
        <SyncFeedback layout="inline" state={sync} />
        <PressSurface
          disabled={network !== "success"}
          onClick={() => update(sync === "pending" ? "cancelled" : "pending")}
        >
          {sync === "pending" ? "取消同步" : "再次同步"}
        </PressSurface>
      </div>
    </div>
  );
}
