# TideGlass 架构与维护

两个框架包共用运动计算、玻璃渲染和样式。预览站使用构建后的公共入口，以便在同一背景和材质下检查两端的差异。

## 依赖方向

下图中，箭头从使用方指向被引用的包。

```mermaid
flowchart TD
  P[playground] --> R[react]
  P --> V[vue]
  P --> C[core]
  P --> M[motion]
  R --> C
  V --> C
  R --> M
  V --> M
  R --> S[styles]
  V --> S
  C --> M
```

| 维护位置 | 适合放在这里的改动 |
| --- | --- |
| [motion](../packages/motion/src/) | 弹簧、位移、手势参数、水滴几何和可重用的数学计算。 |
| [core](../packages/core/src/) | 读取背景、计算折射、绑定浏览器事件、渲染和清理资源。 |
| [styles](../packages/styles/src/) | 预设、组件形态、视觉状态和针对用户偏好的样式。 |
| [react](../packages/react/src/) 和 [vue](../packages/vue/src/) | 组件结构、框架事件、受控状态、插槽、引用和生命周期。 |
| [playground](../playground/src/) | 目录、预览设置、场景和可复制示例。组件安装包不引入演示页面及背景资源。 |

应用只安装对应的框架包。共享代码在构建时打入成品，React、React DOM 或 Vue 由应用提供。同页同时加载两套包会包含两份运行时代码，样式按相同标识去重。独立的 `/motion` 入口与主入口复用组件实现。

## 修改玻璃效果

- 切换所有组件的材质时，先检查 [material.css](../packages/styles/src/material.css) 的全局变量和 [material.ts](../packages/core/src/material.ts) 的读取逻辑。挂载到页面根节点的菜单和对话框也需要继承这些值。预设、参数和浏览器限制见[材质指南](material.md)。
- [refraction.ts](../packages/core/src/refraction.ts) 选择渲染方式并管理更新。背景查找和尺寸监听在 [backdrop.ts](../packages/core/src/backdrop.ts)，主题变更在 [material-observer.ts](../packages/core/src/material-observer.ts)，按压前的预绘制在 [rehearsal.ts](../packages/core/src/rehearsal.ts)。
- [lens-geometry.ts](../packages/core/src/lens-geometry.ts) 只计算曲面轮廓、边缘法向和像素位移，不读取 DOM。[lens-filter.ts](../packages/core/src/lens-filter.ts) 编码位移图、构造和定位 SVG 滤镜。[lens.ts](../packages/core/src/lens.ts) 根据元素尺寸和材质参数放置透镜并管理生命周期，保留既有导出。
- [optics.ts](../packages/core/src/optics.ts) 负责可读媒体的 WebGL 取样。[drawn.ts](../packages/core/src/drawn.ts) 将标记内容绘到画布再做折射。[glass-rim.ts](../packages/core/src/glass-rim.ts) 管理边缘图和缓存，[selection-filter.ts](../packages/core/src/selection-filter.ts) 负责选中区域的滤镜。

## 渲染模块

| 调整目标 | 模块 |
| --- | --- |
| 标记背景上的折射、色散和亮度 | [材质读取](../packages/core/src/optic-material.ts)在形状或材质更新时计算参数，[透镜](../packages/core/src/optics.ts)按帧绘制 |
| 图片、视频和画布 | [媒体位置](../packages/core/src/optic-media.ts)处理取样区域，[WebGL 舞台](../packages/core/src/optic-stage.ts)管理纹理与绘制队列 |
| 按钮上的图标、文字和导航标签 | [内容读取](../packages/core/src/drawn-content.ts)提取布局，[场景](../packages/core/src/drawn-scene.ts)组织绘制，[绘制上下文](../packages/core/src/drawn-stage.ts)管理纹理 |
| 大量玻璃同时进入视口 | [折射调度](../packages/core/src/refraction-fit.ts)决定何时测量，[透镜调度](../packages/core/src/lens-scheduling.ts)管理帧和空闲时间 |
| 透明水滴与涟漪 | [水面](../packages/core/src/water.ts)管理动画，[像素取样](../packages/core/src/water-sampling.ts)只处理控件覆盖的背景区域 |

曲面折射的实现参考了 [Kube 的 SVG 位移图分析](https://kube.io/blog/liquid-glass-css-svg/)。高光和色散参数的默认值见[全局材质](material.md)。

## 共享交互的边界

- [开关](../packages/core/src/switch.ts)管理指针捕获、拖动和回弹。[分段选择与底部导航](../packages/core/src/segments.ts)共用选中项的移动算法。
- [下拉选择框](../packages/core/src/combobox.ts)处理定位、退场和选中项位置。[普通菜单](../packages/core/src/dropdown.ts)与[长按菜单](../packages/core/src/context-menu.ts)共用[键盘与指针交互](../packages/core/src/menu.ts)。
- [模态层](../packages/core/src/modal.ts)协调页面滚动和关闭流程。[抽屉](../packages/core/src/sheet.ts)控制拖动、吸附点和滚动交接。
- 控制中心的[通用元素](../packages/core/src/control-parts.ts)、[控件](../packages/core/src/control-widgets.ts)与[页面布局](../packages/core/src/control-view.ts)共用[状态模型](../packages/core/src/control-model.ts)。

[组件接口](../packages/core/src/component.ts)描述初始状态、视图结构、挂载、同步和清理。React 的[适配器](../packages/react/src/internal/component.tsx)和 Vue 的[适配器](../packages/vue/src/internal/component.ts)分别创建原生节点、玻璃表面和按压按钮。DOM 监听在挂载后绑定，渲染期间不会访问窗口。事件通过最新的属性快照读取，组件卸载时释放监听、弹簧、计时器和观察器。

- [指针捕获](../packages/core/src/pointer.ts)只跟踪第一个主指针，区分释放和取消。侧滑、磁吸、录音手势与浮窗共用这一层。
- [气泡](../packages/core/src/bubble-motion.ts)把展开进度映射到大小、拉伸方向、细颈和文字可见度。[液滴](../packages/motion/src/droplets.ts)提供形状，[回退轮廓](../packages/core/src/merge-fallback.ts)沿同一条等值线裁切。两条渲染路径共用分离时刻。
- [滑杆](../packages/core/src/rail-motion.ts)将外部真实值和当前画面的位置分开。[滚动边缘](../packages/core/src/scroll-edges.ts)管理上下边界的柔化和系统滚动条同步，[玻璃滑块](../packages/core/src/scroll-thumb.ts)负责拖动、键盘和闲置淡出。内容视图保留原生滚动。
- [模态面板](../packages/core/src/panel-dialog.ts)在退场完成后释放焦点。普通悬浮气泡不占用模态层。复用共同的结构与清理逻辑时，保留各组件的操作语义。

## 修改导航

预览站和组件库的侧栏各自管理页面结构，共用 [selection.ts](../packages/motion/src/selection.ts) 计算选中背景的移动起点。相距很远的条目从目标附近进入，避免高亮穿过整份目录。

- **预览站**的 [directory.js](../playground/src/directory.js) 管理搜索、选中项和键盘导航，[gallery-layout.js](../playground/src/gallery-layout.js) 管理面板和焦点，[gallery-motion.js](../playground/src/gallery-motion.js) 处理进退场、布局变化和动画打断。[gallery.js](../playground/src/gallery.js) 挂载示例，[gallery-code.js](../playground/src/gallery-code.js) 显示代码。演示动画不接管组件自身的变换。
- **预览背景**由 [wallpaper.js](../playground/src/wallpaper.js) 管理三个页面的取样图层和动态背景。可选项、图片处理和选择器放在 [backdrops](../playground/src/backdrops/) 目录中。切换背景不重新挂载组件，也不更改材质参数。
- **预览站的材质**由 [material.js](../playground/src/material.js) 管理。[材质面板](../playground/src/material-controls.html)供三个页面复用。[studio-page.js](../playground/src/studio-page.js) 为关于页和动效演示提供返回和调节入口。[preview-links.js](../playground/src/preview-links.js) 在离线页面之间传递框架、背景、材质和原组件位置。
- **玻璃表面**由 [studio-surface.js](../playground/src/studio-surface.js) 挂载对应框架的 `Glass`。接入指南、查看代码、MIT 协议和浮动材质面板在退场结束后释放取样资源。开发者资料和头像加载逻辑只出现在[关于页](../playground/src/about.js)。
- **同屏动效演示**与组件预览通过 [preview-elements.js](../playground/src/preview-elements.js) 调用两端的公开组件。[showcase.js](../playground/src/showcase.js) 负责场景进退、重播及清理定时器。[chapters.js](../playground/src/showcase/chapters.js) 定义六个场景的顺序，音乐、消息和行程的本地模拟见 [journey.js](../playground/src/showcase/journey.js)。
- **组件库**的 [sidebar.ts](../packages/core/src/sidebar.ts) 处理焦点、键盘和选中变化。React 和 Vue 在组件挂载和卸载时绑定、清理这些行为。[sidebar.css](../packages/styles/src/sidebar.css) 管理折叠、滑出和减少动态效果。选中背景单独移动，按钮点击区保持原位。缺少伪元素动画支持时，选中背景用淡入淡出过渡。

## 交付前检查

1. 在干净目录按锁文件运行 `npm ci`，再运行 `npm run verify`。它会检查五个包的静态导入边界、运行时循环、未被入口引用的源码和样式、预览站资源、类型、构建、两端导出、文档链接、示例和自动化测试。动态加载和实际设备绘制仍需单独检查。
2. 按[预览说明](preview.md)检查鼠标、触摸、键盘、快速反向操作和减少动态效果。用真实设备对比 Safari 与 Chromium 的滚动及背景取样，留意掉帧、位移错位和颜色变化。
3. 需要分发时，按[开发指南](development.md)打出两个安装包，再装到独立应用中验证。源码仓库保留锁文件、文档、示例和许可证，忽略依赖目录、构建产物和压缩包。

[返回首页](../README.md) · [组件清单](inventory.md) · [开发指南](development.md)
