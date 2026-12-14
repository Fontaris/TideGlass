import { useEffect, useState } from "react";
import { PressSurface, RollingNumber, SendFeedback, VoiceActivity } from "@tideglass/react/motion";
import { blank, noteView, scheduleNote, toggleNote } from "./VoiceNote-model";
import "./feedback.css";

export default function VoiceNote() {
  const [note, change] = useState(blank);
  const view = noteView(note);
  useEffect(() => scheduleNote(note, change), [note]);
  return (
    <div className="tg-flow tg-flow-voice">
      <div className="tg-flow-row">
        <strong>语音留言 · 模拟</strong>
        <span>
          <RollingNumber duration={145} value={note.step / 2} decimals={1} /> / 6 秒
        </span>
      </div>
      <VoiceActivity levels={view.levels} label="模拟录音电平" />
      <div className="tg-flow-slot">
        {note.mode === "sending" || note.mode === "sent" ? (
          <SendFeedback state={note.mode === "sent" ? "success" : "pending"} layout="inline" />
        ) : (
          <span role="status">{view.label}</span>
        )}
      </div>
      <div className="tg-flow-row">
        <PressSurface onClick={() => change(toggleNote)}>{view.action}</PressSurface>
        {view.canClear && <PressSurface onClick={() => change(blank)}>清空</PressSurface>}
        {view.canSend && <PressSurface onClick={() => change({ ...note, mode: "sending" })}>发送</PressSurface>}
      </div>
    </div>
  );
}
