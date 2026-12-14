export function scalar(style: CSSStyleDeclaration, name: string, fallback: number, max = 1): number {
  const n = parseFloat(style.getPropertyValue(name));
  return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : fallback;
}

export function materialOf(style: CSSStyleDeclaration) {
  return {
    bend: scalar(style, "--tg-bend", NaN),
    split: scalar(style, "--tg-dispersion", NaN),
    frost: scalar(style, "--tg-blur", NaN, 32),
    shine: scalar(style, "--tg-glint", NaN),
  };
}
