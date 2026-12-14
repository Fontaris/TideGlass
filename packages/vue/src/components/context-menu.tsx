import { defineComponent, onMounted, onScopeDispose, onUpdated, ref, Teleport, watch, type PropType } from "vue";

import { mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { quiet, unseen } from "@tideglass/core/lens";
import { attachContextMenu, bindContextHold, requestContextMenu } from "@tideglass/core/context-menu";
import type { MenuPhase as Phase } from "@tideglass/core/menu";
import type { Spring } from "@tideglass/motion/spring";
import { Rows, Surface, type MenuEntry } from "../internal/menu-rows";
import { kindOf, rehearsing } from "../internal/refraction";

export interface ContextMenuProps {
  items: MenuEntry[];
  "aria-label": string;
  disabled?: boolean;
}

const readLabel = (props: object): string => {
  const bag = props as Record<string, unknown>;
  const value = bag["aria-label"] ?? bag.ariaLabel;
  return typeof value === "string" ? value : "";
};

export const ContextMenu = defineComponent({
  name: "ContextMenu",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<MenuEntry[]>, required: true },
    "aria-label": { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  emits: ["openChange", "update:open"],
  setup(props, { attrs, slots, emit }) {
    const phase = ref<Phase>("closed");
    const run = ref(0);
    const areaRef = ref<HTMLDivElement | null>(null);
    const cardRef = ref<HTMLDivElement | null>(null);
    const surfaceRef = ref<HTMLSpanElement | null>(null);
    const contentRef = ref<HTMLDivElement | null>(null);
    const plateRef = ref<HTMLSpanElement | null>(null);
    const springRef: { current: Spring | null } = { current: null };
    const point = { current: { x: 0, y: 0, keys: false } };
    const placed = { left: 0, top: 0 };
    const before: { current: Element | null } = { current: null };
    const held = { current: -Infinity };
    const pressed: { current: Element | null } = { current: null };
    const drawn: { current: ((drew?: boolean) => void) | null } = { current: null };
    const phaseNow: { current: Phase } = { current: "closed" };
    const told = { current: false };
    const seen = { phase: "closed" as Phase, mounted: false, ahead: false, run: 0 };
    let stopCard: (() => void) | undefined;
    let stopHold: (() => void) | undefined;
    let stopRehearsing: (() => void) | undefined;
    let alive = true;

    const setPhase = (next: Phase | ((now: Phase) => Phase)) => {
      if (!alive) return;
      const value = typeof next === "function" ? next(phase.value) : next;
      if (value !== phase.value) phase.value = value;
    };

    const openAt = (x: number, y: number, keys = false) => {
      point.current = { x, y, keys };
      placed.left = x;
      placed.top = y;
      const had = !keys && pressed.current?.isConnected ? pressed.current : document.activeElement;
      if (phaseNow.current !== "open") before.current = had;
      pressed.current = null;
      run.value += 1;
      setPhase("open");
    };

    const bindHold = (): (() => void) | undefined => {
      const area = areaRef.value;
      if (props.disabled || !area) return;
      return bindContextHold(area, () => cardRef.value, held, pressed, openAt);
    };

    const asked = (event: MouseEvent) => {
      const own = (attrs.onContextmenu ?? attrs.onContextMenu) as ((event: MouseEvent) => void) | undefined;
      own?.(event);
      if (props.disabled || event.defaultPrevented) return;
      requestContextMenu(event, areaRef.value!, cardRef.value, held.current, openAt);
    };

    const attachCard = (): (() => void) => {
      return attachContextMenu({
        anchor: areaRef.value!,
        card: cardRef.value!,
        surface: surfaceRef.value!,
        content: contentRef.value!,
        plate: plateRef.value!,
        point: point.current,
        before: before.current,
        placed,
        ahead: phase.value === "ahead",
        springRef,
        setPhase,
        itemAt: (index) => props.items[index],
      });
    };

    const commit = () => {
      const phaseValue = phase.value;
      const mountedNow = phaseValue !== "closed";
      const aheadNow = phaseValue === "ahead";
      const runNow = run.value;
      const openNow = phaseValue === "open";
      const cardChanged = mountedNow !== seen.mounted || aheadNow !== seen.ahead || runNow !== seen.run;

      if (cardChanged) {
        stopCard?.();
        stopCard = undefined;
      }

      if (told.current !== openNow) {
        told.current = openNow;
        emit("openChange", openNow);
        emit("update:open", openNow);
      }

      phaseNow.current = phaseValue;
      if (!aheadNow) {
        drawn.current?.(true);
        drawn.current = null;
      }

      if (cardChanged && mountedNow) stopCard = attachCard();

      if (phaseValue !== seen.phase && phaseValue === "leaving") springRef.current?.set(0);

      seen.phase = phaseValue;
      seen.mounted = mountedNow;
      seen.ahead = aheadNow;
      seen.run = runNow;
    };

    onMounted(() => {
      stopHold = bindHold();
      commit();
      stopRehearsing = rehearsing(
        (done) => {
          if (quiet() || phaseNow.current !== "closed" || !areaRef.value || unseen(areaRef.value)) return done();
          drawn.current = done;
          setPhase("ahead");
        },
        () => setPhase((now) => (now === "ahead" ? "closed" : now)),
        () => `context-menu|${props.items.length}|${kindOf(areaRef.value!)}`,
        areaRef.value,
      );
    });
    watch(
      () => props.disabled,
      () => {
        stopHold?.();
        stopHold = bindHold();
      },
      { flush: "post" },
    );
    onUpdated(commit);
    onScopeDispose(() => {
      alive = false;
      stopRehearsing?.();
      stopHold?.();
      stopCard?.();
    });

    return () => {
      const label = readLabel(props);
      const mounted = phase.value !== "closed";
      const ahead = phase.value === "ahead";
      const portalTo = (areaRef.value?.closest("dialog") as HTMLElement | null) ?? "body";
      return (
        <div
          {...restAttrs(attrs, ["onContextmenu", "onContextMenu"])}
          ref={areaRef}
          class={mergeClass(attrs, "lg-context-menu")}
          style={mergeStyle(attrs)}
          onContextmenu={asked}
        >
          {slots.default?.()}
          {mounted ? (
            <Teleport to={portalTo}>
              <div
                key={run.value}
                ref={cardRef}
                role="menu"
                tabindex={-1}
                aria-label={label}
                aria-hidden={ahead ? "true" : undefined}
                class="lg-menu-card lg-context-menu-card"
                data-phase={phase.value}
                data-lg-extent=""
                style={ahead ? undefined : { left: `${placed.left}px`, top: `${placed.top}px` }}
                data-theme={areaRef.value?.closest("[data-theme]")?.getAttribute("data-theme") ?? undefined}
              >
                <Surface at={surfaceRef} />
                <div ref={contentRef} role="none" class="lg-menu-content">
                  {Rows(props.items, plateRef)}
                </div>
              </div>
            </Teleport>
          ) : null}
        </div>
      );
    };
  },
});
