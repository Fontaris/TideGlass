# 移动与媒体

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[灵动岛](#dynamicisland) · [音乐播放器](#musicplayer) · [媒体时间轴](#mediascrubber) · [滑动删除](#swipeactions) · [底部操作抽屉](#actionsheet) · [图片查看器](#imageviewer)

## DynamicIsland

**灵动岛** · [预览方法](../preview.md#组件预览) · `#DynamicIsland`

label 和 status 组成紧凑摘要。展开区域接收自定义内容，按 Esc 收起。计时逻辑由应用提供。

### React

```tsx
import { DynamicIsland } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <DynamicIsland label="专注" status="1:30"><p>本轮专注还剩 90 秒</p></DynamicIsland>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { DynamicIsland } from "@tideglass/vue";
</script>

<template>
  <div>
    <DynamicIsland label="专注" status="1:30"><p>本轮专注还剩 90 秒</p></DynamicIsland>
  </div>
</template>
```

## MusicPlayer

**音乐播放器** · [预览方法](../preview.md#组件预览) · `#MusicPlayer`

tracks 传入曲名、音频地址与可选封面，示例中的 /song.mp3 需要换成自己的音源。播放状态跟随 HTML 音频事件。

### React

```tsx
import { MusicPlayer } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <MusicPlayer tracks={[{title:"潮汐来信",src:"/song.mp3",artist:"TideGlass"}]} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { MusicPlayer } from "@tideglass/vue";
</script>

<template>
  <div>
    <MusicPlayer :tracks="[{title:'潮汐来信',src:'/song.mp3',artist:'TideGlass'}]" />
  </div>
</template>
```

## MediaScrubber

**媒体时间轴** · [预览方法](../preview.md#组件预览) · `#MediaScrubber`

value、buffered 和 duration 以秒计。拖动期间只预览，松开后触发 seek，取消则还原。

### React

```tsx
import { useState } from "react";
import { MediaScrubber } from "@tideglass/react";

export default function Demo() {
  const [position, setPosition] = useState(42);
  return (
    <div>
      <MediaScrubber duration={180} value={position} buffered={110} onSeek={setPosition}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { MediaScrubber } from "@tideglass/vue";

const position = ref(42);
</script>

<template>
  <div>
    <MediaScrubber :duration="180" :value="position" :buffered="110" @seek="position=$event"/>
  </div>
</template>
```

## SwipeActions

**滑动删除** · [预览方法](../preview.md#组件预览) · `#SwipeActions`

左滑显示操作，右滑或 Esc 收起。只有点击删除按钮才通知应用，列表和撤销记录由应用维护。

### React

```tsx
import { useState } from "react";
import { SwipeActions } from "@tideglass/react";

export default function Demo() {
  const [visible, setVisible] = useState(true);
  return (
    <div>
      {visible ? <SwipeActions onDelete={()=>setVisible(false)}>山间来信</SwipeActions> : <button onClick={()=>setVisible(true)}>撤销</button>}
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { SwipeActions } from "@tideglass/vue";

const visible = ref(true);
</script>

<template>
  <div>
    <SwipeActions v-if="visible" @delete="visible=false">山间来信</SwipeActions><button v-else @click="visible=true">撤销</button>
  </div>
</template>
```

## ActionSheet

**底部操作抽屉** · [预览方法](../preview.md#组件预览) · `#ActionSheet`

基于 Sheet 的操作抽屉，支持禁用项、危险操作、独立取消入口和下滑退出。选择结果交给应用处理。

### React

```tsx
import { useState } from "react";
import { ActionSheet } from "@tideglass/react";

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={()=>setOpen(true)}>处理草稿</button>
      <ActionSheet open={open} onOpenChange={setOpen} title="草稿" actions={[{label:"保存草稿",onSelect:()=>console.log("保存")}]} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ActionSheet } from "@tideglass/vue";

function save(){console.log("保存")}
const open = ref(false);
</script>

<template>
  <div>
    <button @click="open=true">处理草稿</button>
    <ActionSheet v-model:open="open" title="草稿" :actions="[{label:'保存草稿',onSelect:save}]" />
  </div>
</template>
```

## ImageViewer

**图片查看器** · [预览方法](../preview.md#组件预览) · `#ImageViewer`

传入含 src 和 alt 的图片列表，替换 /photo.jpg。index 从 0 开始，支持方向键切图和 Esc 退出。

### React

```tsx
import { useState } from "react";
import { ImageViewer } from "@tideglass/react";

export default function Demo() {
  const [index,setIndex]=useState(0);
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={()=>setOpen(true)}>查看图片</button>
      <ImageViewer open={open} onOpenChange={setOpen} index={index} onIndexChange={setIndex} images={[{src:"/photo.jpg",alt:"山湖"}]}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ImageViewer } from "@tideglass/vue";

const index=ref(0);
const open = ref(false);
</script>

<template>
  <div>
    <button @click="open=true">查看图片</button>
    <ImageViewer v-model:open="open" v-model:index="index" :images="[{src:'/photo.jpg',alt:'山湖'}]"/>
  </div>
</template>
```
