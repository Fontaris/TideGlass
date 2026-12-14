# 基础控件

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[玻璃按钮](#button) · [滑杆](#slider) · [开关](#switch) · [分段选择](#segmentedcontrol) · [步进器](#stepper) · [对话框](#dialog)

## Button

**玻璃按钮** · [预览方法](../preview.md#组件预览) · `#Button`

支持玻璃、填充、加载和禁用状态。按住后拖动可感受玻璃拉伸。

### React

```tsx
import { useState } from "react";
import { Button } from "@tideglass/react";

export default function Demo() {
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try { await new Promise(resolve => setTimeout(resolve, 900)); }
    finally { setBusy(false); }
  }
  return (
    <div>
      <Button loading={busy} onClick={save}>保存</Button>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Button } from "@tideglass/vue";

const busy = ref(false);
async function save() {
  busy.value = true;
  try { await new Promise(resolve => setTimeout(resolve, 900)); }
  finally { busy.value = false; }
}
</script>

<template>
  <div>
    <Button :loading="busy" @click="save">保存</Button>
  </div>
</template>
```

## Slider

**滑杆** · [预览方法](../preview.md#组件预览) · `#Slider`

拖动滑块或用方向键调节数值。支持 min、max、step 与 disabled。

### React

```tsx
import { useState } from "react";
import { Slider } from "@tideglass/react";

export default function Demo() {
  const [value, setValue] = useState(45);
  return (
    <div>
      <Slider value={value} onValueChange={setValue} aria-label="音量" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Slider } from "@tideglass/vue";

const value = ref(45);
</script>

<template>
  <div>
    <Slider v-model:value="value" aria-label="音量" />
  </div>
</template>
```

## Switch

**开关** · [预览方法](../preview.md#组件预览) · `#Switch`

轻点或拖动切换状态。控件需要一个清楚的可访问名称。

### React

```tsx
import { useState } from "react";
import { Switch } from "@tideglass/react";

export default function Demo() {
  const [enabled, setEnabled] = useState(true);
  return (
    <div>
      <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="通知" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Switch } from "@tideglass/vue";

const enabled = ref(true);
</script>

<template>
  <div>
    <Switch v-model:checked="enabled" aria-label="通知" />
  </div>
</template>
```

## SegmentedControl

**分段选择** · [预览方法](../preview.md#组件预览) · `#SegmentedControl`

在少量互斥选项之间切换，按住选择器可在选项间滑动。

### React

```tsx
import { useState } from "react";
import { SegmentedControl } from "@tideglass/react";

export default function Demo() {
  const items = [{ value: "day", label: "日" }, { value: "week", label: "周" }];
  const [period, setPeriod] = useState("week");
  return (
    <div>
      <SegmentedControl items={items} value={period} onValueChange={setPeriod} aria-label="周期" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { SegmentedControl } from "@tideglass/vue";

const items = [{ value: "day", label: "日" }, { value: "week", label: "周" }];
const period = ref("week");
</script>

<template>
  <div>
    <SegmentedControl :items="items" v-model:value="period" aria-label="周期" />
  </div>
</template>
```

## Stepper

**步进器** · [预览方法](../preview.md#组件预览) · `#Stepper`

单击或长按增减按钮。min 和 max 决定可选范围。

### React

```tsx
import { useState } from "react";
import { Stepper } from "@tideglass/react";

export default function Demo() {
  const [value, setValue] = useState(3);
  return (
    <div>
      <Stepper min={0} max={10} value={value} onValueChange={setValue} aria-label="份数" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Stepper } from "@tideglass/vue";

const value = ref(3);
</script>

<template>
  <div>
    <Stepper :min="0" :max="10" v-model:value="value" aria-label="份数" />
  </div>
</template>
```

## Dialog

**对话框** · [预览方法](../preview.md#组件预览) · `#Dialog`

使用受控开关。确认、取消、点击外部或按 Escape 都能关闭对话框。

### React

```tsx
import { useState } from "react";
import { Button, Dialog } from "@tideglass/react";

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <>
        <Button onClick={() => setOpen(true)}>打开对话框</Button>
        <Dialog open={open} onOpenChange={setOpen} title="保存修改？"
          actions={<Button onClick={() => setOpen(false)}>确认</Button>} />
      </>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Button, Dialog } from "@tideglass/vue";

const open = ref(false);
</script>

<template>
  <div>
    <Button @click="open = true">打开对话框</Button>
    <Dialog v-model:open="open" title="保存修改？">
      <template #actions>
        <Button @click="open = false">确认</Button>
      </template>
    </Dialog>
  </div>
</template>
```
