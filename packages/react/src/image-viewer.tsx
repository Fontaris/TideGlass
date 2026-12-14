import { useRef, useEffect, useState, type ReactElement } from "react";
import { attachViewer } from "@tideglass/core/mobile";
import { Glass } from "./glass";
export interface ViewerImage {
  src: string;
  alt: string;
}
export interface ImageViewerProps {
  images: ViewerImage[];
  open: boolean;
  onOpenChange: (v: boolean) => void;
  index: number;
  onIndexChange: (n: number) => void;
}
export function ImageViewer(p: ImageViewerProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null),
    frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false),
    [failed, setFailed] = useState(false);
  const active = Math.max(0, Math.min(p.images.length - 1, Math.floor(p.index) || 0)),
    image = p.images[active];
  function close() {
    p.onOpenChange(false);
  }
  function step(by: number) {
    const n = active + by;
    if (n >= 0 && n < p.images.length) p.onIndexChange(n);
  }
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    const el = dialog.current!;
    if (p.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, [p.open]);
  useEffect(() => {
    setZoom(false);
    setFailed(false);
  }, [p.open, image?.src]);
  useEffect(() => {
    const el = frame.current;
    if (!el || !p.open) return;
    if (!zoom) return attachViewer(el, (by) => latest.current(by));
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, [p.open, zoom]);
  if (!p.open) return <dialog ref={dialog} className="tg-viewer" />;
  return (
    <dialog
      ref={dialog}
      className="tg-viewer"
      aria-label="图片查看器"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (zoom) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          step(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div
        className="tg-view-frame"
        ref={frame}
        data-zoom={String(zoom)}
        onDoubleClick={() => image && !failed && setZoom(!zoom)}
      >
        {!image ? (
          <span>暂无图片</span>
        ) : failed ? (
          <span role="alert">图片加载失败</span>
        ) : (
          <img key={image.src} alt={image.alt} src={image.src} draggable={false} onError={() => setFailed(true)} />
        )}
      </div>
      <Glass className="tg-plaque tg-view-bar">
        <button
          type="button"
          aria-label="上一张"
          className="tg-action"
          disabled={active === 0}
          onClick={() => step(-1)}
        >
          ‹
        </button>
        <span aria-live="polite">
          {image ? active + 1 : 0} / {p.images.length}
        </span>
        <button
          type="button"
          aria-label="下一张"
          className="tg-action"
          disabled={active + 1 >= p.images.length}
          onClick={() => step(1)}
        >
          ›
        </button>
        <button
          type="button"
          aria-label={zoom ? "还原" : "放大"}
          className="tg-action"
          disabled={!image || failed}
          onClick={() => image && !failed && setZoom(!zoom)}
        >
          {zoom ? "1×" : "2×"}
        </button>
        <button type="button" aria-label="关闭" className="tg-action" onClick={close}>
          ×
        </button>
      </Glass>
    </dialog>
  );
}
