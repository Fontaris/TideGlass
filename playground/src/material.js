import form from "./material-controls.html?raw";
import "./material-controls.css";
import { updatePreviewLinks } from "./preview-links.js";

const $ = (s) => document.querySelector(s);
const controls = [
  ["blur", "模糊强度", 28, "px"],
  ["bend", "内容折射", 100, "%"],
  ["curvature", "曲面厚度", 100, "%"],
  ["diffusion", "内部散射", 100, "%"],
  ["glint", "环境高光", 100, "%"],
  ["dispersion", "边缘色散", 100, "%"],
  ["clear", "玻璃透明度", 100, "%"],
  ["shadow", "接触阴影", 100, "%"],
  ["dye", "染色浓度", 100, "%"],
];
const presets = {
  ios18: "自然",
  ios26: "通透",
  ios27: "极致",
};
const property = (key) => "--tg-" + (key === "clear" ? "opacity" : key);
const storage = "tideglass:studio:material-v2";
const defaultPreset = "ios18";
let selected = defaultPreset;
let values = {};
let tint = "#508cff";
export function materialSnippet(kit) {
  const lines = Object.entries(materialStyle()).map(
    ([name, value]) => '  root.style.setProperty("' + name + '", "' + value + '");',
  );
  return [
    'import "@tideglass/' + kit + '/styles.css";',
    "",
    'if (typeof document !== "undefined") {',
    "  const root = document.body;",
    '  root.dataset.theme = "' + tone + '";',
    '  root.dataset.tideglassMaterial = "' + selected + '";',
    ...lines,
    "}",
  ].join("\n");
}
function materialStyle() {
  if (selected !== "custom") return {};
  const style = { "--tg-tint": tint };
  for (const [name] of controls) {
    const n = values[name];
    style[property(name)] =
      name === "blur" ? n + "px" : name === "dye" ? n + "%" : (name === "clear" ? 100 - n : n) / 100;
  }
  return style;
}
function presetValues(name) {
  const probe = document.createElement("div");
  probe.dataset.tideglassMaterial = name;
  probe.hidden = true;
  document.body.append(probe);
  const css = getComputedStyle(probe);
  const result = {};
  for (const [key, , max] of controls) {
    const v = parseFloat(css.getPropertyValue(property(key)));
    result[key] = Math.min(
      max,
      Math.max(0, Math.round(key === "blur" || key === "dye" ? v : 100 * (key === "clear" ? 1 - v : v))),
    );
  }
  probe.remove();
  return result;
}
let tone = "dark";
const validValues = (record) =>
  record?.selected === "custom" &&
  /^#[0-9a-f]{6}$/i.test(record.tint) &&
  controls.every(
    ([key, , max]) => Number.isInteger(record.values?.[key]) && record.values[key] >= 0 && record.values[key] <= max,
  );

function readMaterial() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storage));
  } catch {}
  const query = new URLSearchParams(location.search);
  const theme = query.get("tone") ?? saved?.theme;
  tone = theme === "light" ? "light" : "dark";
  const name = query.get("material");
  if (name === "custom" && query.has("optics")) {
    const [hex, ...numbers] = query.get("optics").split(",");
    const record = {
      selected: name,
      tint: "#" + hex,
      values: Object.fromEntries(controls.map(([key], i) => [key, Number(numbers[i])])),
    };
    if (validValues(record)) saved = record;
  }
  if (!Object.hasOwn(presets, name) && validValues(saved)) {
    ({ selected, values, tint } = saved);
  } else {
    selected = Object.hasOwn(presets, name)
      ? name
      : Object.hasOwn(presets, saved?.selected)
        ? saved.selected
        : defaultPreset;
    values = presetValues(selected);
    tint = "#508cff";
  }
}
function setQuery(url) {
  url.searchParams.set("material", selected);
  url.searchParams.set("tone", tone);
  if (selected === "custom")
    url.searchParams.set("optics", [tint.slice(1), ...controls.map(([key]) => values[key])].join(","));
  else url.searchParams.delete("optics");
}

function save() {
  try {
    localStorage.setItem(storage, JSON.stringify({ selected, values, tint, theme: tone }));
  } catch {}
  const url = new URL(location.href);
  if (url.searchParams.has("material") || url.searchParams.has("tone")) {
    setQuery(url);
    if (url.href !== location.href)
      try {
        history.replaceState(null, "", url);
      } catch {}
  }
  updatePreviewLinks(setQuery);
}
function applyMaterial(scope) {
  const style = materialStyle();
  for (const prop of [...controls.map(([key]) => property(key)), "--tg-tint"]) {
    if (prop in style) scope.style.setProperty(prop, style[prop]);
    else scope.style.removeProperty(prop);
  }
  scope.dataset.theme = tone;
  scope.dataset.tideglassMaterial = selected;
  save();
}

export function setupMaterial() {
  const panel = $("#material"),
    sample = $("#sample"),
    stage = $("#preview");
  const fields = panel.querySelector(".material-fields") ?? panel;
  fields.insertAdjacentHTML("beforeend", form);
  const modes = [...panel.querySelectorAll("[data-mode]")];
  for (const button of modes)
    button.onclick = () => {
      tone = document.body.dataset.theme = button.dataset.mode;
      if (stage) stage.dataset.theme = tone;
      save();
      for (const mode of modes) mode.setAttribute("aria-pressed", String(mode === button));
    };
  const scope = document.body;
  const picker = $("#tint");
  const swatches = Object.entries(presets).map(([name, text]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.preset = name;
    button.textContent = text;
    button.onclick = () => choose(name);
    $("#presets").append(button);
    return button;
  });
  const ranges = controls.map(([name, label, max, unit]) => {
    const field = document.createElement("div");
    field.innerHTML =
      '<label for="setting-' +
      name +
      '">' +
      label +
      '</label><output aria-hidden="true"></output>' +
      '<input type="range" min="0" max="' +
      max +
      '" id="setting-' +
      name +
      '">';
    $("#ranges").append(field);
    const input = field.querySelector("input"),
      output = field.querySelector("output");
    input.oninput = () => {
      selected = "custom";
      values[name] = input.valueAsNumber;
      apply();
    };
    return () => {
      input.value = values[name];
      output.textContent = values[name] + unit;
      input.setAttribute("aria-valuetext", output.textContent);
      input.style.setProperty("--pct", (values[name] / max) * 100 + "%");
    };
  });
  let pending;
  function commit() {
    applyMaterial(scope);
  }
  function apply(immediate = false) {
    ranges.forEach((fn) => fn());
    swatches.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === selected)));
    picker.value = tint;
    $("#neutral").setAttribute("aria-pressed", String(values.dye === 0));
    cancelAnimationFrame(pending);
    if (immediate) commit();
    else pending = requestAnimationFrame(commit);
  }
  function choose(name) {
    selected = name;
    values = presetValues(name);
    tint = "#508cff";
    apply(true);
  }
  picker.oninput = () => {
    selected = "custom";
    tint = picker.value;
    values.dye ||= 15;
    apply();
  };
  $("#neutral").onclick = () => {
    selected = "custom";
    values.dye = 0;
    apply();
  };
  $("#resetMaterial").onclick = () => choose(defaultPreset);
  readMaterial();
  if (stage) stage.dataset.theme = tone;
  for (const b of modes) b.setAttribute("aria-pressed", String(b.dataset.mode === tone));
  apply(true);
  if (!sample) {
    panel.querySelector(".sample-toggle").remove();
    return;
  }
  setupSample(sample);
}

function setupSample(sample) {
  const rows = [
    "Ocean · 海岸",
    "山间的清晨",
    "TideGlass",
    "春日旅行",
    "光与折射",
    "Snow · 雪峰",
    "日落之前",
    "波光与倒影",
  ];
  sample.innerHTML = Array.from({ length: 3 }, () =>
    rows
      .map(
        (text, i) =>
          "<div><span>0" + (i + 1) + "</span><strong>" + text + "</strong><span>0" + (i + 1) + " / 08</span></div>",
      )
      .join(""),
  ).join("");
  $("#showSample").onchange = (event) => {
    const on = event.target.checked;
    sample.hidden = !on;
    sample.toggleAttribute("data-tideglass-backdrop", on);
    if (on) sample.scrollTop = sample.scrollHeight / 2 - sample.clientHeight / 2 - 18;
  };
}
