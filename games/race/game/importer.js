const offlineCourse = window.trackCourse;
let loading;
function installCourse(course) {
  const strategy = $("strategy").getAttribute("aria-pressed") === "true";
  const ride = makeHistoryRide(course);
  const next = prepareMap(course).stats;
  window.trackCourse = course;
  window.historyRide = ride;
  catalog = next;
  picker.replaceChildren(...catalog.map((b, i) => new Option(b.name, i)));
  selectRide(true, strategy);
  $("offline").hidden = course === offlineCourse;
  return strategy;
}
function report(text, error = false) {
  $("loadStatus").textContent = text;
  $("loadStatus").className = error ? "problem" : "";
}
$("offline").onclick = () => {
  installCourse(offlineCourse);
  $("repoUrl").value = "";
  report("기본 코스로 돌아왔습니다.");
};
$("cancelLoad").onclick = () => loading?.abort();
$("githubForm").onsubmit = async (event) => {
  event.preventDefault();
  if (loading) return;
  const controller = new AbortController();
  loading = controller;
  let timeout = false;
  const timer = setTimeout(() => {
    timeout = true;
    controller.abort();
  }, 35000);
  $("cancelLoad").hidden = false;
  $("importButton").disabled = true;
  $("repoUrl").readOnly = true;
  $("routes").inert = true;
  $("strategy").disabled = $("practice").disabled = true;
  $("offline").disabled = true;
  $("repoUrl").blur();
  try {
    const course = await loadGithubCourse(
      $("repoUrl").value,
      controller.signal,
      report,
    );
    if (controller.signal.aborted) throw Error();
    const strategy = installCourse(course);
    $("repoUrl").value = "https://github.com/" + course.repo;
    report(
      (course.limited ? "일부 이력 · " : "") +
        course.nodes.length +
        "개 커밋 · " +
        catalog.length +
        "개 브랜치 · 병합 지점에서 ↓ 제동",
    );
    if (!strategy) window.historyRide.launch();
    if (innerWidth < 700)
      document.querySelector(".view").scrollIntoView({ block: "start" });
  } catch (e) {
    report(
      controller.signal.aborted
        ? timeout
          ? "시간이 초과됐습니다. 다시 시도하세요."
          : "불러오기를 취소했습니다."
        : e instanceof TypeError
          ? "GitHub에 연결하지 못했습니다. 연결 상태를 확인하세요."
          : e.message,
      true,
    );
  } finally {
    clearTimeout(timer);
    loading = null;
    $("cancelLoad").hidden = true;
    $("importButton").disabled = false;
    $("repoUrl").readOnly = false;
    $("routes").inert = false;
    $("strategy").disabled = $("practice").disabled = false;
    $("offline").disabled = false;
  }
};
