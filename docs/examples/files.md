# 文件与传输

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[文件上传](#fileupload) · [传输进度](#transferstatus) · [复制反馈](#copyfeedback)

## FileUpload

**文件上传** · [预览方法](../preview.md#组件预览) · `#FileUpload`

预览在本地模拟传输。upload 返回 Promise，成功确认后再完成。接入真实服务时请将 signal 传给传输层。仅在能分块暂停时开启 pausable，并在各分块前等待 checkpoint。默认手动开始。

### React

```tsx
import { FileUpload, type UploadHandler } from "@tideglass/react";

export default function Demo() {
  const upload: UploadHandler = async (_file, { signal, progress, checkpoint, verifying }) => {
    for (let part = 1; part <= 20; part++) {
      await checkpoint();
      signal.throwIfAborted();
      await new Promise(resolve => setTimeout(resolve, 160));
      progress(part * 5);
    }
    verifying();
    await new Promise(resolve => setTimeout(resolve, 500));
    signal.throwIfAborted();
  };
  return (
    <div>
      <FileUpload upload={upload} multiple pausable maxFiles={5} maxSize={10485760}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { FileUpload, type UploadHandler } from "@tideglass/vue";

const upload: UploadHandler = async (_file, { signal, progress, checkpoint, verifying }) => {
  for (let part = 1; part <= 20; part++) {
    await checkpoint();
    signal.throwIfAborted();
    await new Promise(resolve => setTimeout(resolve, 160));
    progress(part * 5);
  }
  verifying();
  await new Promise(resolve => setTimeout(resolve, 500));
  signal.throwIfAborted();
};
</script>

<template>
  <div>
    <FileUpload :upload="upload" multiple pausable :max-files="5" :max-size="10485760"/>
  </div>
</template>
```

## TransferStatus

**传输进度** · [预览方法](../preview.md#组件预览) · `#TransferStatus`

省略 value 显示未知进度。通过 state 传入任务状态，actions 提供业务支持的操作。action 返回用户选择，不会自行发起请求。

### React

```tsx
import { TransferStatus } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <TransferStatus name="日落航线.mov" bytes={18454938} state="uploading" value={36}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { TransferStatus } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <TransferStatus name="日落航线.mov" :bytes="18454938" state="uploading" :value="36"/>
  </div>
</template>
```

## CopyFeedback

**复制反馈** · [预览方法](../preview.md#组件预览) · `#CopyFeedback`

默认写入系统剪贴板，也可用 write 传入异步写入函数。result 在操作完成后报告成功或失败，失败时保留手动复制入口。

### React

```tsx
import { CopyFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <CopyFeedback text="TideGlass by fontaris" label="复制署名"/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { CopyFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <CopyFeedback text="TideGlass by fontaris" label="复制署名"/>
  </div>
</template>
```
