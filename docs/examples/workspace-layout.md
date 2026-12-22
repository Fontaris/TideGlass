# 工作区与导航

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[可调分栏](#resizable) · [导航堆栈](#navstack) · [日期范围](#daterangepicker) · [停靠工作区](#docklayout)

## Resizable

**可调分栏** · [预览方法](../preview.md#组件预览) · `#Resizable`

支持水平和垂直分栏；value 为第一栏的百分比。可设置 min、max 限制大小。

### React

```tsx
import { useState } from "react";
import { Resizable } from "@tideglass/react";

export default function Demo() {
  const [ratio, setRatio] = useState(40);
  return (
    <div>
      <Resizable first={<div>左栏</div>} second={<div>右栏</div>} value={ratio} onValueChange={setRatio} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Resizable } from "@tideglass/vue";

const ratio = ref(40);
</script>

<template>
  <div>
    <Resizable v-model:value="ratio"><template #first>左栏</template><template #second>右栏</template></Resizable>
  </div>
</template>
```

## NavStack

**导航堆栈** · [预览方法](../preview.md#组件预览) · `#NavStack`

pages 声明可导航的页面 ID、标题和 links，可通过 renderPage 或 Vue page 插槽渲染自己的内容。

### React

```tsx
import { NavStack } from "@tideglass/react";

export default function Demo() {
  const pages=[{id:"home",title:"首页",links:["detail"]},{id:"detail",title:"详情",description:"点击返回保持页面栈"}];
  return (
    <div>
      <NavStack pages={pages}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { NavStack } from "@tideglass/vue";

const pages=[{id:"home",title:"首页",links:["detail"]},{id:"detail",title:"详情",description:"点击返回保持页面栈"}];
</script>

<template>
  <div>
    <NavStack :pages="pages" />
  </div>
</template>
```

## DateRangePicker

**日期范围** · [预览方法](../preview.md#组件预览) · `#DateRangePicker`

value 为 start/end 两个 ISO 日期，支持 min/max。反向结束日期自动排序。

### React

```tsx
import { useState } from "react";
import { DateRangePicker } from "@tideglass/react";

export default function Demo() {
  const [range, setRange] = useState({"start":"2026-12-14","end":"2026-12-19"});
  return (
    <div>
      <DateRangePicker value={range} onValueChange={setRange}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { DateRangePicker } from "@tideglass/vue";

const range = ref({"start":"2026-12-14","end":"2026-12-19"});
</script>

<template>
  <div>
    <DateRangePicker v-model:value="range"/>
  </div>
</template>
```

## DockLayout

**停靠工作区** · [预览方法](../preview.md#组件预览) · `#DockLayout`

DockLayout 管理真实标签区域和选中项，区别于程序坞 Dock；可用 value 持久化布局并通过 renderPanel 或 panel 插槽自定义面板。

### React

```tsx
import { DockLayout } from "@tideglass/react";

export default function Demo() {
  const items=[{id:"files",label:"文件",area:"left" as const},{id:"editor",label:"编辑器",area:"center" as const},{id:"info",label:"属性",area:"right" as const}];
  return (
    <div>
      <DockLayout items={items}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { DockLayout } from "@tideglass/vue";

const items=[{id:"files",label:"文件",area:"left" as const},{id:"editor",label:"编辑器",area:"center" as const},{id:"info",label:"属性",area:"right" as const}];
</script>

<template>
  <div>
    <DockLayout :items="items"/>
  </div>
</template>
```
