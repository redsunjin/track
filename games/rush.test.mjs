import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { readFileSync } from "node:fs";
const source = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const { makeCircuit, vehicle, drive, data } = runInNewContext(
  source("race/game/course-data.js") +
    "\n" +
    source("rush/game/course.js") +
    "\n;({makeCircuit,vehicle,drive,data:window.trackCourse})",
  { window: {} },
);
const track = makeCircuit(data);
test("Real bypasses have a continuous Git path, matching endpoints and separate pavement", () => {
  assert.ok(track.ramps.length > 0 && track.ramps.length <= 4);
  for (const { pts, ramp: r } of track.paths.slice(1)) {
    const path = [track.main[r.start], ...r.via, track.main[r.end]];
    path.slice(1).forEach((n, i) => assert.ok(n.parents.includes(path[i].id)));
    assert.deepEqual(pts[0], track.xy(track.at[r.start]));
    const b = track.xy(track.at[r.end]);
    assert.ok(Math.hypot(b.x - pts.at(-1).x, b.y - pts.at(-1).y) < 1e-6);
    const m = pts[Math.floor(pts.length / 2)];
    assert.ok(track.nearest(m.x, m.y).side);
  }
});
test("Deterministic linear and single-commit circuits still close", () => {
  for (const n of [1, 4]) {
    const tiny = { nodes: data.nodes.slice(0, n), tip: data.nodes[n - 1].id };
    const a = makeCircuit(tiny);
    assert.deepEqual(a.start, makeCircuit(tiny).start);
    assert.equal(a.ramps.length, 0);
    assert.ok(a.nearest(a.start.x, a.start.y).distance < 0.1);
  }
});
test("Sliding under throttle earns boost and spends it, brake reverses", () => {
  const c = vehicle(track);
  const step = (n, k) => {
    while (n-- > 0) drive(track, c, k, 1 / 90);
  };
  step(90, { up: true });
  assert.equal(c.score, 0);
  step(32, { up: true, right: true, drift: true });
  assert.ok(c.slip && c.score > 0 && c.boost > 25);
  const boost = c.boost;
  step(15, { up: true, boost: true });
  assert.ok(c.burning && c.boost < boost);
  step(220, { down: true });
  assert.ok(c.vx * Math.cos(c.h) + c.vy * Math.sin(c.h) < 0);
});
test("Steering through every bypass counts exactly one complete lap", () => {
  const c = vehicle(track);
  let used = 0;
  for (let i = 0; i < 5000 && !c.lap; i++) {
    const u =
      (c.progress + track.at[track.ramps[0].start] - 0.049 + 0.012 + 1) % 1;
    const r = track.ramps.find(
      (r) => track.at[r.start] <= u && u <= track.at[r.end],
    );
    const target = track.xy(u, r);
    const diff = Math.atan2(target.y - c.y, target.x - c.x) - c.h;
    const steer = Math.atan2(Math.sin(diff), Math.cos(diff));
    drive(
      track,
      c,
      { up: true, left: steer < -0.012, right: steer > 0.012 },
      1 / 90,
    );
    if (track.nearest(c.x, c.y).side) used++;
  }
  assert.ok(used > 100);
  assert.equal(c.lap, 1);
  assert.ok(c.last > 10);
});
