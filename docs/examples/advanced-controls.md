# 新增基础控件

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[头像](#avatar) · [头像组](#avatargroup) · [星级评分](#rating) · [数值输入](#numberinput) · [悬浮信息卡](#hovercard)

## Avatar

**头像** · [预览方法](../preview.md#组件预览) · `#Avatar`

头像带有可访问姓名标签，图像加载失败会回到文字占位。

### React

```tsx
import { Avatar } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Avatar name="林溪" size="lg" fallback="林" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Avatar } from "@tideglass/vue";
</script>

<template>
  <div>
    <Avatar name="林溪" size="lg" fallback="林" />
  </div>
</template>
```

## AvatarGroup

**头像组** · [预览方法](../preview.md#组件预览) · `#AvatarGroup`

max 可限制展示数量，超出成员用 +N 表示。

### React

```tsx
import { useState } from "react";
import { AvatarGroup } from "@tideglass/react";

export default function Demo() {
  const people = [
    {
      "name": "林溪",
      "fallback": "林"
    },
    {
      "name": "周舟",
      "fallback": "周"
    },
    {
      "name": "安晴",
      "fallback": "安"
    },
    {
      "name": "陈宇",
      "fallback": "陈"
    },
    {
      "name": "小禾",
      "fallback": "禾"
    },
    {
      "name": "知秋",
      "fallback": "秋"
    }
  ];
  const [max, setMax] = useState(4);
  return (
    <div>
      <AvatarGroup items={people} max={max} aria-label="旅行成员" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { AvatarGroup } from "@tideglass/vue";

const people = [
  {
    "name": "林溪",
    "fallback": "林"
  },
  {
    "name": "周舟",
    "fallback": "周"
  },
  {
    "name": "安晴",
    "fallback": "安"
  },
  {
    "name": "陈宇",
    "fallback": "陈"
  },
  {
    "name": "小禾",
    "fallback": "禾"
  },
  {
    "name": "知秋",
    "fallback": "秋"
  }
];
const max = ref(4);
</script>

<template>
  <div>
    <AvatarGroup :items="people" :max="max" aria-label="旅行成员" />
  </div>
</template>
```

## Rating

**星级评分** · [预览方法](../preview.md#组件预览) · `#Rating`

通过 value 控制评分，支持 roving focus、只读和禁用状态。

### React

```tsx
import { useState } from "react";
import { Rating } from "@tideglass/react";

export default function Demo() {
  const [value, setValue] = useState(3);
  return (
    <div>
      <Rating value={value} onValueChange={setValue} label="体验评分" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Rating } from "@tideglass/vue";

const value = ref(3);
</script>

<template>
  <div>
    <Rating v-model:value="value" label="体验评分" />
  </div>
</template>
```

## NumberInput

**数值输入** · [预览方法](../preview.md#组件预览) · `#NumberInput`

min/max 约束数值，step 设定步长，保留原生输入和表单语义。

### React

```tsx
import { useState } from "react";
import { NumberInput } from "@tideglass/react";

export default function Demo() {
  const [value, setValue] = useState(2.5);
  return (
    <div>
      <NumberInput value={value} onValueChange={setValue} min={0} max={10} step={0.5} label="缩放比例" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { NumberInput } from "@tideglass/vue";

const value = ref(2.5);
</script>

<template>
  <div>
    <NumberInput v-model:value="value" :min="0" :max="10" :step="0.5" label="缩放比例" />
  </div>
</template>
```

## HoverCard

**悬浮信息卡** · [预览方法](../preview.md#组件预览) · `#HoverCard`

支持焦点、触摸、外部点击和延迟关闭，浮层可包含交互内容。

### React

```tsx
import { HoverCard } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <HoverCard trigger="林溪"><strong>林溪 · 旅行摄影</strong></HoverCard>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { HoverCard } from "@tideglass/vue";
</script>

<template>
  <div>
    <HoverCard trigger="林溪"><strong>林溪 · 旅行摄影</strong></HoverCard>
  </div>
</template>
```
