# 加载与结果

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[液滴加载](#liquidloader) · [液态进度条](#liquidprogress) · [懒加载显现](#lazyreveal) · [面容验证](#facefeedback) · [结果反馈](#resultfeedback) · [失败重试](#retrystate)

## LiquidLoader

**液滴加载** · [预览方法](../preview.md#组件预览) · `#LiquidLoader`

无明确结束时间的等待动画。paused 可暂停旋转与液滴聚合。

### React

```tsx
import { LiquidLoader } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <LiquidLoader label="正在同步" paused={false} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { LiquidLoader } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <LiquidLoader label="正在同步" :paused="false" />
  </div>
</template>
```

## LiquidProgress

**液态进度条** · [预览方法](../preview.md#组件预览) · `#LiquidProgress`

value 以百分比表示，超出范围时自动截断。省略 value 即显示等待动画。

### React

```tsx
import { useState } from "react";
import { LiquidProgress } from "@tideglass/react/motion";

export default function Demo() {
  const [value, setValue] = useState(60);
  return (
    <div>
      <LiquidProgress value={value} label="上传" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LiquidProgress } from "@tideglass/vue/motion";

const value = ref(60);
</script>

<template>
  <div>
    <LiquidProgress :value="value" label="上传" />
  </div>
</template>
```

## LazyReveal

**懒加载显现** · [预览方法](../preview.md#组件预览) · `#LazyReveal`

进入视口时触发一次加载。骨架、内容和失败提示共用同一块玻璃。ready 控制内容挂载，error 优先。重试由应用重新发起请求。

### React

```tsx
import { useState } from "react";
import { LazyReveal } from "@tideglass/react/motion";

export default function Demo() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  async function load() {
    setError(false);
    try {
      await new Promise(resolve => setTimeout(resolve, 900));
      setReady(true);
    } catch { setError(true); }
  }
  return (
    <div>
      <LazyReveal ready={ready} error={error} onEnter={load} onRetry={load}>
        <strong>内容已加载</strong>
      </LazyReveal>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LazyReveal } from "@tideglass/vue/motion";

const ready = ref(false);
const error = ref(false);
async function load() {
  error.value = false;
  try {
    await new Promise(resolve => setTimeout(resolve, 900));
    ready.value = true;
  } catch { error.value = true; }
}
</script>

<template>
  <div>
    <LazyReveal :ready="ready" :error="error" @enter="load" @retry="load">
      <strong>内容已加载</strong>
    </LazyReveal>
  </div>
</template>
```

## FaceFeedback

**面容验证** · [预览方法](../preview.md#组件预览) · `#FaceFeedback`

由应用提供验证状态。组件只显示动画，不请求摄像头权限，也不收集生物特征。

### React

```tsx
import { FaceFeedback } from "@tideglass/react/motion";

export default function Demo() {
  const state = "success";
  return (
    <div>
      <FaceFeedback state={state} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { FaceFeedback } from "@tideglass/vue/motion";

const state = "success";
</script>

<template>
  <div>
    <FaceFeedback :state="state" />
  </div>
</template>
```

## ResultFeedback

**结果反馈** · [预览方法](../preview.md#组件预览) · `#ResultFeedback`

state 支持 success、error 和 cancelled。message 可覆盖默认文案。

### React

```tsx
import { ResultFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <ResultFeedback state="success" message="已保存" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ResultFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <ResultFeedback state="success" message="已保存" />
  </div>
</template>
```

## RetryState

**失败重试** · [预览方法](../preview.md#组件预览) · `#RetryState`

应用管理请求和 pending，成功后替换失败提示。示例用计时器模拟请求。

### React

```tsx
import { useState } from "react";
import { RetryState } from "@tideglass/react/motion";

export default function Demo() {
  const [busy, setBusy] = useState(false);
  async function retry() {
    setBusy(true);
    try { await new Promise(resolve => setTimeout(resolve, 900)); }
    finally { setBusy(false); }
  }
  return (
    <div>
      <RetryState message="连接中断" pending={busy} onRetry={retry} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { RetryState } from "@tideglass/vue/motion";

const busy = ref(false);
async function retry() {
  busy.value = true;
  try { await new Promise(resolve => setTimeout(resolve, 900)); }
  finally { busy.value = false; }
}
</script>

<template>
  <div>
    <RetryState message="连接中断" :pending="busy" @retry="retry" />
  </div>
</template>
```
