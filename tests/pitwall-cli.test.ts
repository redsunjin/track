import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import { parse } from "yaml";

import { loadPitwallOwnerLoad, scanPitwall } from "../src/pitwall.js";

async function workspace(t: TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), "track-pitwall-cli-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const sample = await readFile("examples/track-state.example.yaml", "utf8");

  async function project(name: string, health = "green", blocked = false, stale = false) {
    const state = parse(sample);
    state.track.health = health;
    state.track.blocked_reason = blocked ? "Waiting" : null;
    state.events.at(-1).timestamp = stale ? "2000-01-01T00:00:00Z" : new Date().toISOString();
    const dir = path.join(root, name, ".track");
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, "state.yaml");
    await writeFile(file, JSON.stringify(state));
    return file;
  }

  function run(...args: string[]) {
    return spawnSync(process.execPath, ["--import", "tsx", "src/cli.ts", "pitwall", "--root", root, "--no-color", ...args], {
      encoding: "utf8",
    });
  }
  return { root, project, run };
}

test("queue JSON uses the terminal queue membership and priority without filtering overview", async (t) => {
  const { project, run } = await workspace(t);
  await project("healthy");
  await project("pending", "green", true);
  await project("warning", "yellow");
  await project("critical", "red");
  await project("old", "green", false, true);

  const queue = run("--queue", "--json");
  assert.equal(queue.status, 0, queue.stderr);
  const names = JSON.parse(queue.stdout).map((row: { repoPath: string }) => path.basename(row.repoPath));
  assert.deepEqual(names, ["pending", "critical", "warning", "old"]);
  const text = run("--queue").stdout;
  assert.match(text, /ITEMS +4/);
  assert.doesNotMatch(text, /healthy/);
  assert.equal(JSON.parse(run("--json").stdout).length, 5);
});

test("a malformed project never clears the queue or leaks state contents", async (t) => {
  const { root, project, run } = await workspace(t);
  const broken = await project("broken");
  await writeFile(broken, "project: [SECRET_MARKER");
  const result = run("--queue");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /broken/);
  assert.doesNotMatch(result.stdout + result.stderr, /QUEUE CLEAR|SECRET_MARKER/);
  await assert.rejects(scanPitwall(root), /broken/);
  await assert.rejects(loadPitwallOwnerLoad(root), /broken/);

  await project("visible", "red");
  const partial = run("--queue", "--json");
  assert.equal(partial.status, 1);
  assert.match(partial.stderr, /broken/);
  assert.equal(path.basename(JSON.parse(partial.stdout)[0].repoPath), "visible");
  await project("broken");
  assert.equal(run("--queue").status, 0);
});

test("complete healthy workspaces still report an empty queue", async (t) => {
  const { project, run } = await workspace(t);
  await project("healthy");
  assert.match(run("--queue").stdout, /QUEUE CLEAR/);
  assert.deepEqual(JSON.parse(run("--queue", "--json").stdout), []);
});

test("mixed scans keep valid projects and flag incomplete overview, owners and queue", async (t) => {
  const { project, run } = await workspace(t);
  await project("visible", "yellow");
  await writeFile(await project("invalid"), "{}");
  for (const args of [[], ["--owners"], ["--queue"]]) {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /scan incomplete.*invalid/);
    assert.match(result.stdout, /visible|codex/);
  }
});

test("an unreadable state path cannot give a healthy-only workspace a clear queue", async (t) => {
  const { root, project, run } = await workspace(t);
  await project("healthy");
  await mkdir(path.join(root, "unreadable", ".track", "state.json"), { recursive: true });
  const result = run("--queue");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /scan incomplete.*unreadable/);
  assert.doesNotMatch(result.stdout, /QUEUE CLEAR/);
});

test("circuit stacks equal progress, preserves flags and filters the queue", async (t) => {
  const { project, run } = await workspace(t);
  await project("active");
  await project("late", "green", false, true);
  await project("blocked", "red", true);
  const board = run("--circuit");
  assert.equal(board.status, 0, board.stderr);
  assert.match(board.stdout, /PROJECTS 3 +QUEUE 2 +BLOCKED 1 +STALE 1/);
  assert.equal(board.stdout.split("\n").filter(line => line.startsWith("│")).length, 3);
  assert.match(board.stdout, /GREEN STALE/);
  const queue = run("--queue", "--circuit");
  assert.doesNotMatch(queue.stdout, /--detail active/);
  assert.match(queue.stdout, /RED BLOCKED/);
});

test("offline circuit escapes untrusted labels, omits events and keeps scan errors visible", async (t) => {
  const { project, run, root } = await workspace(t);
  const file = await project("valid");
  const state = JSON.parse(await readFile(file, "utf8"));
  state.project.name = "</script><script>alert(1)</script>";
  state.events.at(-1).summary = "private-event";
  await writeFile(file, JSON.stringify(state));
  await writeFile(await project("invalid"), "project: [private-parse-error");
  const report = run("--html");
  assert.equal(report.status, 1);
  assert.match(report.stderr, /scan incomplete/);
  assert.doesNotMatch(report.stdout, /<script>alert|private-event|private-parse-error/);
  assert.ok(!report.stdout.includes(root));
  const payload = report.stdout.match(/id="data" type="application\/json">(.+?)<\/script>/);
  assert.ok(payload);
  const data = JSON.parse(payload[1]);
  assert.equal(data.incomplete, 1);
  assert.equal(data.projects[0].name, state.project.name);
  assert.equal(data.projects[0].percent, 38);
});

test("Pitwall rejects conflicting output modes", async (t) => {
  const { run } = await workspace(t);
  for (const args of [["--html","--json"], ["--circuit","--owners"], ["--circuit","--detail","other"]]) {
    assert.equal(run(...args).status, 1);
  }
});
