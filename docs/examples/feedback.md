# 动效反馈

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[消息送达](#sendfeedback) · [自动保存](#savefeedback) · [双向同步](#syncfeedback) · [网络恢复](#networkfeedback) · [输入校验](#validationfeedback) · [解锁反馈](#lockfeedback) · [扫描识别](#scanfeedback) · [移入回收站](#deletefeedback) · [通知提醒](#notificationfeedback)

## SendFeedback

**消息送达** · [预览方法](../preview.md#组件预览) · `#SendFeedback`

发送消息时纸飞机起飞，对方确认接收后再显示双勾。发送失败可就地重试。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { SendFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <SendFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { SendFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <SendFeedback state="pending" layout="badge" />
  </div>
</template>
```

## SaveFeedback

**自动保存** · [预览方法](../preview.md#组件预览) · `#SaveFeedback`

编辑文档后显示云端写入状态，只有保存接口确认后才显示已保存。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { SaveFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <SaveFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { SaveFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <SaveFeedback state="pending" layout="badge" />
  </div>
</template>
```

## SyncFeedback

**双向同步** · [预览方法](../preview.md#组件预览) · `#SyncFeedback`

同步期间双箭头转动，收到结果后停下。可放在刷新按钮或文件列表旁。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { SyncFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <SyncFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { SyncFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <SyncFeedback state="pending" layout="badge" />
  </div>
</template>
```

## NetworkFeedback

**网络恢复** · [预览方法](../preview.md#组件预览) · `#NetworkFeedback`

重新连接时信号由近及远。请用业务服务的实际连接结果更新状态。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { NetworkFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <NetworkFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { NetworkFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <NetworkFeedback state="pending" layout="badge" />
  </div>
</template>
```

## ValidationFeedback

**输入校验** · [预览方法](../preview.md#组件预览) · `#ValidationFeedback`

异步校验返回后呈现结果。用 label 给出具体原因，输入修正后可以再次校验。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { ValidationFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <ValidationFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ValidationFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <ValidationFeedback state="pending" layout="badge" />
  </div>
</template>
```

## LockFeedback

**解锁反馈** · [预览方法](../preview.md#组件预览) · `#LockFeedback`

解锁成功时锁梁抬起，失败时保持闭合。演示不读取凭证或操作设备。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { LockFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <LockFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { LockFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <LockFeedback state="pending" layout="badge" />
  </div>
</template>
```

## ScanFeedback

**扫描识别** · [预览方法](../preview.md#组件预览) · `#ScanFeedback`

扫描时指示线来回经过定位框，识别后缩紧并描出勾号。演示不调用摄像头。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { ScanFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <ScanFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ScanFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <ScanFeedback state="pending" layout="badge" />
  </div>
</template>
```

## DeleteFeedback

**移入回收站** · [预览方法](../preview.md#组件预览) · `#DeleteFeedback`

纸张落入回收站并合盖。适合与 UndoNotice 组合，示例不移除真实文件。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { DeleteFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <DeleteFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { DeleteFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <DeleteFeedback state="pending" layout="badge" />
  </div>
</template>
```

## NotificationFeedback

**通知提醒** · [预览方法](../preview.md#组件预览) · `#NotificationFeedback`

收到新提醒时铃铛摆动一次，静音后显示斜杠。演示不发声、不申请通知权限。 用 state 控制阶段，replayKey 重播当前图形。paused 暂停动画，不影响业务状态。

### React

```tsx
import { NotificationFeedback } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <NotificationFeedback state="pending" layout="badge" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { NotificationFeedback } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <NotificationFeedback state="pending" layout="badge" />
  </div>
</template>
```
