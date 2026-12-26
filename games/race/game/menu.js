let catalog = prepareMap(window.trackCourse).stats;
const picker = $("branch");
catalog.forEach((b, i) => picker.add(new Option(b.name, i)));
picker.onchange = () => {
  window.historyRide = makeHistoryRide(
    window.trackCourse,
    picker.selectedIndex,
  );
  selectRide(true, $("strategy").getAttribute("aria-pressed") === "true");
};
function details(title) {
  const body = $("detailBody");
  $("detailTitle").textContent = title;
  body.replaceChildren();
  $("details").showModal();
  return body;
}
function append(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
$("compare").onclick = () => {
  const body = details("브랜치별 코스 비교");
  const table = append(body, "table", "");
  const header = table.insertRow();
  for (const name of ["본선", "게이트", "병합", "최고 기록"])
    append(header, "th", name);
  catalog.forEach((b, i) => {
    const row = table.insertRow();
    const btn = append(row.insertCell(), "button", b.name);
    if (picker.selectedIndex === i) btn.style.color = "#5affd5";
    btn.onclick = () => {
      $("details").close();
      picker.selectedIndex = i;
      picker.onchange();
    };
    row.insertCell().textContent = b.road.length;
    row.insertCell().textContent = b.mergeCount;
    let best;
    try {
      best = localStorage.getItem(courseKey(window.trackCourse, b));
    } catch {}
    row.insertCell().textContent = best ? best + "s" : "—";
  });
  append(
    body,
    "p",
    "첫 번째 부모를 잇는 본선 기준입니다. 출구를 이용하지 않은 완주 기록만 이 브라우저에 저장합니다. 브랜치를 누르면 해당 코스로 다시 시작합니다.",
  );
};
$("personal").onclick = () => {
  const body = details("GitHub 코스로 달리기");
  append(
    body,
    "p",
    "공개 저장소 주소 또는 owner/repo를 입력하고 Enter를 누르세요. 로그인 없이 브라우저가 GitHub에서 직접 읽습니다. 생성 후 3초 동안 정지 버튼으로 출발을 미룰 수 있습니다.",
  );
  append(
    body,
    "p",
    "기본 브랜치 최근 최대 300개, 브랜치와 태그 각 100개, 연결을 위한 추가 브랜치 최대 3개에서 각 100개 커밋을 조회합니다. 시작점과 연결된 구간만 사용합니다. 제동 구간은 병합 지점입니다.",
  );
  append(
    body,
    "p",
    "비공개 저장소는 주소로 열 수 없습니다. 로컬 코스 생성 기능은 기존대로 사용할 수 있습니다.",
  );
};
$("jump").onclick = () => window.historyRide.jump();
