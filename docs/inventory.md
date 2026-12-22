# TideGlass 组件清单

[运行预览](preview.md) · [同屏动效演示](preview.md#同屏动效演示) · [动效规范](motion.md) · [组件用法](components.md)

React 和 Vue 各有 165 个运行时导出，按预览目录分为 138 组。点击名称可查看两套框架的代码。

| 目录 | 名称 | 组件 | 试一试 |
| --- | --- | --- | --- |
| 新增基础控件 | [头像](examples/advanced-controls.md#avatar) | Avatar | 切换头像大小和人物，检查无照片时的姓名缩写 |
| 新增基础控件 | [头像组](examples/advanced-controls.md#avatargroup) | AvatarGroup | 增减展示人数，查看玻璃头像堆叠与溢出计数 |
| 新增基础控件 | [星级评分](examples/advanced-controls.md#rating) | Rating | 点击或使用方向键评分，观察星星的玻璃按压 |
| 新增基础控件 | [数值输入](examples/advanced-controls.md#numberinput) | NumberInput | 输入小数、点击加减或按方向键，试试超过上限后的校正 |
| 新增基础控件 | [悬浮信息卡](examples/advanced-controls.md#hovercard) | HoverCard | 悬停或聚焦联系人显示详情，点击触屏或按 Escape 操作 |
| 工作区与导航 | [可调分栏](examples/workspace-layout.md#resizable) | Resizable | 拖动中间握柄或按方向键，改变左右栏宽度 |
| 工作区与导航 | [导航堆栈](examples/workspace-layout.md#navstack) | NavStack | 进入相册或详情后，点击返回逐级导航 |
| 工作区与导航 | [日期范围](examples/workspace-layout.md#daterangepicker) | DateRangePicker | 选择开始和结束日期，可跨月份并用键盘移动光标 |
| 工作区与导航 | [停靠工作区](examples/workspace-layout.md#docklayout) | DockLayout | 将手记或相册标签拖到其他区域，也可用下拉选择移动；拖划分隔把手 |
| 数据与目录 | [玻璃表格](examples/data-components.md#table) | Table | 查看不同景点的评分和区域，窄屏时可横向浏览 |
| 数据与目录 | [可交互数据表格](examples/data-components.md#datatable) | DataTable | 输入“海岸”筛选结果；点按评分列排序；拖动列边界或聚焦后按方向键调整宽度 |
| 数据与目录 | [树形目录](examples/data-components.md#tree) | Tree | 展开文件夹、选择景点；使用方向键、Home/End、回车导航 |
| 数据与目录 | [万条虚拟列表](examples/data-components.md#virtuallist) | VirtualList | 滚动万条记录，只绘制可见范围和少量缓冲项目 |
| 消息与图表 | [聊天消息滚动](examples/message-chart.md#messagescroller) | MessageScroller | 上滑查看以前的聊天，然后加载历史或添加新消息；返回最新可清除未读 |
| 消息与图表 | [液态数据图表](examples/message-chart.md#chart) | Chart | 点击任意数据点查看数值；可用方向键切换，试试折线、柱状图和空状态 |
| 窗口与系统 | [通知中心](examples/panels.md#notificationcenter) | NotificationCenter | 点按展开通知，左右滑动清除单条，或清空整组 |
| 窗口与系统 | [分享面板](examples/panels.md#sharepanel) | SharePanel | 打开面板，选择联系人或操作后收起 |
| 窗口与系统 | [悬浮小窗](examples/panels.md#floatingwindow) | FloatingWindow | 按住标题拖动，松手贴边。试试最小化和还原 |
| 窗口与系统 | [收缩标题栏](examples/panels.md#collapsingheader) | CollapsingHeader | 滚动手记，看大标题平滑收起。点加号增加条目 |
| 窗口与系统 | [玻璃锁屏](examples/panels.md#lockscreen) | LockScreen | 切换播放状态、轻点快捷操作，或从底部横条上滑 |
| 窗口与系统 | [命令面板](examples/panels.md#commandpalette) | CommandPalette | 点按或按 Ctrl / ⌘ + K，搜索命令后用方向键选择 |
| 手势与转场 | [按住说话](examples/transitions.md#voicerecorder) | VoiceRecorder | 按住开始，上滑取消；也可以按回车开始与结束 |
| 手势与转场 | [消息气泡](examples/transitions.md#messagebubble) | MessageBubble | 发送一条消息，模拟发送失败后可直接重试 |
| 手势与转场 | [磁吸拖放](examples/transitions.md#magneticdrop) | MagneticDrop | 把左侧照片拖入收藏夹，在外面松手会弹回 |
| 手势与转场 | [液态步骤条](examples/transitions.md#liquidsteps) | LiquidSteps | 点击步骤切换进度，或按顺序走完整个流程 |
| 手势与转场 | [收藏反馈](examples/transitions.md#collectbutton) | CollectButton | 点击书签，观察收藏和取消时的形变 |
| 手势与转场 | [播放图标形变](examples/transitions.md#morphbutton) | MorphButton | 点按播放与暂停，或切换为停止图标 |
| 手势与转场 | [水波转场](examples/transitions.md#rippletransition) | RippleTransition | 轻点卡片任意位置，下一页从触点向外展开 |
| 手势与转场 | [水滴消散](examples/transitions.md#dissolve) | Dissolve | 让卡片散开成水珠，动画中可再次点击反向聚合 |
| 图像与定位 | [水滴放大镜](examples/images.md#magnifier) | Magnifier | 按住图片或文字移动，松开收回。键盘用回车和方向键 |
| 图像与定位 | [玻璃取色器](examples/images.md#colorpicker) | ColorPicker | 拖动查看像素，松手保留色值。按住 Shift 可微调 |
| 图像与定位 | [图片对比](examples/images.md#imagecompare) | ImageCompare | 拖动玻璃分隔钮比较两侧，也可以使用方向键 |
| 图像与定位 | [液态滚动指示器](examples/images.md#scrollindicator) | ScrollIndicator | 滚动旅行清单，也可以拖动右侧的玻璃滑块 |
| 图像与定位 | [快速索引](examples/images.md#indexbar) | IndexBar | 拖动右侧字母快速定位，或用键盘输入首字母 |
| 水滴操作 | [液态悬浮菜单](examples/pull-actions.md#floatingmenu) | FloatingMenu | 点按加号展开四颗水滴，选择操作或按 Esc 收回 |
| 水滴操作 | [水滴未读角标](examples/pull-actions.md#liquidbadge) | LiquidBadge | 拖动右上角的数字，近处松手回弹，拉远后松手清除 |
| 水滴操作 | [滑动确认](examples/pull-actions.md#swipeconfirm) | SwipeConfirm | 拖动透明滑块到最右侧后松手，或聚焦后按回车 |
| 动效反馈 | [消息送达](examples/feedback.md#sendfeedback) | SendFeedback | 发送消息时纸飞机起飞，对方确认接收后再显示双勾。发送失败可就地重试。 |
| 动效反馈 | [自动保存](examples/feedback.md#savefeedback) | SaveFeedback | 编辑文档后显示云端写入状态，只有保存接口确认后才显示已保存。 |
| 动效反馈 | [双向同步](examples/feedback.md#syncfeedback) | SyncFeedback | 同步期间双箭头转动，收到结果后停下。可放在刷新按钮或文件列表旁。 |
| 动效反馈 | [网络恢复](examples/feedback.md#networkfeedback) | NetworkFeedback | 重新连接时信号由近及远。请用业务服务的实际连接结果更新状态。 |
| 动效反馈 | [输入校验](examples/feedback.md#validationfeedback) | ValidationFeedback | 异步校验返回后呈现结果。用 label 给出具体原因，输入修正后可以再次校验。 |
| 动效反馈 | [解锁反馈](examples/feedback.md#lockfeedback) | LockFeedback | 解锁成功时锁梁抬起，失败时保持闭合。演示不读取凭证或操作设备。 |
| 动效反馈 | [扫描识别](examples/feedback.md#scanfeedback) | ScanFeedback | 扫描时指示线来回经过定位框，识别后缩紧并描出勾号。演示不调用摄像头。 |
| 动效反馈 | [移入回收站](examples/feedback.md#deletefeedback) | DeleteFeedback | 纸张落入回收站并合盖。适合与 UndoNotice 组合，示例不移除真实文件。 |
| 动效反馈 | [通知提醒](examples/feedback.md#notificationfeedback) | NotificationFeedback | 收到新提醒时铃铛摆动一次，静音后显示斜杠。演示不发声、不申请通知权限。 |
| 动效工具 | [通用动效](examples/motion-tools.md#motioncue) | MotionCue | 点按中央按钮，或切换六种反馈。试试连续点击，观察回弹和轻震 |
| 动效工具 | [数字滚动](examples/motion-tools.md#rollingnumber) | RollingNumber | 从 999 开始加减，查看进位和退位。切换到小数后还能按分位调整 |
| 动效工具 | [水滴飞入](examples/motion-tools.md#flytotarget) | FlyToTarget | 将地点加入行程，水滴会飞向右上角的计数器。也可以切换目标方向 |
| 动效工具 | [异步操作按钮](examples/motion-tools.md#actionbutton) | ActionButton | 提交行程，等待中可取消。勾选模拟失败后再次点击即可重试 |
| 操作与消息 | [喜欢与收藏](examples/messages.md#reactionbutton) | ReactionButton | 点按喜欢，再次点按取消。选择心形、星标或书签，对比水滴散开和回弹 |
| 操作与消息 | [按住确认](examples/messages.md#holdtoconfirm) | HoldToConfirm | 按住 0.9 秒完成。提前松开或移出按钮会取消，键盘可以按住空格或回车 |
| 操作与消息 | [下载按钮](examples/messages.md#downloadbutton) | DownloadButton | 点击下载、暂停、继续，试试断开后重试。示例完全在本地运行 |
| 操作与消息 | [正在输入](examples/messages.md#typingindicator) | TypingIndicator | 三个小水滴依次抬起。暂停或模拟消息到达，查看从等待到正文的过渡 |
| 操作与消息 | [语音电平](examples/messages.md#voiceactivity) | VoiceActivity | 点按模拟说话，观察水滴随音量伸缩。演示没有开启麦克风 |
| 操作与消息 | [水滴散开](examples/messages.md#dropletburst) | DropletBurst | 点按中心触发一次水滴散开。连续点击可从头播放，切换背景观察水滴折射 |
| 浏览与收藏 | [横滑分页](examples/browse.md#carousel) | Carousel | 左右滑动收藏卡片，拖动圆点切页。点心形可移出并撤销，也能编辑标签 |
| 浏览与收藏 | [条件筛选](examples/browse.md#filterchips) | FilterChips | 选择一个或多个标签筛选行程，再次点按取消。最多同时选择两个 |
| 浏览与收藏 | [标签输入](examples/browse.md#tokenfield) | TokenField | 输入文字后按回车，或一次粘贴多个逗号分隔的标签。留空后按退格键可选中末项 |
| 浏览与收藏 | [可撤销提示](examples/browse.md#undonotice) | UndoNotice | 移出收藏后可以撤销。默认不设倒计时，关闭提示后可重新收藏 |
| 文件与传输 | [文件上传](examples/files.md#fileupload) | FileUpload | 点按文件右侧的开始按钮，或从电脑拖入文件。可模拟中断、重试、查看完成清单 |
| 文件与传输 | [传输进度](examples/files.md#transferstatus) | TransferStatus | 继续当前任务，观察从 100% 到确认完成的状态变化 |
| 文件与传输 | [复制反馈](examples/files.md#copyfeedback) | CopyFeedback | 复制示例文字，或模拟剪贴板不可用时的手动复制 |
| 导航与手势 | [标签面板](examples/navigation.md#tabs) | Tabs | 在手记中输入文字，切换标签后再回来。方向键移动，Home 和 End 跳转 |
| 导航与手势 | [文字提示](examples/navigation.md#tooltip) | Tooltip | 悬停或用 Tab 聚焦按钮，按 Esc 关闭提示 |
| 导航与手势 | [长按操作菜单](examples/navigation.md#longpressmenu) | LongPressMenu | 按住按钮滑向菜单，松手选中。也可以点按或用方向键打开 |
| 导航与手势 | [弹性按压](examples/navigation.md#presssurface) | PressSurface | 按住后向不同方向轻拖，松开观察回弹 |
| 导航与手势 | [边界拉伸](examples/navigation.md#edgestretch) | EdgeStretch | 在顶部向下拖或在底部向上拖，松开后列表回到原位 |
| 输入与列表 | [液态键盘](examples/fields.md#liquidkeyboard) | LiquidKeyboard | 点按输入，⇧ 切换下一键的大小写 |
| 输入与列表 | [数字密码](examples/fields.md#passcodeinput) | PasscodeInput | 用示例数字试输 6 位，请勿填写真实密码 |
| 输入与列表 | [月历](examples/fields.md#calendar) | Calendar | 翻月查看，点选日期或用方向键移动后按回车 |
| 输入与列表 | [多行输入](examples/fields.md#textarea) | TextArea | 换行时自动增高，超过六行后可内部滚动 |
| 输入与列表 | [分页](examples/fields.md#pagination) | Pagination | 切换页码，试试在末页缩减总页数 |
| 输入与列表 | [加载更多](examples/fields.md#loadmore) | LoadMore | 从顶部下拉载入更早的章节，也可切换到底部加载 |
| 输入与列表 | [拖拽排序](examples/fields.md#reorderlist) | ReorderList | 拖动左侧手柄，松开保存，按 Esc 取消 |
| 输入与列表 | [水波折射](examples/fields.md#ripple) | Ripple | 在画面不同位置连续点按，观察背景纹理的偏移 |
| 液态与形变 | [弹性 Dock 栏](examples/liquid.md#dock) | Dock | 移动指针观察相邻图标，点按切换，也可用方向键选择 |
| 液态与形变 | [区间滑杆](examples/liquid.md#rangeslider) | RangeSlider | 分别拖动两个端点，或按 Tab 后用方向键调整 |
| 液态与形变 | [计时圆盘](examples/liquid.md#timerdial) | TimerDial | 沿圆周设定时间，开始后可暂停或重置 |
| 液态与形变 | [液滴融合](examples/liquid.md#liquidmerge) | LiquidMerge | 将水滴向中间拖动，观察接触处的折射变化 |
| 液态与形变 | [悬浮气泡](examples/liquid.md#popover) | Popover | 点按打开气泡，切换选项，点击外部或按 Esc 关闭 |
| 液态与形变 | [跨容器形变](examples/liquid.md#sharedsurface) | SharedSurface | 点击缩略卡片展开详情，关闭时回到原位 |
| 移动与媒体 | [灵动岛](examples/mobile.md#dynamicisland) | DynamicIsland | 点按或长按胶囊，展开专注计时器 |
| 移动与媒体 | [音乐播放器](examples/mobile.md#musicplayer) | MusicPlayer | 点播放试听两段短曲，拖动时间轴或切歌 |
| 移动与媒体 | [媒体时间轴](examples/mobile.md#mediascrubber) | MediaScrubber | 拖动预览位置，松开提交，方向键可微调 |
| 移动与媒体 | [滑动删除](examples/mobile.md#swipeactions) | SwipeActions | 左滑一行或点更多，确认删除后可撤销 |
| 移动与媒体 | [底部操作抽屉](examples/mobile.md#actionsheet) | ActionSheet | 打开抽屉选择草稿操作，也可以下滑取消 |
| 移动与媒体 | [图片查看器](examples/mobile.md#imageviewer) | ImageViewer | 点开图片，左右滑动切换，双击放大或还原 |
| 控制与手势 | [控制中心](examples/gestures.md#controlpanel) | ControlPanel | 上下滑动切换分组，长按展开控制，点左上角加号编辑快捷项 |
| 控制与手势 | [日期滚轮](examples/gestures.md#datepicker) | DatePicker | 滚动或拖动年月日，也可以用方向键调整 |
| 控制与手势 | [时间滚轮](examples/gestures.md#timepicker) | TimePicker | 拖动小时和分钟，切换分钟步长 |
| 控制与手势 | [长按展开](examples/gestures.md#longpress) | LongPress | 按住 450 毫秒展开，也可以点按或用键盘操作 |
| 控制与手势 | [下拉刷新](examples/gestures.md#pulltorefresh) | PullToRefresh | 从列表顶部往下拉，出现松开刷新后释放 |
| 控制与手势 | [动态通知](examples/gestures.md#toast) | Toast | 连续发送通知，悬停或聚焦可暂停计时 |
| 玻璃交互 | [玻璃文字](examples/glass.md#glasstext) | GlassText | 左下角切换本地时间，右下角切换字样。试试在「材质」里改变折射和散射。 |
| 玻璃交互 | [底部导航](examples/glass.md#tabbar) | TabBar | 按住导航项左右拖动，松手切换标签 |
| 玻璃交互 | [下拉菜单](examples/glass.md#menu) | Menu | 点击省略号展开菜单，拖动选择或按 Esc 收起 |
| 玻璃交互 | [玻璃容器](examples/glass.md#glass) | Glass | 按住并移动，观察边缘折射与高光 |
| 基础控件 | [玻璃按钮](examples/controls.md#button) | Button | 按住并拖动按钮，松开后查看保存反馈 |
| 基础控件 | [滑杆](examples/controls.md#slider) | Slider | 拖动滑块，或使用方向键调节音量 |
| 基础控件 | [开关](examples/controls.md#switch) | Switch | 按住滑块，左右拖动观察轨道在玻璃中的弯折 |
| 基础控件 | [分段选择](examples/controls.md#segmentedcontrol) | SegmentedControl | 点击选项，或按住选中项左右滑动 |
| 基础控件 | [步进器](examples/controls.md#stepper) | Stepper | 点按或长按加减按钮，调整份数 |
| 基础控件 | [对话框](examples/controls.md#dialog) | Dialog | 打开对话框，按 Esc 或点击外部关闭 |
| 输入与选择 | [输入框](examples/forms.md#input) | Input | 输入相册名称，点击右侧清除按钮重新填写 |
| 输入与选择 | [搜索框](examples/forms.md#searchfield) | SearchField | 输入城市名筛选，清空后显示全部城市 |
| 输入与选择 | [复选框](examples/forms.md#checkbox) | Checkbox | 选择照片和视频，观察全选框的半选状态 |
| 输入与选择 | [单选组](examples/forms.md#radiogroup) | RadioGroup | 使用方向键切换图片质量，禁用项会被跳过 |
| 输入与选择 | [下拉选择](examples/forms.md#select) | Select | 点击选择图片质量，展开时使用设备原生选项列表 |
| 输入与选择 | [可搜索选择框](examples/forms.md#combobox) | Combobox | 输入城市名或展开列表，使用方向键和回车选择 |
| 系统与媒体 | [媒体控制](examples/media.md#nowplaying) | NowPlaying | 切换曲目或播放状态，预览不播放音频 |
| 系统与媒体 | [音量与静音](examples/media.md#volume) | Volume | 拖动滑杆，点扬声器静音或恢复音量 |
| 系统与媒体 | [电量指示](examples/media.md#battery) | Battery | 比较充电、低电量和未获取到数据的状态 |
| 系统与媒体 | [连接状态](examples/media.md#connectivity) | Connectivity | 模拟断开后点击重试，等待连接恢复 |
| 信息与导航 | [分页指示](examples/content.md#pagecontrol) | PageControl | 点按或左右拖动圆点，也可以用方向键切换页面 |
| 信息与导航 | [内容卡片](examples/content.md#card) | Card | 点击收藏，检查卡片内的独立操作 |
| 信息与导航 | [折叠面板](examples/content.md#accordion) | Accordion | 点击标题或按空格键展开和收起 |
| 信息与导航 | [角标](examples/content.md#badge) | Badge | 切换未读数量，查看圆点、零值和溢出状态 |
| 信息与导航 | [常驻提示](examples/content.md#banner) | Banner | 关闭提示，或再次模拟离线 |
| 面板与布局 | [底部面板](examples/layout.md#sheet) | Sheet | 打开面板，拖动顶部把手切换高度或下滑关闭 |
| 面板与布局 | [复合弹窗](examples/layout.md#modal) | Modal | 打开阅读窗口，滚动长内容后关闭 |
| 面板与布局 | [上下文菜单](examples/layout.md#contextmenu) | ContextMenu | 右键或长按卡片，聚焦后也可按 Shift + F10 |
| 面板与布局 | [工具栏](examples/layout.md#toolbar) | Toolbar | 选择工具，观察当前操作的切换 |
| 面板与布局 | [滚动区域](examples/layout.md#scrollarea) | ScrollArea | 滚动章节列表，或拖动右边的玻璃滑块 |
| 面板与布局 | [侧栏](examples/layout.md#sidebar) | Sidebar | 切换栏目，用侧栏按钮收起或展开目录 |
| 加载与状态 | [环形进度](examples/indicators.md#progressring) | ProgressRing | 在等待、传输和完成之间切换 |
| 加载与状态 | [骨架屏](examples/indicators.md#skeleton) | Skeleton | 切换占位行数，模拟内容就绪 |
| 加载与状态 | [空状态](examples/indicators.md#emptystate) | EmptyState | 切换空状态，点卡片上的操作恢复内容 |
| 加载与状态 | [基础进度条](examples/indicators.md#progress) | Progress | 自定义总数为 8，逐项标记完成 |
| 加载与状态 | [小型加载指示](examples/indicators.md#spinner) | Spinner | 切换小、中、大三种尺寸 |
| 加载与结果 | [液滴加载](examples/loading.md#liquidloader) | LiquidLoader | 暂停或继续播放，观察液滴的聚合与分离 |
| 加载与结果 | [液态进度条](examples/loading.md#liquidprogress) | LiquidProgress | 播放上传进度，或切换到不定进度 |
| 加载与结果 | [懒加载显现](examples/loading.md#lazyreveal) | LazyReveal | 模拟成功或失败，观察同一块玻璃里的内容切换。失败后可点重试 |
| 加载与结果 | [面容验证](examples/loading.md#facefeedback) | FaceFeedback | 选择验证结果，预览扫描和反馈动画 |
| 加载与结果 | [结果反馈](examples/loading.md#resultfeedback) | ResultFeedback | 切换结果，观察当前图形如何替换上一次反馈 |
| 加载与结果 | [失败重试](examples/loading.md#retrystate) | RetryState | 重试期间保留失败原因，连续点击只触发一次 |
| 交互体验 | [亮度调节](examples/system.md#brightness) | Brightness | 上下拖动调节预览亮度，不改变设备设置 |
| 交互体验 | [回弹透镜](examples/system.md#tidelens) | TideLens | 拖动透镜，松手观察回弹 |

## 组合部件及辅助函数

以下导出已计入对应组件组。

- **Modal** 包含 ModalAction、ModalBody、ModalClose、ModalFooter、ModalHeader、ModalTitle。
- **Toolbar** 包含 ToolbarTitle。
- **Sidebar** 包含 SidebarContent、SidebarFooter、SidebarGroup、SidebarGroupAction、SidebarGroupContent、SidebarGroupLabel、SidebarHeader、SidebarInset、SidebarMenu、SidebarMenuAction、SidebarMenuBadge、SidebarMenuButton、SidebarMenuItem、SidebarMenuSub、SidebarMenuSubButton、SidebarMenuSubItem、SidebarProvider、SidebarSeparator、SidebarTrigger、useSidebar。

修改 [组件目录](../playground/src/catalog.js) 后运行 `npm run docs:inventory` 更新本文，再运行 `npm run verify` 核对两端公开导出。
