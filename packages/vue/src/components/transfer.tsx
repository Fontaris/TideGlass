import { defineComponent, ref, shallowRef, onMounted, onScopeDispose, watch, useId, type PropType } from "vue";
import type {
  FileRejection,
  TransferRecord,
  TransferInfo,
  TransferAction,
  TransferState,
  UploadHandler,
} from "../contracts";
import { attachDropZone, createUploader } from "@tideglass/core/upload";
import { actions, queueActions, transferModel, transferPaths, uploadHint, rejection } from "@tideglass/core/transfers";
import { Glass } from "./glass";
import { LiquidProgress } from "./feedback";

function transferRow(
  info: TransferInfo,
  allowed: readonly TransferAction[],
  disabled: boolean,
  act: (action: TransferAction) => void,
) {
  const ui = transferModel(info, allowed);
  return (
    <div class="tg-transfer-row" data-state={info.state}>
      <div class="tg-transfer-main">
        <strong title={info.name} dir="auto">
          {info.name}
        </strong>
        <div class="tg-transfer-meta">
          <span role="status" aria-atomic="true">
            {ui.text}
            {info.message && " · " + info.message}
          </span>
          {ui.size && <span>{ui.size}</span>}
          {ui.meter && ui.value != null && <span>{Math.floor(ui.value)}%</span>}
        </div>
        {ui.meter && (
          <LiquidProgress paused={info.state === "paused"} value={ui.value} label={info.name + " 传输进度"} />
        )}
      </div>
      {ui.buttons.map((action) => (
        <button
          type="button"
          key={action}
          class="tg-transfer-action"
          disabled={disabled}
          aria-label={actions[action] + " " + info.name}
          title={actions[action]}
          onClick={() => act(action)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d={transferPaths[action]} />
          </svg>
        </button>
      ))}
    </div>
  );
}
export const TransferStatus = defineComponent({
  name: "TransferStatus",
  props: {
    name: { type: String, required: true },
    state: { type: String as PropType<TransferState>, required: true },
    bytes: Number,
    value: Number,
    message: String,
    actions: Array as PropType<readonly TransferAction[]>,
    disabled: Boolean,
  },
  emits: { action: (_a: TransferAction) => true },
  setup(p, { emit }) {
    return () => (
      <Glass class="tg-plaque tg-transfer">
        {transferRow(p, p.actions ?? [], p.disabled, (a) => emit("action", a))}
      </Glass>
    );
  },
});
export const FileUpload = defineComponent({
  name: "FileUpload",
  props: {
    upload: { type: Function as PropType<UploadHandler>, required: true },
    defaultFiles: Array as PropType<readonly File[]>,
    label: String,
    accept: String,
    multiple: Boolean,
    maxSize: Number,
    maxFiles: Number,
    concurrency: Number,
    autoStart: Boolean,
    pausable: Boolean,
    disabled: Boolean,
  },
  emits: { change: (_v: readonly TransferRecord[]) => true, reject: (_v: readonly FileRejection[]) => true },
  setup(p, { emit }) {
    const hint = useId(),
      input = ref<HTMLInputElement>(),
      host = ref<HTMLDivElement>();
    const queue = createUploader(() => p);
    const view = shallowRef(queue.snapshot());
    const add = (files: File[]) => {
      if (!files.length || p.disabled) return;
      queue.add(files);
      if (view.value.rejected.length) emit("reject", view.value.rejected);
    };
    let cleanup: (() => void) | undefined;
    onMounted(() => {
      const disconnect = queue.connect((state) => {
        view.value = state;
        emit("change", state.rows);
      });
      const detach = attachDropZone(host.value!, () => p.disabled, add);
      cleanup = () => {
        detach();
        disconnect();
      };
    });
    onScopeDispose(() => cleanup?.());
    watch([() => p.disabled, () => p.concurrency], queue.pump);
    return () => {
      const { rows, rejected } = view.value;
      const ready = rows.filter((r) => r.state === "ready").length;
      const allowed = queueActions(p.pausable);
      return (
        <Glass class="tg-plaque tg-upload" role="group" aria-label={p.label ?? "文件上传"}>
          <div ref={host} class="tg-file-drop">
            <input
              type="file"
              hidden
              ref={input}
              disabled={p.disabled}
              accept={p.accept}
              multiple={p.multiple}
              onChange={(e) => {
                const el = e.currentTarget as HTMLInputElement;
                const files = Array.from(el.files ?? []);
                el.value = "";
                add(files);
              }}
            />
            <button
              type="button"
              class="tg-file-pick"
              disabled={p.disabled}
              aria-describedby={hint}
              onClick={() => input.value?.click()}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M12 16V3m-5 5 5-5 5 5M4 14v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4" />
              </svg>
              {p.label ?? "选择或拖入文件"}
            </button>
            <small id={hint}>{uploadHint(p)}</small>
          </div>
          {!!rejected.length && (
            <div role="alert" class="tg-file-errors">
              {rejected.map((r, i) => (
                <div key={i}>
                  <bdi>{r.file.name}</bdi> · {rejection[r.reason]}
                </div>
              ))}
            </div>
          )}
          {!!rows.length && (
            <ul class="tg-file-list" tabindex={0} aria-label="文件列表">
              {rows.map((r) => (
                <li key={r.id}>{transferRow(r, allowed, p.disabled, (action) => queue.action(r.id, action))}</li>
              ))}
            </ul>
          )}
          {ready > 1 && (
            <button type="button" class="tg-start-all" disabled={p.disabled} onClick={queue.startAll}>
              全部开始 · {ready}
            </button>
          )}
        </Glass>
      );
    };
  },
});
