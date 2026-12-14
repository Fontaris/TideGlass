import { useId, useRef, useState, type ReactElement } from "react";
import type {
  FileRejection,
  TransferRecord,
  TransferInfo,
  TransferAction,
  UploadOptions,
} from "@tideglass/core/contracts";
import { attachDropZone, createUploader } from "@tideglass/core/upload";
import { actions, queueActions, transferModel, transferPaths, uploadHint, rejection } from "@tideglass/core/transfers";
import { Glass } from "./glass";
import { LiquidProgress } from "./feedback";
import { useLayout } from "./internal/layout";

export interface TransferStatusProps extends TransferInfo {
  actions?: readonly TransferAction[];
  disabled?: boolean;
  onAction?: (action: TransferAction) => void;
}

function TransferRow(p: TransferStatusProps): ReactElement {
  const ui = transferModel(p, p.actions ?? []);
  return (
    <div className="tg-transfer-row" data-state={p.state}>
      <div className="tg-transfer-main">
        <strong title={p.name} dir="auto">
          {p.name}
        </strong>
        <div className="tg-transfer-meta">
          <span role="status" aria-atomic="true">
            {ui.text}
            {p.message && " · " + p.message}
          </span>
          {ui.size && <span>{ui.size}</span>}
          {ui.meter && ui.value != null && <span>{Math.floor(ui.value)}%</span>}
        </div>
        {ui.meter && <LiquidProgress paused={p.state === "paused"} value={ui.value} label={p.name + " 传输进度"} />}
      </div>
      {ui.buttons.map((action) => (
        <button
          type="button"
          key={action}
          className="tg-transfer-action"
          disabled={p.disabled || !p.onAction}
          aria-label={actions[action] + " " + p.name}
          title={actions[action]}
          onClick={() => p.onAction?.(action)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d={transferPaths[action]} />
          </svg>
        </button>
      ))}
    </div>
  );
}
export function TransferStatus(p: TransferStatusProps): ReactElement {
  return (
    <Glass className="tg-plaque tg-transfer">
      <TransferRow {...p} />
    </Glass>
  );
}

export interface FileUploadProps extends UploadOptions {
  onChange?: (rows: readonly TransferRecord[]) => void;
  onReject?: (files: readonly FileRejection[]) => void;
}
export function FileUpload(p: FileUploadProps): ReactElement {
  const hint = useId(),
    input = useRef<HTMLInputElement>(null),
    host = useRef<HTMLDivElement>(null);
  const latest = useRef(p);
  const [queue] = useState(() => createUploader(() => latest.current));
  const [view, update] = useState(queue.snapshot);
  const add = (files: File[]) => {
    if (!files.length || latest.current.disabled) return;
    queue.add(files);
    const { rejected } = queue.snapshot();
    if (rejected.length) latest.current.onReject?.(rejected);
  };
  useLayout(() => {
    latest.current = p;
  });
  useLayout(() => {
    const disconnect = queue.connect((state) => {
      update(state);
      latest.current.onChange?.(state.rows);
    });
    const detach = attachDropZone(host.current!, () => !!latest.current.disabled, add);
    return () => {
      detach();
      disconnect();
    };
  }, [queue]);
  useLayout(() => queue.pump(), [queue, p.disabled, p.concurrency]);
  const ready = view.rows.filter((r) => r.state === "ready").length;
  const allowed = queueActions(!!p.pausable);
  return (
    <Glass className="tg-plaque tg-upload" role="group" aria-label={p.label ?? "文件上传"}>
      <div ref={host} className="tg-file-drop">
        <input
          type="file"
          hidden
          ref={input}
          disabled={p.disabled}
          accept={p.accept}
          multiple={p.multiple}
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? []);
            e.currentTarget.value = "";
            add(files);
          }}
        />
        <button
          type="button"
          className="tg-file-pick"
          disabled={p.disabled}
          aria-describedby={hint}
          onClick={() => input.current?.click()}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 16V3m-5 5 5-5 5 5M4 14v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4" />
          </svg>
          {p.label ?? "选择或拖入文件"}
        </button>
        <small id={hint}>{uploadHint(p)}</small>
      </div>
      {!!view.rejected.length && (
        <div role="alert" className="tg-file-errors">
          {view.rejected.map((r, i) => (
            <div key={i}>
              <bdi>{r.file.name}</bdi> · {rejection[r.reason]}
            </div>
          ))}
        </div>
      )}
      {!!view.rows.length && (
        <ul className="tg-file-list" tabIndex={0} aria-label="文件列表">
          {view.rows.map((r) => (
            <li key={r.id}>
              <TransferRow
                {...r}
                disabled={p.disabled}
                actions={allowed}
                onAction={(action) => queue.action(r.id, action)}
              />
            </li>
          ))}
        </ul>
      )}
      {ready > 1 && (
        <button type="button" className="tg-start-all" disabled={p.disabled} onClick={queue.startAll}>
          全部开始 · {ready}
        </button>
      )}
    </Glass>
  );
}
