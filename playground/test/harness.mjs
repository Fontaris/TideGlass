import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setImmediate as tick } from "node:timers/promises";
import { JSDOM, VirtualConsole } from "jsdom";
const page = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
export function gallery(t, path = "", configure) {
  return offline(t, page, "index.html" + path, configure);
}
export function offline(t, source, path, configure) {
  const errors = [];
  const log = new VirtualConsole();
  log.on("jsdomError", (error) => errors.push(error.detail || error));
  log.on("error", (...msg) => errors.push(msg.join(" ")));
  const dom = new JSDOM(source, {
    url: "file:///tideglass/" + path,
    virtualConsole: log,
    pretendToBeVisual: true,
    runScripts: "dangerously",
    beforeParse(win) {
      win.matchMedia = (media) => ({
        media,
        matches: media.includes("prefers-reduced-motion: reduce"),
        addEventListener() {},
        removeEventListener() {},
      });
      win.ResizeObserver = win.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
      win.URL.createObjectURL = () => "blob:offline-preview";
      win.URL.revokeObjectURL = () => {};
      win.Element.prototype.scrollIntoView = () => {};
      win.HTMLCanvasElement.prototype.getContext = () => null;
      win.HTMLMediaElement.prototype.pause = () => {};
      win.HTMLMediaElement.prototype.load = () => {};
      configure?.(win);
      win.HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
      };
      win.HTMLDialogElement.prototype.close = function () {
        this.open = false;
        this.dispatchEvent(new win.Event("close"));
      };
    },
  });
  t.after(async () => {
    dom.window.dispatchEvent(new dom.window.PageTransitionEvent("pagehide"));
    await new Promise((resolve) => dom.window.requestAnimationFrame(resolve));
    dom.window.close();
  });
  const $ = (selector) => dom.window.document.querySelector(selector);
  function check(where) {
    assert.equal(
      errors.length,
      0,
      where +
        " · " +
        errors
          .map((e) => e.message || String(e))
          .join("\n")
          .slice(0, 1000),
    );
  }
  check("startup");
  return { $, win: dom.window, check };
}

export function actions({ $, win, check }) {
  const render = async () => {
    await new Promise((done) => win.setTimeout(done, 0));
    await new Promise((done) => win.requestAnimationFrame(done));
    await new Promise((done) => win.setTimeout(done, 0));
    await new Promise((done) => win.setTimeout(done, 0));
    await tick();
    check(win.location.hash);
  };
  async function click(selector) {
    const node = typeof selector === "string" ? $(selector) : selector;
    assert.ok(node && !node.disabled, "not clickable: " + selector);
    node.click();
    await render();
  }
  const button = (name) =>
    [...win.document.querySelectorAll("#mount button")].find((b) => b.textContent.trim() === name);
  const press = (name) => click(button(name));
  const open = (id) => click('#library button[title="' + id + '"]');
  const phase = (name) => $('.tg-signal[data-kind="' + name + '"]')?.dataset.state;
  const input = async (text) => {
    const node = $('#mount input[type="text"], #mount input:not([type])');
    Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, "value").set.call(node, text);
    node.dispatchEvent(new win.Event("input", { bubbles: true }));
    await render();
  };
  return { render, button, click, press, open, phase, input };
}

export function simulationClock(win, render) {
  const set = win.setTimeout.bind(win),
    clear = win.clearTimeout.bind(win);
  const tasks = new Map();
  let now = 0,
    id = -1;
  win.setTimeout = (fn, ms, ...args) => {
    if (ms < 300 || ms == null || typeof fn !== "function") return set(fn, ms, ...args);
    tasks.set(--id, { time: now + ms, run: () => fn(...args) });
    return id;
  };
  win.clearTimeout = (key) => {
    if (!tasks.delete(key)) clear(key);
  };
  return async (ms) => {
    const end = now + ms;
    for (let i = 0; i < 100; i++) {
      const due = [...tasks].sort((a, b) => a[1].time - b[1].time)[0];
      if (!due || due[1].time > end) {
        now = end;
        await render();
        return;
      }
      const [key, task] = due;
      tasks.delete(key);
      now = task.time;
      task.run();
      await render();
    }
    throw new Error("Unbounded demo timeout queue");
  };
}
