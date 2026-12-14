import type { ReactElement } from "react";
import type { FeedbackOptions } from "@tideglass/core/contracts";
import { signalParts, signalLabel, type SignalName } from "@tideglass/motion/signals";
import { Glass } from "./glass";

function signal(name: SignalName) {
  function Feedback({ state, layout = "badge", label, replayKey, paused }: FeedbackOptions): ReactElement {
    const art = (
      <svg aria-hidden="true" className="tg-signal-art" viewBox="0 0 64 64" key={state + ":" + String(replayKey ?? 0)}>
        {signalParts(name, state).map(([part, path]) => (
          <path data-part={part} key={part} d={path} pathLength="1" />
        ))}
      </svg>
    );
    return (
      <div
        className="tg-signal"
        role="status"
        aria-atomic="true"
        data-kind={name}
        data-layout={layout}
        data-state={state}
        data-paused={paused || undefined}
      >
        {layout === "badge" ? (
          <Glass className="tg-signal-disc" variant="clear">
            {art}
          </Glass>
        ) : (
          art
        )}
        <span className={layout === "icon" ? "tg-sr" : "tg-signal-text"}>{label ?? signalLabel(name, state)}</span>
      </div>
    );
  }
  Feedback.displayName = name;
  return Feedback;
}
export const SendFeedback: (props: FeedbackOptions) => ReactElement = signal("SendFeedback");
export const SaveFeedback: (props: FeedbackOptions) => ReactElement = signal("SaveFeedback");
export const SyncFeedback: (props: FeedbackOptions) => ReactElement = signal("SyncFeedback");
export const NetworkFeedback: (props: FeedbackOptions) => ReactElement = signal("NetworkFeedback");
export const ValidationFeedback: (props: FeedbackOptions) => ReactElement = signal("ValidationFeedback");
export const LockFeedback: (props: FeedbackOptions) => ReactElement = signal("LockFeedback");
export const ScanFeedback: (props: FeedbackOptions) => ReactElement = signal("ScanFeedback");
export const DeleteFeedback: (props: FeedbackOptions) => ReactElement = signal("DeleteFeedback");
export const NotificationFeedback: (props: FeedbackOptions) => ReactElement = signal("NotificationFeedback");
export type {
  FeedbackOptions as SendFeedbackProps,
  FeedbackOptions as SaveFeedbackProps,
  FeedbackOptions as SyncFeedbackProps,
  FeedbackOptions as NetworkFeedbackProps,
  FeedbackOptions as ValidationFeedbackProps,
  FeedbackOptions as LockFeedbackProps,
  FeedbackOptions as ScanFeedbackProps,
  FeedbackOptions as DeleteFeedbackProps,
  FeedbackOptions as NotificationFeedbackProps,
};
