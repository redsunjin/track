// Parent links are Git facts. Lanes and braking zones are game rules.
function makeRoute(course) {
  const byId = new Map(
    course.nodes.map((node, i) => [
      node.id,
      { ...node, index: i, children: [] },
    ]),
  );
  for (const node of byId.values())
    for (const id of node.parents) byId.get(id).children.push(node.id);
  const roots = [...byId.values()]
    .filter((n) => !n.parents.length)
    .map((n) => n.id);
  return {
    byId,
    roots,
    forks: [...byId.values()].filter((n) => n.children.length > 1).length,
    merges: course.nodes.filter((n) => n.parents.length > 1).length,
  };
}
function makeHistoryRide(course) {
  const { byId, roots, forks, merges } = makeRoute(course);
  const count = byId.size,
    short = (id) => id.slice(0, 7);
  const controls = ["left", "brake", "right"];
  const bars = course.nodes.map(
    (n) =>
      '<i class="' +
      (n.parents.length > 1 ? "join" : n.files >= 20 ? "slow" : "") +
      '"></i>',
  );
  function strip() {
    const items = bars.slice();
    for (const id of r.trail)
      items[byId.get(id).index] = '<i class="passed"></i>';
    if (r.phase === "gate") items[current().index] = '<i class="now"></i>';
    $("strip").innerHTML = items.join("");
  }
  let r;
  const current = () => byId.get(r.id);
  const choices = () => r.choices.slice(r.page * 2, r.page * 2 + 2);
  function start() {
    r = {
      phase: "start",
      id: roots[0],
      choices: roots,
      page: 0,
      trail: [],
      time: 0,
      penalty: 0,
      hits: 0,
      distance: 0,
      progress: 0,
      x: 0,
      lane: 0,
      brake: 0,
      paused: false,
      flash: "",
      ttl: 0,
    };
    panel();
  }
  function aim(id) {
    const n = byId.get(id);
    r.id = id;
    r.progress = 0;
    r.phase = "gate";
    r.brake = 0;
    r.merge = n.parents.length > 1;
    r.target = r.merge ? 0 : (parseInt(id.slice(0, 6), 16) % 3) - 1;
    r.slow = r.merge || n.files >= 20;
    panel();
  }
  function route(ids) {
    if (ids.length === 1) return aim(ids[0]);
    r.choices = ids;
    r.page = 0;
    r.phase = "junction";
    r.progress = 0;
    r.lane = 0;
    r.brake = 0;
    r.ttl = 0;
    panel();
  }
  function next() {
    if (r.phase === "start" || r.phase === "finish") {
      start();
      route(roots);
      return;
    }
    if (r.phase === "junction" && r.choices.length > 2) {
      r.page = (r.page + 1) % Math.ceil(r.choices.length / 2);
      r.lane = 0;
    } else r.paused = !r.paused;
    panel();
  }
  function act(dir) {
    if (r.paused || !["junction", "gate"].includes(r.phase)) return;
    if (dir === 0) r.brake = 0.85;
    else r.lane = Math.max(-1, Math.min(1, r.lane + dir));
    paintRide();
  }
  function tick(dt) {
    if (r.paused || r.phase === "start" || r.phase === "finish") return;
    r.x += Math.sign(r.lane - r.x) * Math.min(Math.abs(r.lane - r.x), dt * 5);
    r.brake = Math.max(0, r.brake - dt);
    if (r.phase === "junction") {
      if (r.progress < 1) {
        r.progress = Math.min(1, r.progress + dt / 2.4);
        r.distance += dt;
      }
      const select = choices()[r.lane === -1 ? 0 : 1];
      if (r.progress === 1 && r.lane && r.x === r.lane && select) aim(select);
      return;
    }
    r.time += dt;
    r.ttl -= dt;
    const speed = r.brake ? 0.55 : 1;
    r.distance += dt * speed;
    r.progress += (dt * speed) / 2.6;
    if (r.progress < 1) return;
    const aligned = Math.abs(r.x - r.target) < 0.25;
    const hit = aligned && (!r.slow || r.brake > 0);
    if (hit) r.hits++;
    else r.penalty += 2;
    r.flash = hit ? "통과!" : aligned ? "제동 필요 +2초" : "차선 이탈 +2초";
    r.ttl = 0.55;
    r.trail.push(r.id);
    const children = current().children;
    if (!children.length) {
      r.phase = "finish";
      panel();
    } else route(children);
  }
  function graph() {
    const node = current(),
      svg = $("graph");
    // Draw the actual parent and child edges, including the unchosen side of a merge.
    const incoming = node.parents,
      outgoing = r.phase === "junction" ? choices() : node.children;
    let html = "";
    function dot(x, y, id, color) {
      html +=
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="6" fill="' +
        color +
        '"/><text text-anchor="middle" x="' +
        x +
        '" y="' +
        (y + 19) +
        '" fill="' +
        color +
        '" font-size="12" font-family="monospace">' +
        short(id) +
        "</text>";
    }
    function links(ids, x) {
      ids.slice(0, 3).forEach((id, i) => {
        const y =
          ids.length === 1 ? 51 : 12 + i * (76 / Math.min(2, ids.length - 1));
        const color = r.trail.includes(id)
          ? "#5affd5"
          : i === 0
            ? "#b0c3e6"
            : "#ffcd65";
        html +=
          '<path d="M144 51 L' +
          x +
          " " +
          y +
          '" stroke="' +
          color +
          '" stroke-width="2"/>';
        dot(x, y, id, color);
      });
    }
    if (r.phase === "junction" && !r.trail.length) {
      for (const [i, id] of outgoing.entries())
        dot(144, 25 + 50 * i, id, "#ffcd65");
    } else {
      links(incoming, 42);
      links(outgoing, 246);
      dot(144, 51, node.id, "#5affd5");
    }
    svg.innerHTML = html;
  }
  function panel() {
    const n = current(),
      fork = r.phase === "junction",
      home = r.phase === "start",
      done = r.phase === "finish";
    const show = home || done;
    $("skip").hidden = true;
    $("head").textContent = course.ref + " · " + short(course.tip);
    $("mode").textContent = home
      ? "TRACK / " + count + " 커밋"
      : done
        ? "FINISH"
        : fork
          ? "분기 선택"
          : "GATE " +
            (r.trail.length + 1) +
            (forks || roots.length > 1 ? "" : " / " + count);
    $("step").textContent = home
      ? "TRACK  /  " + course.ref
      : done
        ? "FINISH · " + short(course.tip)
        : fork
          ? "경로 선택 · " + r.choices.length + "개"
          : short(n.id) +
            " · " +
            (r.merge
              ? n.parents.length + "개 부모 병합"
              : n.files + "개 파일 변경");
    $("parts").innerHTML =
      "<span>분기 " + forks + "</span><span>병합 " + merges + "</span>";
    $("terminal").textContent = "COMMIT";
    $("log").textContent = short(n.id) + "\n" + n.subject;
    let title, hint;
    if (home) {
      title = "Track의 커밋 " + count + "개를 따라 달리세요";
      hint =
        (forks || merges
          ? "갈림길에서 커밋을 고르고 병합 지점에서 제동하세요."
          : "이 이력은 갈림길 없이 이어집니다.") +
        " ← → 로 차선을 맞추고 노란 게이트 직전에 ↓를 누르세요.";
    } else if (done) {
      title = "완주! " + r.hits + " / " + r.trail.length + " 게이트 통과";
      hint =
        "전체 " +
        count +
        "개 중 " +
        r.trail.length +
        "개 커밋을 지났습니다. 벌점 " +
        r.penalty +
        "초가 기록에 포함됐습니다.";
    } else if (fork) {
      title = "어느 커밋으로 갈까요?";
      hint = choices()
        .map(
          (id, i) =>
            (i ? "→ " : "← ") +
            short(id) +
            " " +
            byId.get(id).subject.slice(0, 42),
        )
        .join("　");
    } else {
      title = r.merge
        ? "병합 지점 · 가운데에서 제동하세요"
        : (r.slow ? "노란 게이트" : "민트 게이트") +
          " · " +
          ["왼쪽", "가운데", "오른쪽"][r.target + 1] +
          " 차선";
      hint = r.paused
        ? "일시 정지 중입니다. 계속을 누르면 같은 위치에서 출발합니다."
        : r.merge
          ? "부모 커밋 " +
            n.parents.map(short).join(" + ") +
            "의 이력이 이곳에서 합쳐집니다."
          : r.slow
            ? "파일 20개 이상 변경 · 게이트에 가까워지면 ↓로 제동하세요."
            : "차선을 맞추고 그대로 통과하세요. 게이트를 놓치면 2초가 추가됩니다.";
    }
    $("title").textContent = title;
    $("hint").textContent = hint;
    for (const id of controls) $(id).hidden = show;
    $("next").hidden = false;
    $("next").textContent = home
      ? "실제 코스 출발 ↵"
      : done
        ? "다시 달리기 ↵"
        : fork && r.choices.length > 2
          ? "다른 길"
          : r.paused
            ? "계속"
            : "정지";
    graph();
    strip();
    paintRide();
  }
  function paintRide() {
    const fork = r.phase === "junction",
      gate = r.phase === "gate",
      home = r.phase === "start";
    const near = r.progress > 0.77;
    let cue = "",
      guide = "";
    if (r.paused) cue = "일시 정지";
    else if (fork)
      cue =
        r.lane === 0
          ? "← 경로 선택 →"
          : r.lane > 0 && !choices()[1]
            ? "← 왼쪽을 선택하세요"
            : "진입 중";
    else if (gate) {
      if (r.lane !== r.target) guide = r.lane < r.target ? "right" : "left";
      else if (r.slow && near) guide = "brake";
      cue =
        r.ttl > 0
          ? r.flash
          : r.slow && near
            ? r.brake
              ? "제동 중"
              : "↓ 지금 제동"
            : ["← 왼쪽", "가운데", "오른쪽 →"][r.target + 1];
    } else cue = home ? short(roots[0]) + " → " + short(course.tip) : "FINISH";
    $("banner").textContent = cue;
    $("timer").textContent = home
      ? "GIT HISTORY"
      : (r.time + r.penalty).toFixed(2) + " s";
    for (const id of controls) $(id).className = id === guide ? "guide" : "";
    const ids = choices();
    paint(
      {
        phase: fork ? "fork" : gate ? (r.merge ? "gitMerge" : "race") : "idle",
        x: r.x,
        brake: r.brake,
        progress: r.progress,
        gateProgress: r.progress,
        distance: r.distance,
        night: current().index >= count * 0.65,
        signs: fork ? [short(ids[0]), ids[1] ? short(ids[1]) : "—"] : null,
      },
      r.target,
      r.slow,
    );
  }
  return {
    active: false,
    reset: start,
    next,
    act,
    text: () =>
      JSON.stringify({
        ...r,
        course: course.ref,
        tip: course.tip,
        choices: choices(),
        cue: $("banner").textContent,
      }),
    advance(ms) {
      while (ms > 0) {
        tick(Math.min(16, ms) / 1000);
        ms -= 16;
      }
      paintRide();
    },
  };
}
window.historyRide = makeHistoryRide(window.trackCourse);
function selectRide(history) {
  window.historyRide.active = history;
  $("strip").hidden = !history;
  $("history").setAttribute("aria-pressed", String(history));
  $("practice").setAttribute("aria-pressed", String(!history));
  $("source").textContent = history
    ? "track / " + window.trackCourse.ref
    : "Git 튜토리얼";
  $("notice").textContent = history
    ? "로컬 Git 기록 · 실제 저장소는 변경되지 않습니다"
    : "모의 저장소 · 실제 Git은 변경되지 않습니다";
  $("keys").textContent = history
    ? "← → 차선 이동 · ↓ 제동 · Enter 출발 / 정지"
    : "자동 가속 · ← → 한 칸씩 이동 · ↓ 제동 · F 전체 화면";
  if (history) window.historyRide.reset();
  else {
    $("terminal").textContent = "TERMINAL";
    reset();
  }
}
$("history").onclick = () => selectRide(true);
$("practice").onclick = () => selectRide(false);
selectRide(true);
