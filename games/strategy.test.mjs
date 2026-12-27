import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const { circuits, simulate } = runInNewContext(
  readFileSync(new URL("./strategy/model.js", import.meta.url), "utf8") +
    "\n;({circuits,simulate})",
);
test("Pit Strategy reads the selected first-parent route, including side refs", () => {
  const nodes = [[], [0], [0], [1, 2]].map((parents, id) => ({ id, parents }));
  const paths = circuits({
    ref: "main",
    tip: 3,
    branches: [{ name: "feature", id: 2 }],
    nodes,
  });
  assert.deepEqual(
    Array.from(paths, (p) => Array.from(p.nodes, (n) => n.id)),
    [
      [0, 1, 3],
      [0, 2],
    ],
  );
  assert.equal(circuits({ ref: "main", tip: 0, nodes }).length, 0);
});
test("Late detection rolls back to the same commit and replays downstream work", () => {
  const a = simulate(6, [2], 2),
    b = simulate(6, [], 2);
  assert.equal(a.total, 17);
  assert.equal(b.total, 24);
  assert.equal(b.steps.filter((s) => s.type === "repair").at(-1).at, 2);
  assert.equal(b.cost.redo, 8);
  assert.equal(a.cost.redo, 0);
  assert.equal(simulate(6, [2], 0).total, 15);
  assert.equal(simulate(6, [], 0).total, 14);
});
test("Every strategy ends on the same finish line and accounts for all turns", () => {
  for (let n = 2; n <= 6; n++)
    for (let mask = 0; mask < 2 ** (n - 1); mask++)
      for (let bug = 0; bug < n; bug++) {
        const stops = Array.from({ length: n - 1 }, (_, i) => i + 1).filter(
          (i) => mask & (1 << (i - 1)),
        );
        const lap = simulate(n, stops, bug);
        assert.equal(lap.steps.at(-1).at, n);
        assert.equal(
          lap.total,
          Object.values(lap.cost).reduce((a, b) => a + b, 0),
        );
        assert.equal(
          lap.cost.redo,
          bug ? 2 * ((stops.find((s) => s >= bug) ?? n) - bug) : 0,
        );
      }
});
