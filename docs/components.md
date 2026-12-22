# TideGlass 组件与动效手册

[运行组件预览](preview.md#组件预览) · [交互与转场](interactions.md) · [材质设置](material.md) · [控制中心布局与接入](control-center.md) · [本地安装和开发](development.md) · [276 份完整示例](examples.md) · [反馈场景](feedback.md) · [传输队列](transfer.md)

[按预览目录查看组件](inventory.md) · [动效参数与验收](motion.md) · [体验上传流程](preview.md#模拟上传)

## 先选择你希望用户感知的状态

| 使用场景 | 组件 | 状态由谁控制 |
| --- | --- | --- |
| 表单拒绝输入，保留焦点 | MotionCue、ValidationFeedback | 应用决定错误原因，触发一次轻震并显示可读提示 |
| 需要异步提交、失败重试和取消 | ActionButton | 应用提供接收 AbortSignal 的任务，组件处理按钮状态 |
| 收藏或加入清单 | FlyToTarget、RollingNumber、ReactionButton | 先更新业务数量，再触发视觉反馈 |
| 紧凑的输入或消息状态 | TypingIndicator、SendFeedback、NotificationFeedback | 消息和回执由应用提供 |
| 保存中，让用户知道按钮已响应 | Button | 应用设置 loading，操作完成后恢复 |
| 知道上传或下载的百分比 | LiquidProgress | 应用传入 0 到 100，100 表示进度完成 |
| 没有可靠的完成时间 | LiquidLoader，或省略 value 的 LiquidProgress | 应用移除加载器，或切换到确定进度 |
| 列表卡片还未到达视口 | LazyReveal | 组件观察位置，应用提供内容、就绪与错误状态 |
| 用户等待身份验证结果 | FaceFeedback | 应用明确传入 idle、scanning、success 或 error |
| 在照片上显示透明时钟和文字 | [GlassText](examples/glass.md#glasstext) | 传入 `text`，时钟数字可选 `face="clock"`，标记背后的媒体 |
| 在同一界面切换设备控制布局 | [ControlPanel](control-center.md) | 应用提供状态和操作处理，材质在共同父节点上设置 |
| 调节局部画面亮度 | Brightness | 组件输出 0 到 100 的整数，应用决定这个值作用在哪里 |
| 拖动放大镜查看背景细节 | TideLens | 组件管理拖动边界、释放、回弹与键盘反馈 |
| 需要用户确认操作 | Dialog | 应用确认或取消，支持 Escape 与点击外部关闭 |
| 带标题、正文、操作区的复杂表单 | Modal 与其子组件 | 应用提供各区域内容与操作逻辑 |

## 动效入口

React 使用 `@tideglass/react/motion`，Vue 使用 `@tideglass/vue/motion`。两个入口各导出 48 个组件，与主入口的同名组件共用实现。使用这些子路径不需要额外安装第三个包。

完整动效入口由[共享名单](../scripts/motion-components.mjs)维护。状态、表单、消息、传输与恢复流程见[动效反馈手册](feedback.md)。

### Brightness

竖直原生范围控件，上移增亮、下移减暗。可拖动、点选或用键盘调整。非受控模式传 defaultValue，默认 60。受控模式传 value。React 用 onValueChange，Vue 用 v-model:value 或 valueChange。label 设置读屏名称，disabled 禁用。对超出范围的值进行截断。

可以通过 `--tg-bright-width`、`--tg-bright-height` 调整尺寸。组件目录根据数值调整背景遮罩，从不修改设备设置。若需调整宿主应用亮度，请在业务层绑定实际显示目标。

### FaceFeedback

| state | 呈现 | 进入条件 |
| --- | --- | --- |
| idle | 面容轮廓 | 尚未开始 |
| scanning | 扫描线 | 验证请求开始 |
| success | 圆形玻璃与绘制的勾号 | 业务层明确返回成功 |
| error | 叉号与轻微横向摆动 | 验证失败，或应用将超时映射到此状态 |

组件只显示结果。没有相机访问、图像存储或身份识别逻辑。label 可覆盖读屏文案。通过 `--tg-face-size` 调整尺寸。真实流程中应等待业务结果，不能用示例的定时器决定是否成功。

### LiquidLoader 和 LiquidProgress

LiquidLoader 有 label 和 paused 两个属性。适合表示持续等待，完成后由应用卸载。通过 `--tg-loader-size` 调整尺寸。LiquidProgress 的 value 为 0 时轨道为空，省略时水滴沿轨道往返，传入百分比时平滑更新。读屏可获取当前进度，未知进度时省略 aria-valuenow。通过 `--tg-track-height`、`--tg-accent` 和 `--tg-complete` 调节高度、进度色和完成色。对失败的请求，应展示明确的错误或重试操作。

### ResultFeedback 和 RetryState

用 ResultFeedback 的 state 表示 success、error 或 cancelled，message 可覆盖默认文案。服务器确认写入后再显示成功。取消时停止旧任务，忽略晚到的回调。

RetryState 的 message 说明失败原因，retryLabel 设置按钮文案。React 使用 onRetry，Vue 监听 @retry。应用发起重试时立即把 pending 设为 true，按钮会保持禁用。成功后用结果组件替换它，失败后更新原因并恢复按钮。可在[上传演示](preview.md#模拟上传)中模拟中断并重试。

### LazyReveal

默认开启 lazy，首次进入视口触发 React 的 onEnter 或 Vue 的 enter，并停止观察。默认 rootMargin 为 0px，可传入 160px 等有效值提前触发。不支持 IntersectionObserver 的环境会在组件挂载后触发。lazy 为 false 时直接进入。ready 默认 true。如果需要发起异步请求，将 ready 初值设为 false，完成后设为 true。内容只在已经进入且 ready 为真且 error 为假时挂载。

等待、成功和失败共用同一块玻璃。内容显现时表面轻弹，失败时短暂横向回弹。成功内容保持应用传入的结构，图片需要贴边时可把 `--tg-reveal-padding` 设为 `0`。预览里的勾和文案是应用内容，组件不会给所有图片加一个图标。

默认等待态为玻璃骨架。React 通过 fallback 传入自定义占位，Vue 使用同名插槽。error 为真时呈现错误状态，并在绑定 onRetry 或 @retry 后提供重试按钮。重试处理函数负责清除错误并重新请求。每个实例只触发一次进入事件，切换数据源可更改 key。用 `--tg-placeholder-height` 预留内容高度，避免加载时布局跳动。

### TideLens

放在具备确定尺寸的定位父元素内。将可折射的背景标上 `data-tideglass-backdrop`，传入必填的 label。设置 `--tg-motion` 为 calm、natural 或 elastic 来选择回弹手感。拖动时会约束在父容器内，键盘聚焦后使用空格或回车触发回弹。完整示例和 CSS 在[开发指南](development.md)。

## 浏览与收藏

- [Carousel](examples/browse.md#carousel) 采用从 1 开始的页码。`count` 为总页数，`value` 为当前页。React 用渲染函数，Vue 用作用域插槽。仅挂载当前页和相邻页，需长期保存的编辑状态放在页面外。可滑动、使用方向键或点按页码。
- [FilterChips](examples/browse.md#filterchips) 接收 `items`，每项含 `value` 和 `label`，可带 `count` 和 `disabled`。`limit` 控制最多可选数量。多选结果为字符串数组。
- [TokenField](examples/browse.md#tokenfield) 支持回车确认、粘贴多项、去重与删除。输入法合成时不提交。指定 `name` 后可用 `FormData.getAll` 获取字段值。两种多选控件均支持 `defaultValue`、`value` 与 `onValueChange`，Vue 可以使用 `v-model:value`。
- [UndoNotice](examples/browse.md#undonotice) 的 `message` 描述刚才发生的变化。`onUndo` 或 `@undo` 负责还原实际数据，`onDismiss` 或 `@dismiss` 接收 `close` 或 `timeout`。`duration` 默认为 0，保持可操作。定时关闭时，悬停、聚焦和页面隐藏会暂停计时。相同文案的新动作应使用新的 `key`。

## 文件与传输

[文件上传、单条传输与复制反馈](transfer.md)一节说明如何接入实际请求、处理取消和校验服务端结果。下载任务若只需一个操作按钮，可选 [DownloadButton](feedback.md)。

## 导航与手势

| 组件 | 默认行为 | 可调选项 |
| --- | --- | --- |
| [Tabs](examples/navigation.md#tabs) | 首次激活才挂载面板，切走后保留输入。方向键、Home 和 End 可切换面板 | `activation="manual"` 让键盘先移动焦点，回车或空格确认。`lazy=false` 预先挂载内容 |
| [Tooltip](examples/navigation.md#tooltip) | 悬停或聚焦显示简短提示，Esc 收起 | `text` 提供说明。`delay` 默认为 420 毫秒。操作入口请用菜单或弹出层 |
| [LongPressMenu](examples/navigation.md#longpressmenu) | 按住可滑动选择，支持方向键、菜单键和 Shift + F10 | `items` 接收菜单项或分隔线。`delay` 默认 440 毫秒 |
| [PressSurface](examples/navigation.md#presssurface) | 原生按钮语义，按下和松开时形变 | `disabled`、`type` 与点击回调。只装饰已有按钮时可用 [MotionCue](feedback.md) |
| [EdgeStretch](examples/navigation.md#edgestretch) | 滚动到顶部或底部时允许继续轻拉，放手回弹 | `maxDistance` 默认 68 像素。应用在外层提供可滚动高度 |

## 输入与列表

React 受控值使用 value 和 onValueChange，Vue 使用 v-model:value。LoadMore 与 Ripple 也可从 motion 入口导入。

| 预览 | 使用说明 |
| --- | --- |
| [LiquidKeyboard · 液态键盘](examples/fields.md#liquidkeyboard) | layout 默认为 text，可切换 numeric。onKey 或 @key 传出字符、空格或命令 Backspace、Enter、Clear。Shift 仅影响下一次输入。 |
| [PasscodeInput · 数字密码](examples/fields.md#passcodeinput) | length 限 4 至 8 位，默认 6。keypad 可显示数字键盘，原生密码框仍可粘贴。onComplete 或 @complete 收到数字字符串，保留前导零。应用负责验证与清空，避免把输入写入日志。 |
| [Calendar · 月历](examples/fields.md#calendar) | 使用本地 YYYY-MM-DD，min 和 max 包含边界。方向键按天和周移动，Home 和 End 定位周首尾，PageUp 和 PageDown 翻月，回车选中。 |
| [TextArea · 多行输入](examples/fields.md#textarea) | 默认 3 行至 8 行，rows 和 maxRows 控制自动增高范围。超出范围后内部滚动，maxLength 启用原生长度限制和计数。支持 readOnly。 |
| [Pagination · 分页](examples/fields.md#pagination) | total 为总页数，从第 1 页开始。总页数变小时展示最近的有效页，受控时由调用方同步更新 value。 |
| [LoadMore · 加载更多](examples/fields.md#loadmore) | 滚动到底部附近或点击按钮调用 load。设置 pull 可改为下拉加载历史记录。应用在 Promise 完成前更新列表，到末页传 done。请求失败时保留重试按钮。 |
| [ReorderList · 拖拽排序](examples/fields.md#reorderlist) | 传入含唯一 id 和 label 的数组。松手提交新数组，Esc 取消。聚焦手柄后可用上下键、Home 和 End 调整。 |
| [Ripple · 水波折射](examples/fields.md#ripple) | 按钮以 label 提供可访问名称。用 data-tideglass-backdrop 标记同源图片或可读画布。背景不可读时使用透明模糊。通过 --tg-ripple-height 设置响应高度。 |

## 液态与形变

| 预览 | 接入与操作 |
| --- | --- |
| [Dock · 弹性 Dock 栏](examples/liquid.md#dock) | 每个项目提供唯一的 value、label 和可选的 icon。传入当前 value，在 onSelect 或 @select 中更新选中项。左右键移动焦点，Home 和 End 跳转首尾，回车激活。 |
| [RangeSlider · 区间滑杆](examples/liquid.md#rangeslider) | 传入 value 或 defaultValue 数对。min、max 和 step 默认为 0、100 和 1。两个端点分别接受方向键、Home、End 和翻页键。React 监听 onValueChange，Vue 用 v-model:value。 |
| [TimerDial · 计时圆盘](examples/liquid.md#timerdial) | duration 默认为 90 秒，max 默认为 300 秒。拖动刻度设定时间，方向键调节一秒。暂停保留不足一秒的余量。修改 duration 或 max 会重置，结束后触发一次 onFinish 或 @finish。网页在后台时，完成回调可能延后到恢复执行时。 |
| [LiquidMerge · 液滴融合](examples/liquid.md#liquidmerge) | value 或 defaultValue 为 0 至 100，拖动端点或用方向键调节。可从主入口或 motion 子路径导入。以 data-tideglass-backdrop 标记同源图片或可读画布，无法取样时回退到透明模糊。 |
| [Popover · 悬浮气泡](examples/liquid.md#popover) | label 设置触发按钮，title 可指定独立标题。正文使用子内容或默认插槽。点击外部、移走焦点或按 Esc 关闭。 |
| [SharedSurface · 跨容器形变](examples/liquid.md#sharedsurface) | 设置 label、可选 title 和 artwork。缩略卡片展开为模态详情，关闭时重新测量起点并返回。与 Popover 一样，可用 onOpenChange 或 @open-change 监听。 |

## 移动与媒体

从组件库主入口导入下列组件。React 与 Vue 用同一套手势和音频逻辑。[双框架示例](examples.md)提供可复制的最小用法。

| 预览 | 使用方式 |
| --- | --- |
| [DynamicIsland · 灵动岛](examples/mobile.md#dynamicisland) | 用 label、status 和可选 artwork 显示摘要，将详情放在子内容或默认插槽里。点击、长按 450 毫秒或按回车展开，Esc 收起。openChange 报告展开状态。倒计时由宿主管理。 |
| [MusicPlayer · 音乐播放器](examples/mobile.md#musicplayer) | tracks 接收含 src、title 和可选 artist、artwork 的曲目数组。播放中切歌会继续播放，暂停时切歌保持暂停，多首曲目播完后循环切换。trackChange 返回从 0 开始的曲目序号。卸载时停止并释放音源。 |
| [MediaScrubber · 媒体时间轴](examples/mobile.md#mediascrubber) | value、duration、buffered 单位为秒。拖动只预览，松手提交，手势取消后回到外部值。用 React 的 onSeek 或 Vue 的 @seek 更新位置。未知时长禁用操作。 |
| [SwipeActions · 滑动删除](examples/mobile.md#swipeactions) | 左滑露出操作，右滑或 Esc 关闭。可通过“更多操作”进入。点击删除才触发 onDelete 或 @delete。deleteLabel 可替换文案。宿主负责删除记录和撤销。 |
| [ActionSheet · 底部操作抽屉](examples/mobile.md#actionsheet) | 传入 title、可选 message 和 actions。每个选项包含 label、onSelect，可设 disabled 或 destructive。用 open 与 onOpenChange 或 v-model:open 控制显示。打开后优先聚焦取消。 |
| [ImageViewer · 图片查看器](examples/mobile.md#imageviewer) | images 为带有 src、alt 的列表。React 传入 open、index、onOpenChange 和 onIndexChange，Vue 绑定 v-model:open 与 v-model:index。原始比例下左右滑动或用方向键切图，双击或按 2× 放大后可滚动，Esc 退出。 |

[ContextMenu](examples/layout.md#contextmenu) 支持右键、长按、菜单键和 Shift + F10。内容没有可聚焦元素时，给触发区域设置 tabindex 为 0。

灵动岛展示网页内的任务状态。预览站只在打开播放器时生成两段 12 秒短曲。实际接入时替换为自己的音源和图片。交互参考 Apple 的[实时活动指南](https://developer.apple.com/design/human-interface-guidelines/live-activities)和[操作表指南](https://developer.apple.com/design/human-interface-guidelines/action-sheets/)。

## 控制与手势

- [控制中心](examples/gestures.md#controlpanel) 支持 `ios18`、`ios26` 和 `compact`。四个常用字段依旧可用。可在[控制中心指南](control-center.md)查看手势、编辑方式、事件与数据约定。
- [日期滚轮](examples/gestures.md#datepicker) 接收 YYYY-MM-DD。默认提供 1900 至 2100 年，min 和 max 限制可选范围。初始值默认取本地当天。跨月、跨年时选择当月有效的最近日期。服务端渲染时可指定初值来避免跨时区差异。
- [时间滚轮](examples/gestures.md#timepicker) 使用 24 小时制 HH:mm，默认 12:00。minuteStep 为整除 60 的正整数，不合法时按 1 分钟处理。两种滚轮都支持拖动、滚动、点选、方向键、Home 和 End。
- [长按展开](examples/gestures.md#longpress) 默认按住 450 毫秒展开。也可以点按、使用空格或回车。按 Escape 收起并恢复焦点。内容放入 children 或默认插槽。
- [下拉刷新](examples/gestures.md#pulltorefresh) 在列表顶部下拉，看到“松开刷新”再释放。提供 onRefresh 或 @refresh，开始请求时将 refreshing 置为 true，结束后恢复。失败时由应用显示重试入口。
- [动态通知](examples/gestures.md#toast) 依次展示 messages 中的非空消息，同文案合并。默认 3200 毫秒后请求关闭，悬停、聚焦或页面隐藏时暂停。设 duration 为 0 时只允许手动关闭。应用收到 onDismiss 或 @dismiss 后需从数组移除相同文字。

## 系统与媒体

- [音量与静音](examples/media.md#volume) 使用 0 到 100 的数值。传入 value 和 onValueChange 或 Vue 的 v-model:value 可控制音量。再次点按扬声器恢复本次挂载中最近的非零音量。不会读写设备音量。
- [媒体控制](examples/media.md#nowplaying) 接受 title、artist、artwork、playing、buffering。由宿主处理 previous、toggle 和 next 事件，React 对应 onPrevious、onToggle 和 onNext。缓冲时按钮暂时不可用。演示仅切换状态。
- [连接状态](examples/media.md#connectivity) 接受 online、offline 和 connecting。离线时设置 retryable 并绑定 retry。应用负责实际连接与取消。
- [电量指示](examples/media.md#battery) 接受 value 与 charging。未提供有效数值时显示未知。低电量阈值为 20%。

## 信息与导航

[分页指示](examples/content.md#pagecontrol) 使用从 1 开始的页码，count 表示总页数，value 指向当前页。用方向键、Home 和 End 切换，页数较多时只显示当前页附近的九个点。Card 可组合封面、标题和操作。Accordion 支持 defaultOpen 或受控的 open，Vue 可用 v-model:open。Badge 省略 value 时显示圆点。Banner 的关闭事件由应用处理。

## 加载与状态

[环形进度](examples/indicators.md#progressring) 的 value 为百分比，未提供时代表未知进度。Skeleton 用 lines 和 avatar 设置占位布局。EmptyState 的 kind 可选 empty、search、error。传入 actionLabel 并监听 action 以接入重试或清除筛选。

## 交互与转场

[新增组件指南](interactions.md)列出水滴操作、图像与定位、手势与转场、窗口与系统四组的主要参数。需要连续拖动、连点打断或键盘替代时，可先做[连续动作](interactions.md#试试这些连续动作)检查。

## 应用级组件

新增组件没有单独的材质系统；布局和控件采用共享样式、玻璃表面及系统减少动效偏好。大数据列表和表格只为容器使用玻璃效果，避免为每一行创建独立的折射层。

| 分组 | 内容与示例 |
| --- | --- |
| 基础控件 | [头像、头像组、评分、数值输入、悬浮信息卡片](examples/advanced-controls.md) |
| 工作区 | [分割面板、页面栈、日期范围、停靠布局](examples/workspace-layout.md) |
| 结构化数据 | [表格、数据表、树、虚拟列表](examples/data-components.md) |
| 消息与可视化 | [消息滚动、图表](examples/message-chart.md) |

React 与 Vue 各有独立组件适配，交互逻辑和样式尽量复用。表格和图表由应用传入数据，不代替业务 API、鉴权或持久化服务。

## 公开导出清单

React 和 Vue 的运行时导出名称一致。共 165 个名称，其中包含组合组件的子部件和 useSidebar，数量不能直接当作独立组件数量。

| 分组 | 导出 |
| --- | --- |
| 新增基础控件 | Avatar、AvatarGroup、Rating、NumberInput、HoverCard |
| 工作区与导航 | Resizable、NavStack、DateRangePicker、DockLayout |
| 数据与目录 | Table、DataTable、Tree、VirtualList |
| 消息与图表 | MessageScroller、Chart |
| 状态反馈 | SendFeedback、SaveFeedback、SyncFeedback、NetworkFeedback、ValidationFeedback、LockFeedback、ScanFeedback、DeleteFeedback、NotificationFeedback |
| 动效工具 | MotionCue、RollingNumber、FlyToTarget、ActionButton |
| 操作与消息 | ReactionButton、HoldToConfirm、DownloadButton、TypingIndicator、VoiceActivity、DropletBurst |
| 浏览与收藏 | Carousel、FilterChips、TokenField、UndoNotice |
| 文件与传输 | FileUpload、TransferStatus、CopyFeedback |
| 导航与手势 | Tabs、Tooltip、LongPressMenu、PressSurface、EdgeStretch |
| 材质与动效 | Glass、GlassText、TideLens、Brightness、FaceFeedback、LiquidLoader、LiquidProgress、LazyReveal |
| 基础反馈 | Progress、Spinner、ResultFeedback、RetryState、EmptyState、ProgressRing、Skeleton |
| 输入与列表 | LiquidKeyboard、PasscodeInput、Calendar、TextArea、Pagination、LoadMore、ReorderList、Ripple |
| 液态与形变 | Dock、RangeSlider、TimerDial、LiquidMerge、Popover、SharedSurface |
| 移动与媒体 | DynamicIsland、MusicPlayer、MediaScrubber、SwipeActions、ActionSheet、ImageViewer |
| 控制与手势 | ControlPanel、DatePicker、TimePicker、LongPress、PullToRefresh、Toast |
| 系统与媒体 | Volume、NowPlaying、Connectivity、Battery |
| 信息与导航 | Card、PageControl、Accordion、Banner、Badge |
| 输入与选择 | Button、Checkbox、Combobox、Input、RadioGroup、SearchField、SegmentedControl、Select、Slider、Stepper、Switch |
| 浮层 | ContextMenu、Dialog、Menu、Sheet、Modal、ModalAction、ModalBody、ModalClose、ModalFooter、ModalHeader、ModalTitle |
| 导航与滚动 | TabBar、Toolbar、ToolbarTitle、ScrollArea |
| 侧栏结构 | Sidebar、SidebarContent、SidebarFooter、SidebarHeader、SidebarInset、SidebarProvider、SidebarSeparator、SidebarTrigger、useSidebar |
| 侧栏分组 | SidebarGroup、SidebarGroupAction、SidebarGroupContent、SidebarGroupLabel |
| 侧栏菜单 | SidebarMenu、SidebarMenuAction、SidebarMenuBadge、SidebarMenuButton、SidebarMenuItem、SidebarMenuSub、SidebarMenuSubButton、SidebarMenuSubItem |
| 水滴操作 | FloatingMenu、LiquidBadge、SwipeConfirm |
| 图像与定位 | Magnifier、ColorPicker、ImageCompare、ScrollIndicator、IndexBar |
| 手势与转场 | VoiceRecorder、MessageBubble、MagneticDrop、LiquidSteps、CollectButton、MorphButton、RippleTransition、Dissolve |
| 窗口与系统 | NotificationCenter、SharePanel、FloatingWindow、CollapsingHeader、LockScreen、CommandPalette |

## 组件组合示例

1. **先打通一个实际流程。** 用 Button → LiquidLoader → LiquidProgress → 成功反馈或失败重试，验证异步、键盘焦点、重复点击、禁用和取消行为。接入时先从预览站的 138 个交互示例中选择。
2. **补齐列表反馈。** 把 Skeleton、EmptyState 和 RetryState 接入同一列表，确认成功、无结果、失败和重试互斥。列表顶部可加入 PullToRefresh，异步任务结束后可用 Toast 反馈结果。
3. **组合媒体控制。** 用 NowPlaying、Volume 和 Sheet 组织播放面板。需要真实音源时用 MusicPlayer，独立时间轴用 MediaScrubber。
4. **公开发布前验证真实设备。** 检查触控拖动与页面滚动是否冲突、浅色与深色对比、键盘与读屏、减少动态效果、弱 GPU 设备、多个并发动效以及浏览器差异。当前已验证开发环境与内置浏览器，没有做跨设备认证。

## 每个新增组件的完成条件

两种框架都有示例和类型声明。针对适用的状态覆盖初始、进行中、成功、失败、重试、禁用、取消和卸载。组件不替应用决定业务结果。明确输入输出、键盘操作与减少动画时的行为。运行组件测试，再检查真实安装包能否在应用中导入。
