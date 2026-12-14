# 加载与状态

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[环形进度](#progressring) · [骨架屏](#skeleton) · [空状态](#emptystate) · [基础进度条](#progress) · [小型加载指示](#spinner)

## ProgressRing

**环形进度** · [预览方法](../preview.md#组件预览) · `#ProgressRing`

省略 value 时表示进度未知，传入 0 至 100 时显示百分比。同一个圆环内切换状态，尺寸保持不变。

### React

```tsx
import { ProgressRing } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <ProgressRing value={64} label="离线下载" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ProgressRing } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <ProgressRing :value="64" label="离线下载" />
  </div>
</template>
```

## Skeleton

**骨架屏** · [预览方法](../preview.md#组件预览) · `#Skeleton`

可选头像和 1 至 10 行占位。系统开启减少动态效果后停止呼吸动画。

### React

```tsx
import { Skeleton } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <Skeleton lines={3} avatar label="正在加载个人资料" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Skeleton } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <Skeleton :lines="3" avatar label="正在加载个人资料" />
  </div>
</template>
```

## EmptyState

**空状态** · [预览方法](../preview.md#组件预览) · `#EmptyState`

kind 可选 empty、search 或 error。通过 actionLabel 和回调提供下一步操作。

### React

```tsx
import { EmptyState } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <EmptyState kind="search" description="试试其他关键词" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { EmptyState } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <EmptyState kind="search" description="试试其他关键词" />
  </div>
</template>
```

## Progress

**基础进度条** · [预览方法](../preview.md#组件预览) · `#Progress`

value 与 max 表示完成数和总数。省略 value 使用不定进度。

### React

```tsx
import { Progress } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Progress value={3} max={8} aria-label="导入照片" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Progress } from "@tideglass/vue";
</script>

<template>
  <div>
    <Progress :value="3" :max="8" aria-label="导入照片" />
  </div>
</template>
```

## Spinner

**小型加载指示** · [预览方法](../preview.md#组件预览) · `#Spinner`

为加载指示提供可读名称。任务结束后由应用移除。

### React

```tsx
import { Spinner } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Spinner size="lg" aria-label="正在同步" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Spinner } from "@tideglass/vue";
</script>

<template>
  <div>
    <Spinner size="lg" aria-label="正在同步" />
  </div>
</template>
```
