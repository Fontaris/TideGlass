# 手势与转场

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[按住说话](#voicerecorder) · [消息气泡](#messagebubble) · [磁吸拖放](#magneticdrop) · [液态步骤条](#liquidsteps) · [收藏反馈](#collectbutton) · [播放图标形变](#morphbutton) · [水波转场](#rippletransition) · [水滴消散](#dissolve)

## VoiceRecorder

**按住说话** · [预览方法](../preview.md#组件预览) · `#VoiceRecorder`

控件只反馈录音手势与计时。由应用在 start、finish 和 cancel 中连接录音能力。当前音量波形是示意。

### React

```tsx
import { VoiceRecorder } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <VoiceRecorder onFinish={ms=>console.log(ms)} onCancel={reason=>console.log(reason)} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { VoiceRecorder } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <VoiceRecorder @finish="ms=>console.log(ms)" @cancel="reason=>console.log(reason)" />
  </div>
</template>
```

## MessageBubble

**消息气泡** · [预览方法](../preview.md#组件预览) · `#MessageBubble`

status 表示发送状态，修改 replayKey 可对同一段文字重新播放入场。

### React

```tsx
import { MessageBubble } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <MessageBubble text="山顶见。" status="read" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { MessageBubble } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <MessageBubble text="山顶见。" status="read" />
  </div>
</template>
```

## MagneticDrop

**磁吸拖放** · [预览方法](../preview.md#组件预览) · `#MagneticDrop`

接近目标时会吸附，只有在目标范围内松手才通知应用。键盘用户可按回车。

### React

```tsx
import { MagneticDrop } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <MagneticDrop label="照片" targetLabel="收藏夹" onDrop={()=>console.log("已收藏")} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { MagneticDrop } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <MagneticDrop label="照片" target-label="收藏夹" @drop="() => console.log(1)" />
  </div>
</template>
```

## LiquidSteps

**液态步骤条** · [预览方法](../preview.md#组件预览) · `#LiquidSteps`

value 从 0 开始，等于步骤数时全部完成。

### React

```tsx
import { useState } from "react";
import { LiquidSteps } from "@tideglass/react/motion";

export default function Demo() {
  const items=["选择","确认","同步","完成"];
  const [step, setStep] = useState(1);
  return (
    <div>
      <LiquidSteps items={items} value={step} onValueChange={setStep}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LiquidSteps } from "@tideglass/vue/motion";

const items=["选择","确认","同步","完成"];
const step = ref(1);
</script>

<template>
  <div>
    <LiquidSteps :items="items" v-model:value="step" />
  </div>
</template>
```

## CollectButton

**收藏反馈** · [预览方法](../preview.md#组件预览) · `#CollectButton`

checked 与 checkedChange 可由应用控制，也可以使用 defaultChecked。

### React

```tsx
import { useState } from "react";
import { CollectButton } from "@tideglass/react/motion";

export default function Demo() {
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <CollectButton checked={saved} onCheckedChange={setSaved}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { CollectButton } from "@tideglass/vue/motion";

const saved = ref(false);
</script>

<template>
  <div>
    <CollectButton v-model:checked="saved"/>
  </div>
</template>
```

## MorphButton

**播放图标形变** · [预览方法](../preview.md#组件预览) · `#MorphButton`

图标由两块连续变形的几何形状组成。value 表示当前按钮动作。

### React

```tsx
import { useState } from "react";
import { MorphButton } from "@tideglass/react/motion";

export default function Demo() {
  const [symbol,setSymbol]=useState<"play"|"pause"|"stop">("play");
  return (
    <div>
      <MorphButton value={symbol} onValueChange={setSymbol}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { MorphButton } from "@tideglass/vue/motion";

const symbol=ref<"play"|"pause"|"stop">("play");
</script>

<template>
  <div>
    <MorphButton v-model:value="symbol"/>
  </div>
</template>
```

## RippleTransition

**水波转场** · [预览方法](../preview.md#组件预览) · `#RippleTransition`

把 x、y 设为卡片内归一化坐标。内容与 trigger 同时改变时执行一次转场。

### React

```tsx
import { useState } from "react";
import { RippleTransition } from "@tideglass/react/motion";

export default function Demo() {
  const [page, setPage] = useState(0);
  return (
    <div>
      <RippleTransition trigger={page}><button onClick={()=>setPage(page+1)}>第 {page+1} 页</button></RippleTransition>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { RippleTransition } from "@tideglass/vue/motion";

const page = ref(0);
</script>

<template>
  <div>
    <RippleTransition :trigger="page"><button @click="page++">第 {{page+1}} 页</button></RippleTransition>
  </div>
</template>
```

## Dissolve

**水滴消散** · [预览方法](../preview.md#组件预览) · `#Dissolve`

hidden 隐藏内容并暂停交互，保留内部状态和原有布局。

### React

```tsx
import { useState } from "react";
import { Dissolve } from "@tideglass/react/motion";

export default function Demo() {
  const [off, setOff] = useState(false);
  return (
    <div>
      <><Dissolve hidden={off}>旅行手记</Dissolve><button onClick={()=>setOff(!off)}>切换</button></>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Dissolve } from "@tideglass/vue/motion";

const off = ref(false);
</script>

<template>
  <div>
    <Dissolve :hidden="off">旅行手记</Dissolve><button @click="off=!off">切换</button>
  </div>
</template>
```
