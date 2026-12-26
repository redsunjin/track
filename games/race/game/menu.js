const catalog = prepareMap(window.trackCourse).stats;
const picker = $("branch");
catalog.forEach((b, i) => picker.add(new Option(b.name, i)));
picker.onchange = () => {
  window.historyRide = makeHistoryRide(
    window.trackCourse,
    picker.selectedIndex,
  );
  selectRide(true);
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
      best = localStorage.getItem("track:time:" + b.id);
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
  const body = details("내 저장소로 달리기");
  append(
    body,
    "p",
    "Track 소스가 있는 폴더에서 아래 명령을 실행하세요. 경로와 기준 브랜치를 본인 저장소에 맞게 바꾸세요.",
  );
  append(
    body,
    "pre",
    'node games/course.mjs --repo "/path/to/repo" --base main --out "../my-ride.html"',
  );
  append(
    body,
    "p",
    "생성된 HTML을 열면 로컬 브랜치와 이미 가져온 원격 브랜치를 선택할 수 있습니다. 저장소 이름, 브랜치, 태그, 커밋 제목이 포함되므로 개인 코스 파일은 공유 전에 확인하세요.",
  );
};

$("jump").onclick = () => window.historyRide.jump();
