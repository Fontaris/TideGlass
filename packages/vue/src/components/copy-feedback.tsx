import { defineComponent, ref, onScopeDispose, watch, type PropType } from "vue";
import { copyController, copyLabels, type CopyState } from "@tideglass/core/copy";
import { Button } from "./button";
export const CopyFeedback = defineComponent({
  name: "CopyFeedback",
  props: {
    text: { type: String, required: true },
    label: String,
    disabled: Boolean,
    write: Function as PropType<(text: string) => Promise<void>>,
  },
  emits: { result: (_v: boolean) => true },
  setup(p, { emit }) {
    const phase = ref<CopyState>("idle");
    const controller = copyController(
      () => p,
      (state) => {
        phase.value = state;
        if (state === "success" || state === "manual") emit("result", state === "success");
      },
    );
    watch(
      [() => p.text, () => p.disabled],
      () => {
        controller.cancel();
        phase.value = "idle";
      },
      { flush: "sync" },
    );
    onScopeDispose(controller.cancel);
    return () => {
      const state = phase.value;
      return (
        <div class="tg-copy" data-state={state}>
          <Button size="lg" disabled={p.disabled || !p.text} loading={state === "pending"} onClick={controller.copy}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              {state === "success" ? <path d="M4 12l5 5L20 6" /> : <path d="M8 8h12v13H8zM4 16V3h12" />}
            </svg>
            {state === "idle" ? (p.label ?? copyLabels.idle) : copyLabels[state]}
          </Button>
          <span role="status" class={state === "manual" ? "tg-copy-help" : "tg-sr"}>
            {state === "manual"
              ? "未能自动复制，请选中下方文字手动复制"
              : state === "success"
                ? copyLabels.success
                : ""}
          </span>
          {state === "manual" && (
            <textarea
              aria-label="手动复制内容"
              readonly
              value={p.text}
              rows={2}
              onFocus={(e) => (e.currentTarget as HTMLTextAreaElement).select()}
            />
          )}
        </div>
      );
    };
  },
});
