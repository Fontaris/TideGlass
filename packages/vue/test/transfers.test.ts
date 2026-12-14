import { test, expect, vi, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { CopyFeedback, FileUpload, TransferStatus, Button, type UploadControls } from "../src";
const file = new File(["a"], "note.txt", { type: "text/plain" });
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
test("manual upload uses the supplied transport and keeps confirmation distinct", async () => {
  let finish!: () => void;
  const pending = new Promise<void>((ok) => (finish = ok));
  const upload = vi.fn(async (_: File, controls: UploadControls) => {
    controls.progress(50);
    controls.verifying();
    await pending;
  });
  const v = mount(FileUpload, { props: { upload, defaultFiles: [file] } });
  expect(upload).not.toHaveBeenCalled();
  await v.get('[aria-label="开始 note.txt"]').trigger("click");
  await flushPromises();
  expect(v.text()).toContain("正在确认");
  expect(v.text()).not.toContain("上传成功");
  expect(v.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("100");
  finish();
  await flushPromises();
  expect(v.text()).toContain("上传成功");
  expect(v.emitted("change")!.length).toBeGreaterThan(2);
  await v.get('[aria-label="移除 note.txt"]').trigger("click");
  expect(v.find("li").exists()).toBe(false);
});
test("changing props and firing change revalidates the input", async () => {
  const upload = vi.fn(async () => {});
  const v = mount(FileUpload, { props: { upload, accept: "image/*", autoStart: true } });
  const input = v.get("input");
  Object.defineProperty(input.element, "files", { value: [file] });
  await input.trigger("change");
  expect(v.get('[role="alert"]').text()).toContain("文件类型");
  expect(v.emitted("reject")).toHaveLength(1);
  expect(upload).not.toHaveBeenCalled();
  await v.setProps({ accept: "text/*" });
  await input.trigger("change");
  await flushPromises();
  expect(v.text()).toContain("上传成功");
  expect(upload).toHaveBeenCalledOnce();
});
test("unmount aborts the actual request signal", async () => {
  let signal: AbortSignal | undefined;
  const v = mount(FileUpload, {
    props: {
      defaultFiles: [file],
      upload: async (_, controls) => {
        signal = controls.signal;
        await new Promise((resolve) => controls.signal.addEventListener("abort", resolve, { once: true }));
      },
    },
  });
  await v.get('[aria-label="开始 note.txt"]').trigger("click");
  await flushPromises();
  expect(signal!.aborted).toBe(false);
  v.unmount();
  expect(signal!.aborted).toBe(true);
});
test("transfer actions are filtered against the supplied state", async () => {
  const v = mount(TransferStatus, {
    props: { name: "A", state: "paused", value: 45, actions: ["resume", "cancel", "pause"] },
  });
  expect(v.findAll("button")).toHaveLength(2);
  await v.get('[aria-label="继续 A"]').trigger("click");
  expect(v.emitted("action")).toEqual([["resume"]]);
  await v.setProps({ state: "success" });
  expect(v.find('[role="progressbar"]').exists()).toBe(false);
});
test("copy reports a rejection, retries and clears success", async () => {
  vi.useFakeTimers();
  const write = vi.fn().mockRejectedValueOnce(Error("blocked")).mockResolvedValueOnce(undefined);
  const v = mount(CopyFeedback, { props: { text: "demo", write } });
  await v.get("button").trigger("click");
  await flushPromises();
  expect(v.get("textarea").element.value).toBe("demo");
  expect(v.emitted("result")).toEqual([[false]]);
  await v.get("button").trigger("click");
  await flushPromises();
  expect(v.emitted("result")).toEqual([[false], [true]]);
  expect(v.find("textarea").exists()).toBe(false);
  expect(v.get("button").text()).toContain("已复制");
  await vi.advanceTimersByTimeAsync(1801);
  expect(v.get("button").text()).toBe("复制");
});
test("disabled button and busy button both ignore clicks", async () => {
  const onClick = vi.fn(),
    v = mount(Button, { props: { disabled: true, onClick } });
  await v.get("button").trigger("click");
  await v.setProps({ disabled: false, loading: true });
  await v.get("button").trigger("click");
  expect(onClick).not.toHaveBeenCalled();
  await v.setProps({ loading: false });
  await v.get("button").trigger("click");
  expect(onClick).toHaveBeenCalledOnce();
});

test("unknown total can pause without a fake percentage", async () => {
  const v = mount(TransferStatus, { props: { name: "notes", state: "paused" } });
  const meter = v.get('[role="progressbar"]');
  expect(meter.attributes("data-paused")).toBeDefined();
  expect(meter.attributes("aria-valuenow")).toBeUndefined();
  await v.setProps({ state: "uploading" });
  expect(meter.attributes("data-paused")).toBeUndefined();
});
