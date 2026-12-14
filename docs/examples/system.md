# 交互体验

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[亮度调节](#brightness) · [回弹透镜](#tidelens)

## Brightness

**亮度调节** · [预览方法](../preview.md#组件预览) · `#Brightness`

上下拖动或用方向键调节亮度。组件只输出数值，由应用决定如何应用亮度。

### React

```tsx
import { useState } from "react";
import { Brightness } from "@tideglass/react/motion";

export default function Demo() {
  const [value, setValue] = useState(65);
  return (
    <div>
      <Brightness value={value} onValueChange={setValue} label="亮度" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Brightness } from "@tideglass/vue/motion";

const value = ref(65);
</script>

<template>
  <div>
    <Brightness v-model:value="value" label="亮度" />
  </div>
</template>
```

## TideLens

**回弹透镜** · [预览方法](../preview.md#组件预览) · `#TideLens`

拖动玻璃透镜，松手回到中心。将图片路径换成自己的同源图片。在父元素设置 --tg-motion 和 --tg-zoom。

### React

```tsx
import { TideLens } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <div style={{ position: "relative", height: 240 }}>
        <img data-tideglass-backdrop="" alt="" src="/photo.jpg"
          style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <TideLens label="拖动透镜">✦</TideLens>
      </div>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { TideLens } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <div style="position:relative;height:240px">
      <img data-tideglass-backdrop alt="" src="/photo.jpg"
        style="width:100%;height:100%;object-fit:cover">
      <TideLens label="拖动透镜">✦</TideLens>
    </div>
  </div>
</template>
```
