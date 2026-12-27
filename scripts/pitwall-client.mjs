import { repositories, githubProject } from "./pitwall-github.mjs";

// Hooks are supplied by the circuit renderer in this standalone page.
const el = (id) => document.getElementById(id);
const storageKey = "track.pitwall.urls.v1";
let active = [],
  controller;
const input = el("repos"),
  remember = el("remember");
const say = (msg) => (el("loadStatus").textContent = msg);
function save() {
  try {
    if (remember.checked) localStorage.setItem(storageKey, input.value);
    else localStorage.removeItem(storageKey);
  } catch {
    say(el("loadStatus").textContent + " · 브라우저 저장소 접근 불가");
  }
}
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    input.value = saved;
    remember.checked = true;
    say("저장한 주소가 있습니다. 트랙에 표시를 누르세요. 현재는 데모입니다.");
  }
} catch {}
remember.onchange = () => {
  if (remember.checked) {
    try {
      input.value = repositories(input.value).join("\n");
    } catch (e) {
      remember.checked = false;
      say(e.message);
      return;
    }
  }
  save();
};
function busy(yes) {
  for (const id of ["metric", "repos", "remember", "compare", "sample"])
    el(id).disabled = yes;
  el("refresh").disabled = yes || !active.length;
  el("stop").hidden = !yes;
}
function message(error) {
  return error instanceof TypeError ? "GitHub 연결 실패" : error.message;
}
async function load(names) {
  if (controller) return;
  controller = new AbortController();
  const { signal } = controller;
  busy(true);
  const results = [],
    errors = [];
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    for (const [index, repo] of names.entries()) {
      say("조회 중 " + (index + 1) + " / " + names.length + " · " + repo);
      try {
        const p = await githubProject(
          repo,
          signal,
          fetch,
          Date.now(),
          el("metric").value === "issues",
        );
        results.push({ ...p, id: String(index + 1).padStart(2, "0") });
      } catch (e) {
        if (signal.aborted) break;
        errors.push(repo + " — " + message(e));
        if (e.message.includes("요청 제한")) {
          if (index + 1 < names.length)
            errors.push("남은 " + (names.length - index - 1) + "개 조회 보류");
          break;
        }
      }
    }
    if (signal.aborted) {
      say("조회 취소 또는 시간 초과 · 이전 화면 유지");
      return;
    }
    if (!results.length) {
      say("변경 없음 · 이전 화면 유지\n" + errors.join("\n"));
      return;
    }
    active = names;
    const rates = new Set(
      results.filter((p) => p.percent !== null).map((p) => p.source),
    );
    input.value = names.join("\n");
    window.showCircuit(results, errors.length > 0);
    say(
      "GitHub · " +
        results.length +
        " / " +
        names.length +
        "개 표시 · 미산정 " +
        results.filter((p) => p.percent === null).length +
        "개" +
        (rates.size > 1
          ? " · 지표가 다릅니다. 동일 기준으로 비교하려면 모두 이슈 종료율을 선택하세요."
          : "") +
        (errors.length ? "\n" + errors.join("\n") : ""),
    );
    if (remember.checked) save();
  } finally {
    clearTimeout(timer);
    controller = null;
    busy(false);
  }
}
el("github").onsubmit = (e) => {
  e.preventDefault();
  try {
    load(repositories(input.value));
  } catch (error) {
    say(error.message);
  }
};
el("refresh").onclick = () => {
  try {
    load(repositories(input.value));
  } catch (error) {
    say(error.message);
  }
};
el("stop").onclick = () => controller?.abort();
el("sample").onclick = () => {
  window.showCircuit(null, false);
  active = [];
  busy(false);
  say("데모 · 가상 프로젝트 6개");
};
