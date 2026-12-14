const components = import.meta.glob(["./*.tsx", "./*.vue"], { eager: true, import: "default" });
const source = import.meta.glob(["./*.tsx", "./*.vue", "./*-model.ts"], {
  eager: true,
  query: "?raw",
  import: "default",
});
import css from "./feedback.css?raw";
const flows = [
  [
    "Conversation",
    ["SendFeedback", "NotificationFeedback", "TypingIndicator", "ReactionButton"],
    "发消息，等待回复，再点一下喜欢。勾选模拟发送失败可以体验重试。",
  ],
  ["Draft", ["SaveFeedback", "ValidationFeedback"], "修改标题后会自动保存。试试只输入一个字，或模拟写入失败。"],
  ["Connection", ["NetworkFeedback", "SyncFeedback"], "重新连接后会同步相册。试试同步中断开网络，再次连接。"],
  ["Boarding", ["ScanFeedback", "LockFeedback"], "模拟验票，识别成功后开闸。选择模糊票码可体验识别失败和重试。"],
  ["Remove", ["DeleteFeedback", "HoldToConfirm"], "按住移除行程草稿，再撤销操作。即使关闭提示，也可以从回收站还原。"],
  [
    "Bag",
    ["MotionCue", "RollingNumber", "FlyToTarget", "ActionButton", "DropletBurst"],
    "往购物袋里加几件纪念品，试试超过库存后修改数量再核对。示例不会下单。",
  ],
  ["VoiceNote", ["VoiceActivity"], "模拟录一段留言，暂停后继续，或取消发送。不会调用麦克风或上传声音。"],
  ["OfflineMap", ["DownloadButton"], "下载步道地图，暂停后继续。可以模拟校验失败，再重试打开地图。"],
];
export function recipeFor(id, kit) {
  const flow = flows.find(([, ids]) => ids.includes(id));
  if (!flow) return;
  const [name, , hint] = flow;
  const file = name + (kit === "vue" ? ".vue" : ".tsx");
  const path = "./" + file;
  const model = name + "-model.ts";
  const files = [{ file, code: source[path] }];
  if (source["./" + model]) files.push({ file: model, code: source["./" + model] });
  files.push({ file: "feedback.css", code: css });
  return { hint, Component: components[path], files };
}
