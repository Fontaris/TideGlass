# 动效工具

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[通用动效](#motioncue) · [数字滚动](#rollingnumber) · [水滴飞入](#flytotarget) · [异步操作按钮](#actionbutton)

## MotionCue

**通用动效** · [预览方法](../preview.md#组件预览) · `#MotionCue`

用 MotionCue 包裹已有控件，每次改变 trigger 就播放一次。effect 选择动作，intensity 控制幅度，范围 0 到 1.5。保留内层的焦点、输入和变换。

### React

```tsx
import { useState } from "react";
import { MotionCue, PressSurface } from "@tideglass/react/motion";

export default function Demo() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <MotionCue effect="bounce" trigger={count} intensity={1}>
        <PressSurface onClick={()=>setCount(n=>n+1)}>轻触</PressSurface>
      </MotionCue>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { MotionCue, PressSurface } from "@tideglass/vue/motion";

const count = ref(0);
</script>

<template>
  <div>
    <MotionCue effect="bounce" :trigger="count" :intensity="1">
      <PressSurface @click="count++">轻触</PressSurface>
    </MotionCue>
  </div>
</template>
```

## RollingNumber

**数字滚动** · [预览方法](../preview.md#组件预览) · `#RollingNumber`

按数位滚动。duration 指定毫秒数，0 可关闭滚动。decimals 控制小数位，locale 和 grouping 控制数字格式。announce 只播报最终文本，频繁刷新的读数建议保持关闭。

### React

```tsx
import { useState } from "react";
import { RollingNumber, PressSurface } from "@tideglass/react/motion";

export default function Demo() {
  const [count, setCount] = useState(999);
  return (
    <div>
      <RollingNumber value={count} decimals={0} duration={395} announce />
      <PressSurface onClick={()=>setCount(n=>n+1)}>增加</PressSurface>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { RollingNumber, PressSurface } from "@tideglass/vue/motion";

const count = ref(999);
</script>

<template>
  <div>
    <RollingNumber :value="count" :decimals="0" :duration="395" announce />
    <PressSurface @click="count+=1">增加</PressSurface>
  </div>
</template>
```

## FlyToTarget

**水滴飞入** · [预览方法](../preview.md#组件预览) · `#FlyToTarget`

将组件放在触发按钮外，targetId 指向同一页面内的目标，trigger 改变时起飞。duration 和 size 可调整时长与直径。动画会在滚动、重置或目标消失时停止。

### React

```tsx
import { useState } from "react";
import { FlyToTarget, RollingNumber, PressSurface } from "@tideglass/react/motion";

export default function Demo() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <div style={{display:"grid",gap:120}}>
        <span id="trip-count" style={{justifySelf:"end"}}>行程 <RollingNumber value={count} announce /></span>
        <div style={{justifySelf:"start"}}>
          <FlyToTarget targetId="trip-count" trigger={count} size={48} duration={780}>
            <PressSurface onClick={()=>setCount(n=>n+1)}>加入行程</PressSurface>
          </FlyToTarget>
        </div>
      </div>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { FlyToTarget, RollingNumber, PressSurface } from "@tideglass/vue/motion";

const count = ref(0);
</script>

<template>
  <div>
    <div style="display:grid;gap:120px">
      <span id="trip-count" style="justify-self:end">行程 <RollingNumber :value="count" announce /></span>
      <div style="justify-self:start">
        <FlyToTarget target-id="trip-count" :trigger="count" :size="48" :duration="780">
          <PressSurface @click="count++">加入行程</PressSurface>
        </FlyToTarget>
      </div>
    </div>
  </div>
</template>
```

## ActionButton

**异步操作按钮** · [预览方法](../preview.md#组件预览) · `#ActionButton`

action 接收 AbortSignal 并返回 Promise。成功以任务完成为准，失败保留重试入口。默认拦截重复提交，显式传入 cancelable 时允许取消。示例仅模拟耗时。

### React

```tsx
import { ActionButton } from "@tideglass/react/motion";

export default function Demo() {
  function submit(signal:AbortSignal) {
    return new Promise<void>((resolve, reject)=>{
      const timer=setTimeout(resolve, 1600);
      signal.addEventListener('abort',()=>{
        clearTimeout(timer);
        reject(signal.reason);
      }, {once:true});
    });
  }
  return (
    <div>
      <ActionButton label="提交行程" action={submit} successLabel="已提交" cancelable />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ActionButton } from "@tideglass/vue/motion";

function submit(signal:AbortSignal) {
  return new Promise<void>((resolve, reject)=>{
    const timer=setTimeout(resolve, 1600);
    signal.addEventListener('abort',()=>{
      clearTimeout(timer);
      reject(signal.reason);
    }, {once:true});
  });
}
</script>

<template>
  <div>
    <ActionButton label="提交行程" :action="submit" success-label="已提交" cancelable />
  </div>
</template>
```
