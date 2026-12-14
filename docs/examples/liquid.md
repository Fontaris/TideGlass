# 液态与形变

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[弹性 Dock 栏](#dock) · [区间滑杆](#rangeslider) · [计时圆盘](#timerdial) · [液滴融合](#liquidmerge) · [悬浮气泡](#popover) · [跨容器形变](#sharedsurface)

## Dock

**弹性 Dock 栏** · [预览方法](../preview.md#组件预览) · `#Dock`

items 包含 value、label 和可选 icon。value 表示当前项目，select 返回选中的标识。方向键移动焦点，按回车确认。

### React

```tsx
import { useState } from "react";
import { Dock } from "@tideglass/react";

export default function Demo() {
  const items=[{"value":"home","label":"首页"},{"value":"compass","label":"探索"},{"value":"heart","label":"收藏"},{"value":"chat","label":"消息"},{"value":"profile","label":"我的"}];
  const [selected, setSelected] = useState("compass");
  return (
    <div>
      <Dock items={items} value={selected} onSelect={setSelected}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Dock } from "@tideglass/vue";

const items=[{"value":"home","label":"首页"},{"value":"compass","label":"探索"},{"value":"heart","label":"收藏"},{"value":"chat","label":"消息"},{"value":"profile","label":"我的"}];
const selected = ref("compass");
</script>

<template>
  <div>
    <Dock :items="items" :value="selected" @select="selected=$event"/>
  </div>
</template>
```

## RangeSlider

**区间滑杆** · [预览方法](../preview.md#组件预览) · `#RangeSlider`

value 是一对有序数值。支持 min、max、step 和 disabled。两个滑块分别具有动态边界，重合后仍能向两侧拖开。

### React

```tsx
import { useState } from "react";
import { RangeSlider } from "@tideglass/react";

export default function Demo() {
  const [pair,setPair]=useState<[number,number]>([18,74]);
  return (
    <div>
      <RangeSlider value={pair} onValueChange={setPair} step={2} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { RangeSlider } from "@tideglass/vue";

const pair=ref<[number,number]>([18,74]);
</script>

<template>
  <div>
    <RangeSlider v-model:value="pair" :step="2"/>
  </div>
</template>
```

## TimerDial

**计时圆盘** · [预览方法](../preview.md#组件预览) · `#TimerDial`

duration 和 max 均按秒传入。调整时长或上限会重置计时。结束时触发一次 finish。演示中的圆盘一圈为 5 分钟。

### React

```tsx
import { TimerDial } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <TimerDial duration={90} max={300} onFinish={()=>console.log("计时结束")}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { TimerDial } from "@tideglass/vue";

function done(){ console.log("计时结束") }
</script>

<template>
  <div>
    <TimerDial :duration="90" :max="300" @finish="done"/>
  </div>
</template>
```

## LiquidMerge

**液滴融合** · [预览方法](../preview.md#组件预览) · `#LiquidMerge`

value 为 0 时分离、100 时完全融合。请将 /photo.jpg 替换成可读取的同源背景，使用 data-tideglass-backdrop 标记。无法取样时回退到透明模糊。

### React

```tsx
import { useState } from "react";
import { LiquidMerge } from "@tideglass/react/motion";

export default function Demo() {
  const [amount, setAmount] = useState(58);
  return (
    <div>
      <div style={{position:"relative",width:"min(420px,100%)"}}>
        <img src="/photo.jpg" alt="" data-tideglass-backdrop="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>
        <LiquidMerge value={amount} onValueChange={setAmount}/>
      </div>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LiquidMerge } from "@tideglass/vue/motion";

const amount = ref(58);
</script>

<template>
  <div>
    <div style="position:relative;width:min(420px,100%)">
      <img src="/photo.jpg" alt="" data-tideglass-backdrop style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"/>
      <LiquidMerge v-model:value="amount"/>
    </div>
  </div>
</template>
```

## Popover

**悬浮气泡** · [预览方法](../preview.md#组件预览) · `#Popover`

气泡跟随触发器，在空间不足时换向。label 是按钮名，title 是浮层标题，子内容可放任意控件。

### React

```tsx
import { Popover } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Popover label="提醒偏好" title="通知">仅接收重要提醒</Popover>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Popover } from "@tideglass/vue";
</script>

<template>
  <div>
    <Popover label="提醒偏好" title="通知">仅接收重要提醒</Popover>
  </div>
</template>
```

## SharedSurface

**跨容器形变** · [预览方法](../preview.md#组件预览) · `#SharedSurface`

通过 label、title、artwork 定义触发卡片和详情。展开前测量两个容器的位置，减少动态效果时直接切换。

### React

```tsx
import { useState } from "react";
import { SharedSurface } from "@tideglass/react";

export default function Demo() {
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <SharedSurface label="潮汐来信" artwork="/photo.jpg">
        <button onClick={()=>setSaved(!saved)}>{saved?"移出收藏":"收藏"}</button>
      </SharedSurface>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { SharedSurface } from "@tideglass/vue";

const saved = ref(false);
</script>

<template>
  <div>
    <SharedSurface label="潮汐来信" artwork="/photo.jpg">
      <button @click="saved=!saved">{{saved?"移出收藏":"收藏"}}</button>
    </SharedSurface>
  </div>
</template>
```
