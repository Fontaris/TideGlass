# 导航与手势

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[标签面板](#tabs) · [文字提示](#tooltip) · [长按操作菜单](#longpressmenu) · [弹性按压](#presssurface) · [边界拉伸](#edgestretch)

## Tabs

**标签面板** · [预览方法](../preview.md#组件预览) · `#Tabs`

items 包含 value、label 和可选 disabled。默认首次激活时挂载并保留面板。将 activation 设为 manual 可用方向键移动焦点、回车确认。

### React

```tsx
import { useState } from "react";
import { Tabs } from "@tideglass/react";

export default function Demo() {
  const items=[{"label":"概览","value":"summary"},{"label":"手记","value":"notes"},{"label":"轨迹","value":"trail"}];
  const [tab, setTab] = useState("summary");
  return (
    <div>
      <Tabs items={items} value={tab} onValueChange={setTab}>
        {value => value==="notes" ? <textarea aria-label="手记"/> : <p>{value==="trail"?"海岸步道":"山湖一日"}</p>}
      </Tabs>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Tabs } from "@tideglass/vue";

const items=[{"label":"概览","value":"summary"},{"label":"手记","value":"notes"},{"label":"轨迹","value":"trail"}];
const tab = ref("summary");
</script>

<template>
  <div>
    <Tabs :items="items" v-model:value="tab" v-slot="{value}">
      <textarea v-if="value==='notes'" aria-label="手记"/>
      <p v-else>{{value==='trail'?"海岸步道":"山湖一日"}}</p>
    </Tabs>
  </div>
</template>
```

## Tooltip

**文字提示** · [预览方法](../preview.md#组件预览) · `#Tooltip`

用 Tooltip 包住一个控件。text 作为描述关联到原控件，delay 单位为毫秒，键盘聚焦时立即显示。可交互内容请使用 Popover。

### React

```tsx
import { Tooltip, Button } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Tooltip text="将此行程保存到收藏夹"><Button>收藏行程</Button></Tooltip>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Tooltip, Button } from "@tideglass/vue";
</script>

<template>
  <div>
    <Tooltip text="将此行程保存到收藏夹"><Button>收藏行程</Button></Tooltip>
  </div>
</template>
```

## LongPressMenu

**长按操作菜单** · [预览方法](../preview.md#组件预览) · `#LongPressMenu`

items 与 Menu 共用。默认长按 440 毫秒，移动过早则取消。支持分隔线、禁用项、键盘选择、Esc 和焦点返回。

### React

```tsx
import { useState } from "react";
import { LongPressMenu } from "@tideglass/react";

export default function Demo() {
  const [saved,setSaved]=useState(false);
  const items = [{label:saved?"移出收藏":"收藏",onSelect:()=>setSaved(!saved)}];
  return (
    <div>
      <LongPressMenu label="行程操作" items={items}>{saved?"已收藏":"山湖一日"}</LongPressMenu>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LongPressMenu } from "@tideglass/vue";

const saved=ref(false);
const items = [{label:"切换收藏",onSelect:()=>{saved.value=!saved.value}}];
</script>

<template>
  <div>
    <LongPressMenu label="行程操作" :items="items">{{saved?"已收藏":"山湖一日"}}</LongPressMenu>
  </div>
</template>
```

## PressSurface

**弹性按压** · [预览方法](../preview.md#组件预览) · `#PressSurface`

用原生按钮承载自定义内容，支持 disabled、click 和键盘。按压力度沿用 --tg-motion，勿嵌套其他可点击控件。

### React

```tsx
import { useState } from "react";
import { PressSurface } from "@tideglass/react/motion";

export default function Demo() {
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <PressSurface aria-pressed={saved} onClick={()=>setSaved(!saved)}>{saved?"已收藏":"收藏行程"}</PressSurface>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { PressSurface } from "@tideglass/vue/motion";

const saved = ref(false);
</script>

<template>
  <div>
    <PressSurface :aria-pressed="saved" @click="saved=!saved">{{saved?"已收藏":"收藏行程"}}</PressSurface>
  </div>
</template>
```

## EdgeStretch

**边界拉伸** · [预览方法](../preview.md#组件预览) · `#EdgeStretch`

仅在垂直滚动边界施加阻力。maxDistance 设置位移上限，--tg-list-height 控制视口高度。支持触摸、鼠标、滚轮和减少动态效果。

### React

```tsx
import { EdgeStretch } from "@tideglass/react/motion";

export default function Demo() {
  const stops=["白沙湾","望潮台","青屿灯塔","观星坡","杉林小径","西岸码头","石桥","山湖营地"];
  return (
    <div>
      <EdgeStretch label="停靠点">{stops.map(name=><p key={name}>{name}</p>)}</EdgeStretch>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { EdgeStretch } from "@tideglass/vue/motion";

const stops=["白沙湾","望潮台","青屿灯塔","观星坡","杉林小径","西岸码头","石桥","山湖营地"];
</script>

<template>
  <div>
    <EdgeStretch label="停靠点"><p v-for="name in stops" :key="name">{{name}}</p></EdgeStretch>
  </div>
</template>
```
