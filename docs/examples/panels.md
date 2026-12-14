# 窗口与系统

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[通知中心](#notificationcenter) · [分享面板](#sharepanel) · [悬浮小窗](#floatingwindow) · [收缩标题栏](#collapsingheader) · [玻璃锁屏](#lockscreen) · [命令面板](#commandpalette)

## NotificationCenter

**通知中心** · [预览方法](../preview.md#组件预览) · `#NotificationCenter`

通知列表由应用维护。支持 Delete 删除，方向滑动与纵向滚动互不干扰。

### React

```tsx
import { useState } from "react";
import { NotificationCenter } from "@tideglass/react";

export default function Demo() {
  const [items,setItems]=useState([{id:"1",title:"日出提醒"},{id:"2",title:"照片已整理"}]);
  return (
    <div>
      <NotificationCenter items={items} onDismiss={id=>setItems(v=>v.filter(i=>i.id!==id))} onClear={()=>setItems([])}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { NotificationCenter } from "@tideglass/vue";

const items=ref([{id:"1",title:"日出提醒"},{id:"2",title:"照片已整理"}]);
</script>

<template>
  <div>
    <NotificationCenter :items="items" @dismiss="id=>items=items.filter(i=>i.id!==id)" @clear="items=[]" />
  </div>
</template>
```

## SharePanel

**分享面板** · [预览方法](../preview.md#组件预览) · `#SharePanel`

面板只回传选项 ID，示例不会发送信息、图片或邮件。

### React

```tsx
import { SharePanel } from "@tideglass/react";

export default function Demo() {
  const items=[{id:"copy",label:"复制链接"},{id:"save",label:"保存照片"}];
  return (
    <div>
      <SharePanel title="山湖一日" actions={items} onSelect={id=>console.log(id)}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { SharePanel } from "@tideglass/vue";

const items=[{id:"copy",label:"复制链接"},{id:"save",label:"保存照片"}];
</script>

<template>
  <div>
    <SharePanel title="山湖一日" :actions="items" @select="id=>console.log(id)" />
  </div>
</template>
```

## FloatingWindow

**悬浮小窗** · [预览方法](../preview.md#组件预览) · `#FloatingWindow`

移动范围限制在容器内。聚焦标题时可用方向键微调，Home 和 End 停靠两侧。

### React

```tsx
import { FloatingWindow } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <FloatingWindow title="播放中"><p>湖面上的风</p></FloatingWindow>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { FloatingWindow } from "@tideglass/vue";
</script>

<template>
  <div>
    <FloatingWindow title="播放中"><p>湖面上的风</p></FloatingWindow>
  </div>
</template>
```

## CollapsingHeader

**收缩标题栏** · [预览方法](../preview.md#组件预览) · `#CollapsingHeader`

内容使用原生滚动，顶部玻璃和字号随滚动距离变化。

### React

```tsx
import { CollapsingHeader } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <CollapsingHeader title="旅行手记">{Array.from({length:18},(_,i)=><p key={i}>第 {i+1} 天</p>)}</CollapsingHeader>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { CollapsingHeader } from "@tideglass/vue";
</script>

<template>
  <div>
    <CollapsingHeader title="旅行手记"><p v-for="i in 18" :key="i">第 {{i}} 天</p></CollapsingHeader>
  </div>
</template>
```

## LockScreen

**玻璃锁屏** · [预览方法](../preview.md#组件预览) · `#LockScreen`

时间、日期、媒体与通知由外部传入。action 仅报告用户意图，不调用设备权限。

### React

```tsx
import { LockScreen } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <LockScreen time="16:00" date="6 月 16 日 · 周二" track="湖面的风" onAction={name=>console.log(name)}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { LockScreen } from "@tideglass/vue";
</script>

<template>
  <div>
    <LockScreen time="16:00" date="6 月 16 日 · 周二" track="湖面的风" @action="name=>console.log(name)" />
  </div>
</template>
```

## CommandPalette

**命令面板** · [预览方法](../preview.md#组件预览) · `#CommandPalette`

shortcut 显式开启后才注册快捷键。最近选择只在当前组件内保留。

### React

```tsx
import { CommandPalette } from "@tideglass/react";

export default function Demo() {
  const items=[{id:"note",label:"新建手记",keywords:["note"]},{id:"share",label:"分享"}];
  return (
    <div>
      <CommandPalette items={items} shortcut onSelect={id=>console.log(id)}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { CommandPalette } from "@tideglass/vue";

const items=[{id:"note",label:"新建手记",keywords:["note"]},{id:"share",label:"分享"}];
</script>

<template>
  <div>
    <CommandPalette :items="items" shortcut @select="id=>console.log(id)" />
  </div>
</template>
```
