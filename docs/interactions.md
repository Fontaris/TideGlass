# TideGlass 交互与转场

[组件预览](preview.md#组件预览) · [可复制示例](examples.md) · [材质](material.md) · [动效规范](motion.md)

在预览站按 `/`，输入中文名称或下面的组件名。用右上角的框架切换按钮对照 React 和 Vue。切换「自然」「通透」「极致」会同时改变同一场景里的所有玻璃。三个预设的环境高光和染色默认都是零。

## 试试这些连续动作

| 页面 | 操作 | 应看到的反馈 |
| --- | --- | --- |
| [悬浮气泡](examples/liquid.md#popover) | 展开后马上收起，收起中再点一次 | 气泡从触发点拉长，再展开成面板。文字在面板展开后出现。收回时连接处变细，反向操作从当前位置继续。上方空间更多时方向翻转。 |
| [液滴分合](examples/liquid.md#liquidmerge) | 分开、合并，连续反向两次 | 两滴之间先拉出细颈，断开后轻微回弹。合并时横向挤压、纵向恢复。 |
| [范围滑杆](examples/liquid.md#rangeslider) | 拖动两端，松开后用方向键微调，再点重置 | 拖动跟手，键盘和程序跳值平滑过渡。滑块、填充区和折射位置同步，读屏数值直接反映真实进度。 |
| [下拉刷新](examples/gestures.md#pulltorefresh) | 在顶部下拉再松开，分别试未到阈值和超过阈值 | 未触发时缩回，触发时从水滴转到等待。完成后波纹在玻璃上消散。键盘可用刷新按钮。 |
| [懒加载显现](examples/loading.md#lazyreveal) | 重新加载后立即模拟失败，稍等再重试，切换到模拟成功 | 同一块玻璃从骨架切换到结果，过期的回调不会覆盖新结果。 |
| [拖拽排序](examples/fields.md#reorderlist) | 使用拖动、向下按钮、Home 键或 Esc | 周围项目平滑让位。松手后只有尚未落到目标位置的项目移动。 |
| [控制中心](examples/gestures.md#controlpanel) | 点开专注模式，立即返回并再次点开。试试编辑和调整尺寸 | 详情从原控件展开、缩回，焦点随之返回。其他格子随尺寸变化补位。 |
| [通知中心](examples/panels.md#notificationcenter) | 展开堆叠，试短划、纵向滚动、横向划走，再清除全部 | 未达到侧滑距离时回位。横向划走一条，其他项补位。全部清除时整叠收拢。用键盘删除时，焦点移到相邻通知的对应按钮或空状态。 |
| [正在播放](examples/media.md#nowplaying) | 播放、暂停并切歌，再试锁屏和控制中心的播放键 | 播放三角与暂停双线连续切换。曲目信息随切歌更新。 |
| [媒体进度](examples/mobile.md#mediascrubber) | 按住玻璃滑块拖动，松手后用 Home 和 End 试两个端点 | 透镜按压放大，松开回弹。起止位置与原生滑杆一致。 |

## 事件和受控值

React 传 `onValueChange`、`onCheckedChange` 或 `onOpenChange`。Vue 可用 `v-model:value`、`v-model:checked` 或 `v-model:open`，也可以监听对应事件。若同时监听更新和变更事件，同一次业务操作只在一个监听器里执行。传入受控值时由应用提交下一状态。业务结果取自应用，动画只负责表现。

### 水滴操作

| 组件 | 接入和边界 |
| --- | --- |
| [FloatingMenu](examples/pull-actions.md#floatingmenu) | `items` 使用唯一的 `id`。按方向键跳过禁用项，Esc 回到入口。`open` 可以受控。按钮换行后仍从入口中心弹出。 |
| [LiquidBadge](examples/pull-actions.md#liquidbadge) | `count` 为未读数，超过 99 显示 99+。超过 `threshold` 松开触发 `onDismiss`，默认 74 像素。短拖弹回，键盘激活也可以清除。 |
| [SwipeConfirm](examples/pull-actions.md#swipeconfirm) | `threshold` 是轨道行程比例，默认 0.9。完成后触发一次 `onConfirm`。滑块接近文字时提示会淡出，未达阈值可以中途重新抓住。键盘激活是等效入口。业务提交期间由宿主设置 `disabled`。 |

### 图像与定位

| 组件 | 接入和边界 |
| --- | --- |
| [Magnifier](examples/images.md#magnifier) | 传 `src` 和 `alt` 或 `text`。长按、回车或方向键呼出透镜。`zoom` 调整倍率，`diameter` 调整直径。 |
| [ColorPicker](examples/images.md#colorpicker) | `onPick` 返回 `#RRGGBB`。可用方向键定位，按住 Shift 以一个像素移动，回车确认。图片不可读时 `onError` 区分 `load` 和 `sample`。本地演示使用内嵌图片。 |
| [ImageCompare](examples/images.md#imagecompare) | `before` 和 `after` 使用相同可视区域。`value` 或 `defaultValue` 为 0 至 100，数字表示前一张图片的显示比例。 |
| [ScrollIndicator](examples/images.md#scrollindicator) | 传入子内容与 `height`，拖动滑块或使用 Home、End、PageUp 和 PageDown。`onProgress` 报告整数百分比，`alwaysVisible` 控制闲置时的显示。普通 [ScrollArea](examples/layout.md#scrollarea) 也内置玻璃滑块。 |
| [IndexBar](examples/images.md#indexbar) | `items` 为索引字符。连续划动，或按方向键、Home、End 和首字母定位。将 `onValueChange` 连接到列表对应的分组。 |

### 手势与转场

以下八个组件也可以从两套框架的 `/motion` 入口导入。

| 组件 | 接入和边界 |
| --- | --- |
| [VoiceRecorder](examples/transitions.md#voicerecorder) | 提供按住、上滑取消、键盘操作和计时。`onFinish` 给出毫秒数，`maxSeconds` 默认 60 秒。`levels` 可传入真实音量，范围 0 至 1。组件本身不请求麦克风权限，音频采集和释放由应用处理。 |
| [MessageBubble](examples/transitions.md#messagebubble) | `status` 支持 `sending`、`sent`、`read`、`failed`。失败时可触发 `onRetry`，更换 `replayKey` 可以重放入场。 |
| [MagneticDrop](examples/transitions.md#magneticdrop) | 接近目标后吸附，范围外松手回位。成功放下或键盘激活时触发 `onDrop`。 |
| [LiquidSteps](examples/transitions.md#liquidsteps) | `value` 从 0 开始。传 `items.length` 表示全部完成，点击时 `onValueChange` 返回目标步骤。 |
| [CollectButton](examples/transitions.md#collectbutton) | `checked` 受控，`defaultChecked` 提供初始值。持久化交给应用。 |
| [MorphButton](examples/transitions.md#morphbutton) | `value` 支持 `play`、`pause`、`stop`。控制值决定显示的图标，播放状态由播放器提供。 |
| [RippleTransition](examples/transitions.md#rippletransition) | 同时更新内容与 `trigger`。`x`、`y` 是 0 至 1 的局部坐标。新的触发会取消上一次揭示。 |
| [Dissolve](examples/transitions.md#dissolve) | `hidden` 控制消散和重聚。反向切换时保留子内容与输入状态，隐藏期间移出键盘导航。`duration` 单位为毫秒。 |

### 窗口与系统

| 组件 | 接入和边界 |
| --- | --- |
| [NotificationCenter](examples/panels.md#notificationcenter) | `items` 由宿主维护。收到 `onDismiss(id)` 或 `onClear()` 后更新数组。折叠时先展开，再次激活才触发 `onSelect`。键盘可用 Delete。 |
| [SharePanel](examples/panels.md#sharepanel) | `contacts` 和 `actions` 均使用唯一操作标识。选择时只返回 `id`，由应用执行复制、存储或分享。 |
| [FloatingWindow](examples/panels.md#floatingwindow) | 在容器内拖动标题、按方向键移动或用 Home、End 停靠。最小化和临时关闭保留子组件。`onClose` 可由宿主决定是否卸载。 |
| [CollapsingHeader](examples/panels.md#collapsingheader) | `height` 控制列表高度，标题随前 72 像素的滚动收起。传 `actionLabel` 与 `onAction` 添加操作。 |
| [LockScreen](examples/panels.md#lockscreen) | 传入 `date`、`time`、`notifications` 和媒体元数据。按钮和上滑只通知应用，预览不控制设备摄像头、手电筒或系统锁定状态。 |
| [CommandPalette](examples/panels.md#commandpalette) | 按名称、标识和 `keywords` 检索，方向键选中、回车执行。只有显式启用 `shortcut` 才接管 Ctrl 或 Command 加 K。最近使用记录保留在本次挂载中。 |

## 验收要点

- 在按下、展开和回收过程中切换组件或卸载，确认没有延迟回调改变下一个示例。输入法组字时按回车不应执行搜索结果。
- 启用系统的减少动态效果选项，确认按钮仍能激活、菜单能收起、回调次数一致。强制颜色模式下使用系统滚动条。
- 更换可采样的图片与动态背景，观察滑块、透明数字和液滴。关闭 WebGL 后，部分效果采用 Canvas、SVG 或 CSS，液滴分合仍保留连续轮廓。具体能力见[材质说明](material.md#渲染与降级)。
