const $ = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
const d =
  "M430 407 H179 Q82 407 82 310 V178 Q82 80 180 80 H260 C340 80 324 161 407 161 H492 C580 161 566 74 655 74 H696 Q784 74 784 164 V244 Q784 310 712 310 H666 C587 310 628 407 533 407 Z";
path.setAttribute("d", d);
const length = path.getTotalLength();
const road = new Path2D(d);
const turf = document.createElement("canvas");
turf.width = 1720;
turf.height = 980;
const g = turf.getContext("2d");
g.scale(2, 2);
ctx.scale(2, 2);
function point(t, offset = 0) {
  const pos = (((t % 1) + 1) % 1) * length;
  const p = path.getPointAtLength(pos),
    q = path.getPointAtLength((pos + 1) % length);
  const angle = Math.atan2(q.y - p.y, q.x - p.x);
  return {
    x: p.x - Math.sin(angle) * offset,
    y: p.y + Math.cos(angle) * offset,
    angle,
  };
}
function box(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function circuit() {
  box(g, "#184738", 0, 0, 860, 490);
  for (let i = -500; i < 900; i += 52) {
    g.save();
    g.transform(1, 0, 0.6, 1, i, 0);
    box(g, "#1c4d3c", 0, 0, 26, 490);
    g.restore();
  }
  let seed = 173;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const x = rand() * 860,
      y = rand() * 490;
    if (x > 300 && x < 520 && y > 205 && y < 330) continue;
    if (x > 130 && x < 740 && y > 110 && y < 385 && rand() > 0.12) continue;
    const r = 4 + rand() * 8;
    for (const [v, color] of [
      [1, "#0b322a"],
      [0, "#12523d"],
      [-0.4, "#257051"],
    ]) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x + v * 2, y + v * 4, r * (v < 0 ? 0.72 : 1), 0, Math.PI * 2);
      g.fill();
    }
  }
  for (const [width, color, dash] of [
    [107, "#102c27"],
    [102, "#63746b"],
    [98, "#24473f"],
    [82, "#e3e5ce"],
    [82, "#f25846", [16, 16]],
    [70, "#202a2e"],
    [64, "#354046"],
    [60, "#303b41"],
    [1.8, "#859192", [11, 12]],
  ]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.setLineDash(dash || []);
    g.stroke(road);
  }
  g.setLineDash([]);
  for (let j = 0; j < 10; j++)
    for (let k = 0; k < 3; k++)
      box(
        g,
        (j + k) % 2 ? "#0e1718" : "#f5f3dc",
        420 + k * 7,
        372 + j * 7,
        7,
        7,
      );
  for (let i = 0; i < 16; i++) {
    const p = point((i + 0.45) / 16);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.angle);
    g.fillStyle = "#b8c2be";
    g.fill(new Path2D("M-5 -5 L5 0 L-5 5 L-2 0Z"));
    g.restore();
  }
  for (const [x, y, w] of [
    [155, 132, 98],
    [270, 324, 178],
    [618, 159, 94],
  ]) {
    box(g, "#102826", x + 5, y + 6, w, 32);
    box(g, "#657578", x, y, w, 32);
    for (let n = 0; n < w - 4; n += 6)
      for (let m = 0; m < 5; m++)
        box(
          g,
          ["#273235", "#7e9394", "#d19050", "#aec3bd"][Math.floor(rand() * 4)],
          x + 2 + n,
          y + 2 + m * 6,
          4,
          4,
        );
  }
  box(g, "#0b2e29", 303, 218, 222, 91);
  g.font = "bold 13px monospace";
  g.fillStyle = "#dbe9da";
  g.fillText("START / FINISH", 475, 466);
}
circuit();
function car(t, lane, color, back) {
  const p = point(t, lane);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle + (back ? Math.PI : 0));
  box(ctx, "#0007", -19, -9, 42, 23);
  for (const x of [-14, 8])
    for (const y of [-11, 6]) box(ctx, "#081114", x, y, 8, 5);
  box(ctx, color, -18, -8, 28, 16);
  box(ctx, color, 9, -5, 10, 10);
  box(ctx, "#0e2428", -8, -6, 14, 12);
  box(ctx, "#69868b", 2, -5, 3, 10);
  box(ctx, color, -20, -11, 4, 22);
  box(ctx, color, 16, -10, 4, 20);
  box(ctx, "white", 8, -1, 10, 2);
  ctx.restore();
}
let tracks,
  route,
  stops,
  bug,
  plans,
  turn,
  phase,
  loading = false;
const names = ["a", "b"];
const count = () => route.nodes.length;
function draw() {
  ctx.drawImage(turf, 0, 0, 860, 490);
  for (let i = 1; i <= count(); i++) {
    const p = point(i / count()),
      selected = stops.includes(i);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    if (selected || i === bug)
      box(ctx, selected ? "#65f6bb55" : "#ff635566", -12, -34, 24, 68);
    if (i !== count())
      box(ctx, selected ? "#65f6bb" : "#ffffff70", -2, -34, 4, 68);
    ctx.restore();
  }
  plans.forEach(({ steps, total }, n) => {
    const k = Math.min(Math.floor(turn), total),
      prev = steps[k - 1]?.at || 0,
      s = steps[k];
    const at = s ? prev + (s.at - prev) * (turn - k) : prev;
    car(at / count(), n ? 16 : -16, n ? "#ffb457" : "#65f6bb", s?.at < prev);
    $(names[n]).textContent =
      phase === "ready"
        ? n
          ? "최종 검사만"
          : stops.length
            ? stops.slice().sort().join(", ") + "번 검사"
            : "검사 지점 없음"
        : s
          ? s.label + " · " + k + "턴"
          : "완주 · " + total + "턴";
  });
  $("time").textContent = Math.floor(turn) + " TURN";
  $("state").textContent = phase.toUpperCase();
}
function controls() {
  const locked = phase === "racing" || phase === "paused";
  for (const e of document.querySelectorAll(".stop,.pin"))
    e.disabled = locked || Number(e.dataset.id) === count();
  for (const id of ["fault", "branch", "load"])
    $(id).disabled = locked || loading;
  $("start").disabled = loading;
  $("start").textContent = {
    ready: "▶ 경기 시작",
    racing: "Ⅱ 일시 정지",
    paused: "▶ 계속",
    finish: "↻ 다시 경기",
  }[phase];
}
function configure() {
  phase = "ready";
  turn = 0;
  plans = [simulate(count(), stops, bug), simulate(count(), [], bug)];
  $("pins").replaceChildren();
  $("list").replaceChildren();
  route.nodes.forEach((node, index) => {
    const i = index + 1,
      last = i === count(),
      on = stops.includes(i);
    const p = point(i / count(), -57);
    for (const map of [true, false]) {
      const btn = document.createElement("button");
      btn.className = map ? "pin" + (bug === i ? " bad" : "") : "stop";
      btn.dataset.id = i;
      btn.title = node.id.slice(0, 7) + " · " + node.subject;
      btn.setAttribute(
        "aria-label",
        i + "번 " + btn.title + (last ? " 최종 검사" : " 검사 선택"),
      );
      btn.setAttribute("aria-pressed", String(on));
      if (map) {
        btn.textContent = i;
        btn.style.left = p.x / 8.6 + "%";
        btn.style.top = Math.max(9,Math.min(91,p.y / 4.9)) + "%";
      } else {
        btn.innerHTML = "<b></b><span></span><em></em>";
        btn.firstChild.textContent = i;
        btn.children[1].textContent = btn.title;
        btn.lastChild.textContent = last ? "최종" : on ? "검사" : "＋";
      }
      btn.onclick = () => {
        stops = on ? stops.filter((j) => j !== i) : [...stops, i];
        configure();
      };
      $(map ? "pins" : "list").append(btn);
    }
  });
  $("report").textContent = bug
    ? "빨간 ! 표시가 있는 " +
      bug +
      "번에서 결함이 생깁니다. 늦게 발견할수록 더 멀리 돌아갑니다."
    : "이번에는 결함이 없습니다. 중간 검사가 얼마나 걸리는지 비교하세요.";
  controls();
  draw();
}
function loadRoute() {
  route = tracks[$("branch").selectedIndex];
  bug = Math.min(2, count() - 1);
  stops = [bug];
  $("fault").replaceChildren(
    new Option("결함 없음", 0),
    ...route.nodes
      .slice(0, -1)
      .map((_, i) => new Option(i + 1 + "번 작업", i + 1)),
  );
  $("fault").value = bug;
  configure();
}
function install(course) {
  const options = circuits(course);
  if (!options.length) throw Error("연결된 커밋이 두 개 이상 필요합니다.");
  tracks = options;
  $("repo").textContent = course.repo || "track";
  $("branch").replaceChildren(...tracks.map((r, i) => new Option(r.name, i)));
  loadRoute();
}
function finish() {
  phase = "finish";
  controls();
  const diff = plans[1].total - plans[0].total;
  const title =
    diff > 0
      ? "A 승리 · " + diff + "턴 단축"
      : diff < 0
        ? "B 승리 · " + -diff + "턴 차이"
        : "동점 · 두 차의 비용이 같습니다";
  const report = $("report");
  report.innerHTML =
    "<strong></strong><table><tr><th>전략</th><th>작업</th><th>검사</th><th>수정</th><th>재작업</th><th>합계</th></tr></table>";
  report.firstChild.textContent = title;
  plans.forEach(({ cost, total }, i) => {
    const row = report.querySelector("table").insertRow();
    for (const v of [
      i ? "B" : "A",
      cost.work,
      cost.test,
      cost.repair,
      cost.redo,
      total,
    ])
      row.insertCell().textContent = v;
  });
  report.append(
    "A가 검사에 " +
      stops.length +
      "턴을 더 쓰고 재작업을 " +
      (plans[1].cost.redo - plans[0].cost.redo) +
      "턴 줄였습니다. " +
      (bug
        ? "결함 없음을 선택해 다시 비교해 보세요."
        : "검사 지점을 줄여 보세요."),
  );
}
function advance(ms) {
  if (phase !== "racing") return;
  const end = Math.max(...plans.map((p) => p.total));
  turn = Math.min(end, turn + ms / 660);
  if (turn >= end) finish();
  draw();
}
$("start").onclick = () => {
  if (phase === "finish") configure();
  phase = phase === "racing" ? "paused" : "racing";
  controls();
  $("report").textContent =
    "차가 멈추면 검사 중입니다. 결함을 늦게 발견한 차는 뒤로 돌아가 작업을 다시 합니다.";
  if (innerWidth < 940) $("map").scrollIntoView({ block: "start" });
  draw();
};
$("reset").onclick = configure;
$("branch").onchange = loadRoute;
$("fault").onchange = () => {
  bug = Number($("fault").value);
  configure();
};
document.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  if (loading || $("load").disabled) return;
  loading = true;
  controls();
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 35000);
  try {
    const c = await loadGithubCourse(
      document.querySelector("input").value,
      controller.signal,
      (t) => ($("notice").textContent = t),
    );
    install(c);
    $("notice").textContent = c.limited ? "일부 이력만 불러왔습니다." : "";
  } catch (err) {
    $("notice").textContent = err.message;
  } finally {
    clearTimeout(timer);
    loading = false;
    controls();
  }
};
install(window.trackCourse);
window.advanceTime = advance;
window.render_game_to_text = () =>
  JSON.stringify({
    phase,
    turn,
    bug,
    stops,
    commits: route.nodes.map((n) => n.id),
    cars: names.map((id) => $(id).textContent),
    totals: phase === "finish" ? plans.map((p) => p.total) : null,
  });
let prev = performance.now();
function frame(now) {
  advance(Math.min(now - prev, 100));
  prev = now;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
