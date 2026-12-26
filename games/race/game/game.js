const $ = (id) => document.getElementById(id);
function drawGraph() {
  const { main, feature } = s.refs,
    mint = "#5affd5",
    gold = "#ffcd65";
  let g = "";
  const line = (d, c) =>
    (g +=
      '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="3"/>');
  const label = (x, y, t, c) =>
    (g +=
      '<text font-size="14" font-weight="bold" font-family="monospace" x="' +
      x +
      '" y="' +
      y +
      '" fill="' +
      c +
      '">' +
      t +
      "</text>");
  function dot(x, y, t, c) {
    g +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="8" fill="#13192d" stroke="' +
      c +
      '" stroke-width="4"/>';
    label(x - 4, y - 16, t, c);
  }
  if (main !== "A") line("M22 40H130", mint);
  if (feature === "C") {
    line("M22 40Q55 40 65 70T130 94", gold);
  }
  if (main === "M") {
    line("M130 40H229", mint);
    line("M130 94Q176 94 185 67T229 40", gold);
    dot(229, 40, "M", mint);
  }
  dot(22, 40, "A", mint);
  if (main !== "A") dot(130, 40, "B", mint);
  if (feature === "C") {
    dot(130, 94, "C", gold);
  }
  label(main === "M" ? 244 : main !== "A" ? 147 : 40, 45, "main", mint);
  if (feature === "A") {
    line("M22 50V94H35", gold);
    label(41, 99, "feature", gold);
  }
  if (feature === "C") label(147, 99, "feature", gold);
  $("graph").innerHTML = g;
  $("head").textContent = "HEAD → " + s.head;
  const ref = s.refs[s.head];
  $("parts").innerHTML = ["CM", "BM"]
    .map(
      (v, i) =>
        '<span class="' +
        (v.includes(ref) ? "on" : "") +
        '">' +
        ["전조등", "제동 강화"][i] +
        (v.includes(ref) ? " ON" : " OFF") +
        "</span>",
    )
    .join("");
}
const lanes = [-1, 1, 0, -1, 0, 1, 0, -1];
let s;
function reset(skip = false) {
  s = {
    phase: "",
    head: "main",
    refs: { main: "A" },
    parents: { A: [] },
    log: ["$ git status", "On branch main"],
    lane: 0,
    x: 0,
    brake: 0,
    distance: 0,
    time: 0,
    penalty: 0,
    hits: 0,
    gate: 0,
    ttl: 0,
  };
  enter(skip ? "fork" : "learnRight");
}
function enter(phase) {
  if (phase === "fork") window.arcade?.cue("fork");
  if (phase === "ready") window.arcade?.cue("merge");
  if (phase === "race") window.arcade?.cue("start");
  if (phase === "finish") window.arcade?.cue("finish");
  s.phase = phase;
  s.progress = 0;
  s.waiting = false;
  s.brake = 0;
  s.ttl = 0;
  const feature = s.head === "feature";
  s.target =
    {
      learnRight: 1,
      learnCenter: 0,
      learnBrake: 0,
      pit: feature ? 1 : -1,
      switch: feature ? -1 : 1,
      return: -1,
      merge: 0,
    }[phase] ?? null;
  if (["pit", "switch", "return", "fork", "ready", "race"].includes(phase))
    s.lane = 0;
  if (phase === "race")
    Object.assign(s, {
      time: 0,
      distance: 0,
      gate: 0,
      hits: 0,
      penalty: 0,
      x: 0,
    });
  panel();
}
function instructions() {
  const f = s.head === "feature";
  switch (s.phase) {
    case "learnRight":
      return [
        "연습 1 / 3",
        "→ 키를 눌러 오른쪽으로 이동하세요",
        "차는 자동으로 달립니다. 키보드 방향키를 누르거나 아래의 빛나는 버튼을 터치하세요.",
        "오른쪽으로 한 칸 →",
      ];
    case "learnCenter":
      return [
        "연습 2 / 3",
        "← 키로 가운데 차선으로 돌아오세요",
        "한 번 누르면 한 칸 이동합니다. 왼쪽 끝까지 가려면 두 번 누르세요.",
        "← 가운데로 복귀",
      ];
    case "learnBrake":
      return [
        "연습 3 / 3",
        "↓ 키로 노란 정지선에서 멈추세요",
        "노란색은 제동 신호입니다. 제동 버튼을 한 번 눌러 연습을 마치세요.",
        "↓ 제동 연습",
      ];
    case "fork":
      return [
        "01 / 분기",
        "어느 도로부터 달려 볼까요?",
        "왼쪽 main은 브레이크, 오른쪽 feature는 전조등입니다. 두 길 모두 출발점 A에서 시작해요.",
        "← main　또는　feature →",
      ];
    case "pit":
      return [
        s.parents.B || s.parents.C ? "04 / 두 번째 커밋" : "02 / 첫 커밋",
        f
          ? "오른쪽 피트에서 전조등을 장착하세요"
          : "왼쪽 피트에서 브레이크를 강화하세요",
        "지금 달리는 길(브랜치)은 " +
          s.head +
          "입니다. 노란 PIT에서 ↓로 멈추면 이 길에만 변경을 저장합니다.",
        s.lane === s.target
          ? "↓ 피트에서 제동"
          : f
            ? "오른쪽 PIT →"
            : "← 왼쪽 PIT",
      ];
    case "switch":
      return [
        "03 / 전환",
        f
          ? "전조등 C 저장 완료! 왼쪽 main으로 가세요"
          : "브레이크 B 저장 완료! 오른쪽 feature로 가세요",
        "커밋은 작업을 저장한 지점입니다. 다른 길로 옮기면 방금 저장한 장비는 원래 길에 남습니다.",
        f ? "← main으로 전환" : "feature로 전환 →",
      ];
    case "return":
      return [
        "05 / 복귀",
        "전조등 C 저장 완료! 왼쪽 main으로 돌아가세요",
        "병합 결과는 현재 브랜치에 저장됩니다. 결과를 받을 main으로 먼저 이동하세요.",
        "← main으로 복귀",
      ];
    case "merge":
      return [
        "마지막 구간 / 병합",
        "가운데 합류선으로 차를 옮기세요",
        "main의 B에는 브레이크, feature의 C에는 전조등이 있습니다. 가운데로 합류하면 main에 두 변경을 모읍니다.",
        "가운데 MERGE 통과",
      ];
    case "ready":
      return [
        "병합 완료",
        "두 장치가 모두 켜졌어요!",
        "main의 새 커밋 M은 B와 C를 부모로 가집니다. feature는 C에 남습니다. 이제 8개 게이트에 도전하세요.",
        "B + C → M",
      ];
    case "race":
      return [
        "야간 레이스",
        "게이트가 있는 차선으로 이동하세요",
        "민트색은 그대로 통과하고 노란색은 가까워지면 ↓로 제동하세요. 놓치면 2초가 추가됩니다.",
        "",
      ];
    case "finish":
      return [
        "완주",
        "게이트 " + s.hits + " / 8 · 벌점 " + s.penalty + "초",
        "출발점 A에서 갈라진 두 길을 M에서 합쳤습니다. 다른 순서로 달려도 결과가 같은지 확인해 보세요.",
        "FINISH",
      ];
  }
}
function panel() {
  const [step, title, hint] = instructions();
  $("step").textContent = step;
  $("title").textContent = title;
  $("hint").textContent = hint;
  $("skip").hidden = !s.phase.startsWith("learn");
  $("log").textContent = s.log.slice(-3).join("\n");
  const done = ["ready", "finish"].includes(s.phase);
  for (const id of ["left", "right", "brake"]) $(id).hidden = done;
  $("next").hidden = !done;
  $("next").textContent =
    s.phase === "ready" ? "야간 레이스 출발 ↵" : "다시 달리기 ↵";
  drawGraph();
  render();
}
function act(dir) {
  if (window.historyRide?.active) return window.historyRide.act(dir);
  const p = s.phase;
  if (p === "ready" || p === "finish") return;
  window.arcade?.cue(dir === 0 ? "brake" : "lane");
  if (dir === 0) {
    if (p === "learnBrake") {
      enter("fork");
      return;
    }
    if (p === "pit" && s.lane === s.target) s.stop = true;
    s.brake = 0.8;
  } else {
    s.lane = Math.max(-1, Math.min(1, s.lane + dir));
    s.stop = false;
    if (p === "learnRight" && s.lane < 0) s.lane = 0;
    if (p === "learnRight" && s.lane === 1) enter("learnCenter");
    else if (p === "learnCenter" && s.lane === 0) enter("learnBrake");
    else if (p === "learnBrake") s.lane = 0;
  }
  render();
}
function switchRoad() {
  const first = s.phase === "fork";
  if (first) {
    s.refs.feature = "A";
    s.log.push("$ git branch feature");
  }
  const destination = s.lane === 1 ? "feature" : "main";
  if (s.head !== destination) {
    s.head = destination;
    s.log.push("$ git switch " + destination);
  }
  if (s.phase === "return") {
    enter("merge");
    return;
  }
  enter("pit");
}
function save() {
  window.arcade?.cue("pass");
  const f = s.head === "feature",
    id = f ? "C" : "B";
  s.parents[id] = [s.refs[s.head]];
  s.refs[s.head] = id;
  s.log.push('$ git commit -m "' + (f ? "lights" : "brakes") + '"');
  s.stop = false;
  if (s.refs.main === "B" && s.refs.feature === "C")
    enter(f ? "return" : "merge");
  else enter("switch");
}
function needsBrake() {
  return s.gate === 2 || s.gate === 6;
}
function tick(dt) {
  const p = s.phase;
  s.x += Math.sign(s.lane - s.x) * Math.min(Math.abs(s.lane - s.x), dt * 5);
  if (p === "ready" || p === "finish") return;
  s.brake = Math.max(0, s.brake - dt);
  if (p.startsWith("learn")) {
    if (p !== "learnBrake") s.distance += dt * 0.55;
    else s.progress = Math.min(1, s.progress + dt);
    return;
  }
  const speed = s.brake ? 0.54 : 1;
  if (p === "race") {
    s.time += dt;
    s.distance += dt * speed;
    s.ttl -= dt;
    if (s.distance >= (s.gate + 1) * 2.6) {
      const aligned = Math.abs(s.x - lanes[s.gate]) < 0.24;
      const ok = aligned && (!needsBrake() || s.brake > 0);
      window.arcade?.cue(ok ? "pass" : "miss");
      if (ok) s.hits++;
      else s.penalty += 2;
      s.flash = ok ? "통과!" : aligned ? "제동 필요 +2초" : "차선 이탈 +2초";
      s.ttl = 0.75;
      if (++s.gate === lanes.length) enter("finish");
    }
    return;
  }
  // Training never times out. Cross a checkpoint only after physical alignment.
  if (s.progress < 1) {
    s.progress = Math.min(1, s.progress + (dt * speed) / 3.3);
    s.distance += dt * speed;
  }
  if (s.progress < 1 || s.x !== s.lane) return;
  s.waiting = true;
  if (p === "fork" && s.lane === 0) return;
  if (s.target !== null && s.lane !== s.target) return;
  if (p === "pit") {
    if (s.stop) save();
    return;
  }
  if (p === "merge") {
    s.parents.M = [s.refs.main, s.refs.feature];
    s.refs.main = "M";
    s.log.push("$ git merge feature");
    enter("ready");
  } else switchRoad();
}
function render() {
  const p = s.phase,
    race = p === "race",
    slow = needsBrake();
  let banner = instructions()[3],
    guide = "";
  if (p === "learnBrake") guide = "brake";
  else if (p === "fork") {
    if (s.lane) banner = s.lane < 0 ? "main · 브레이크" : "feature · 전조등";
  } else if (race) {
    const remaining = (s.gate + 1) * 2.6 - s.distance;
    banner =
      s.ttl > 0
        ? s.flash
        : slow
          ? s.brake
            ? "제동 중"
            : remaining < 0.62
              ? "↓ 지금 제동"
              : "노란 게이트 · 제동 준비"
          : "";
    if (slow && remaining < 0.62) guide = "brake";
  } else if (s.target !== null) {
    if (s.lane !== s.target) {
      guide = s.lane < s.target ? "right" : "left";
      if (s.waiting || p === "merge")
        banner =
          (guide === "left" ? "← 왼쪽으로" : "오른쪽으로 →") + " 이동하세요";
    } else if (p === "pit") {
      guide = s.stop ? "" : "brake";
      if (s.stop) banner = "제동 중 · 피트 진입";
    } else if (["switch", "return"].includes(p)) banner = "전환 중…";
  }
  for (const id of ["left", "right", "brake"])
    $(id).className = id === guide ? "guide" : "";
  $("mode").textContent = race
    ? "GATE " + (s.gate + 1) + " / 8"
    : p.startsWith("learn")
      ? "연습 주행"
      : p === "finish"
        ? "FINISH"
        : s.head + " @ " + s.refs[s.head];
  $("timer").textContent =
    race || p === "finish"
      ? (s.time + s.penalty).toFixed(2) + " s"
      : s.waiting
        ? "조작 대기"
        : p === "ready"
          ? "MERGED"
          : p === "learnBrake"
            ? "제동 연습"
            : "자동 가속";
  $("banner").textContent = banner;
  paint(s, lanes[s.gate], slow);
}
$("left").onclick = () => act(-1);
$("right").onclick = () => act(1);
$("brake").onclick = () => act(0);
$("reset").onclick = () =>
  window.historyRide?.active ? window.historyRide.reset() : reset();
$("skip").onclick = () => reset(true);
$("next").onclick = () =>
  window.historyRide?.active ? window.historyRide.next() : enter("race");
window.addEventListener("keydown", (e) => {
  if (
    $("details").open ||
    ["SELECT", "INPUT"].includes(e.target?.tagName) ||
    e.target?.closest?.("#githubForm, #audioControls") ||
    $("importButton").disabled
  )
    return;
  if (e.key.startsWith("Arrow")) e.preventDefault();
  if (e.repeat) return;
  if (e.key === "f") {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
    return;
  }
  if (window.historyRide?.active && (e.key === " " || e.key === "Enter")) {
    e.preventDefault();
    window.historyRide.next();
    return;
  }
  if (e.key === "Enter" && !$("next").hidden) {
    e.preventDefault();
    enter("race");
    return;
  }
  const dir = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 0 }[e.key];
  if (dir !== undefined) act(dir);
});
window.render_game_to_text = () =>
  window.historyRide?.active
    ? window.historyRide.text()
    : JSON.stringify({
        ...s,
        goal: $("hint").textContent,
        cue: $("banner").textContent,
        coordinates: "-1 left, 0 center, 1 right",
        gateLane: lanes[s.gate],
        needsBrake: needsBrake(),
      });
window.advanceTime = (ms) => {
  if (window.historyRide?.active) return window.historyRide.advance(ms);
  while (ms > 0) {
    tick(Math.min(ms, 16) / 1000);
    ms -= 16;
  }
  render();
  window.arcade?.drive(s);
};
let prev = performance.now();
function frame(t) {
  if (
    !document.hidden &&
    !$("details").open &&
    !$("importButton").disabled &&
    document.activeElement !== $("repoUrl")
  )
    window.advanceTime(Math.max(0, Math.min(t - prev, 100)));
  else window.arcade?.drive(null);
  prev = t;
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
