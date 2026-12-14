# 玻璃交互

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[玻璃文字](#glasstext) · [底部导航](#tabbar) · [下拉菜单](#menu) · [玻璃容器](#glass)

## GlassText

**玻璃文字** · [预览方法](../preview.md#组件预览) · `#GlassText`

默认按当前字体绘制单行文字。face="clock" 使用等宽时钟数字。用 data-tideglass-backdrop 标记图片、视频或画布。将 /photo.jpg 换成你的图像。预览还组合了 MusicPlayer 和两个 Button。

### React

```tsx
import { GlassText } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <div style={{position:"relative",display:"grid",placeItems:"center",height:260}}>
        <img src="/photo.jpg" data-tideglass-backdrop="" alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}} />
        <GlassText text="16:00" face="clock" />
      </div>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { GlassText } from "@tideglass/vue";
</script>

<template>
  <div>
    <div style="position:relative;display:grid;place-items:center;height:260px">
      <img src="/photo.jpg" data-tideglass-backdrop="" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" />
      <GlassText text="16:00" face="clock" />
    </div>
  </div>
</template>
```

## TabBar

**底部导航** · [预览方法](../preview.md#组件预览) · `#TabBar`

按住并拖动选中项，玻璃透镜会折射下方的图标与标签。松开切换，也可用方向键选择。

### React

```tsx
import { useState } from "react";
import { TabBar } from "@tideglass/react";

export default function Demo() {
  const items = [["home","首页","⌂"],["compass","探索","◎"],["heart","收藏","♡"],["chat","消息","◌"],["profile","我的","♙"]].map(([value,label,icon]) => ({value,label,icon}));
  const [tab, setTab] = useState("home");
  return (
    <div>
      <TabBar items={items} value={tab} onValueChange={setTab} aria-label="底部导航" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { TabBar } from "@tideglass/vue";

const items = [["home","首页","⌂"],["compass","探索","◎"],["heart","收藏","♡"],["chat","消息","◌"],["profile","我的","♙"]].map(([value,label,icon]) => ({value,label,icon}));
const tab = ref("home");
</script>

<template>
  <div>
    <TabBar :items="items" v-model:value="tab" aria-label="底部导航" />
  </div>
</template>
```

## Menu

**下拉菜单** · [预览方法](../preview.md#组件预览) · `#Menu`

按下省略号展开玻璃菜单。支持图标、分组、禁用项和键盘操作。

### React

```tsx
import { Menu } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Menu aria-label="更多操作" items={[{ label: "查看详情", onSelect: () => console.log("查看详情") }, "separator", { label: "发送消息", disabled: true }]} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Menu } from "@tideglass/vue";

function show() { console.log("查看详情"); }
</script>

<template>
  <div>
    <Menu aria-label="更多操作" :items="[{ label: '查看详情', onSelect: show }, 'separator', { label: '发送消息', disabled: true }]" />
  </div>
</template>
```

## Glass

**玻璃容器** · [预览方法](../preview.md#组件预览) · `#Glass`

可复用的透明表面。使用同源图片并加上 data-tideglass-backdrop，便于玻璃准确采样。

### React

```tsx
import { Glass } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Glass variant="clear" interactive style={{ borderRadius: 32, padding: 48 }}>TideGlass</Glass>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Glass } from "@tideglass/vue";
</script>

<template>
  <div>
    <Glass variant="clear" interactive style="border-radius:32px;padding:48px">TideGlass</Glass>
  </div>
</template>
```
