# 一处设置，全局玻璃

在[预览站](preview.md#组件预览)选择[玻璃文字](examples/glass.md#glasstext)，点右上角「材质」。换一次预设，时间的笔画、播放器、圆形按钮以及稍后打开的菜单、抽屉和控制中心都会沿用它。底部换背景、顶部换框架和控制中心换布局都保留材质。

## 在应用中使用

在浏览器入口引入一次样式。React 使用 `import "@tideglass/react/styles.css"`，Vue 使用 `import "@tideglass/vue/styles.css"`。将主题和材质设置在 `body` 上，浮层、提示和飞出的水滴也可以继承。服务端渲染可以直接在模板里输出这两个属性。

```html
<body data-theme="dark" data-tideglass-material="ios18">
  <img data-tideglass-backdrop src="/photo.jpg" alt=""
       style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover">
  <main id="app" style="position:relative"></main>
</body>
```

为图片、画布或视频加上 `data-tideglass-backdrop`，让媒体在 DOM 顺序上位于组件之前，在画面上位于玻璃背后。图像要可读，跨域图像需要服务器允许跨域并在请求前设置 `crossorigin="anonymous"`。组件按实际尺寸、`object-fit` 和背景位置取样。纯色区域的折射会很轻。

在预览页点「查看代码 → 全局材质」，复制当前配置到应用入口。切到「组件代码」复制需要的控件。组件示例不带第二份预设，多个示例可以同时响应根节点的变化。预览站用本地存储记住设置，离线跨页链接也会携带材质参数。

```js
const glass = document.body
glass.dataset.tideglassMaterial = "ios26"
glass.style.setProperty("--tg-blur", "4px")
glass.style.setProperty("--tg-bend", "0.38")

glass.style.removeProperty("--tg-blur")
glass.style.removeProperty("--tg-bend")
glass.dataset.tideglassMaterial = "ios18"
```

可以把属性放在应用的共同父节点上。组合框、右键菜单、提示和飞向目标的水滴跨到其他容器时会同步来源的参数。直接改材质根节点的内联变量即可触发更新。普通页面也能保持原样，按需启用 `data-tideglass-material`。

## 三种预设

所有组件共用一个预设。三种预设的环境高光和染色浓度都默认为 0%。手动调高后，切换预设或恢复默认材质会将两项归零。三种预设沿用原有属性值，已保存的选择和旧链接继续生效。控制中心的 `layout` 只负责排布，两种布局都能使用下面任一材质。

| 名称 | 属性值 | 适合观察的细节 |
| --- | --- | --- |
| 自然 | `ios18` | 默认值。均匀磨砂，边缘折射轻微 |
| 通透 | `ios26` | 中心更清晰，边缘偏折和色散更明显 |
| 极致 | `ios27` | 内部散射更强，转角的明暗对比更明显 |

## 细调一块玻璃

数值写在材质根节点上。手调时预览站切到 `custom`，切回预设或点击重置会清除手动值。单独切换深浅主题只影响文字和中性底色。

| 预览控件 | 变量 | 「自然」默认值 | 范围与含义 |
| --- | --- | --- | --- |
| 模糊强度 | `--tg-blur` | `16px` | 预览可调 0 到 28px。薄处保留更多纹理 |
| 内容折射 | `--tg-bend` | `0.04` | 0 到 1，控制采样位置的偏移 |
| 曲面厚度 | `--tg-curvature` | `0.12` | 0 到 1，在基础弯曲与水滴曲面响应间过渡 |
| 内部散射 | `--tg-diffusion` | `0.5` | 0 到 1，增强中心的扩散与背光处的层次 |
| 环境高光 | `--tg-glint` | `0` | 0 到 1，控制随方向和按压变化的局部反光，设为 0 可关掉亮斑 |
| 边缘色散 | `--tg-dispersion` | `0` | 0 到 1，调节折射时不同颜色的取样间距 |
| 玻璃透明度 | `--tg-opacity` | `0.46` | 0 到 1 的底色不透明度，0.46 对应界面透明度 54% |
| 接触阴影 | `--tg-shadow` | `0.2` | 0 到 1，控制投影强度 |
| 染色浓度 | `--tg-dye` | `0%` | 0% 到 100%。只有大于零时，`--tg-tint` 的颜色才混入玻璃 |

`--tg-adaptive` 默认是 1。WebGL 路径会读取周围一片背景的亮度，适当压暗亮背景上的深色玻璃、提亮暗背景上的浅色玻璃。完全透明时不加底色。要严格按设置的透光率显示，可在根节点设置 `--tg-adaptive: 0`。该调节无法保证任意文字与图片组合的对比度，重要内容应在目标背景上复查。

## 渲染与降级

- 共用的 WebGL 2 着色器按圆角、字形或水滴轮廓算出曲面方向。透射光参考水的折射率，环境反射也取自同一份背景。色散沿偏折方向分开采样。按压时局部偏折会跟随接触位置，松手后回弹。默认没有固定蓝色和整圈白描边。
- 同一套参数在不同厚度下会产生不同光程。导航条中央保留柔和的模糊，开关和滑杆中的小透镜能看清轨道。进度、水滴加载、亮度、合并、输入、语音、散开和飞入动画按运动中的形状计算。水波容纳最近三次点按。
- 图片纹理可复用。视频和动态画布按帧更新。大面积面板和水滴限制绘制像素数，静止画面可以复用上次绘制结果。没有 WebGL 2 时按平台使用 Canvas 2D、SVG 或 CSS。任意网页像素无法直接交给着色器。普通 DOM 背景和无法取样的媒体只能使用降级效果。
- `GlassText` 保留可选中、可读的文本。`face="clock"` 使用等宽时钟数字，普通文字跟随字体。缺少 WebGL 2 时，同源静态图片仍可用 Canvas 2D 绘制玻璃字形。没有可读背景、图形上下文不可用或系统要求降低透明度时，会保留文字。`data-tideglass-refraction="off"` 可禁用对应范围的折射。减少动态效果与增强对比度偏好会简化部分动画和材质。

## 如何复查

1. 在[玻璃文字](examples/glass.md#glasstext)切换通透和散射较强的预设，观察山脊在数字内外的连续性，以及数字中空处是否透出原图。左下角切换本地时间，右下角切换普通字形。
2. 在[底部导航](examples/glass.md#tabbar)按住并缓慢拖动，让透镜经过相邻图标。选择「通透」，提高「内容折射」并勾选「叠加滚动文字」。叠加的文字只用于预览测试。
3. 切到[开关](examples/controls.md#switch)、[液态进度](examples/loading.md#liquidprogress)或[亮度](examples/system.md#brightness)，观察轨道、液面和回弹。再打开[控制中心](examples/gestures.md#controlpanel)并排对比布局，两边使用同一材质。
4. 在[水波折射](examples/fields.md#ripple)点按山脊与湖岸交界处，观察纹理如何随波峰一起移动。保留环境高光 0% 再试一次连续点按，检查波纹交叠后背景是否回到原位。
5. 在浅色和深色主题下分别切换「山湖」和「流光」。检查[菜单](examples/glass.md#menu)文字、[底部抽屉](examples/layout.md#sheet)以及低透明度设置。切换 React 和 Vue，检查同样的操作。

设计参考包括 Apple 的 [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/)、[SwiftUI 自定义视图的 Liquid Glass](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views) 与[后续材质变化](https://developer.apple.com/videos/play/meet-with-apple/277/?time=3544)。这里的取样、曲面模型和参数均由 TideGlass 在浏览器中实现。

[组件手册](components.md) · [控制中心](control-center.md) · [React 与 Vue 完整示例](examples.md)
