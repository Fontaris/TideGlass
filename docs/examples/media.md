# 系统与媒体

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[媒体控制](#nowplaying) · [音量与静音](#volume) · [电量指示](#battery) · [连接状态](#connectivity)

## NowPlaying

**媒体控制** · [预览方法](../preview.md#组件预览) · `#NowPlaying`

由宿主提供曲目与播放状态。缓冲期间禁用操作。可传入 artwork 设置封面。

### React

```tsx
import { useState } from "react";
import { NowPlaying } from "@tideglass/react";

export default function Demo() {
  const [playing, setPlaying] = useState(false);
  return (
    <div>
      <NowPlaying title="云层之上" artist="Luna" playing={playing} onToggle={() => setPlaying(!playing)} disablePrevious disableNext />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { NowPlaying } from "@tideglass/vue";

const playing = ref(false);
</script>

<template>
  <div>
    <NowPlaying title="云层之上" artist="Luna" :playing="playing" @toggle="playing = !playing" disable-previous disable-next />
  </div>
</template>
```

## Volume

**音量与静音** · [预览方法](../preview.md#组件预览) · `#Volume`

数值范围为 0 到 100，只改变应用内状态。再次点击扬声器可恢复最近一次非零音量。

### React

```tsx
import { useState } from "react";
import { Volume } from "@tideglass/react/motion";

export default function Demo() {
  const [volume, setVolume] = useState(62);
  return (
    <div>
      <Volume value={volume} onValueChange={setVolume} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Volume } from "@tideglass/vue/motion";

const volume = ref(62);
</script>

<template>
  <div>
    <Volume v-model:value="volume" />
  </div>
</template>
```

## Battery

**电量指示** · [预览方法](../preview.md#组件预览) · `#Battery`

应用传入百分比和充电状态，省略 value 时显示电量未知。

### React

```tsx
import { Battery } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Battery value={76} charging />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Battery } from "@tideglass/vue";
</script>

<template>
  <div>
    <Battery :value="76" charging />
  </div>
</template>
```

## Connectivity

**连接状态** · [预览方法](../preview.md#组件预览) · `#Connectivity`

由应用传入连接状态。retryable 打开重试入口，组件不访问设备网络设置。

### React

```tsx
import { useState } from "react";
import { Connectivity } from "@tideglass/react";

export default function Demo() {
  const [online, setOnline] = useState(false);
  return (
    <div>
      <Connectivity state={online ? "online" : "offline"} retryable onRetry={() => setOnline(true)} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Connectivity } from "@tideglass/vue";

const online = ref(false);
</script>

<template>
  <div>
    <Connectivity :state="online ? 'online' : 'offline'" retryable @retry="online = true" />
  </div>
</template>
```
