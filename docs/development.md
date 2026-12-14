# 双版本开发指南

## 安装本地构建

在 [GitHub Releases](https://github.com/Fontaris/TideGlass/releases/tag/v1.0.0) 下载和项目框架对应的 `.tgz` 文件，放到应用根目录。按框架选择一条命令。

```powershell
npm.cmd install ./tideglass-react-1.0.0.tgz
npm.cmd install ./tideglass-vue-1.0.0.tgz
```

React 应用提供 react 与 react-dom 18 或更高版本。Vue 应用提供 Vue 3.5 或更新的 3.x 版本。客户端从组件入口自动插入样式。服务端渲染时可在应用入口提前导入对应包的 styles.css，避免首帧没有样式。

## React

```tsx
import { useState } from "react";
import { TideLens, Switch } from "@tideglass/react";
import "@tideglass/react/styles.css";

export function Demo() {
  const [bend, setBend] = useState(true);
  return (
    <>
      <div className="stage" data-tideglass-refraction={bend ? "on" : "off"}>
        <img alt="" data-tideglass-backdrop="" src="/landscape.jpg" />
        <TideLens label="拖动透镜">✦</TideLens>
      </div>
      <Switch aria-label="折射" checked={bend} onCheckedChange={setBend} />
    </>
  );
}
```

## Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { TideLens, Switch } from "@tideglass/vue";
import "@tideglass/vue/styles.css";
const bend = ref(true);
</script>

<template>
  <div class="stage" :data-tideglass-refraction="bend ? 'on' : 'off'">
    <img alt="" data-tideglass-backdrop src="/landscape.jpg" />
    <TideLens label="拖动透镜">✦</TideLens>
  </div>
  <Switch v-model:checked="bend" aria-label="折射" />
</template>
```

## 两套示例共用的样式

把 landscape.jpg 换成应用中同源的背景图片。透镜的直接父元素提供拖动边界，建议使用具有明确高度的容器。设置 `container-type: size` 时记得同时指定高度。折射对象要铺满拖动范围。

```css
.stage {
  position: relative;
  container-type: size;
  height: 320px;
  overflow: hidden;
  color: white;
  --tg-motion: elastic;
  --tg-diameter: 144px;
  --tg-zoom: 1.45;
}
.stage > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}
```

| 参数 | 用法 |
| --- | --- |
| `--tg-motion` | calm 轻柔、natural 自然（默认）、elastic 弹跳，调整透镜回中和共用按压逻辑 |
| `--tg-zoom` | 透镜放大倍率，默认 1.32 |
| `--tg-diameter` | 默认直径 128px，按容器可用尺寸收缩 |
| `data-tideglass-backdrop` | 标注可折射的背景，推荐使用同源静态图片 |
| `data-tideglass-refraction="off"` | 关闭当前区域折射，保留玻璃轮廓 |
| `--lg-press-stretch: none` | 关闭按压拉伸，仍可拖动透镜 |

系统偏好减少动态效果时，松手立即回中。浏览器、背景来源和 GPU 支持会影响画面。可用「流光」的细密斜纹和「山湖」的山脊观察放大与边缘折射，没有做跨设备帧率或功耗排名。

## 维护共享材质

把 `data-tideglass-material` 设在 `body` 上。所有玻璃共用[材质参数](material.md)，组件只定义形状、内容和交互状态。下面的文件分别负责这些变化。

- 更新预设先改 [material.css](../packages/styles/src/material.css)，并核对预览站的调节范围和复制出的全局代码。挂到应用节点之外的菜单和提示通过 [floating-material.ts](../packages/core/src/floating-material.ts) 同步来源节点的材质。
- 调整折射、光照或回弹时，先检查 [optical-profile.ts](../packages/core/src/optical-profile.ts) 和 [glass-shader.ts](../packages/core/src/glass-shader.ts)。表面、字形和液面分别通过 [optics.ts](../packages/core/src/optics.ts)、[glass-text.ts](../packages/core/src/glass-text.ts) 和 [water.ts](../packages/core/src/water.ts) 接入。字形距离场在 [glyph-field.ts](../packages/core/src/glyph-field.ts) 中生成，动态图形在 [liquid-geometry.ts](../packages/motion/src/liquid-geometry.ts) 中定义。
- [控制中心](control-center.md) 的组件排列由 [control-model.ts](../packages/core/src/control-model.ts) 管理，事件和界面分别见 [control-gestures.ts](../packages/core/src/control-gestures.ts) 与 [control-view.ts](../packages/core/src/control-view.ts)。`ControlPanel` 默认使用 `ios26` 布局，旧预览使用 `layout="compact"`。切换布局时保留全局材质。

改动后同时检查两套框架。让一张带纹理的图片跨过玻璃边界，切换预设并打开浮层，依次测试全透明、无染色、禁用 WebGL 和增强对比度。实测渲染时还要验证底图变化后画面更新，关闭浮层后不再绘制。

## 旧版迁移

从 Fontide 0.1.0 迁移时，将包作用域从 `@fontide` 改为 `@tideglass`，背景和折射标记从 `data-fontide-*` 改为 `data-tideglass-*`。透镜 CSS 变量从 `--ft-*` 改为 `--tg-*`。保留原有的 `--lg-*` 变量。检查项目内自定义选择器，更新旧透镜的 `ft-` 类名前缀。旧包和新包不宜同时使用。

## 从 Glisse 迁移

将 React 入口改为 `@tideglass/react`，Vue 入口改为 `@tideglass/vue`，CSS 入口同理。原 `data-glisse-backdrop` 和 `data-glisse-refraction` 改为对应 `data-tideglass-*` 属性。继续支持 `--lg-*` 样式变量。内部仍使用 `lg-*` 类名，建议避免同时加载旧版样式。

React 版沿用回调和 children，Vue 版使用事件和插槽。滑杆对应 value / onValueChange 与 v-model:value，开关对应 checked / onCheckedChange 与 v-model:checked。TideLens 的 label 在两端都是必填项。

## 维护顺序

新增组件时，在 [catalog.js](../playground/src/catalog.js) 引入组件示例。只有组合部件和辅助函数需要在 [清单脚本](../scripts/inventory.mjs) 的 `families` 中归入所属组。两端构建完成后执行 `npm.cmd run docs:inventory` 更新[清单](inventory.md)。`npm.cmd run verify` 会检查清单是否覆盖两个主入口，核对示例和已生成的清单，并重建组件预览、动效演示和关于页。修改动效后同步核对[动效规范](motion.md)和[交互演示](preview.md#模拟上传)。

1. 先在共享目录改动算法和样式。拖动、阻尼和按压预设见 [tide.ts](../packages/motion/src/tide.ts)，折射生命周期见 [refraction.ts](../packages/core/src/refraction.ts)。
2. 分别修改适配层。React 使用 effect 的返回函数回收监听，Vue 使用 onScopeDispose。两边在 src/index.ts 保持相同的运行时导出名。
3. 在各自的 test 目录添加用例，执行 `npm.cmd run verify`。Vue 的发布清单包含公开组件的类型文件及引用到的 menu-rows 声明。新增内部类型依赖后需要同步检查打包清单。
4. 在[组件预览](preview.md#组件预览)打开 `index.html#TideLens`，检查拖动边界、回弹、键盘操作和减少动态效果。自动化测试使用模拟 DOM，不能替代真实浏览器的视觉检查。
5. 需要重新分发时，从根目录执行 `npm.cmd pack -w @tideglass/react -w @tideglass/vue`。此命令只在本地生成压缩包。

## Vue 3.5 类型兼容

Vue 3.5.0 的 `DefineComponent` 接受 19 个类型参数。后续版本又增加了带默认值的 `TypeEl`。打包时，[声明处理脚本](../scripts/vue-declarations.mjs)只省略默认的第 20 个参数。遇到具体的元素类型或新增参数时，构建会提示检查声明，避免丢失类型信息。

在仓库根目录运行 `npm run build` 和 `npm run check:dist`，再用 `npm pack -w @tideglass/vue` 生成安装包。测试最低版本时，在独立工程安装这个包和 `vue@3.5.0`，使用 `vue-tsc --noEmit --skipLibCheck false` 检查公开类型。

## 给组件添加预览

在 [demos](../playground/src/demos) 对应分组里定义一个示例。把图标、说明、初始状态、双框架用法和 render 放在一起。通过 set 更新状态，用 schedule 安排下一步。每个示例保留一个定时器，重新安排或重置时清除上一个。新增分组时才需修改 [catalog.js](../playground/src/catalog.js)。

需要从两套包的 motion 子路径导出时，在 [motion-components.mjs](../scripts/motion-components.mjs) 注册一次。打包脚本、示例生成和发布检查共用这份名单。运行 node scripts/examples.mjs 更新手册里的代码，再用 npm.cmd run docs:inventory 更新清单。把几何与弹簧参数放到 packages/motion，浏览器渲染和清理放到 packages/core，框架层绑定生命周期和状态。

## 样式、示例和回归检查

`packages/styles/src/styles.css` 按依赖顺序导入各类组件样式。新增文件后把它加入这个入口。[样式构建脚本](../scripts/stylesheet.mjs)生成两端发布包使用的同一份 CSS。验证时会检查两份成品是否一致，且没有遗留导入语句。

普通预览由 [catalog.js](../playground/src/catalog.js) 和各分组的 `render` 生成。需要根据实时状态生成代码时，给条目提供 `codeFor(ui)`。「场景」预览使用 [recipes](../playground/src/recipes) 内的可运行 TSX 和 Vue 单文件组件。两端用相同的文件主名，在 [recipes/index.js](../playground/src/recipes/index.js) 给一个或多个组件关联场景。共用的逻辑保存在同名的 `*-model.ts` 文件，代码面板会一并列出。预览页会打包真实演示与对应的原始代码。热更新、离线构建和「查看代码」都使用这一份文件。

```powershell
npm.cmd run build
npm.cmd run docs:inventory
npm.cmd run docs:examples
npm.cmd run verify
```

`verify` 先运行类型检查和构建，核对 React 的 ESM、CommonJS 与 Vue 的 ESM 入口，确认服务端可输出初始内容。`check:examples` 编译两套框架的示例、调参后的代码、组合场景及反馈和传输手册中的代码。修改导出后同步更新 README 中的数量和组件手册的公开导出清单，`check:dist` 会校对两者。最后运行两个适配层及离线预览的回归测试。单独运行 `npm.cmd run test -w @tideglass/playground` 时请先构建页面，测试读取 `playground/dist/` 中的 `index.html`、`showcase.html` 和 `about.html`。

浏览器检查建议覆盖亮暗风景、动态背景、本地图片、深浅组件主题、窄屏、键盘操作和连续触发。纯 DOM 环境可以验证交互、焦点和撤销，画布折射和视觉层次需要实际查看。测试中使用受控的请求或模拟计时器，真实服务应独立验证。
