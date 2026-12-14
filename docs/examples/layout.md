# 面板与布局

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[底部面板](#sheet) · [复合弹窗](#modal) · [上下文菜单](#contextmenu) · [工具栏](#toolbar) · [滚动区域](#scrollarea) · [侧栏](#sidebar)

## Sheet

**底部面板** · [预览方法](../preview.md#组件预览) · `#Sheet`

snapPoints 设置两个停靠高度。提供显式关闭按钮，支持键盘退出。

### React

```tsx
import { useState } from "react";
import { Sheet } from "@tideglass/react";

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <>
        <button onClick={() => setOpen(true)}>查看章节</button>
        <Sheet title="章节" open={open} onOpenChange={setOpen} snapPoints={[0.48, 0.86]} closeButton>山间的清晨</Sheet>
      </>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Sheet } from "@tideglass/vue";

const open = ref(false);
</script>

<template>
  <div>
    <button @click="open=true">查看章节</button>
    <Sheet title="章节" v-model:open="open" :snap-points="[0.48,0.86]" close-button>山间的清晨</Sheet>
  </div>
</template>
```

## Modal

**复合弹窗** · [预览方法](../preview.md#组件预览) · `#Modal`

标题和操作位于独立区域，正文支持滚动。通过 open 和关闭事件管理弹窗。

### React

```tsx
import { useState } from "react";
import { Modal } from "@tideglass/react";

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <>
        <button onClick={() => setOpen(true)}>查看目录</button>
        <Modal title="旅行手记" open={open} onOpenChange={setOpen}>山间的清晨</Modal>
      </>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Modal } from "@tideglass/vue";

const open = ref(false);
</script>

<template>
  <div>
    <button @click="open=true">查看目录</button>
    <Modal title="旅行手记" v-model:open="open">山间的清晨</Modal>
  </div>
</template>
```

## ContextMenu

**上下文菜单** · [预览方法](../preview.md#组件预览) · `#ContextMenu`

传入上下文相关的操作。禁用项保留在菜单中。

### React

```tsx
import { ContextMenu } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <ContextMenu tabIndex={0} aria-label="照片操作" items={[{label:"收藏",onSelect:()=>console.log("收藏")}]}>山间来信</ContextMenu>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ContextMenu } from "@tideglass/vue";

function save(){ console.log("收藏"); }
</script>

<template>
  <div>
    <ContextMenu tabindex="0" aria-label="照片操作" :items="[{label:'收藏',onSelect:save}]">山间来信</ContextMenu>
  </div>
</template>
```

## Toolbar

**工具栏** · [预览方法](../preview.md#组件预览) · `#Toolbar`

用数组对工具分组，pressed 标记已选中的工具。

### React

```tsx
import { Toolbar } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Toolbar items={[[{label:"收藏",onSelect:()=>console.log("收藏")},{label:"分享",disabled:true}]]} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Toolbar } from "@tideglass/vue";

function save(){ console.log("收藏"); }
</script>

<template>
  <div>
    <Toolbar :items="[[{label:'收藏',onSelect:save},{label:'分享',disabled:true}]]" />
  </div>
</template>
```

## ScrollArea

**滚动区域** · [预览方法](../preview.md#组件预览) · `#ScrollArea`

指定高度后，溢出内容会显示可拖动的玻璃滑块。聚焦列表可用键盘滚动，强制颜色模式下沿用系统滚动条。

### React

```tsx
import { ScrollArea } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <ScrollArea style={{height:200}} tabIndex={0}>{Array.from({length:20},(_,i)=><p key={i}>第 {i+1} 章</p>)}</ScrollArea>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ScrollArea } from "@tideglass/vue";
</script>

<template>
  <div>
    <ScrollArea style="height:200px" tabindex="0"><p v-for="i in 20" :key="i">第 {{ i }} 章</p></ScrollArea>
  </div>
</template>
```

## Sidebar

**侧栏** · [预览方法](../preview.md#组件预览) · `#Sidebar`

SidebarProvider 共享展开状态，SidebarTrigger 控制显隐。小屏可使用覆盖式侧栏。

### React

```tsx
import { SidebarProvider, Sidebar, SidebarInset, SidebarTrigger, SidebarContent } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <SidebarProvider>
        <Sidebar><SidebarContent>照片</SidebarContent></Sidebar>
        <SidebarInset><SidebarTrigger />山间来信</SidebarInset>
      </SidebarProvider>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { SidebarProvider, Sidebar, SidebarInset, SidebarTrigger, SidebarContent } from "@tideglass/vue";
</script>

<template>
  <div>
    <SidebarProvider>
      <Sidebar><SidebarContent>照片</SidebarContent></Sidebar>
      <SidebarInset><SidebarTrigger />山间来信</SidebarInset>
    </SidebarProvider>
  </div>
</template>
```
