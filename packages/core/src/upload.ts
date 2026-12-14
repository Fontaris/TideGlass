import type { FileRejection, TransferAction, TransferRecord, UploadControls, UploadOptions } from "./contracts";
import { accepts, fileLimit } from "./transfers";
import { percent } from "@tideglass/motion/feedback";

interface Attempt {
  abort: AbortController;
  waiting?: () => void;
}
interface UploadSnapshot {
  rows: TransferRecord[];
  rejected: FileRejection[];
}
function duplicate(a: File, b: File) {
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified && a.type === b.type;
}

export function createUploader(read: () => UploadOptions) {
  let rows: TransferRecord[] = [],
    rejected: FileRejection[] = [];
  let sequence = 0,
    connected = false;
  const running = new Map<string, Attempt>();
  let notify: ((s: UploadSnapshot) => void) | undefined;
  const snapshot = (): UploadSnapshot => ({ rows, rejected });
  function send() {
    if (connected) notify?.(snapshot());
  }
  function update(id: string, change: Partial<TransferRecord>) {
    rows = rows.map((r) => (r.id === id ? { ...r, ...change } : r));
    send();
  }
  function add(files: Iterable<File>, initial = false) {
    const p = read();
    if (!initial && (!connected || p.disabled)) return;
    const next = rows.slice();
    rejected = [];
    for (const file of files) {
      let reason: FileRejection["reason"] | undefined;
      if (!accepts(file, p.accept)) reason = "type";
      else if (p.maxSize != null && file.size > p.maxSize) reason = "size";
      else if (next.some((r) => duplicate(r.file, file))) reason = "duplicate";
      else if (next.length >= fileLimit(p)) reason = "limit";
      if (reason) {
        rejected.push({ file, reason });
        continue;
      }
      next.push({
        id: String(++sequence),
        name: file.name,
        bytes: file.size,
        file,
        state: !initial && p.autoStart ? "queued" : "ready",
      });
    }
    rows = next;
    send();
    pump();
  }
  function pump() {
    const limit = read().concurrency;
    const count = Number.isFinite(limit) ? Math.max(1, Math.floor(limit!)) : 2;
    while (connected && !read().disabled && running.size < count) {
      const next = rows.find((r) => r.state === "queued");
      if (!next) break;
      void begin(next);
    }
  }
  async function begin(row: TransferRecord) {
    const { id, file } = row;
    const attempt: Attempt = { abort: new AbortController() };
    const { signal } = attempt.abort;
    running.set(id, attempt);
    const valid = () => connected && running.get(id) === attempt;
    const state = () => rows.find((r) => r.id === id);
    const controls: UploadControls = {
      signal,
      progress(n) {
        if (!valid() || !Number.isFinite(n)) return;
        const item = state();
        if (!item || (item.state !== "uploading" && item.state !== "pausing")) return;
        const value = percent(n);
        if (item.value === undefined || value > item.value) update(id, { value });
      },
      verifying() {
        if (valid() && state()?.state !== "paused") update(id, { state: "verifying", value: 100 });
      },
      async checkpoint() {
        if (valid() && state()?.state === "pausing") {
          await new Promise<void>((resume) => {
            attempt.waiting = resume;
            update(id, { state: "paused" });
          });
        }
        if (!valid()) throw new DOMException("Upload aborted", "AbortError");
      },
    };
    const transport = read().upload;
    update(id, { state: "uploading", value: undefined, message: undefined });
    await Promise.resolve();
    if (!valid()) return;
    try {
      await transport(file, controls);
    } catch (error) {
      if (!valid()) return;
      running.delete(id);
      update(id, {
        state: "error",
        message: error instanceof Error && error.message ? error.message : "请检查连接后重试",
      });
      pump();
      return;
    }
    if (!valid()) return;
    running.delete(id);
    update(id, { state: "success", value: 100 });
    pump();
  }
  function abort(id: string) {
    const attempt = running.get(id);
    if (!attempt) return;
    running.delete(id);
    attempt.abort.abort();
    attempt.waiting?.();
  }
  function action(id: string, kind: TransferAction) {
    if (!connected || read().disabled) return;
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    const { state } = row;
    const attempt = running.get(id);
    if (kind === "remove" && !attempt && state !== "queued") {
      rows = rows.filter((r) => r.id !== id);
      rejected = [];
      send();
    } else if (
      (kind === "start" && state === "ready") ||
      (kind === "retry" && (state === "cancelled" || state === "error"))
    ) {
      update(id, { state: "queued", value: undefined, message: undefined });
    } else if (kind === "cancel" && (attempt || state === "queued")) {
      abort(id);
      update(id, { state: "cancelled" });
    } else if (kind === "pause" && read().pausable && state === "uploading") {
      update(id, { state: "pausing" });
    } else if (kind === "resume" && attempt && state === "paused") {
      const resume = attempt.waiting;
      attempt.waiting = undefined;
      update(id, { state: "uploading" });
      resume?.();
    }
    pump();
  }
  function startAll() {
    if (!connected || read().disabled || !rows.some((r) => r.state === "ready")) return;
    rows = rows.map((r) => (r.state === "ready" ? { ...r, state: "queued" } : r));
    send();
    pump();
  }
  function connect(listener: (s: UploadSnapshot) => void) {
    notify = listener;
    connected = true;
    return () => {
      connected = false;
      notify = undefined;
      for (const id of running.keys()) abort(id);
    };
  }
  if (read().defaultFiles) add(read().defaultFiles!, true);
  return { snapshot, connect, action, add: (files: Iterable<File>) => add(files), startAll, pump };
}

export function attachDropZone(host: HTMLElement, disabled: () => boolean, add: (files: File[]) => void) {
  const events = new AbortController(),
    { signal } = events;
  let level = 0;
  const reset = () => {
    level = 0;
    delete host.dataset.dragging;
  };
  const isFile = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");
  host.addEventListener(
    "dragenter",
    (e) => {
      if (!isFile(e)) return;
      e.preventDefault();
      level++;
      if (!disabled()) host.dataset.dragging = "";
    },
    { signal },
  );
  host.addEventListener(
    "dragover",
    (e) => {
      if (!isFile(e)) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = disabled() ? "none" : "copy";
    },
    { signal },
  );
  host.addEventListener(
    "dragleave",
    () => {
      if (--level <= 0) reset();
    },
    { signal },
  );
  host.addEventListener(
    "drop",
    (e) => {
      reset();
      if (!e.dataTransfer || (!e.dataTransfer.files.length && !isFile(e))) return;
      e.preventDefault();
      if (!disabled()) add(Array.from(e.dataTransfer.files));
    },
    { signal },
  );
  window.addEventListener("blur", reset, { signal });
  window.addEventListener("dragend", reset, { signal });
  return () => {
    events.abort();
    reset();
  };
}
