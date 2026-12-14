# 控制与手势

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[控制中心](#controlpanel) · [日期滚轮](#datepicker) · [时间滚轮](#timepicker) · [长按展开](#longpress) · [下拉刷新](#pulltorefresh) · [动态通知](#toast)

## ControlPanel

**控制中心** · [预览方法](../preview.md#组件预览) · `#ControlPanel`

两版布局共用全局材质和控制数据。音乐、设备和系统操作只在预览中模拟。可用 onAction 接入应用自己的快捷操作。

### React

```tsx
import { useState } from "react";
import { ControlPanel } from "@tideglass/react";

export default function Demo() {
  const [settings, setSettings] = useState({"brightness":68,"volume":46,"wifi":true,"focus":false});
  return (
    <div>
      <ControlPanel layout="ios26" value={settings} onValueChange={setSettings} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ControlPanel } from "@tideglass/vue";

const settings = ref({"brightness":68,"volume":46,"wifi":true,"focus":false});
</script>

<template>
  <div>
    <ControlPanel layout="ios26" v-model:value="settings" />
  </div>
</template>
```

## DatePicker

**日期滚轮** · [预览方法](../preview.md#组件预览) · `#DatePicker`

使用 YYYY-MM-DD。通过 min、max 限制可选日期，切换月份或年份时自动调整至有效日期。

### React

```tsx
import { useState } from "react";
import { DatePicker } from "@tideglass/react";

export default function Demo() {
  const [date, setDate] = useState("2028-02-29");
  return (
    <div>
      <DatePicker value={date} min="2020-01-01" max="2040-12-31" onValueChange={setDate} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { DatePicker } from "@tideglass/vue";

const date = ref("2028-02-29");
</script>

<template>
  <div>
    <DatePicker v-model:value="date" min="2020-01-01" max="2040-12-31" />
  </div>
</template>
```

## TimePicker

**时间滚轮** · [预览方法](../preview.md#组件预览) · `#TimePicker`

使用 24 小时制 HH:mm。minuteStep 应为能整除 60 的正整数，未对齐的分钟向下取整。

### React

```tsx
import { useState } from "react";
import { TimePicker } from "@tideglass/react";

export default function Demo() {
  const [time, setTime] = useState("08:30");
  return (
    <div>
      <TimePicker value={time} minuteStep={5} onValueChange={setTime} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { TimePicker } from "@tideglass/vue";

const time = ref("08:30");
</script>

<template>
  <div>
    <TimePicker v-model:value="time" :minute-step="5" />
  </div>
</template>
```

## LongPress

**长按展开** · [预览方法](../preview.md#组件预览) · `#LongPress`

移动超过 10 像素取消长按。按 Esc 收起并将焦点还给触发按钮。delay 以毫秒为单位。

### React

```tsx
import { LongPress } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <LongPress label="专注模式" delay={450}>提醒已静音</LongPress>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { LongPress } from "@tideglass/vue";
</script>

<template>
  <div>
    <LongPress label="专注模式" :delay="450">提醒已静音</LongPress>
  </div>
</template>
```

## PullToRefresh

**下拉刷新** · [预览方法](../preview.md#组件预览) · `#PullToRefresh`

只有列表位于顶部且超过阈值才触发刷新。应用在请求期间设置 refreshing，也可以点击上方按钮。

### React

```tsx
import { useState } from "react";
import { PullToRefresh } from "@tideglass/react/motion";

export default function Demo() {
  const [busy, setBusy] = useState(false);
  async function refresh() {
    setBusy(true);
    try { await new Promise(resolve => setTimeout(resolve, 900)); }
    finally { setBusy(false); }
  }
  return (
    <div>
      <PullToRefresh refreshing={busy} onRefresh={refresh}><p>旅行手记</p></PullToRefresh>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { PullToRefresh } from "@tideglass/vue/motion";

const busy = ref(false);
async function refresh() {
  busy.value = true;
  try { await new Promise(resolve => setTimeout(resolve, 900)); }
  finally { busy.value = false; }
}
</script>

<template>
  <div>
    <PullToRefresh :refreshing="busy" @refresh="refresh"><p>旅行手记</p></PullToRefresh>
  </div>
</template>
```

## Toast

**动态通知** · [预览方法](../preview.md#组件预览) · `#Toast`

按顺序展示消息，相同内容只展示一次。dismiss 返回当前文字，由应用移除已关闭的消息。duration 设为 0 时保留至手动关闭。

### React

```tsx
import { useState } from "react";
import { Toast } from "@tideglass/react";

export default function Demo() {
  const [queue, setQueue] = useState(["已保存到收藏","已同步至云端"]);
  return (
    <div>
      <Toast messages={queue} onDismiss={text => setQueue(items => items.filter(item => item !== text))} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Toast } from "@tideglass/vue";

const queue = ref(["已保存到收藏","已同步至云端"]);
</script>

<template>
  <div>
    <Toast :messages="queue" @dismiss="text => queue = queue.filter(item => item !== text)" />
  </div>
</template>
```
