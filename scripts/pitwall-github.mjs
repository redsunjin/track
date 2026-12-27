import { parse } from "yaml";
import { summarizeTrack } from "../src/summary.ts";

export function repositories(input) {
  const names = new Map();
  for (const item of input.split(/[\s,;]+/).filter(Boolean)) {
    const m =
      /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([a-z0-9-]{1,39})\/([a-z0-9_.-]{1,104})\/?$/i.exec(
        item,
      );
    const repo = m?.[2].replace(/\.git$/i, "");
    if (!repo || /^\.+$/.test(repo) || repo.length > 100)
      throw Error("공개 저장소 주소 또는 owner/repo 형식만 입력하세요.");
    const name = m[1] + "/" + repo;
    names.set(name.toLowerCase(), name);
  }
  if (!names.size || names.size > 10)
    throw Error("한 번에 공개 저장소 1~10개를 입력하세요.");
  return [...names.values()];
}

const str = (x, empty = "—") =>
  typeof x === "string" && x.trim() ? x.trim().slice(0, 300) : empty;
function row(repo, values) {
  return {
    name: repo,
    repo,
    health: "unknown",
    owner: "—",
    percent: null,
    blocked: "",
    stale: false,
    attention: false,
    age: null,
    activeTasks: null,
    blockedTasks: null,
    lap: "진행률 미산정",
    checkpoint: "연결된 작업 없음",
    next: "Track 상태 또는 마일스톤을 추가하세요.",
    ...values,
  };
}

export function fromState(repo, text, now) {
  try {
    const state = parse(text, {
      schema: "core",
      maxAliasCount: 0,
      logLevel: "silent",
    });
    const t = state?.track;
    if (
      !t?.id ||
      !t.title ||
      !state.project?.id ||
      !state.project.name ||
      typeof state.version !== "number"
    )
      throw Error();
    if (
      t.percent_complete != null &&
      (!Number.isFinite(t.percent_complete) ||
        t.percent_complete < 0 ||
        t.percent_complete > 100)
    )
      throw Error();
    const s = summarizeTrack(state);
    const health = ["green", "yellow", "red"].includes(s.health)
      ? s.health
      : "unknown";
    const hasProgress =
      t.percent_complete != null ||
      state.laps?.some((l) => l.checkpoints?.length);
    const tasks = state.tasks ?? [];
    const blocked = str(s.blockedReason, "");
    const stamp = Date.parse(state.events?.at(-1)?.timestamp);
    const stale =
      Number.isFinite(stamp) && Math.round((now - stamp) / 60000) >= 240;
    return row(repo, {
      source: "Track",
      name: str(s.projectName, repo),
      health,
      owner: str(s.currentOwner),
      percent:
        hasProgress && Number.isFinite(s.percentComplete)
          ? s.percentComplete
          : null,
      lap: str(s.activeLapLabel),
      checkpoint: str(s.activeCheckpointTitle),
      next: str(s.nextAction),
      blocked,
      stale,
      attention: !!blocked || stale || health !== "green",
      age: Number.isFinite(stamp) ? new Date(stamp).toISOString() : null,
      activeTasks: tasks.filter((t) => ["doing", "blocked"].includes(t.status))
        .length,
      blockedTasks: tasks.filter((t) => t.status === "blocked").length,
    });
  } catch {
    throw Error("Track 상태 파일을 해석할 수 없습니다.");
  }
}

export async function githubProject(
  repo,
  signal,
  request = fetch,
  now = Date.now(),
  issuesOnly = false,
) {
  const [valid] = repositories(repo);
  if (valid !== repo) throw Error("저장소 형식 오류");
  const api = "https://api.github.com/repos/" + repo;
  async function get(path, optional = false) {
    const res = await request(api + path, {
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
    });
    if (res.status === 404 && optional) return null;
    if (res.status === 404) throw Error("공개 저장소를 찾을 수 없습니다.");
    if (res.status === 403 || res.status === 429)
      throw Error("GitHub 요청 제한 또는 접근 거부. 잠시 후 다시 시도하세요.");
    if (!res.ok) throw Error("GitHub 응답 오류 " + res.status);
    return res.json();
  }
  const meta = await get("");
  if (meta.private) throw Error("공개 저장소만 지원합니다.");
  if (!issuesOnly && meta.size !== 0) {
    const dir = await get("/contents/.track", true);
    if (Array.isArray(dir)) {
      const file = ["state.yaml", "state.yml", "state.json"].find((name) =>
        dir.some((f) => f.name === name && f.type === "file"),
      );
      if (file) {
        const src = await get("/contents/.track/" + file);
        if (
          src.encoding !== "base64" ||
          !src.content ||
          src.content.length > 1500000
        )
          throw Error("상태 파일이 비었거나 너무 큽니다.");
        return fromState(
          repo,
          new TextDecoder().decode(
            Uint8Array.from(atob(src.content), (c) => c.charCodeAt(0)),
          ),
          now,
        );
      }
    }
  }
  const activity = { age: meta.pushed_at || null, ageKind: "마지막 푸시" };
  if (!meta.has_issues)
    return row(repo, {
      ...activity,
      source: "미산정",
      statusLabel: "이슈 기능 꺼짐",
      checkpoint: "이슈 기능 꺼짐",
      next: "이슈 기능 또는 Track 상태를 확인하세요.",
    });
  const milestones = issuesOnly
    ? []
    : await get(
        "/milestones?state=open&sort=due_on&direction=asc&per_page=100",
      );
  const m = milestones.find((x) => x.open_issues + x.closed_issues > 0);
  if (m) {
    const total = m.closed_issues + m.open_issues;
    const overdue = m.open_issues > 0 && Date.parse(m.due_on) < now;
    return row(repo, {
      ...activity,
      source: "마일스톤",
      lap: "마일스톤 · " + str(m.title),
      checkpoint: m.closed_issues + " / " + total + "건 완료",
      percent: Math.round((m.closed_issues / total) * 100),
      next:
        "남은 " +
        m.open_issues +
        "건 확인" +
        (m.due_on ? " · 기한 " + m.due_on.slice(0, 10) : ""),
      attention: overdue,
      target: "/milestone/" + Number(m.number),
      statusLabel: overdue ? "기한 경과" : "진행 중",
    });
  }
  const issues = (
    await get("/issues?state=all&sort=created&direction=desc&per_page=100")
  ).filter((i) => !i.pull_request);
  if (!issues.length)
    return row(repo, {
      ...activity,
      source: "미산정",
      statusLabel: "표본 없음",
      checkpoint: "최근 목록에 이슈 없음",
      next: "저장소에서 최신 작업을 확인하세요.",
    });
  const closed = issues.filter((i) => i.state === "closed").length;
  const open = issues.find((i) => i.state === "open");
  return row(repo, {
    ...activity,
    source: "이슈 종료율",
    statusLabel: "열림 " + (issues.length - closed) + "건",
    lap: "최근 이슈·PR 100건 중 이슈만",
    checkpoint: closed + " / " + issues.length + "건 종료",
    percent: Math.round((100 * closed) / issues.length),
    next: open
      ? "#" + open.number + " " + str(open.title)
      : "표본 내 열린 이슈 없음",
    target: open ? "/issues/" + Number(open.number) : "/issues",
  });
}
