import test from "node:test";
import assert from "node:assert/strict";
import { gallery, actions, simulationClock } from "./harness.mjs";
import { readFile } from "node:fs/promises";
import { entries } from "../src/catalog.js";
import { motionNames } from "../../scripts/motion-components.mjs";

test("feedback directory, code and replay controls follow the selected phase", async (t) => {
  const studio = gallery(t);
  const { $, win } = studio;
  const { click, open, phase, press, render } = actions(studio);
  await click("#kinds [data-kind=motion]");
  const offered = [...win.document.querySelectorAll("#library button")].map((b) => b.title);
  assert.deepEqual(offered.sort(), motionNames.slice().sort());
  for (const kit of ["react", "vue"]) {
    await click('[data-kit="' + kit + '"]');
    await open("SendFeedback");
    await press("播放过程");
    assert.equal(phase("SendFeedback"), "pending");
    await press("失败");
    await press("图标");
    await press("暂停");
    await click("#code");
    assert.match($("#source code").textContent, /<SendFeedback state="error" layout="icon" paused/);
    assert.equal($("#sourceFiles").hidden, true);
    await click("#dismiss");
    await press("继续");
    const old = $(".tg-signal-art");
    await press("重播");
    assert.notEqual($(".tg-signal-art"), old);
    assert.equal(phase("SendFeedback"), "error");
    await press("场景");
    assert.match(win.location.hash, /SendFeedback\/scene$/);
    assert.ok($(".tg-flow"));
    await click("#code");
    assert.equal($("#sourceFiles").hidden, false);
    const ext = kit === "react" ? "tsx" : "vue";
    assert.equal(
      $("#source code").textContent.trim(),
      (await readFile(new URL("../src/recipes/Conversation." + ext, import.meta.url), "utf8"))
        .trim()
        .replaceAll("\r\n", "\n"),
    );
    await click("#sourceFiles button:last-child");
    assert.match($("#source code").textContent, /\.tg-flow-row/);
    await click("#dismiss");
    await press("独立");
    assert.equal(win.location.hash, "#SendFeedback");
    await open("ReactionButton");
    await render();
  }
  await click("#kinds [data-kind=all]");
  assert.equal(win.document.querySelectorAll("#library button").length, entries.length);
});

test("feedback playback keeps remaining time and respects manual cancellation across kits", async (t) => {
  const studio = gallery(t, "#SendFeedback");
  const { win, $ } = studio;
  const { click, phase, press, render } = actions(studio);
  const advance = simulationClock(win, render);
  await render();
  await press("行内");
  await press("播放过程");
  await press("暂停");
  await advance(3200);
  assert.equal(phase("SendFeedback"), "pending");
  await click('[data-kit="vue"]');
  assert.equal($(".tg-signal").dataset.layout, "inline");
  assert.ok($(".tg-signal").hasAttribute("data-paused"));
  await press("继续");
  await advance(1800);
  assert.equal(phase("SendFeedback"), "success");
  await press("播放过程");
  await press("暂停");
  await press("从头播放");
  await press("取消");
  await advance(3000);
  assert.equal(phase("SendFeedback"), "cancelled");
  await click('[data-kit="react"]');
  assert.equal(phase("SendFeedback"), "cancelled");
  await press("播放过程");
  await press("场景");
  await advance(3000);
  assert.equal(phase("SendFeedback"), "idle");
});

for (const kit of ["react", "vue"])
  test(kit + " feedback tools keep code, counters and async button states in sync", async (t) => {
    const studio = gallery(t, "#MotionCue");
    const { $, win } = studio;
    const { click, open, press, render } = actions(studio);
    const advance = simulationClock(win, render);
    const matchesCode = async (...parts) => {
      await click("#code");
      for (const part of parts) assert.match($("#source code").textContent, part);
      await click("#dismiss");
    };
    await click('[data-kit="' + kit + '"]');
    await press("轻震");
    await press("轻柔");
    await matchesCode(/effect="shake"/, /intensity=.\s*0\.5/);
    await open("RollingNumber");
    const number = () => $(".tg-number .tg-sr").textContent;
    assert.equal(number(), "999");
    await press("快速");
    await press("保留两位小数");
    assert.equal(number(), "999.99");
    await matchesCode(/999\.99/, /0\.01/, /duration=.135/);
    await click('#mount [aria-label="增加"]');
    assert.equal(number(), "1,000.00");
    await open("FlyToTarget");
    await press("慢动作");
    await press("交换方向");
    await matchesCode(/2100/, /justify(?:Self|-self):\s*"?start/);
    await press("加入白沙湾");
    assert.equal(number(), "1");
    assert.equal($(".tg-flight"), null);
    await open("ActionButton");
    const state = () => $(".tg-action").dataset.state;
    await click(".tg-flow-check input");
    await press("提交行程");
    assert.equal(state(), "pending");
    await advance(1800);
    assert.equal(state(), "error");
    await press("提交失败，重试");
    await click(".tg-action");
    await advance(1800);
    assert.equal(state(), "cancelled");
    await press("已取消，重试");
    await advance(1800);
    assert.equal(state(), "success");
    await advance(1800);
    assert.equal(state(), "idle");
  });

test("lazy simulations keep the active glass and cancel stale completions", async (t) => {
  const studio = gallery(t, "", (win) => {
    delete win.IntersectionObserver;
  });
  const { $, win } = studio;
  const { click, open, press, render } = actions(studio);
  const step = simulationClock(win, render);
  for (const kit of ["react", "vue"]) {
    await click('[data-kit="' + kit + '"]');
    await open("LazyReveal");
    await press("重新加载");
    const shell = $(".tg-lazy > .lg-glass");
    assert.equal(shell.dataset.state, "loading");
    await press("模拟失败");
    await step(2200);
    assert.equal(shell.dataset.state, "error");
    assert.equal($(".tg-failed [role=alert]").textContent, "加载失败");
    await press("重试");
    assert.equal(shell.dataset.state, "loading");
    await step(1900);
    assert.equal(shell.dataset.state, "success");
    await press("模拟失败");
    await press("模拟成功");
    assert.equal(shell, $(".tg-lazy > .lg-glass"));
    assert.equal(shell.dataset.state, "success");
    assert.ok($(".tg-content .tg-result-mark.lg-glass"));
    await open("FaceFeedback");
    await press("模拟失败");
    await press("模拟成功");
    await step(1500);
    assert.equal($(".tg-face.lg-glass").dataset.state, "success");
  }
});
