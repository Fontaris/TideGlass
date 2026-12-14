type Frame = Pick<DOMRectReadOnly, "x" | "y" | "width" | "height">;
export function selectionOrigin(from: Frame, to: Frame, viewport: number, zoom = 1): Keyframe {
  const dx = (from.x - to.x + (from.width - to.width) / 2) / zoom;
  const dy = (from.y - to.y + (from.height - to.height) / 2) / zoom;
  if (Math.abs(dy) > Math.min(viewport, 196))
    return { opacity: 0.2, transform: "translateY(" + Math.sign(dy) * 16 + "px)" };
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  return { transform: "translate(" + dx + "px," + dy + "px) scale(" + sx + "," + sy + ")" };
}
