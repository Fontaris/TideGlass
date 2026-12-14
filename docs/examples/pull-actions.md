# 水滴操作

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[液态悬浮菜单](#floatingmenu) · [水滴未读角标](#liquidbadge) · [滑动确认](#swipeconfirm)

## FloatingMenu

**液态悬浮菜单** · [预览方法](../preview.md#组件预览) · `#FloatingMenu`

图标跟随玻璃分离和聚拢。方向键在可用操作间移动，关闭时焦点回到触发器。

### React

```tsx
import { FloatingMenu } from "@tideglass/react";

export default function Demo() {
  const items = [{id:"capture",label:"拍摄",icon:"camera"},{id:"draft",label:"手记",icon:"pencil"}] as const;
  return (
    <div>
      <FloatingMenu items={items} onSelect={id => console.log(id)} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { FloatingMenu } from "@tideglass/vue";

const items = [{id:"capture",label:"拍摄",icon:"camera"},{id:"draft",label:"手记",icon:"pencil"}] as const;
</script>

<template>
  <div>
    <FloatingMenu :items="items" @select="id => console.log(id)" />
  </div>
</template>
```

## LiquidBadge

**水滴未读角标** · [预览方法](../preview.md#组件预览) · `#LiquidBadge`

count 由应用提供。达到距离后松手触发 dismiss，键盘可直接确认。

### React

```tsx
import { useState } from "react";
import { LiquidBadge } from "@tideglass/react";

export default function Demo() {
  const [count, setCount] = useState(8);
  return (
    <div>
      <LiquidBadge count={count} onDismiss={()=>setCount(0)}>消息</LiquidBadge>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LiquidBadge } from "@tideglass/vue";

const count = ref(8);
</script>

<template>
  <div>
    <LiquidBadge :count="count" @dismiss="count=0">消息</LiquidBadge>
  </div>
</template>
```

## SwipeConfirm

**滑动确认** · [预览方法](../preview.md#组件预览) · `#SwipeConfirm`

默认滑过轨道的 90% 才确认。回调只代表用户确认，业务是否成功由应用决定。

### React

```tsx
import { SwipeConfirm } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <SwipeConfirm label="滑动归档" onConfirm={()=>console.log("归档")} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { SwipeConfirm } from "@tideglass/vue";
</script>

<template>
  <div>
    <SwipeConfirm label="滑动归档" @confirm="() => console.log(1)" />
  </div>
</template>
```
