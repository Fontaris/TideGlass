import { defineComponent, ref, watch, useId, type PropType } from "vue";
import type { DownloadAction, DownloadState, ReactionSymbol } from "../contracts";
import { attachConfirmation, type HoldState } from "@tideglass/core/confirm";
import { reactionArt, holdText, downloadStep } from "@tideglass/core/feedback-actions";
import { PressSurface } from "./gestures";
import { DropletBurst } from "./communication";
import { useControllable } from "../internal/controllable";

export const ReactionButton = defineComponent({
  name: "ReactionButton",
  props: {
    value: { type: Boolean, default: undefined },
    defaultValue: Boolean,
    symbol: String as PropType<ReactionSymbol>,
    label: String,
    count: Number,
    disabled: Boolean,
  },
  emits: { valueChange: (_s: boolean) => true, "update:value": (_s: boolean) => true },
  setup(p, { emit }) {
    const attempt = ref(0);
    const [selected, set] = useControllable(
      () => p.value,
      p.defaultValue,
      (next: boolean) => {
        emit("update:value", next);
        emit("valueChange", next);
      },
    );
    return () => {
      const art = reactionArt[p.symbol ?? "heart"];
      return (
        <span class="tg-reaction">
          <PressSurface
            aria-label={p.label ?? art.name}
            aria-pressed={selected.value}
            disabled={p.disabled}
            onClick={() => {
              if (!selected.value) attempt.value++;
              set(!selected.value);
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d={art.path} />
            </svg>
            {p.count != null && <span>{p.count}</span>}
          </PressSurface>
          {selected.value && attempt.value > 0 && <DropletBurst trigger={attempt.value} />}
        </span>
      );
    };
  },
});
export const HoldToConfirm = defineComponent({
  name: "HoldToConfirm",
  props: {
    label: String,
    confirmedLabel: String,
    duration: { type: Number, default: 900 },
    disabled: Boolean,
  },
  emits: { confirm: () => true },
  setup(p, { emit }) {
    const button = ref<InstanceType<typeof PressSurface>>(),
      help = useId(),
      phase = ref<HoldState>("idle");
    watch(
      [button, () => p.duration, () => p.disabled],
      ([node, duration, disabled], _, cleanup) => {
        phase.value = "idle";
        if (node && !disabled)
          cleanup(
            attachConfirmation(
              node.$el,
              duration,
              (s) => {
                phase.value = s;
              },
              () => emit("confirm"),
            ),
          );
      },
      { flush: "sync" },
    );
    return () => (
      <PressSurface
        class="tg-confirm"
        ref={button}
        disabled={p.disabled}
        data-phase={phase.value}
        aria-labelledby={help + "-title"}
        aria-describedby={help}
      >
        <span class="tg-charge" aria-hidden="true" />
        <svg aria-hidden="true" viewBox="0 0 32 32">
          <circle cx="16" cy="16" r="13" pathLength={1} />
          <circle cx="16" cy="16" r="13" pathLength={1} />
          <path d="m10 16 4 4 8-9" pathLength={1} />
        </svg>
        <span id={help + "-title"} aria-live="polite">
          {holdText(phase.value, p.label, p.confirmedLabel)}
        </span>
        <span class="tg-sr" id={help}>
          按住按钮或空格键，提前松开可取消。使用辅助操作时连续激活两次。
        </span>
      </PressSurface>
    );
  },
});
export const DownloadButton = defineComponent({
  name: "DownloadButton",
  props: {
    state: { type: String as PropType<DownloadState>, required: true },
    value: Number,
    label: String,
    disabled: Boolean,
  },
  emits: { action: (_a: DownloadAction) => true },
  setup(p, { emit }) {
    return () => {
      const step = downloadStep(p.state, p.value);
      const n = step.progress;
      return (
        <PressSurface
          class="tg-download"
          data-state={p.state}
          disabled={p.disabled || !step.action}
          aria-label={[step.label, p.label, n == null ? null : Math.floor(n) + "%"].filter(Boolean).join(" ")}
          onClick={() => {
            if (step.action) emit("action", step.action);
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 32 32">
            {step.meter && (
              <>
                <circle cx="16" cy="16" r="14" />
                <circle
                  cx="16"
                  cy="16"
                  r="14"
                  pathLength={1}
                  stroke-dasharray={n == null ? ".28 .72" : n / 100 + " 1"}
                />
              </>
            )}
            <path key={p.state} pathLength={1} transform="translate(4 4)" d={step.path} />
          </svg>
        </PressSurface>
      );
    };
  },
});
