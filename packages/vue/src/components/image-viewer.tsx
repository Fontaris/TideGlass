import { defineComponent, ref, computed, watch, type PropType } from "vue";
import { attachViewer } from "@tideglass/core/mobile";
import { Glass } from "./glass";
export interface ViewerImage {
  src: string;
  alt: string;
}
export const ImageViewer = defineComponent({
  name: "ImageViewer",
  props: {
    images: { type: Array as PropType<ViewerImage[]>, required: true },
    open: Boolean,
    index: { type: Number, default: 0 },
  },
  emits: {
    openChange: (_v: boolean) => true,
    "update:open": (_v: boolean) => true,
    indexChange: (_n: number) => true,
    "update:index": (_n: number) => true,
  },
  setup(p, { emit }) {
    const dialog = ref<HTMLDialogElement>(),
      frame = ref<HTMLDivElement>();
    const enlarged = ref(false),
      error = ref(false);
    const setZoom = (v: boolean) => (enlarged.value = v),
      setFailed = (v: boolean) => (error.value = v);
    const current = computed(() => Math.max(0, Math.min(p.images.length - 1, Math.floor(p.index) || 0)));
    function close() {
      emit("openChange", false);
      emit("update:open", false);
    }
    function step(by: number) {
      const n = current.value + by;
      if (n >= 0 && n < p.images.length) {
        emit("indexChange", n);
        emit("update:index", n);
      }
    }
    watch(
      [dialog, () => p.open],
      ([el, show], _, clean) => {
        if (show && el) {
          el.showModal();
          clean(() => {
            if (el.open) el.close();
          });
        }
      },
      { flush: "post" },
    );
    watch([() => p.open, () => p.images[current.value]?.src], () => {
      setZoom(false);
      setFailed(false);
    });
    watch(
      [frame, enlarged],
      ([el, zoom], _, clean) => {
        if (!el) return;
        if (!zoom) return clean(attachViewer(el, step));
        el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
        el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
      },
      { flush: "post" },
    );
    return () => {
      const active = current.value,
        image = p.images[active],
        zoom = enlarged.value,
        failed = error.value;
      if (!p.open) return <dialog ref={dialog} class="tg-viewer" />;
      return (
        <dialog
          ref={dialog}
          class="tg-viewer"
          aria-label="图片查看器"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onKeydown={(e) => {
            if (zoom) return;
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              step(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}
        >
          <div
            class="tg-view-frame"
            ref={frame}
            data-zoom={String(zoom)}
            onDblclick={() => image && !failed && setZoom(!zoom)}
          >
            {!image ? (
              <span>暂无图片</span>
            ) : failed ? (
              <span role="alert">图片加载失败</span>
            ) : (
              <img key={image.src} alt={image.alt} src={image.src} draggable={false} onError={() => setFailed(true)} />
            )}
          </div>
          <Glass class="tg-plaque tg-view-bar">
            <button
              type="button"
              aria-label="上一张"
              class="tg-action"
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
              class="tg-action"
              disabled={active + 1 >= p.images.length}
              onClick={() => step(1)}
            >
              ›
            </button>
            <button
              type="button"
              aria-label={zoom ? "还原" : "放大"}
              class="tg-action"
              disabled={!image || failed}
              onClick={() => image && !failed && setZoom(!zoom)}
            >
              {zoom ? "1×" : "2×"}
            </button>
            <button type="button" aria-label="关闭" class="tg-action" onClick={close}>
              ×
            </button>
          </Glass>
        </dialog>
      );
    };
  },
});
