import { useEffect, useState } from "react";
import {
  Checkbox,
  Glass,
  Input,
  PressSurface,
  SendFeedback,
  NotificationFeedback,
  TypingIndicator,
  ReactionButton,
} from "@tideglass/react";
import "./feedback.css";

type Phase = "idle" | "pending" | "error" | "typing" | "received";
export default function Conversation() {
  const [text, setText] = useState("明早去白沙湾看日出吗？");
  const [phase, setPhase] = useState<Phase>("idle");
  const [fail, setFail] = useState(false);
  const delivered = phase === "typing" || phase === "received";
  useEffect(() => {
    if (phase === "pending") {
      const timer = window.setTimeout(() => setPhase(fail ? "error" : "typing"), 1050);
      return () => clearTimeout(timer);
    }
    if (phase === "typing") {
      const timer = window.setTimeout(() => setPhase("received"), 1750);
      return () => clearTimeout(timer);
    }
  }, [phase, fail]);
  const labels = {
    idle: "发送",
    pending: "取消发送",
    error: "重试",
    typing: "等待回复",
    received: "再发一条",
  };
  function submit() {
    if (phase === "typing" || !text.trim()) return;
    if (phase === "error") setFail(false);
    setPhase(phase === "received" || phase === "pending" ? "idle" : "pending");
  }
  return (
    <div className="tg-flow">
      <div className="tg-flow-row">
        <strong>青屿 · 私信</strong>
        {phase === "received" && <NotificationFeedback state="success" layout="inline" label="新回复" />}
      </div>
      {phase === "idle" ? (
        <Input aria-label="消息内容" size="lg" value={text} onValueChange={setText} maxLength={38} />
      ) : (
        <Glass className="tg-flow-bubble tg-flow-me">{text}</Glass>
      )}
      <div className="tg-flow-row tg-flow-right">
        <SendFeedback state={delivered ? "success" : phase} layout="inline" />
      </div>
      <div className="tg-flow-response">
        {phase === "typing" && <TypingIndicator label="青屿正在输入" />}
        {phase === "received" && (
          <>
            <Glass className="tg-flow-bubble">好，明早在白沙湾见。</Glass>
            <ReactionButton label="喜欢这条回复" />
          </>
        )}
      </div>
      <div className="tg-flow-row">
        <label className="tg-flow-check">
          <Checkbox checked={fail} disabled={phase !== "idle"} onCheckedChange={setFail} />
          模拟发送失败
        </label>
        <PressSurface onClick={submit} disabled={!text.trim() || phase === "typing"}>
          {labels[phase]}
        </PressSurface>
      </div>
    </div>
  );
}
