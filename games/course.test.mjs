import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { runInNewContext } from "node:vm";
import { readCourse, serialize } from "./course.mjs";

function ride(course) {
  const elements = new Map();
  const $ = (id) => {
    if (!elements.has(id)) elements.set(id, { setAttribute() {} });
    return elements.get(id);
  };
  const window = { trackCourse: course };
  runInNewContext(
    readFileSync(new URL("./race/game/history.js", import.meta.url), "utf8"),
    { window, $, paint() {} },
  );
  const api = window.historyRide;
  return { ...api, state: () => JSON.parse(api.text()) };
}

test("Offline Track course is intact and can be completed", () => {
  const window = {};
  runInNewContext(
    readFileSync(
      new URL("./race/game/course-data.js", import.meta.url),
      "utf8",
    ),
    { window },
  );
  const data = window.trackCourse;
  const game = ride(data);
  game.next();
  game.advance(1000);
  game.next();
  const time = game.state().time;
  game.advance(5000);
  assert.equal(game.state().time, time);
  game.next();
  game.advance(data.nodes.length * 3500);
  if (data.nodes.every((n) => n.parents.length <= 1)) {
    assert.deepEqual(
      game.state().trail,
      Array.from(data.nodes, (n) => n.id),
    );
    assert.equal(game.state().id, data.tip);
  }
});

test("Real Git fork, both paths, two-parent merge and safe offline serialization", (t) => {
  const repo = mkdtempSync(join(tmpdir(), "track-course-"));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      "git",
      [
        "-c",
        "user.email=test@example.org",
        "-c",
        "user.name=Course",
        "-c",
        "commit.gpgsign=false",
        "-c",
        "core.hooksPath=/dev/null",
        ...args,
      ],
      { cwd: repo, encoding: "utf8" },
    ).trim();
  git("init", "-q", "-b", "main");
  const commit = (name) => {
    writeFileSync(join(repo, name), name);
    git("add", name);
    git("commit", "-qm", name);
    return git("rev-parse", "HEAD");
  };
  const a = commit("base");
  git("branch", "feature");
  const b = commit("brake");
  git("switch", "-q", "feature");
  const c = commit("light");
  git("switch", "-q", "main");
  git("merge", "--no-ff", "-m", "merge </script>", "feature");
  const m = git("rev-parse", "HEAD");
  const data = readCourse(repo);
  assert.equal(data.nodes.length, 4);
  assert.ok(!serialize(data).includes("</script>"));
  assert.deepEqual(data.nodes.at(-1).parents, [b, c]);
  for (const direction of [-1, 1]) {
    const g = ride(data);
    g.next();
    g.advance(6000);
    assert.equal(g.state().phase, "junction");
    const selected = g.state().choices[direction < 0 ? 0 : 1];
    assert.ok([b, c].includes(selected));
    g.act(direction);
    g.advance(3000);
    assert.equal(g.state().id, m);
    assert.ok(g.state().merge);
    g.advance(3100);
    assert.deepEqual(g.state().trail, [a, selected, m]);
    assert.equal(g.state().phase, "finish");
  }
});
