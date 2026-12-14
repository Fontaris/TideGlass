# 图像与定位

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[水滴放大镜](#magnifier) · [玻璃取色器](#colorpicker) · [图片对比](#imagecompare) · [液态滚动指示器](#scrollindicator) · [快速索引](#indexbar)

## Magnifier

**水滴放大镜** · [预览方法](../preview.md#组件预览) · `#Magnifier`

传入 src 与 alt 或 text。zoom 控制放大倍数，diameter 控制透镜大小。

### React

```tsx
import { Magnifier } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Magnifier src="/photo.jpg" alt="雪山" zoom={2.4} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Magnifier } from "@tideglass/vue";
</script>

<template>
  <div>
    <Magnifier src="/photo.jpg" alt="雪山" :zoom="2.4" />
  </div>
</template>
```

## ColorPicker

**玻璃取色器** · [预览方法](../preview.md#组件预览) · `#ColorPicker`

取样来自图片原始像素。请使用同源或已允许跨域的图片，读取失败时触发 error。

### React

```tsx
import { ColorPicker } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <ColorPicker src="/photo.jpg" alt="雪山" onPick={hex => console.log(hex)} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ColorPicker } from "@tideglass/vue";
</script>

<template>
  <div>
    <ColorPicker src="/photo.jpg" alt="雪山" @pick="hex => console.log(hex)" />
  </div>
</template>
```

## ImageCompare

**图片对比** · [预览方法](../preview.md#组件预览) · `#ImageCompare`

before 和 after 可分别传入图片地址。示例在左侧预览同一画面的黑白效果。

### React

```tsx
import { useState } from "react";
import { ImageCompare } from "@tideglass/react";

export default function Demo() {
  const [amount, setAmount] = useState(47);
  return (
    <div>
      <ImageCompare before="/before.jpg" after="/after.jpg" value={amount} onValueChange={setAmount} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ImageCompare } from "@tideglass/vue";

const amount = ref(47);
</script>

<template>
  <div>
    <ImageCompare before="/before.jpg" after="/after.jpg" v-model:value="amount" />
  </div>
</template>
```

## ScrollIndicator

**液态滚动指示器** · [预览方法](../preview.md#组件预览) · `#ScrollIndicator`

保留原生触摸与键盘滚动。alwaysVisible 可保持滑块常驻。强制颜色模式下还原系统滚动条。

### React

```tsx
import { ScrollIndicator } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <ScrollIndicator label="旅行清单" height={240}>{Array.from({length:32},(_,i)=><p key={i}>第 {i+1} 站</p>)}</ScrollIndicator>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ScrollIndicator } from "@tideglass/vue";
</script>

<template>
  <div>
    <ScrollIndicator label="旅行清单" :height="240"><p v-for="i in 32" :key="i">第 {{i}} 站</p></ScrollIndicator>
  </div>
</template>
```

## IndexBar

**快速索引** · [预览方法](../preview.md#组件预览) · `#IndexBar`

items 支持任意短标签。选中时触发 valueChange，可同步列表分组。

### React

```tsx
import { useState } from "react";
import { IndexBar } from "@tideglass/react";

export default function Demo() {
  const items=["A","B","C","D","F","H","J","K","L","S","X","Y"];
  const [letter, setLetter] = useState("H");
  return (
    <div>
      <IndexBar items={items} value={letter} onValueChange={setLetter}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { IndexBar } from "@tideglass/vue";

const items=["A","B","C","D","F","H","J","K","L","S","X","Y"];
const letter = ref("H");
</script>

<template>
  <div>
    <IndexBar :items="items" v-model:value="letter" />
  </div>
</template>
```
