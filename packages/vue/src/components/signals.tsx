import { defineComponent, type PropType } from "vue";
import type { FeedbackLayout, FeedbackState } from "../contracts";
import { signalParts, signalLabel, type SignalName } from "@tideglass/motion/signals";
import { Glass } from "./glass";

function signal(name: SignalName) {
  return defineComponent({
    name,
    props: {
      state: { type: String as PropType<FeedbackState>, required: true },
      layout: { type: String as PropType<FeedbackLayout>, default: "badge" },
      label: String,
      replayKey: [Number, String],
      paused: Boolean,
    },
    setup(p) {
      return () => {
        const art = (
          <svg
            aria-hidden="true"
            class="tg-signal-art"
            viewBox="0 0 64 64"
            key={p.state + ":" + String(p.replayKey ?? 0)}
          >
            {signalParts(name, p.state).map(([part, path]) => (
              <path data-part={part} key={part} d={path} pathLength="1" />
            ))}
          </svg>
        );
        return (
          <div
            class="tg-signal"
            role="status"
            aria-atomic="true"
            data-kind={name}
            data-layout={p.layout}
            data-state={p.state}
            data-paused={p.paused || undefined}
          >
            {p.layout === "badge" ? (
              <Glass class="tg-signal-disc" variant="clear">
                {art}
              </Glass>
            ) : (
              art
            )}
            <span class={p.layout === "icon" ? "tg-sr" : "tg-signal-text"}>
              {p.label ?? signalLabel(name, p.state)}
            </span>
          </div>
        );
      };
    },
  });
}
export const SendFeedback = signal("SendFeedback");
export const SaveFeedback = signal("SaveFeedback");
export const SyncFeedback = signal("SyncFeedback");
export const NetworkFeedback = signal("NetworkFeedback");
export const ValidationFeedback = signal("ValidationFeedback");
export const LockFeedback = signal("LockFeedback");
export const ScanFeedback = signal("ScanFeedback");
export const DeleteFeedback = signal("DeleteFeedback");
export const NotificationFeedback = signal("NotificationFeedback");
