// Self-contained offline snapshot. Insert project values only via textContent.
export function circuitDocument(payload: string): string {
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Track · Pitwall</title>
<style>
* {
  box-sizing: border-box;
}
body {
  background: #0c1014;
  color: #ecf1f4;
  font:
    15px/1.5 system-ui,
    sans-serif;
  margin: 0;
  word-break: keep-all;
}
main {
  width: min(1330px, 95%);
  margin: 24px auto;
}
header,
nav,
.top,
.flex,
.tools {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
header,
.top {
  justify-content: space-between;
}
header {
  margin-bottom: 22px;
}
h1 {
  font:
    italic 1000 29px Arial Black,
    Arial;
  letter-spacing: -1.5px;
  margin: 0;
}
i,
.lime {
  color: #c1ff47;
}
small,
time,
.meta {
  color: #a6b4be;
  font-size: 13px;
}
button,
input {
  font: inherit;
  font-size: 14px;
  color: inherit;
  background: #1b232b;
  padding: 8px 13px;
  border: 1px solid #34424d;
  border-radius: 7px;
  cursor: pointer;
}
button[aria-pressed="true"],
button:hover {
  color: #c1ff47;
  border-color: #a0c750;
}
input {
  cursor: text;
  width: min(100%, 206px);
}
button:focus-visible,
input:focus-visible {
  outline: 2px solid #f9d457;
}
#warning {
  background: #4b301b;
  color: #ffd69c;
  padding: 12px;
  margin-bottom: 15px;
}
.grid {
  display: grid;
  grid-template-columns: minmax(0, 1.94fr) minmax(300px, 1fr);
  gap: 14px;
}
.panel {
  border: 1px solid #293540;
  border-radius: 14px;
  background: #131a20;
  min-width: 0;
  padding: 20px;
}
.circuit {
  background-color: #111920;
  background-image: radial-gradient(#27343e 1px, transparent 1px);
  background-size: 16px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.tag {
  font: bold 12px monospace;
  letter-spacing: 1.5px;
  color: #a8bbc7;
}
svg {
  width: 100%;
  display: block;
  overflow: visible;
}
svg path {
  stroke-linecap: butt;
}
svg text {
  font: bold 16px monospace;
  fill: #dce4ef;
}
.marker {
  cursor: pointer;
}
.marker:focus rect,
.marker:hover rect {
  stroke: white;
  stroke-width: 4;
}
.key {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  color: #b7c6cc;
  font-size: 13px;
}
.green {
  color: #6ee6bd;
}
.red {
  color: #ff8282;
}
.yellow {
  color: #ffca60;
}
h2 {
  font-size: 25px;
  margin: 8px 0;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
h3 {
  margin: 0;
  font-size: 18px;
}
#percent {
  font: italic 900 36px Arial;
  margin-left: auto;
  color: #c1ff47;
}
#detail p {
  margin: 5px 0 12px;
  overflow-wrap: anywhere;
}
#block {
  border-left: 3px solid #ff7373;
  background: #362327;
  padding: 8px;
  color: #ffc1bd;
}
#detail .meta {
  margin-top: 10px;
}
#detail button {
  margin-top: 8px;
}
.board {
  margin-top: 14px;
}
.tools {
  margin: 12px 0;
}
.tools input {
  margin-left: auto;
}
.row {
  display: grid;
  grid-template-columns: 48px 1.2fr 1fr 1.4fr 0.85fr 1.3fr;
  gap: 12px;
  align-items: center;
  text-align: left;
  padding: 12px;
  width: 100%;
  border: 0;
  border-top: 1px solid #2c3740;
  background: transparent;
  border-radius: 0;
}
.row span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.row[aria-pressed="true"] {
  background: #202c32;
  color: inherit;
  box-shadow: inset 3px 0 #c1ff47;
}
.row:hover {
  background: #253038;
}
.num {
  border-radius: 5px;
  text-align: center;
  font: bold 14px monospace;
  background: #0a1115;
  padding: 6px 2px;
}
.bar {
  display: block;
  height: 5px;
  margin-top: 5px;
  background: #2e3944;
  border-radius: 5px;
}
.bar i {
  display: block;
  height: 100%;
  border-radius: 5px;
  background: currentColor;
}
.foot {
  color: #91a3ae;
  font-size: 13px;
  margin: 12px 0;
}
@media (max-width: 900px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .panel {
    padding: 14px;
  }
  .row {
    grid-template-columns: 40px 1fr 1fr;
    gap: 6px;
  }
  .row span:nth-child(4) {
    grid-column: 2/4;
  }
  .row span:nth-child(5) {
    grid-column: 2;
  }
  .titles {
    display: none;
  }
  .tools input {
    margin-left: 0;
    flex: 1;
    min-width: 145px;
  }
  .tag {
    font-size: 11px;
  }
  main {
    margin: 14px auto;
  }
  .circuit {
    padding: 10px;
  }
  .tools {
    gap: 6px;
  }
  button {
    padding: 8px 10px;
  }
  .key {
    gap: 8px;
  }
  #percent {
    font-size: 28px;
  }
}
</style></head>
<body><main>
<header><h1><i>///</i> TRACK　PITWALL</h1><time id="stamp"></time></header>
<div id="warning" hidden role="alert"></div>
<div class="grid">
<div class="panel circuit"><div class="top"><span class="tag">01　PROJECT CIRCUIT</span><span id="counts"></span></div>
<svg viewBox="0 0 820 434" aria-label="프로젝트별 진행률 서킷">
<defs><pattern id="flag" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#12191e"/><path d="M0 0h8v8H0zM8 8h8v8H8z" fill="#eef3fa"/></pattern></defs>
<path id="line" d="M365 352H158Q66 352 66 260V173Q66 75 169 75H274C348 75 322 143 407 143H492C567 143 552 75 627 75H661Q755 75 755 168V227Q755 294 684 294H631C553 294 587 352 497 352H453" fill="none" stroke="#060d11" stroke-width="76"/>

<g id="base"></g><g id="ticks"></g>
<rect x="431" y="321" width="16" height="62" fill="url(#flag)"/>
<text x="286" y="410">START　0%</text><text x="441" y="410">100%　FINISH</text>
<text x="408" y="219" style="font:italic 900 22px Arial;fill:#95aab6" text-anchor="middle">PITWALL</text>
<text id="center" x="408" y="260" style="font:italic 900 31px Arial;fill:#c1ff47" text-anchor="middle"></text>
<g id="cars"></g></svg>
<div class="key"><span class="green">● 정상</span><span class="yellow">● 주의</span><span class="red">● 위험</span><span>! 차단　◷ 업데이트 지연</span></div>
</div>
<aside class="panel"><div class="top"><span class="tag">02　PROJECT RADIO</span><span id="selection" class="lime"></span></div>
<div id="empty" hidden>표시할 프로젝트가 없습니다.</div>
<div id="detail"><div class="flex"><h2 id="name"></h2><span id="percent"></span></div>
<div id="badges"></div><p id="meta" class="meta"></p>
<small>현재 랩 · 체크포인트</small><p id="stage"></p>
<p id="block" hidden></p><small>다음 작업</small><p id="next"></p>
<small id="age"></small><div class="flex"><button id="pin">★ 관심 등록</button><button id="copy">작업 복사</button></div><small id="feedback" role="status"></small>
</div></aside></div>
<div class="panel board"><div class="top"><h3>프로젝트 현황</h3><div class="flex"><small id="result"></small><button id="handoff" disabled>관심 목록 저장</button></div></div>
<div class="tools"><button data-filter="all">전체</button><button data-filter="attention">대기열</button><button data-filter="blocked">차단</button><button data-filter="stale">업데이트 지연</button><button data-filter="pinned">★ 관심</button><input id="search" placeholder="프로젝트 또는 담당자" aria-label="프로젝트 또는 담당자 검색"></div>
<div class="row titles meta"><span>번호</span><span>프로젝트</span><span>진행률</span><span>상태</span><span>담당자</span><span>체크포인트</span></div><div id="rows"></div></div>
<p class="foot">서킷의 번호를 누르면 담당자와 다음 작업이 표시됩니다. 같은 위치의 번호를 반복해서 누르면 프로젝트가 바뀝니다. 관심 목록은 새로고침하면 초기화됩니다. 저장하면 선택한 프로젝트의 후속 작업을 텍스트로 받습니다. 진행률은 각 프로젝트의 자체 목표 기준입니다.</p>
<script id="data" type="application/json">${payload}</script>
<script>
const $ = (id) => document.getElementById(id);
const original = JSON.parse($("data").textContent);
let { projects, incomplete, captured } = original;
const pin = new Set();
let filter = "all",
  selected;
const colors = { unknown: "#b9cbe1", green: "#6ee6bd", red: "#ff8282", yellow: "#ffca60" };
function put(id, text) {
  $(id).textContent = text;
}
function svg(parent, tag, attrs, text) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.textContent = text || "";
  parent.append(el);
  return el;
}
put("stamp", "저장 시점　" + new Date(captured).toLocaleString("ko-KR"));
if (incomplete) {
  $("warning").hidden = false;
  put(
    "warning",
    "조회 불완전 · " + incomplete + "곳의 상태를 읽지 못했습니다. 터미널에서 경고를 확인하세요.",
  );
}
const line = $("line"),
  length = line.getTotalLength(),
  d = line.getAttribute("d");
for (const [w, color, dash] of [
  [66, "#60747d", "none"],
  [61, "#202c35", "none"],
  [57, "#94a5af", "9 10"],
  [53, "#35424c", "none"],
  [2, "#89959e", "11 10"],
])
  svg($("base"), "path", { d, fill: "none", stroke: color, "stroke-width": w, "stroke-dasharray": dash });
const point = (percent) => line.getPointAtLength((percent * length) / 100);
for (const n of [25, 50, 75]) {
  const p = point(n);
  svg(
    $("ticks"),
    "text",
    { x: p.x + (n === 25 ? 60 : n === 75 ? -68 : 0), y: p.y + (n === 50 ? -47 : 6), "text-anchor": "middle" },
    n + "%",
  );
}
function status(p) {
  return [
    p.health === "unknown" ? p.statusLabel || p.source || "미확인" : p.health.toUpperCase(),
    p.blocked ? "! 차단" : "",
    p.stale ? "◷ 지연" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
function percent(p) {
  return p.percent === null ? "미산정" : p.percent + "%";
}
function select(p) {
  selected = p;
  render();
}
function render() {
  const term = $("search").value.toLowerCase().trim();
  const source = $("source")?.value;
  const list = projects.filter(
    (p) =>
      (!source || p.source === source) &&
      (filter === "all" || (filter === "pinned" ? pin.has(p.id) : p[filter])) &&
      [p.name, p.repo, p.owner].join(" ").toLowerCase().includes(term),
  );
  if (!list.includes(selected)) selected = list[0];
  for (const btn of document.querySelectorAll("[data-filter]")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.filter === filter));
    btn.onclick = () => {
      filter = btn.dataset.filter;
      render();
    };
  }
  $("handoff").disabled = pin.size === 0;
  put(
    "counts",
    "대기열 " +
      projects.filter((p) => p.attention).length +
      "　차단 " +
      projects.filter((p) => p.blocked).length +
      "　지연 " +
      projects.filter((p) => p.stale).length,
  );
  put("result", "전체 " + projects.length + "개 중 " + list.length + "개 표시");
  put("center", selected ? "#" + selected.id + "   " + percent(selected) : "—");
  $("rows").replaceChildren();
  $("cars").replaceChildren();
  for (const p of list) {
    const row = document.createElement("button");
    row.className = "row";
    row.setAttribute("aria-pressed", String(p === selected));
    const cell = (text, cls = "") => {
      const s = document.createElement("span");
      s.className = cls;
      s.textContent = text;
      row.append(s);
      return s;
    };
    cell(p.id, "num " + p.health);
    cell((pin.has(p.id) ? "★ " : "") + p.name);
    const value = cell(percent(p), p.health),
      bar = document.createElement("span"),
      fill = document.createElement("i");
    bar.className = "bar";
    fill.style.width = p.percent + "%";
    fill.style.color = colors[p.health];
    bar.append(fill);
    if (p.percent !== null) value.append(bar);
    if (p.source && p.percent !== null) {
      const label = document.createElement("small");
      label.style.display = "block";
      label.textContent = p.source;
      value.append(label);
    }
    cell(status(p), p.health);
    cell(p.owner);
    cell(p.checkpoint);
    row.onclick = () => select(p);
    $("rows").append(row);
  }
  const groups = [];
  for (const p of list.filter((p) => p.percent !== null).sort((a, b) => a.percent - b.percent)) {
    const last = groups.at(-1);
    if (last && ((p.percent - last[0].percent) * length) / 100 < 62) last.push(p);
    else groups.push([p]);
  }
  for (const group of groups) {
    const chosen = group.includes(selected),
      p = chosen ? selected : group[0],
      pos = point(p.percent);
    const car = svg($("cars"), "g", {
      transform: "translate(" + pos.x + "," + pos.y + ")",
      class: "marker",
      tabindex: 0,
      role: "button",
      "aria-label": group.map((e) => e.name + " " + e.percent + "%").join(", "),
    });
    svg(car, "title", {}, group.map((e) => e.name + " " + e.percent + "%").join(" / "));
    if (chosen)
      svg(car, "rect", {
        x: -27,
        y: -20,
        width: 54,
        height: 40,
        rx: 12,
        fill: "#11161c",
        stroke: "#c1ff47",
        "stroke-width": 3,
      });
    for (const x of [-16, 8])
      for (const y of [-17, 10]) svg(car, "rect", { x, y, width: 8, height: 7, fill: "#05080a" });
    svg(car, "rect", { x: -21, y: -14, width: 42, height: 28, rx: 8, fill: colors[p.health] });
    svg(car, "text", { x: 0, y: 6, "text-anchor": "middle", style: "fill:#10191e" }, p.id);
    if (group.length > 1 || p.blocked || p.stale) {
      svg(car, "circle", {
        cx: 19,
        cy: -17,
        r: 13,
        fill: p.blocked ? "#c52c43" : "#12202a",
        stroke: "white",
      });
      svg(
        car,
        "text",
        { x: 19, y: -12, "text-anchor": "middle", style: "font-size:13px" },
        group.length > 1 ? "×" + group.length : p.blocked ? "!" : "◷",
      );
    }
    car.onclick = () => select(group[(group.indexOf(selected) + 1) % group.length]);
    car.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        car.onclick();
      }
    };
  }
  $("empty").hidden = !!selected;
  $("detail").hidden = !selected;
  put("feedback", "");
  put("selection", selected ? "#" + selected.id : "");
  const link = $("remote");
  if (link) link.hidden = !selected?.source;
  if (!selected) return;
  const p = selected;
  put("name", p.name);
  put("percent", percent(p));
  if (link && p.source) {
    link.href = "https://github.com/" + p.repo + (p.target || "");
    link.textContent = p.target ? "GitHub 작업 열기 ↗" : "저장소 열기 ↗";
  }
  put("badges", status(p));
  $("badges").className = p.health;
  put(
    "meta",
    p.repo +
      " · " +
      (p.source ? p.source + " · " : "") +
      p.owner +
      (p.activeTasks == null ? "" : " · 진행 " + p.activeTasks + " / 차단 " + p.blockedTasks),
  );
  put("stage", p.lap + " · " + p.checkpoint);
  $("block").hidden = !p.blocked;
  put("block", "차단 사유 · " + p.blocked);
  put("next", p.next);
  put(
    "age",
    p.age
      ? (p.ageKind || "마지막 이벤트") + " · " + new Date(p.age).toLocaleString("ko-KR")
      : "마지막 이벤트 없음",
  );
  put("pin", pin.has(p.id) ? "★ 관심 해제" : "☆ 관심 등록");
}
$("handoff").onclick = () => {
  const lines = ["Pitwall · " + captured];
  if (incomplete) lines.push("조회 불완전 · 누락된 프로젝트 확인 필요");
  for (const p of projects.filter((row) => pin.has(row.id))) {
    lines.push(
      "",
      p.name + " (" + p.repo + ") · " + percent(p) + " · " + (p.source ? p.source + " · " : "") + status(p),
      "담당자 " + p.owner,
      "체크포인트 " + p.checkpoint,
    );
    if (p.blocked) lines.push("차단 사유 " + p.blocked);
    lines.push("다음 작업 " + p.next);
  }
  const url = URL.createObjectURL(
    new Blob([lines.join(String.fromCharCode(10))], { type: "text/plain;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "pitwall-follow-up.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$("search").oninput = render;
$("pin").onclick = () => {
  if (pin.has(selected.id)) pin.delete(selected.id);
  else pin.add(selected.id);
  render();
};
$("copy").onclick = async () => {
  const p = selected,
    text = [p.name + " · " + p.owner, p.checkpoint, p.blocked, p.next].filter(Boolean).join(" / ");
  try {
    await navigator.clipboard.writeText(text);
    put("feedback", "작업을 복사했습니다.");
  } catch {
    put("feedback", text);
  }
};
if ($("github")) {
  $("source").onchange = render;
  window.showCircuit = (loaded, partial) => {
    const pinned = new Set(projects.filter((p) => pin.has(p.id)).map((p) => p.repo.toLowerCase()));
    const previous = selected?.repo.toLowerCase();
    projects = loaded || original.projects;
    captured = loaded ? new Date().toISOString() : original.captured;
    incomplete = partial;
    put("stamp", (loaded ? "GitHub 조회　" : "예시 데이터　") + new Date(captured).toLocaleString("ko-KR"));
    $("source").hidden = !loaded;
    $("source").value = "";
    $("search").value = "";
    filter = "all";
    pin.clear();
    for (const p of projects) if (pinned.has(p.repo.toLowerCase())) pin.add(p.id);
    selected = projects.find((p) => p.repo.toLowerCase() === previous);
    render();
  };
}
render();
</script></main></body></html>`;
}
