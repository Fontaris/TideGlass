# 控制中心

[控制中心示例](examples/gestures.md#controlpanel) · [运行预览](preview.md#组件预览) · [全局材质](material.md) · [双框架示例](examples.md)

`ControlPanel` 提供两种四列布局和一种精简布局。选择「并排对比」后，两侧共用同一份控制值和玻璃材质，各自保留快捷项的排列。窄屏可横向滑动切换两侧。打开「材质」改变表面，布局和数值保持不变。

| `layout` | 默认排布 |
| --- | --- |
| `ios18` | 连接与音乐在顶部，旋转锁定、镜像、专注模式、亮度和音量居中，底部是两行单格快捷项 |
| `ios26` | 默认布局。调整连接按钮顺序、间距、控件比例与快捷项，底行有双格的家庭入口 |
| `compact` | 保留原来的无线网络、专注模式、亮度与音量组合，适合更小的嵌入区域 |

参考了 Apple 的 [iOS 18 控制中心介绍](https://www.apple.com/newsroom/2024/06/ios-18-makes-iphone-more-personal-capable-and-intelligent-than-ever/) 和 [iPhone 控制中心使用手册](https://support.apple.com/zh-cn/guide/iphone/iph59095ec58/26/ios/26)。图标和内容为 TideGlass 的 Web 实现。连接、家庭、音乐和电源状态均在应用内模拟，组件自身不会更改设备设置、启动相机或执行关机。

## 交互

- 上下滑动浏览常用控制、正在播放、家庭和连接。也可以点按右侧图标，或者在图标栏按住滑动。键盘聚焦图标栏后用上下方向键、Home 或 End 切换。
- 点按或拖动亮度、音量调节数值。静止长按展开更大控制，打开时保留原值。支持长按的控件也可按 Alt + Enter 或 Shift + F10。按 Esc 返回。
- 点左上角加号编辑。拖动交换两个模块，或依次点按两个移动区。点减号移除，用右下角手柄切换大小。编辑时控件内容暂时不响应，避免误触。
- 「添加控制」可从 19 种模块中找回已移除项。超出六行后可以滚动。点「恢复排列」只恢复当前布局。排列保留在当前组件实例内，卸载或刷新页面后重置。

## React

```tsx
import { useState } from "react"
import { ControlPanel, type ControlSettings } from "@tideglass/react"

export default function Controls() {
  const [settings, setSettings] = useState<ControlSettings>({
    brightness: 68, volume: 46, wifi: true, focus: false
  })
  return (
    <ControlPanel
      layout="ios26"
      value={settings}
      onValueChange={setSettings}
      onAction={action => console.log(action)}
    />
  )
}
```

## Vue

```vue
<script setup lang="ts">
import { ref } from "vue"
import { ControlPanel, type ControlSettings } from "@tideglass/vue"

const settings = ref<ControlSettings>({
  brightness: 68, volume: 46, wifi: true, focus: false
})
</script>

<template>
  <ControlPanel layout="ios18" v-model:value="settings" @action="console.log($event)" />
</template>
```

## 应用状态

`value` 配合 `onValueChange` 或 Vue 的 `v-model:value` 使用。需要组件自行管理数值时用 `defaultValue`。原先的四个字段仍可直接传入。组件会把新增或变更的状态与已有字段一起返回，受控使用时请保存完整对象。

| 字段 | 含义 |
| --- | --- |
| `brightness`、`volume` | 0 到 100 的百分比 |
| `wifi`、`focus` | 无线网络和专注模式开关 |
| `focusMode` | 可选的勿扰模式、个人、工作或睡眠 |
| `airplane`、`cellular`、`bluetooth`、`airdrop`、`hotspot`、`vpn` | 可选的连接状态 |
| `playing`、`track`、`position`、`speaker` | 播放状态、从 0 开始的曲目序号、百分比进度与输出设备。预览站负责推进模拟进度 |
| `living`、`desk`、`bedroom`、`fan` | 家庭分组中的设备开关 |

相机、自拍、视频、人像、扫码、计时器、计算器、电源及遥控器通过 `onAction` 或 `@action` 发出 `ControlAction` 事件。应用自行决定如何响应。完整字段见[共享类型声明](../packages/core/src/contracts.ts)。
