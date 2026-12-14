import { act, fireEvent, render } from "@testing-library/react";
import { test, expect, vi, afterEach } from "vitest";
import { StrictMode } from "react";
import { createUploader } from "@tideglass/core/upload";
import { accepts, sizeText } from "@tideglass/core/transfers";
import {
  FileUpload,
  TransferStatus,
  CopyFeedback,
  type UploadControls,
  type UploadOptions,
  type TransferRecord,
} from "../src";

const file = (name: string, data = "x", type = "text/plain") => new File([data], name, { type, lastModified: 2 });
function held() {
  let finish!: () => void, fail!: (e: Error) => void;
  const promise = new Promise<void>((ok, err) => {
    finish = ok;
    fail = err;
  });
  return { finish, fail, promise };
}
function fixture(overrides: Partial<UploadOptions> = {}) {
  const attempts: { name: string; task: UploadControls; gate: ReturnType<typeof held> }[] = [];
  const options: UploadOptions = {
    multiple: true,
    autoStart: true,
    pausable: true,
    upload(f, task) {
      const gate = held();
      attempts.push({ name: f.name, task, gate });
      return gate.promise;
    },
    ...overrides,
  };
  const q = createUploader(() => options);
  const changed = vi.fn();
  const disconnect = q.connect(changed);
  return { q, options, attempts, changed, disconnect, states: () => q.snapshot().rows.map((r) => r.state) };
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
test("filter rules cover extension, mime, wildcard and byte boundaries", () => {
  expect(accepts(file("a.PDF", "abc", ""), "image/*, .pdf")).toBe(true);
  expect(accepts(file("a.pdf.exe", "abc", ""), ".pdf")).toBe(false);
  expect(accepts(file("photo", "x", "image/jpeg"), "image/*")).toBe(true);
  expect(accepts(file("note"), "text/plain")).toBe(true);
  expect(sizeText(1024)).toBe("1 KiB");
  expect(sizeText(0)).toBe("0 B");
  const { q, disconnect } = fixture({ maxFiles: 1, maxSize: 2, accept: ".txt", autoStart: false });
  q.add([file("a.txt", "ab"), file("a.txt", "ab"), file("x.jpg"), file("big.txt", "abc"), file("next.txt")]);
  expect(q.snapshot().rejected.map((r) => r.reason)).toEqual(["duplicate", "type", "size", "limit"]);
  expect(q.snapshot().rows.map((r) => r.name)).toEqual(["a.txt"]);
  disconnect();
});
test("default files wait for an explicit action even with autoStart", async () => {
  const { q, attempts, disconnect, states } = fixture({ defaultFiles: [file("a"), file("b")] });
  expect(states()).toEqual(["ready", "ready"]);
  expect(attempts).toHaveLength(0);
  q.startAll();
  q.startAll();
  await Promise.resolve();
  expect(attempts).toHaveLength(2);
  disconnect();
  expect(attempts.every(({ task }) => task.signal.aborted)).toBe(true);
});
test("queue obeys concurrency, skips cancelled tasks and never announces premature success", async () => {
  const { q, attempts, states, disconnect } = fixture({ concurrency: 1 });
  q.add([file("a"), file("b"), file("c")]);
  await Promise.resolve();
  expect(states()).toEqual(["uploading", "queued", "queued"]);
  q.action("2", "cancel");
  const a = attempts[0]!;
  a.task.progress(83);
  a.task.progress(7);
  a.task.progress(NaN);
  expect(q.snapshot().rows[0]!.value).toBe(83);
  a.task.progress(106);
  expect(q.snapshot().rows[0]!.value).toBe(100);
  expect(states()[0]).toBe("uploading");
  a.task.verifying();
  expect(states()[0]).toBe("verifying");
  a.gate.fail(new Error("not saved"));
  await Promise.resolve();
  await Promise.resolve();
  expect(states()).toEqual(["error", "cancelled", "uploading"]);
  expect(attempts[1]!.name).toBe("c");
  expect(q.snapshot().rows[0]!.message).toBe("not saved");
  attempts[1]!.gate.finish();
  await Promise.resolve();
  expect(states()[2]).toBe("success");
  disconnect();
});
test("cancel plus immediate retry ignores progress, resolution and rejection of older requests", async () => {
  const { q, attempts, states, disconnect } = fixture();
  q.add([file("a")]);
  await Promise.resolve();
  q.action("1", "cancel");
  q.action("1", "retry");
  await Promise.resolve();
  q.action("1", "cancel");
  q.action("1", "retry");
  await Promise.resolve();
  attempts[2]!.task.progress(17);
  const a = attempts[0]!;
  expect(a.task.signal.aborted).toBe(true);
  a.task.progress(80);
  a.task.verifying();
  a.gate.finish();
  attempts[1]!.gate.fail(new Error("stale"));
  await Promise.resolve();
  expect(states()).toEqual(["uploading"]);
  expect(q.snapshot().rows[0]!.value).toBe(17);
  attempts[2]!.gate.finish();
  await Promise.resolve();
  expect(states()).toEqual(["success"]);
  q.action("1", "remove");
  expect(states()).toEqual([]);
  disconnect();
});
test("cooperative pause waits for a checkpoint and never starts another attempt", async () => {
  const { q, attempts, states, disconnect } = fixture();
  q.add([file("a")]);
  await Promise.resolve();
  const { task, gate } = attempts[0]!;
  q.action("1", "pause");
  expect(states()).toEqual(["pausing"]);
  task.progress(30);
  const wait = task.checkpoint();
  expect(states()).toEqual(["paused"]);
  task.progress(99);
  expect(q.snapshot().rows[0]!.value).toBe(30);
  q.action("1", "resume");
  await wait;
  expect(states()).toEqual(["uploading"]);
  expect(attempts).toHaveLength(1);
  q.action("1", "pause");
  const paused = task.checkpoint();
  q.action("1", "cancel");
  await expect(paused).rejects.toMatchObject({ name: "AbortError" });
  gate.finish();
  await Promise.resolve();
  expect(states()).toEqual(["cancelled"]);
  disconnect();
});
test("disconnect aborts, unblocks paused work and stops updates", async () => {
  const { q, disconnect, attempts, changed } = fixture();
  q.add([file("a")]);
  await Promise.resolve();
  q.action("1", "pause");
  const { task, gate } = attempts[0]!;
  const pending = task.checkpoint();
  changed.mockClear();
  disconnect();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  gate.finish();
  task.progress(85);
  await Promise.resolve();
  expect(changed).not.toHaveBeenCalled();
});
test("a synchronous error still allows the next file to start", async () => {
  const { q, states, disconnect } = fixture({
    concurrency: 1,
    upload: () => {
      throw Error("offline");
    },
  });
  q.add([file("a"), file("b")]);
  await Promise.resolve();
  await Promise.resolve();
  expect(states()).toEqual(["error", "error"]);
  disconnect();
});
test("drag/drop and file input share validation and do not start work on selection", async () => {
  const upload = vi.fn(async () => {}),
    reject = vi.fn(),
    change = vi.fn();
  const v = render(
    <StrictMode>
      <FileUpload accept=".txt" multiple maxFiles={2} upload={upload} onReject={reject} onChange={change} />
    </StrictMode>,
  );
  const drop = v.container.querySelector(".tg-file-drop")!;
  const transfer = { types: ["Files"], files: [file("ok.txt"), file("wrong.md")] };
  fireEvent.dragEnter(drop, { dataTransfer: transfer });
  expect(drop.hasAttribute("data-dragging")).toBe(true);
  fireEvent.drop(drop, { dataTransfer: transfer });
  expect(drop.hasAttribute("data-dragging")).toBe(false);
  expect(reject.mock.calls[0]![0][0].reason).toBe("type");
  expect(v.getByRole("alert").textContent).toContain("wrong.md");
  fireEvent.change(v.container.querySelector("input")!, { target: { files: [file("two.txt")] } });
  expect(v.queryByRole("alert")).toBeNull();
  expect(upload).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(v.getByText("全部开始 · 2"));
  });
  expect(upload).toHaveBeenCalledTimes(2);
  const last = change.mock.calls.at(-1)![0] as TransferRecord[];
  expect(last.map((r) => r.state)).toEqual(["success", "success"]);
  fireEvent.click(v.getByLabelText("移除 ok.txt"));
  expect(v.queryByText("ok.txt")).toBeNull();
});
test("disabled upload ignores drops and re-enabling starts the pending queue", async () => {
  const upload = vi.fn(async () => {});
  const v = render(<FileUpload upload={upload} disabled autoStart />);
  fireEvent.drop(v.container.querySelector(".tg-file-drop")!, {
    dataTransfer: { types: ["Files"], files: [file("a")] },
  });
  expect(v.queryByText("a")).toBeNull();
  v.rerender(<FileUpload upload={upload} autoStart />);
  await act(async () => {
    fireEvent.change(v.container.querySelector("input")!, { target: { files: [file("a")] } });
  });
  expect(upload).toHaveBeenCalledOnce();
});
test("status hides unavailable actions and does not report unknown progress as zero", () => {
  const onAction = vi.fn(),
    actions = ["pause", "resume", "cancel", "retry"] as const;
  const v = render(<TransferStatus name="lake" state="uploading" actions={actions} onAction={onAction} />);
  expect(v.getByRole("progressbar").hasAttribute("aria-valuenow")).toBe(false);
  expect(v.queryByLabelText("重试 lake")).toBeNull();
  fireEvent.click(v.getByLabelText("暂停 lake"));
  expect(onAction).toHaveBeenCalledWith("pause");
  v.rerender(<TransferStatus name="lake" state="verifying" actions={actions} onAction={onAction} />);
  expect(v.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
  expect(v.queryByText("上传成功")).toBeNull();
  expect(v.queryByLabelText("暂停 lake")).toBeNull();
});
test("copy waits for the writer and ignores a result for replaced text", async () => {
  const gate = held(),
    write = vi.fn(() => gate.promise),
    result = vi.fn();
  const v = render(<CopyFeedback text="old" write={write} onResult={result} />);
  const button = v.getByRole("button");
  fireEvent.click(button);
  fireEvent.click(button);
  expect(write).toHaveBeenCalledTimes(1);
  expect(result).not.toHaveBeenCalled();
  v.rerender(<CopyFeedback text="new" write={write} onResult={result} />);
  await act(async () => gate.finish());
  expect(result).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(button);
  });
  expect(result).toHaveBeenCalledWith(true);
  expect(write).toHaveBeenLastCalledWith("new");
});
test("copy failure exposes exactly the source text and no success state", async () => {
  const v = render(
    <CopyFeedback
      text="a & b"
      write={async () => {
        throw Error("no access");
      }}
    />,
  );
  await act(async () => {
    fireEvent.click(v.getByRole("button"));
  });
  const field = v.getByRole("textbox") as HTMLTextAreaElement;
  expect(field.value).toBe("a & b");
  expect(field.readOnly).toBe(true);
  expect(v.getByRole("status").textContent).toContain("手动");
});

test("pausing an unknown total freezes the liquid sweep without fabricating a number", () => {
  const view = render(<TransferStatus state="paused" name="archive.zip" />);
  const meter = view.getByRole("progressbar");
  expect(meter.hasAttribute("data-paused")).toBe(true);
  expect(meter.hasAttribute("aria-valuenow")).toBe(false);
  view.rerender(<TransferStatus state="uploading" name="archive.zip" />);
  expect(meter.hasAttribute("data-paused")).toBe(false);
});
