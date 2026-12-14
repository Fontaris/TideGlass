# TideGlass

**React 与 Vue 的液态玻璃组件库** · [v1.0.0](https://github.com/Fontaris/TideGlass/releases/tag/v1.0.0) · [MIT](LICENSE) · [fontaris](https://github.com/Fontaris)

按住底部导航，拖动选中的玻璃透镜，下面的图标会沿边缘弯曲。松开手指，透镜回弹到新的位置。TideGlass 把这种折射和触感带到了按钮、开关、输入框、浮层和动态反馈中。

[下载离线预览](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-v1.0.0-playground.zip) · [安装与使用](#安装与使用) · [组件清单](docs/inventory.md) · [示例代码](docs/examples.md) · [材质设置](docs/material.md) · [架构](docs/architecture.md)

![TideGlass 预览站中的透明时钟、音乐播放器与山湖背景](docs/gallery.jpg)

## 动效演示

| 八款背景下的玻璃 | 六组连续交互 |
| :---: | :---: |
| [![切换山湖、海岸、雾林等背景](docs/images/backgrounds.jpg)](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-backgrounds.mp4) | [![从水滴和锁屏到音乐控制、消息与行程](docs/images/interactions.jpg)](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-interactions.mp4) |
| [下载 MP4 · 4K · 20 秒](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-backgrounds.mp4) | [下载 MP4 · 1440p · 51 秒](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-interactions.mp4) |

两段视频均为 HEVC 原片。想自己操作，可以解压[离线预览](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-v1.0.0-playground.zip)，打开 `index.html`，按 `/` 搜索组件，或打开 `showcase.html` 切换六个场景。点「材质」可调整整套玻璃，点「查看代码」可复制当前框架的示例。

## 组件一览

React 和 Vue 各有 **123 组可操作示例**、**150 个运行时导出**，其中 **48 个组件可从动效入口使用**。点击组件名称查看两套框架的代码。

| [玻璃按钮 · Button](docs/examples/controls.md#button) | [开关 · Switch](docs/examples/controls.md#switch) |
| :---: | :---: |
| ![珊瑚背景上的保存按钮](docs/images/button.jpg) | ![已开启的通知开关](docs/images/switch.jpg) |
| [音量滑杆 · Slider](docs/examples/controls.md#slider) | [底部导航 · TabBar](docs/examples/glass.md#tabbar) |
| ![海岸背景上的音量滑杆](docs/images/slider.jpg) | ![五个图标组成的玻璃底部导航](docs/images/tab-bar.jpg) |
| [下拉菜单 · Menu](docs/examples/glass.md#menu) | [对话框 · Dialog](docs/examples/controls.md#dialog) |
| ![展开的玻璃菜单](docs/images/menu.jpg) | ![带取消和确认操作的对话框](docs/images/dialog.jpg) |
| [分段选择 · SegmentedControl](docs/examples/controls.md#segmentedcontrol) | [音乐播放器 · MusicPlayer](docs/examples/mobile.md#musicplayer) |
| ![日期范围选择器](docs/images/segmented-control.jpg) | ![雾林背景上的音乐播放器](docs/images/music-player.jpg) |

还可以试试[液滴分合](docs/examples/liquid.md#liquidmerge)、[悬浮气泡](docs/examples/liquid.md#popover)、[水波折射](docs/examples/fields.md#ripple)、[懒加载](docs/examples/loading.md#lazyreveal)和[控制中心](docs/control-center.md)。加载、上传、保存、重试等状态的接法见[动效反馈](docs/feedback.md)。

## 安装与使用

从 [GitHub Releases](https://github.com/Fontaris/TideGlass/releases/tag/v1.0.0) 选择对应的安装包。也可以在已有应用中直接执行下面的命令。首版通过 GitHub 分发，应用需自行安装框架。

### React 18 及以上

```sh
npm install https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/tideglass-react-1.0.0.tgz
```

```tsx
import { useState } from "react";
import { Switch } from "@tideglass/react";
import "@tideglass/react/styles.css";

export default function Notifications() {
  const [enabled, setEnabled] = useState(true);
  return (
    <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="接收通知" />
  );
}
```

### Vue 3.5 及以上的 3.x 版本

```sh
npm install https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/tideglass-vue-1.0.0.tgz
```

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Switch } from "@tideglass/vue";
import "@tideglass/vue/styles.css";

const enabled = ref(true);
</script>

<template>
  <Switch v-model:checked="enabled" aria-label="接收通知" />
</template>
```

### 让所有组件使用同一块玻璃

在应用入口的 `body` 上设置全局材质，浮层和菜单也会继承它。将背景图片放在组件前面，标记为 `data-tideglass-backdrop`。把示例中的 `/photo.jpg` 换成自己的同源图片，并沿用项目原有的应用挂载节点。

```html
<body data-theme="dark" data-tideglass-material="ios26">
  <img src="/photo.jpg" alt="" data-tideglass-backdrop
       style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover">
  <main id="app" style="position:relative"></main>
</body>
```

三种预设分别为自然（`ios18`）、通透（`ios26`）和极致（`ios27`），环境高光默认均为零。预设标识用于兼容已有配置。玻璃会根据可用的背景、浏览器能力和用户的辅助功能设置调整渲染方式。查看[取样条件、参数与兼容性](docs/material.md)。

## 本地开发

使用 Node.js 和 npm，在仓库根目录运行。首版开发环境为 Node.js 26.13.0 和 npm 11.20.0。

```sh
npm ci
npm run dev
```

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 构建两个组件包，以及 `playground/dist/` 下的预览、动效演示和关于页 |
| `npm run verify` | 检查依赖、类型、发布产物、文档、示例和交互测试 |
| `npm run docs:examples` | 用预览站中的示例重新生成分类文档 |
| `npm pack -w @tideglass/react -w @tideglass/vue` | 在构建后生成两个可独立安装的包 |

[React](packages/react/src/) 和 [Vue](packages/vue/src/) 负责组件接口与生命周期。[core](packages/core/src/) 负责浏览器交互与绘制，[motion](packages/motion/src/) 提供弹簧和水滴几何计算，[styles](packages/styles/src/) 管理共享样式。应用只需安装对应的框架包。

[预览指南](docs/preview.md) · [组件手册](docs/components.md) · [交互与转场](docs/interactions.md) · [动效规范](docs/motion.md) · [开发指南](docs/development.md) · [提交问题](https://github.com/Fontaris/TideGlass/issues)

## 许可与来源

TideGlass 由 [fontaris](https://github.com/Fontaris) 维护，采用 [MIT 许可证](LICENSE)。

预览站「流光」从 fontaris 提供的 NexIM 备份中移植了 `nexim-site/src/lib/theme.ts` 的 aurora 配色、`src/liquid/field.ts` 的 spectrum 画面与 `src/vendor/lens/internal/renderer.js` 中的背景漂移着色器。保留了 [DayDreamInAReverie 的 MIT 许可](playground/src/NexIM-lens-LICENSE.txt)。「山湖」为此次预览站生成的 AI 风景图。另有 [海岸、沙丘、雾林和夜港](playground/src/backdrops/README.md) 四张 AI 风景图，以及「珊瑚」和「墨蓝」两套动态配色。全部八款背景仅用于[组件预览和动效演示](docs/preview.md#切换背景)，不会进入组件安装包。

React 组件基于 [0kzh/glisse 的 91ea5e9](https://github.com/0kzh/glisse/tree/91ea5e93786588b57c952ba28add1a4192caecc0)，Vue 适配基于 [1010628593/glisse-vue 的 5c3fcfb](https://github.com/1010628593/glisse-vue/tree/5c3fcfbeb518788857aceddb2114215ab748810f)。保留 Kelvin Zhang 的 MIT 声明。
