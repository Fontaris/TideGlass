let locks = 0;
let unlock = (): void => {};
export function lock(): () => void {
  if (!locks++) {
    const root = document.documentElement;
    const body = document.body;
    const { overflow, paddingRight } = root.style;
    const gutter = window.innerWidth - root.clientWidth;
    const [left, top] = [window.scrollX, window.scrollY];
    root.style.overflow = "hidden";
    if (gutter > 0) root.style.paddingRight = `${parseFloat(getComputedStyle(root).paddingRight) + gutter}px`;
    const jumped = window.scrollX !== left || window.scrollY !== top;
    if (jumped) {
      body.scrollLeft = left;
      body.scrollTop = top;
    }
    unlock = () => {
      root.style.overflow = overflow;
      root.style.paddingRight = paddingRight;
      if (jumped) window.scrollTo({ left, top, behavior: "instant" });
    };
  }
  return () => {
    if (!--locks) unlock();
  };
}

export const AHEAD = 20;

export function hide(root: HTMLDialogElement): () => void {
  root.dataset.ahead = "";
  root.inert = true;
  root.setAttribute("aria-hidden", "true");
  return () => {
    delete root.dataset.ahead;
    root.inert = false;
    root.removeAttribute("aria-hidden");
  };
}
