import { listen, type Component } from "./component";
import type { CommandPaletteOptions, PaletteCommand } from "./contracts";
import { panelDialog } from "./panel-dialog";
import { glyph } from "./action-icons";

interface SearchState {
  open: boolean;
  text: string;
  active: string;
  recent: string[];
}
function choices(items: readonly PaletteCommand[], state: SearchState) {
  const terms = state.text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) {
    const recent = state.recent
      .map((id) => items.find((i) => i.id === id))
      .filter((item): item is PaletteCommand => !!item);
    return [...recent, ...items.filter((item) => !state.recent.includes(item.id))];
  }
  return items.filter((item) => {
    const haystack = [item.label, item.id, ...(item.keywords ?? [])].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
function selected(list: readonly PaletteCommand[], state: SearchState) {
  return list.find((i) => i.id === state.active && !i.disabled) ?? list.find((i) => !i.disabled);
}
type SetState = (patch: Partial<SearchState>) => void;
function show(p: CommandPaletteOptions, set: SetState, open: boolean) {
  set(open ? { text: "", active: "", open: p.open === undefined } : { open: false });
  p.onOpenChange?.(open);
}
function execute(p: CommandPaletteOptions, state: SearchState, set: SetState, item: PaletteCommand) {
  if (item.disabled || !(p.open ?? state.open)) return;
  set({ recent: [item.id, ...state.recent.filter((v) => v !== item.id)].slice(0, 4) });
  show(p, set, false);
  p.onSelect?.(item.id);
}
export const commandPalette: Component<CommandPaletteOptions, SearchState> = {
  name: "CommandPalette",
  initial: () => ({ open: false, text: "", active: "", recent: [] }),
  render({ p, state, set, id, h, glass, press }) {
    const list = choices(p.items, state);
    const current = selected(list, state);
    const name = p.label ?? "命令面板";
    const open = p.open ?? state.open;
    return h(
      "div",
      {},
      press(
        {
          class: "tg-palette-open",
          "aria-haspopup": "dialog",
          "aria-expanded": open,
          "aria-controls": id,
          onClick: () => show(p, set, true),
        },
        glyph(h, "search"),
        name,
        p.shortcut ? h("kbd", {}, "⌘ / Ctrl K") : null,
      ),
      h(
        "dialog",
        { id, class: "tg-panel-dialog tg-palette", "aria-label": name },
        glass(
          { class: "tg-command-body" },
          h(
            "div",
            { class: "tg-search-row" },
            glyph(h, "search"),
            h("input", {
              type: "text",
              role: "combobox",
              value: state.text,
              placeholder: p.placeholder ?? "搜索命令",
              autoComplete: "off",
              "aria-label": p.placeholder ?? "搜索命令",
              "aria-autocomplete": "list",
              "aria-expanded": open,
              "aria-controls": id + "-results",
              "aria-activedescendant": current ? id + "-opt-" + list.indexOf(current) : undefined,
              onInput: (e: Event) => set({ text: (e.currentTarget as HTMLInputElement).value, active: "" }),
            }),
            h(
              "button",
              { type: "button", class: "tg-plain", "aria-label": "关闭", onClick: () => show(p, set, false) },
              "Esc",
            ),
          ),
          h(
            "div",
            { id: id + "-results", class: "tg-command-list", role: "listbox", "aria-label": "匹配命令" },
            ...list.map((item, i) =>
              h(
                "div",
                {
                  key: item.id,
                  id: id + "-opt-" + i,
                  role: "option",
                  "aria-disabled": !!item.disabled,
                  "aria-selected": current === item,
                  onPointerMove: () => {
                    if (!item.disabled && item.id !== current?.id) set({ active: item.id });
                  },
                  onClick: () => execute(p, state, set, item),
                },
                glyph(h, item.icon ?? "settings"),
                h("span", { class: "tg-truncate" }, item.label),
                item.shortcut
                  ? h("kbd", {}, item.shortcut)
                  : !state.text && state.recent.includes(item.id)
                    ? h("small", {}, "最近")
                    : null,
              ),
            ),
          ),
          !list.length ? h("div", { class: "tg-no-command", role: "status" }, "没有匹配的命令") : null,
        ),
      ),
    );
  },
  mount(root, read, set) {
    const events = listen();
    const dialog = root.querySelector("dialog")!;
    const field = dialog.querySelector("input")!;
    const isOpen = () => read().p.open ?? read().state.open;
    const panel = panelDialog(
      dialog,
      isOpen,
      () => show(read().p, set, false),
      () => field,
    );
    document.addEventListener(
      "keydown",
      (e) => {
        const { p } = read();
        if (
          !p.shortcut ||
          e.repeat ||
          e.isComposing ||
          e.defaultPrevented ||
          !(e.ctrlKey || e.metaKey) ||
          e.altKey ||
          e.key.toLowerCase() !== "k"
        )
          return;
        if (!isOpen() && document.querySelector("dialog[open]")) return;
        e.preventDefault();
        show(p, set, !isOpen());
      },
      { signal: events.signal },
    );
    field.addEventListener(
      "keydown",
      (e) => {
        if (e.isComposing || e.keyCode === 229 || !["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
        e.preventDefault();
        const { p, state } = read();
        const list = choices(p.items, state).filter((i) => !i.disabled);
        const current = selected(list, state);
        if (!current) return;
        if (e.key === "Enter") {
          if (!e.repeat) execute(p, state, set, current);
          return;
        }
        const at = (list.indexOf(current) + list.length + (e.key === "ArrowDown" ? 1 : -1)) % list.length;
        set({ active: list[at]!.id });
      },
      { signal: events.signal },
    );
    let previous = false;
    return {
      sync() {
        const open = isOpen();
        if (open !== previous) {
          previous = open;
          if (open && (read().state.text || read().state.active)) set({ text: "", active: "" });
        }
        panel.sync?.();
        if (open) dialog.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
      },
      dispose() {
        events.dispose();
        panel.dispose();
      },
    };
  },
};
