import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const { githubRepo, loadGithubCourse, githubGraph } = runInNewContext(
  readFileSync(new URL("./race/game/github.js", import.meta.url), "utf8") +
    "\n;({githubRepo,loadGithubCourse,githubGraph})",
  { URL },
);
const id = (i) => i.toString(16).padStart(40, "0");
const row = (i, ...p) => ({
  sha: id(i),
  parents: p.map((n) => ({ sha: id(n) })),
  commit: { message: "subject " + i + "\nbody" },
});
const load = (fn) =>
  loadGithubCourse(
    "user/repo",
    new AbortController().signal,
    () => {},
    async (url, options) => {
      assert.equal(options.credentials, "omit");
      const prefix = "https://api.github.com/repos/user/repo";
      assert.ok(url.startsWith(prefix));
      const result = fn(url.slice(prefix.length));
      return {
        ok: typeof result !== "number",
        status: typeof result === "number" ? result : 200,
        json: async () => result,
      };
    },
  );
test("parse repository URLs without using user-controlled hosts", () => {
  for (const address of [
    "owner/name",
    "https://github.com/owner/name.git",
    "github.com/owner/name/?tab=readme",
    "https://github.com/owner/name#readme",
  ])
    assert.equal(githubRepo(address), "owner/name");
  for (const address of [
    "https://elsewhere.test/owner/name",
    "https://github.com@elsewhere.test/u/r",
    "https://pass@github.com/o/n",
    "github.com/org/name/issues",
    "github.com/one",
    "file:///owner/name",
  ])
    assert.throws(() => githubRepo(address));
});
test("load default branch, tag and unmerged side road with reordered pages", async () => {
  const course = await load((path) => {
    if (!path) return { full_name: "user/repo", default_branch: "trunk" };
    if (path.startsWith("/branches"))
      return [{ name: "topic", commit: { sha: id(5) } }];
    if (path.startsWith("/tags"))
      return [{ name: "v1", commit: { sha: id(4) } }];
    if (path.includes(id(5))) return [row(5, 1), row(1)];
    return [row(4, 2, 3), row(1), row(3, 1), row(2, 1)];
  });
  assert.equal(course.nodes.length, 5);
  assert.equal(course.branches[0].name, "topic");
  assert.equal(course.ref, "trunk");
  assert.equal(course.nodes.find((n) => n.id === id(4)).tag, "v1");
  assert.ok(
    course.nodes.every((n, i) =>
      n.parents.every((p) => course.nodes.findIndex((a) => a.id === p) < i),
    ),
  );
  assert.equal(course.limited, false);
});
test("pin page two to the selected tip and mark incomplete history", async () => {
  const course = await load((path) => {
    if (!path) return { default_branch: "main" };
    if (path.includes("page=100&sha=main"))
      return Array.from({ length: 100 }, (_, i) => row(105 - i, 104 - i));
    if (path.startsWith("/commits")) {
      assert.ok(path.includes(id(105) + "&page=2"));
      return [row(5, 4)];
    }
    return [];
  });
  assert.equal(course.nodes.length, 101);
  assert.ok(course.limited);
  assert.equal(course.nodes[0].parents.length, 0);
});
test("reject incomplete primary responses and handle optional metadata failure", async () => {
  for (const [code, reason] of [
    [404, /공개 여부/],
    [403, /제한/],
    [429, /제한/],
    [409, /커밋이 없는/],
  ])
    await assert.rejects(
      load(() => code),
      reason,
    );
  const result = await load((path) =>
    !path
      ? { default_branch: "main" }
      : path.startsWith("/commits")
        ? [row(1)]
        : 403,
  );
  assert.equal(result.tip, id(1));
  assert.ok(result.limited);
  assert.throws(() =>
    githubGraph("r", "b", id(1), [row(1, 2), row(2, 1)], [], [], false),
  );
});
