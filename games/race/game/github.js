// Public metadata only. Never request an arbitrary supplied URL or run repository code.
function githubRepo(input) {
  const invalid = () =>
    new Error(
      "공개 GitHub 저장소 주소를 입력하세요. 예: https://github.com/redsunjin/track",
    );
  let url;
  const value = input.trim();
  try {
    url = new URL(
      /^https?:\/\//i.test(value)
        ? value
        : "https://" +
            (/^(www\.)?github\.com\//i.test(value)
              ? value
              : "github.com/" + value),
    );
  } catch {
    throw invalid();
  }
  if (
    !["github.com", "www.github.com"].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.port
  )
    throw invalid();
  const match = url.pathname.match(/^\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9_.-]+)\/?$/);
  if (!match) throw invalid();
  const repo = match[2].replace(/\.git$/i, "");
  if (!repo || /^\.+$/.test(repo)) throw invalid();
  return match[1] + "/" + repo;
}

function githubGraph(repo, ref, tip, commits, branches, tags, limited) {
  const sha = /^[0-9a-f]{40}$/;
  const records = new Map();
  const tagged = new Map(tags.map((t) => [t.commit.sha, t.name]));
  for (const row of commits) {
    if (
      !sha.test(row.sha) ||
      !Array.isArray(row.parents) ||
      row.parents.some((p) => !sha.test(p.sha))
    )
      throw Error("커밋 ID를 확인할 수 없습니다.");
    records.set(row.sha, {
      id: row.sha,
      parents: row.parents.map((p) => p.sha),
      subject: row.commit.message.split(/\r?\n/, 1)[0].slice(0, 180),
      tag: tagged.get(row.sha),
      files: null,
    });
  }
  if (!records.has(tip))
    throw Error("기본 브랜치가 변경되었습니다. 다시 시도하세요.");
  // GitHub returns commits in date order. Sort by parentage before drawing,
  // and never promote a second parent when the first is outside the window.
  const ordered = [],
    seen = new Set(),
    pending = new Set();
  function visit(node) {
    if (seen.has(node.id)) return;
    if (pending.has(node.id)) throw Error("커밋 이력이 올바르지 않습니다.");
    pending.add(node.id);
    for (const parent of node.parents)
      if (records.has(parent)) visit(records.get(parent));
    pending.delete(node.id);
    seen.add(node.id);
    ordered.push(node);
  }
  for (const n of records.values()) visit(n);
  let root = records.get(tip);
  while (records.has(root.parents[0])) root = records.get(root.parents[0]);
  const included = new Set([root.id]);
  const nodes = [];
  for (const n of ordered) {
    if (n.id !== root.id && !included.has(n.parents[0])) continue;
    included.add(n.id);
    const parents = n.parents.filter((p) => included.has(p));
    if (parents.length < n.parents.length) limited = true;
    nodes.push({ ...n, parents });
  }
  const connected = branches.filter((b) => included.has(b.id));
  return {
    repo,
    ref,
    tip,
    source: "github",
    limited: limited || connected.length < branches.length,
    branches: connected,
    nodes,
  };
}

async function loadGithubCourse(input, signal, status, request = fetch) {
  const repo = githubRepo(input);
  const base = "https://api.github.com/repos/" + repo;
  async function get(path) {
    const res = await request(base + path, {
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (res.status === 404)
      throw Error("저장소를 찾을 수 없습니다. 주소와 공개 여부를 확인하세요.");
    if (res.status === 409) throw Error("커밋이 없는 저장소입니다.");
    if (res.status === 403 || res.status === 429)
      throw Error("GitHub 요청이 제한됐습니다. 잠시 후 다시 시도하세요.");
    if (!res.ok)
      throw Error("GitHub 응답 오류 (" + res.status + "). 다시 시도하세요.");
    return res.json();
  }
  status("저장소 확인 중…");
  const metadata = await get("");
  const ref = metadata.default_branch;
  if (!ref || metadata.private) throw Error("공개 저장소만 지원합니다.");
  const branches = [],
    commits = new Map();
  let limited = false;
  async function pageOf(id, page) {
    const pageRows = await get(
      "/commits?per_page=100&sha=" + encodeURIComponent(id) + "&page=" + page,
    );
    if (!Array.isArray(pageRows) || (!pageRows.length && page === 1))
      throw Error("주행할 커밋이 없습니다.");
    for (const row of pageRows) commits.set(row.sha, row);
    return pageRows;
  }
  status(ref + " 커밋을 읽는 중…");
  let rows = await pageOf(ref, 1);
  const tip = rows[0].sha;
  for (let page = 2; rows.length === 100 && page <= 3; page++) {
    status(commits.size + "개 커밋 확인 · 이전 이력 로딩 중…");
    rows = await pageOf(tip, page);
  }
  status("브랜치와 마일스톤 확인 중…");
  // Additional metadata should not prevent driving the default branch.
  let tags = [];
  try {
    const heads = await get("/branches?per_page=100");
    if (heads.length === 100) limited = true;
    for (const b of heads)
      if (b.name !== ref) branches.push({ name: b.name, id: b.commit.sha });
    const extra = [...new Set(branches.map((b) => b.id))].filter(
      (id) => !commits.has(id),
    );
    for (const id of extra.slice(0, 3)) {
      status("브랜치 출구 연결 중…");
      await pageOf(id, 1);
    }
    tags = await get("/tags?per_page=100");
    if (tags.length === 100) limited = true;
  } catch (error) {
    if (signal.aborted) throw error;
    limited = true;
  }
  return githubGraph(
    metadata.full_name || repo,
    ref,
    tip,
    [...commits.values()],
    branches,
    tags,
    limited,
  );
}
