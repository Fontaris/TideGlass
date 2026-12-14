# 操作与消息

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[喜欢与收藏](#reactionbutton) · [按住确认](#holdtoconfirm) · [下载按钮](#downloadbutton) · [正在输入](#typingindicator) · [语音电平](#voiceactivity) · [水滴散开](#dropletburst)

## ReactionButton

**喜欢与收藏** · [预览方法](../preview.md#组件预览) · `#ReactionButton`

value 表示当前选中状态。count 可传实际数量。只在用户点按并选中时播放水滴，首次展示已有收藏时保持静止。

### React

```tsx
import { useState } from "react";
import { ReactionButton } from "@tideglass/react/motion";

export default function Demo() {
  const [liked, setLiked] = useState(false);
  return (
    <div>
      <ReactionButton symbol="heart" value={liked} onValueChange={setLiked} count={liked?129:128} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ReactionButton } from "@tideglass/vue/motion";

const liked = ref(false);
</script>

<template>
  <div>
    <ReactionButton symbol="heart" v-model:value="liked" :count="liked ? 129 : 128" />
  </div>
</template>
```

## HoldToConfirm

**按住确认** · [预览方法](../preview.md#组件预览) · `#HoldToConfirm`

duration 以毫秒为单位，默认 900。onConfirm 或 @confirm 只触发一次。辅助激活可分两次完成。演示只计数，不提交数据。

### React

```tsx
import { useState } from "react";
import { HoldToConfirm } from "@tideglass/react/motion";

export default function Demo() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <HoldToConfirm onConfirm={()=>setCount(n=>n+1)} />
      <output>已确认 {count} 次</output>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { HoldToConfirm } from "@tideglass/vue/motion";

const count = ref(0);
</script>

<template>
  <div>
    <HoldToConfirm @confirm="count++" />
    <output>已确认 {{count}} 次</output>
  </div>
</template>
```

## DownloadButton

**下载按钮** · [预览方法](../preview.md#组件预览) · `#DownloadButton`

state 表示下载阶段。value 在 0 到 100 之间，未知时省略。onAction 或 @action 只发出意图，由业务层操作文件和更新进度。

### React

```tsx
import { useState } from "react";
import { DownloadButton } from "@tideglass/react/motion";

export default function Demo() {
  const [action,setAction]=useState("");
  return (
    <div>
      <DownloadButton state="idle" label="沿岸漫步.txt" onAction={setAction} />
      <output>{action}</output>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { DownloadButton } from "@tideglass/vue/motion";

const action=ref("");
</script>

<template>
  <div>
    <DownloadButton state="idle" label="沿岸漫步.txt" @action="action=$event" />
    <output>{{action}}</output>
  </div>
</template>
```

## TypingIndicator

**正在输入** · [预览方法](../preview.md#组件预览) · `#TypingIndicator`

在对方开始输入时挂载，收到消息或对方停止输入时移除。paused 保留当前形状并暂停循环。

### React

```tsx
import { TypingIndicator } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <TypingIndicator label="对方正在输入" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { TypingIndicator } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <TypingIndicator label="对方正在输入" />
  </div>
</template>
```

## VoiceActivity

**语音电平** · [预览方法](../preview.md#组件预览) · `#VoiceActivity`

levels 传入 0 到 1 的数值数组，超过 24 项时按区间保留峰值。由应用提供数据，组件只负责显示。

### React

```tsx
import { VoiceActivity } from "@tideglass/react/motion";

export default function Demo() {
  const levels=[0.08,0.13,0.22,0.33,0.56,0.32,0.11,0.4,0.76,0.96,0.7,0.42,0.22,0.49,0.28,0.12,0.06];
  return (
    <div>
      <VoiceActivity levels={levels} label="录音音量" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { VoiceActivity } from "@tideglass/vue/motion";

const levels=[0.08,0.13,0.22,0.33,0.56,0.32,0.11,0.4,0.76,0.96,0.7,0.42,0.22,0.49,0.28,0.12,0.06];
</script>

<template>
  <div>
    <VoiceActivity :levels="levels" label="录音音量" />
  </div>
</template>
```

## DropletBurst

**水滴散开** · [预览方法](../preview.md#组件预览) · `#DropletBurst`

将按钮或图标放进组件，改变 trigger 可以重新播放。保留子元素的焦点和状态。开启减少动态效果后隐藏粒子。

### React

```tsx
import { useState } from "react";
import { DropletBurst, PressSurface } from "@tideglass/react/motion";

export default function Demo() {
  const [pulse, setPulse] = useState(0);
  return (
    <div>
      <DropletBurst trigger={pulse}>
        <PressSurface onClick={()=>setPulse(n=>n+1)}>轻触</PressSurface>
      </DropletBurst>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { DropletBurst, PressSurface } from "@tideglass/vue/motion";

const pulse = ref(0);
</script>

<template>
  <div>
    <DropletBurst :trigger="pulse">
      <PressSurface @click="pulse++">轻触</PressSurface>
    </DropletBurst>
  </div>
</template>
```
