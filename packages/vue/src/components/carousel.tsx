import { defineComponent, onMounted, onScopeDispose, ref, type SlotsType } from "vue";
import { attachCarousel, slides } from "@tideglass/core/carousel";
import { useControllable } from "../internal/controllable";
import { PageControl } from "./content";

export const Carousel = defineComponent({
  name: "Carousel",
  props: {
    count: { type: Number, required: true },
    value: Number,
    defaultValue: { type: Number, default: 1 },
    label: String,
  },
  emits: { valueChange: (_n: number) => true, "update:value": (_n: number) => true },
  slots: Object as SlotsType<{ default: { page: number } }>,
  setup(p, { emit, slots }) {
    const view = ref<HTMLDivElement>();
    const [value, set] = useControllable(
      () => p.value,
      p.defaultValue,
      (n: number) => {
        emit("update:value", n);
        emit("valueChange", n);
      },
    );
    let off: (() => void) | undefined;
    onMounted(() => {
      off = attachCarousel(view.value!, () => ({ ...slides(p.count, value.value), set }));
    });
    onScopeDispose(() => off?.());
    return () => {
      const { page, count, pages } = slides(p.count, value.value);
      return (
        <div class="tg-carousel" role="region" aria-label={p.label ?? "分页浏览"} aria-roledescription="轮播">
          <div
            class="tg-carousel-view"
            ref={view}
            tabindex={count > 1 ? 0 : undefined}
            role="group"
            aria-label={count ? "第 " + page + " 页，共 " + count + " 页" : "暂无内容"}
          >
            {pages.map((i) => (
              <div
                class="tg-carousel-page"
                key={i}
                style={{ "--tg-slot": i - page }}
                aria-hidden={i !== page || undefined}
                inert={i !== page}
              >
                {slots.default?.({ page: i })}
              </div>
            ))}
          </div>
          {count > 1 && <PageControl value={page} count={count} onValueChange={set} label="选择页面" />}
          <span role="status" aria-atomic="true" class="tg-sr">
            {count ? page + " / " + count : ""}
          </span>
        </div>
      );
    };
  },
});
