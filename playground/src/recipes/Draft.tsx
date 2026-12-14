import { useEffect, useState } from "react";
import { Checkbox, Input, PressSurface, SaveFeedback, ValidationFeedback, type FeedbackState } from "@tideglass/react";
import "./feedback.css";

export default function Draft() {
  const [saved, save] = useState("沿岸漫步");
  const [title, edit] = useState(saved);
  const [blocked, block] = useState(false);
  const [composing, compose] = useState(false);
  const [state, setState] = useState<FeedbackState>("success");
  const valid = Array.from(title.trim()).length >= 2;
  const dirty = title !== saved;
  useEffect(() => {
    if (!dirty || composing || !valid) return;
    const delay = window.setTimeout(() => setState("pending"), 480);
    const writing = window.setTimeout(() => {
      if (!blocked) save(title);
      setState(blocked ? "error" : "success");
    }, 1500);
    return () => {
      clearTimeout(delay);
      clearTimeout(writing);
    };
  }, [title, saved, valid, dirty, composing, blocked]);

  function change(next: string) {
    edit(next);
    setState(next === saved ? "success" : "idle");
  }
  return (
    <div className="tg-flow">
      <div className="tg-flow-row">
        <strong>编辑行程标题</strong>
        <span>{Array.from(title).length} / 24</span>
      </div>
      <Input
        size="lg"
        aria-label="行程标题"
        aria-invalid={!valid && !composing}
        maxLength={24}
        value={title}
        onValueChange={change}
        onCompositionStart={() => compose(true)}
        onCompositionEnd={() => compose(false)}
      />
      <div className="tg-flow-slot">
        {!composing && !valid ? (
          <ValidationFeedback state="error" layout="inline" label="请至少输入两个字" />
        ) : (
          <SaveFeedback state={composing ? "idle" : state} layout="inline" />
        )}
      </div>
      <div className="tg-flow-row">
        <span>上次保存</span>
        <strong>{saved}</strong>
      </div>
      <div className="tg-flow-row">
        <label className="tg-flow-check">
          <Checkbox
            checked={blocked}
            onCheckedChange={(next) => {
              block(next);
              if (dirty) setState("idle");
            }}
          />
          模拟写入失败
        </label>
        {state === "error" ? (
          <PressSurface
            onClick={() => {
              block(false);
              setState("idle");
            }}
          >
            重试保存
          </PressSurface>
        ) : (
          <PressSurface onClick={() => change(saved)} disabled={!dirty}>
            还原
          </PressSurface>
        )}
      </div>
    </div>
  );
}
