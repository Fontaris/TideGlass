import { soundtrack } from "./studio-assets.js";

const clock = '<GlassText text="16:00" face="clock" />';
const word = '<GlassText text="TideGlass" />';
const time = new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const date = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "long" });

function example(label) {
  const photo = 'src="/photo.jpg" data-tideglass-backdrop="" alt=""';
  const content = "\n  " + label + "\n</div>";
  return {
    react:
      '<div style={{position:"relative",display:"grid",placeItems:"center",height:260}}>\n' +
      "  <img " +
      photo +
      ' style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}} />' +
      content,
    vue:
      '<div style="position:relative;display:grid;place-items:center;height:260px">\n' +
      "  <img " +
      photo +
      ' style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" />' +
      content,
  };
}

export const lettering = {
  id: "GlassText",
  title: "玻璃文字",
  icon: "M4 5h16M12 5v14m-4 0h8M4 8V5m16 3V5",
  hint: "左下角切换本地时间，右下角切换字样。试试在「材质」里改变折射和散射。",
  note: '默认按当前字体绘制单行文字。face="clock" 使用等宽时钟数字。用 data-tideglass-backdrop 标记图片、视频或画布。将 /photo.jpg 换成你的图像。预览还组合了 MusicPlayer 和两个 Button。',
  initial: { live: false, type: false, now: null },
  ...example(clock),
  codeFor: ({ type, live, now }) => {
    const code = type ? word : live ? clock.replace("16:00", time.format(now)) : clock;
    return example(code);
  },
  render({ el, wrap, ui, C, lib, set, cls, glyph, schedule, cancel }) {
    const tick = () => {
      const now = Date.now();
      set({ now, live: true });
      schedule(tick, 60000 - (now % 60000) + 5);
    };
    const toggleTime = () => {
      if (!ui.live) {
        set({ type: false });
        return tick();
      }
      cancel();
      set({ live: false, type: false });
    };
    const button = (label, name, on, click) =>
      el(lib.Button, {
        icon: glyph(name),
        "aria-label": label,
        title: label,
        "aria-pressed": on,
        onClick: click,
      });
    const type = ui.type;
    return wrap(
      "lock-scene",
      wrap(
        "lock-face",
        el("strong", {}, ui.live ? date.format(ui.now) : "6月16日 星期二"),
        el(C, {
          text: type ? "TideGlass" : ui.live ? time.format(ui.now) : "16:00",
          face: type ? "text" : "clock",
          ...cls(type ? "lock-word" : "lock-clock"),
        }),
      ),
      el(lib.MusicPlayer, { tracks: soundtrack() }),
      wrap(
        "lock-shortcuts",
        button("使用本地时间", "clock", ui.live, toggleTime),
        button("切换文字样例", "letters", type, () => set({ type: !type })),
      ),
    );
  },
};
