import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const moduleUrl = new URL("../scripts/pitwall-github.mjs", import.meta.url);
const { repositories, githubProject, fromState } = await import(moduleUrl.href);

test("accepts public GitHub addresses, deduplicates and rejects credentials or arbitrary paths", () => {
  assert.deepEqual(
    repositories("https://github.com/Test/app.git, test/App\na/b/"),
    ["test/App", "a/b"],
  );
  for (const input of [
    "",
    "https://github.com.evil.test/x/y",
    "https://user:token@github.com/u/r",
    "u/..",
    "a/b/issues",
    "u/repo?token=q",
    Array.from({ length: 11 }, (_, i) => "repo/r" + i).join(","),
  ])
    assert.throws(() => repositories(input));
});

function mock(files: Record<string, unknown>) {
  const calls: string[] = [];
  async function fetcher(url: string, options: RequestInit) {
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.ok(url.startsWith("https://api.github.com/repos/u/r"));
    const path = url
      .slice("https://api.github.com/repos/u/r".length)
      .split("?")[0]!;
    calls.push(path);
    const body = files[path];
    const status = typeof body === "number" ? body : body ? 200 : 404;
    return { ok: status === 200, status, json: async () => body };
  }
  return {
    calls,
    load: (only = false) =>
      githubProject(
        "u/r",
        new AbortController().signal,
        fetcher,
        Date.now(),
        only,
      ),
  };
}

test("loads default branch YAML with the canonical Track summary and rejects malformed state", async () => {
  const raw = await readFile("examples/track-state.example.yaml", "utf8");
  const { load } = mock({
    "": { has_issues: true },
    "/contents/.track": [{ name: "state.yml", type: "file" }],
    "/contents/.track/state.yml": {
      encoding: "base64",
      content: Buffer.from(raw).toString("base64"),
    },
  });
  const entry = await load();
  assert.equal(entry.percent, 38);
  assert.equal(entry.name, "Track Demo");
  assert.equal(entry.source, "Track");
  assert.equal(entry.attention, true);
  assert.throws(
    () => fromState("u/r", "project: [private", Date.now()),
    /상태 파일/,
  );
  assert.throws(() =>
    fromState(
      "u/r",
      raw.replace("percent_complete: 38", "percent_complete: 101"),
      Date.now(),
    ),
  );
});

test("uses an open milestone with work, or compares all repositories by issues excluding PRs", async () => {
  const { calls, load } = mock({
    "": { has_issues: true },
    "/milestones": [
      { closed_issues: 0, open_issues: 0 },
      {
        number: 2,
        title: "Ship",
        closed_issues: 3,
        open_issues: 1,
        due_on: "2020-02-01T00:00:00Z",
      },
    ],
    "/issues": [
      { state: "closed", pull_request: {} },
      { number: 4, state: "open", title: "Fix" },
      { state: "closed" },
    ],
  });
  const m = await load();
  assert.equal(m.percent, 75);
  assert.equal(m.attention, true);
  assert.equal(m.target, "/milestone/2");
  calls.length = 0;
  const i = await load(true);
  assert.equal(i.percent, 50);
  assert.equal(i.target, "/issues/4");
  assert.deepEqual(calls, ["", "/issues"]);
});

test("distinguishes missing data, zero completion and GitHub failures", async () => {
  const base = { "": { has_issues: true }, "/milestones": [] };
  assert.equal((await mock({ ...base, "/issues": [] }).load()).percent, null);
  assert.equal(
    (await mock({ ...base, "/issues": [{ number: 1, state: "open" }] }).load())
      .percent,
    0,
  );
  await assert.rejects(mock({ "": 404 }).load(), /공개 저장소/);
  await assert.rejects(
    mock({ ...base, "/contents/.track": 403 }).load(),
    /요청 제한/,
  );
});
