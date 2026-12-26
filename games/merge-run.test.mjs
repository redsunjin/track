import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

function boot() {
  const nodes = new Map();
  function getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, {});
    return nodes.get(id);
  }
  const window = { addEventListener() {} };
  runInNewContext(
    readFileSync(new URL("./race/game/game.js", import.meta.url), "utf8"),
    {
      window,
      document: { getElementById },
      performance,
      requestAnimationFrame() {},
      paint() {},
    },
  );
  return {
    read: () => JSON.parse(window.render_game_to_text()),
    press: (id) => getElementById(id).onclick(),
    advance: window.advanceTime,
  };
}
test("Practice one step at a time or skip without changing history", () => {
  const { read, press, advance } = boot();
  advance(10000);
  assert.equal(read().phase, "learnRight");
  press("right");
  advance(250);
  assert.equal(read().x, 1);
  press("left");
  advance(250);
  assert.equal(read().x, 0);
  press("brake");
  advance(10000);
  assert.equal(read().phase, "fork");
  assert.deepEqual(read().refs, { main: "A" });
  press("reset");
  press("skip");
  assert.equal(read().phase, "fork");
});
function course(first) {
  const game = boot(),
    { press, read, advance } = game;
  const second = first === "right" ? "left" : "right";
  press("skip");
  press(first);
  advance(1000);
  assert.equal(read().phase, "fork");
  advance(3000);
  assert.deepEqual(read().refs, { main: "A", feature: "A" });
  for (const side of [first, second]) {
    assert.equal(read().phase, "pit");
    press(side);
    advance(5000);
    assert.equal(read().phase, "pit");
    press("brake");
    advance(500);
    if (side === first) {
      assert.equal(read().phase, "switch");
      press(first);
      advance(5000);
      assert.equal(read().phase, "switch");
      press(second);
      press(second);
      advance(550);
    }
  }
  if (first === "left") {
    assert.equal(read().phase, "return");
    press("left");
    advance(4000);
  }
  assert.equal(read().phase, "merge");
  assert.equal(read().head, "main");
  assert.deepEqual(read().refs, { main: "B", feature: "C" });
  press("right");
  advance(4000);
  assert.deepEqual(read().parents, {
    A: [],
    B: ["A"],
    C: ["A"],
    M: ["B", "C"],
  });
  assert.deepEqual(read().refs, { main: "M", feature: "C" });
  assert.equal(read().phase, "ready");
  return game;
}
for (const side of ["left", "right"])
  test("Merge after choosing " + side + " first", () => course(side));
test("Eight gates, retry, and reset", () => {
  const { press, read, advance } = course("right");
  press("next");
  for (let i = 0; i < 8; i++) {
    const { lane, gateLane, distance, needsBrake } = read();
    for (let j = 0; j < Math.abs(gateLane - lane); j++)
      press(gateLane > lane ? "right" : "left");
    advance(((i + 1) * 2.6 - distance - 0.2) * 1000);
    if (needsBrake) press("brake");
    advance(400);
  }
  assert.equal(read().phase, "finish");
  assert.equal(read().hits, 8);
  press("next");
  advance(22000);
  assert.equal(read().penalty, 14);
  press("reset");
  assert.deepEqual(read().refs, { main: "A" });
});
