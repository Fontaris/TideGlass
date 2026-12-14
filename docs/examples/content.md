# 信息与导航

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[分页指示](#pagecontrol) · [内容卡片](#card) · [折叠面板](#accordion) · [角标](#badge) · [常驻提示](#banner)

## PageControl

**分页指示** · [预览方法](../preview.md#组件预览) · `#PageControl`

页码从 1 开始。最多显示九个页点，支持 Home 和 End 跳转。

### React

```tsx
import { useState } from "react";
import { PageControl } from "@tideglass/react";

export default function Demo() {
  const [page, setPage] = useState(2);
  return (
    <div>
      <PageControl count={5} value={page} onValueChange={setPage} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { PageControl } from "@tideglass/vue";

const page = ref(2);
</script>

<template>
  <div>
    <PageControl :count="5" v-model:value="page" />
  </div>
</template>
```

## Card

**内容卡片** · [预览方法](../preview.md#组件预览) · `#Card`

可传入 cover 和 coverAlt 设置封面。标题、说明、正文和操作区共享同一层玻璃。

### React

```tsx
import { Card } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Card title="山间来信" subtitle="旅行手记 · 8 张照片">沿着湖岸一直走到日落。</Card>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Card } from "@tideglass/vue";
</script>

<template>
  <div>
    <Card title="山间来信" subtitle="旅行手记 · 8 张照片">沿着湖岸一直走到日落。</Card>
  </div>
</template>
```

## Accordion

**折叠面板** · [预览方法](../preview.md#组件预览) · `#Accordion`

用 open 控制展开状态，或通过 defaultOpen 设置非受控初值。收起后保留内容状态。

### React

```tsx
import { Accordion } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Accordion title="照片信息">12 月 14 日 · 07:30</Accordion>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Accordion } from "@tideglass/vue";
</script>

<template>
  <div>
    <Accordion title="照片信息">12 月 14 日 · 07:30</Accordion>
  </div>
</template>
```

## Badge

**角标** · [预览方法](../preview.md#组件预览) · `#Badge`

省略 value 显示圆点。默认隐藏零值，超过 max 时显示上限加号。

### React

```tsx
import { Badge } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Badge value={6} label="6 条未读" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Badge } from "@tideglass/vue";
</script>

<template>
  <div>
    <Badge :value="6" label="6 条未读" />
  </div>
</template>
```

## Banner

**常驻提示** · [预览方法](../preview.md#组件预览) · `#Banner`

常驻信息由应用控制显示时机，dismissible 提供关闭操作。

### React

```tsx
import { useState } from "react";
import { Banner } from "@tideglass/react";

export default function Demo() {
  const [visible, setVisible] = useState(true);
  return (
    <div>
      <>{visible && <Banner message="当前处于离线模式" dismissible onDismiss={() => setVisible(false)} />}</>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Banner } from "@tideglass/vue";

const visible = ref(true);
</script>

<template>
  <div>
    <Banner v-if="visible" message="当前处于离线模式" dismissible @dismiss="visible = false" />
  </div>
</template>
```
