# 文件与传输

[体验上传队列](examples/files.md#fileupload) · [单条传输](examples/files.md#transferstatus) · [下载按钮](examples/messages.md#downloadbutton) · [复制反馈](examples/files.md#copyfeedback)

预览站按本地计时器模拟传输。选中的文件只用于演示，不会发往服务器。组件包把文件交给应用提供的 `upload` 回调。接入真实服务时，请用服务的响应结果决定成功或失败。

## FileUpload

选中或拖入文件后，组件维护条目和并发队列。`defaultFiles` 只在初始化时读取，始终进入待开始状态。`autoStart` 对后续添加的文件生效。

| 参数 | 用途 |
| --- | --- |
| `upload` | 必填，接收 `File` 和 `UploadControls`，返回 `Promise<void>` |
| `multiple`、`maxFiles` | 默认单文件，多选时默认上限 10 |
| `accept`、`maxSize` | 按扩展名、MIME 类型或类型通配符筛选。大小上限以字节计 |
| `concurrency` | 默认最多并行两次上传，最小值为 1 |
| `pausable` | 用于能在分块之间等待的传输，需配合 `await checkpoint()` |
| `disabled` | 暂停接收新操作。取消在途传输请响应 `signal` |

React 使用 `onChange` 和 `onReject`，Vue 使用 `@change` 和 `@reject`。每条记录都带有独立 `id`、原始 `file`、文件名与状态。拒绝原因分为 `type`、`size`、`limit` 与 `duplicate`。同名、同大小、同修改时间和同类型的文件被当作重复项。

## 接入上传服务

以下示例适用于接收表单文件字段 `file`，并在完成保存后返回 2xx 的接口。按实际服务替换路径和响应判定。Vue 项目将类型导入改为 `@tideglass/vue` 即可。这个示例用一次请求提交文件，保留默认的不可暂停设置。

```ts
import type { UploadHandler } from "@tideglass/react";

export const upload: UploadHandler = (file, controls) =>
  new Promise<void>((resolve, reject) => {
    const { signal, progress, verifying } = controls;
    signal.throwIfAborted();
    const request = new XMLHttpRequest();
    const form = new FormData();
    form.append("file", file);
    request.open("POST", "/api/files");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        progress((event.loaded / event.total) * 100);
      }
    };
    request.upload.onload = () => verifying();
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new Error("保存失败 " + request.status));
    };
    request.onerror = () => reject(new Error("连接中断"));
    request.onabort = () => reject(signal.reason);
    const abort = () => request.abort();
    signal.addEventListener("abort", abort, { once: true });
    request.onloadend = () => signal.removeEventListener("abort", abort);
    request.send(form);
  });
```

React 使用 `<FileUpload upload={upload} multiple autoStart />`。Vue 使用 `<FileUpload :upload="upload" multiple auto-start />`。`FileUpload` 从主入口导入。

### 进度、暂停和失败

1. 文件进入 `queued` 后等待可用槽位。开始传输时调用 `progress(百分比)`，不知道总量时不要补造进度。
2. 分块传输可在每个分块请求前执行 `await checkpoint()`。点击暂停先进入 `pausing`，实际到达检查点后进入 `paused`。继续时从等待处恢复。
3. 发送完字节后调用 `verifying()`。在服务端确认前保持等待，即使进度已经达到 100%。
4. 接口拒绝或连接中断时抛出错误。取消、卸载和重试会使旧尝试的结果失效。底层请求应响应 `signal`，避免继续传输。

## 已有自己的传输逻辑

`TransferStatus` 只需 `name` 和 `state` 即可显示文件行。传入 `value`、`bytes` 和 `message` 可以显示百分比、文件大小和附加提示。通过 `actions` 列出当前允许的操作，使用 `onAction` 或 `@action` 对接传输服务。单独的下载操作可使用 [DownloadButton](feedback.md)。

`CopyFeedback` 接收 `text` 和可选的 `write(text)`。默认尝试浏览器剪贴板，失败时提供可选中的只读文本框。`onResult` 或 `@result` 区分自动复制成功和需要手动复制。换用自定义 `write` 时，复制失败应当拒绝 Promise。
