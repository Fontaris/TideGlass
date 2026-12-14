export function present(item, context) {
  const { recipe, ui, el, cls, wrap, chooseLayout } = context;
  if (!recipe) return item.render(context);
  function options(label, items, active, select) {
    return el(
      "div",
      { ...cls("signal-options"), role: "group", "aria-label": label },
      ...Object.entries(items).map(([key, title]) =>
        el("button", { type: "button", key, "aria-pressed": active === key, onClick: () => select(key) }, title),
      ),
    );
  }
  const layouts = { ...(item.layouts ?? { demo: "独立" }), scene: "场景" };
  const bar = options("展示形式", layouts, ui.layout ?? "demo", chooseLayout);
  if (ui.layout === "scene")
    return wrap("signal-example signal-flow", bar, wrap("signal-stage", el(recipe.Component, {})));
  return wrap(
    item.layouts ? "signal-example" : "signal-example tool-example",
    bar,
    item.render({ ...context, options }),
  );
}
