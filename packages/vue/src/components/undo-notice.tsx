import { defineComponent, ref, watch } from "vue";
import type { DismissReason } from "../contracts";
import { noticeTimer } from "@tideglass/core/interactions";
import { SymbolIcon } from "../internal/symbol-icon";
import { Glass } from "./glass";

export const UndoNotice = defineComponent({
  name: "UndoNotice",
  props: {
    message: { type: String, required: true },
    undoLabel: String,
    duration: { type: Number, default: 0 },
  },
  emits: { undo: () => true, dismiss: (_reason: DismissReason) => true },
  setup(p, { emit }) {
    const host = ref<HTMLDivElement>(),
      done = ref(false);
    function finish(reason: DismissReason | "undo") {
      if (done.value) return;
      done.value = true;
      if (reason === "undo") emit("undo");
      else emit("dismiss", reason);
    }
    watch(
      () => p.message,
      () => {
        done.value = false;
      },
    );
    watch(
      [host, () => p.message, () => p.duration],
      ([el, _, duration], _previous, cleanup) => {
        if (el && Number.isFinite(duration)) cleanup(noticeTimer(el, duration, () => finish("timeout")));
      },
      { flush: "sync" },
    );
    return () =>
      done.value ? null : (
        <div
          class="tg-undo-host"
          ref={host}
          onKeydown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              finish("close");
            }
          }}
        >
          <Glass class="tg-plaque tg-undo">
            <span role="status" aria-atomic="true">
              {p.message}
            </span>
            <button type="button" class="tg-undo-action" onClick={() => finish("undo")}>
              {p.undoLabel ?? "撤销"}
            </button>
            <button type="button" aria-label="关闭提示" onClick={() => finish("close")}>
              <SymbolIcon name="close" />
            </button>
          </Glass>
        </div>
      );
  },
});
