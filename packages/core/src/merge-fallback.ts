import { liquidField } from "@tideglass/motion/droplets";

export function traceMerge(width: number, height: number, level: number, lag: number): string {
  const distance = liquidField("merge", width, height, level, lag, 0, false);
  const halves: string[] = [];
  const cx = width / 2,
    cy = height / 2;
  const joined = distance(cx, cy) <= 0;
  const centre = cx + width * 0.3 * (1 - Math.max(-0.14, Math.min(1, level)));
  const crossing = (inside: number, outside: number) => {
    for (let step = 0; step < 11; step++) {
      const mid = (inside + outside) / 2;
      if (distance(mid, cy) < 0) inside = mid;
      else outside = mid;
    }
    return (inside + outside) / 2;
  };
  const start = joined ? cx : crossing(centre, cx);
  const end = crossing(centre, width);
  const top: string[] = [],
    bottom: string[] = [],
    mirrorTop: string[] = [],
    mirrorBottom: string[] = [];
  const point = (x: number, y: number) => x.toFixed(2) + " " + y.toFixed(2);
  for (let i = 0; i <= 48; i++) {
    const x = start + (end - start) * (0.5 - 0.5 * Math.cos((Math.PI * i) / 48));
    let lo = 0,
      hi = cy;
    for (let step = 0; step < 10; step++) {
      const mid = (lo + hi) / 2;
      if (distance(x, mid) < 0) hi = mid;
      else lo = mid;
    }
    top.push(point(x, hi));
    bottom.push(point(x, height - hi));
    mirrorTop.push(point(width - x, hi));
    mirrorBottom.push(point(width - x, height - hi));
  }
  const contour = (points: string[]) => halves.push("M" + points.join("L") + "Z");
  if (joined) contour([...mirrorTop.reverse(), ...top, ...bottom.reverse(), ...mirrorBottom]);
  else {
    contour([...top, ...bottom.reverse()]);
    contour([...mirrorTop, ...mirrorBottom.reverse()]);
  }
  return 'path("' + halves.join("") + '")';
}
