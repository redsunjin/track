// All course metadata comes from a local snapshot. Never evaluate commit text.
function makeHistoryRide(course, index = 0) {
  const map = prepareMap(course);
  const { byId, forks, merges, stats, labels } = map;
  const branch = stats[index],
    road = branch.road;
  const through = new Map(road.map((id, i) => [id, road[i + 1]]));
  const root = road[0];
  const key = courseKey(course, branch);
  const best = () => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const nameOf = (id) =>
    through.has(id) ? branch.name : labels.get(id) || "분기 " + id.slice(0, 7);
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
    for (const id of [...r.trail, ...r.excursions.flat()])
      items[byId.get(id).index] = '<i class="passed"></i>';
    if (r.phase === "gate") items[current().index] = '<i class="now"></i>';
    $("strip").innerHTML = items.join("");
  }
  let r, session;
  // Match by distance so braking or the decision dialog cannot desync lanes.
  let trace = [];
  function sampleLine() {
    const slot =
      (r.passed || 0) * 100 + Math.min(99, Math.floor(r.progress * 100));
    if (!session.results.length) trace[slot] = r.x;
    else r.ghost = trace[slot];
  }
  function strategy() {
    session = {
      branch: branch.name,
      path: strategyPath(byId, road),
      stage: "plan",
      results: [],
    };
    start();
    showStrategy();
  }
  function showStrategy() {
    strategyDialog(
      session,
      byId,
      (defect) => {
        if (!session.results.length) trace = [];
        session.defect = defect;
        session.stage = "race";
        session.early = session.results.length
          ? !session.results[0].early
          : null;
        start();
        r.countdown = 3;
        aim(session.path[0]);
        window.arcade?.cue("tick");
      },
      (early) => {
        session.early = early;
        session.stage = "race";
        aim(session.path[1]);
      },
      () => selectRide(true),
    );
  }
  function strategyGate() {
    const { path, results } = session;
    if (r.passed === 1 && session.early === null) {
      session.stage = "choice";
      r.phase = "choice";
    } else if (r.passed < path.length) {
      return aim(path[r.passed]);
    } else {
      window.arcade?.cue("finish");
      r.phase = "finish";
      session.stage = "result";
      results.push({
        early: session.early,
        ...strategyCost(path.length, session.defect, session.early),
        hits: r.hits,
        seconds: (r.time + r.penalty).toFixed(2),
      });
    }
    panel();
    showStrategy();
  }
  const current = () => byId.get(r.id);
  const choices = () => [r.choices[0], r.choices[1 + r.page]];
  function start() {
    r = {
      phase: "start",
      id: root,
      choices: [],
      detour: false,
      page: 0,
      trail: [],
      excursions: [],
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
    if (session) {
      r.id = session.path[0];
      r.detour = true;
      r.strategy = session;
    }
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
  const firstExit = road.find((id) =>
    byId.get(id).children.some((child) => child !== through.get(id)),
  );
  function jump() {
    if (!firstExit) return;
    start();
    r.id = firstExit;
    r.trail = [firstExit];
    r.detour = true;
    r.practice = true;
    proceed();
  }
  function finish() {
    window.arcade?.cue("finish");
    r.phase = "finish";
    const elapsed = (r.time + r.penalty).toFixed(2);
    if (!r.detour && (!best() || Number(best()) > Number(elapsed))) {
      try {
        localStorage.setItem(key, elapsed);
      } catch {}
    }
    panel();
  }
  function proceed() {
    const id = r.id,
      children = current().children.slice();
    const straight = through.has(id) ? through.get(id) : children[0];
    const exits = children.filter((child) => child !== straight);
    if (!exits.length) {
      if (straight) return aim(straight);
      if (id === branch.id) return finish();
      r.phase = "pitStop";
      panel();
      return;
    }
    r.choices = [straight, ...exits];
    r.page = 0;
    window.arcade?.cue("fork");
    r.phase = "junction";
    r.progress = 0;
    r.lane = 0;
    r.brake = 0;
    r.ttl = 0;
    panel();
  }
  function next(countdown = false) {
    if (session && session.stage !== "race") return showStrategy();
    if (r.phase === "start" || r.phase === "finish") {
      start();
      aim(root);
      window.arcade?.cue(countdown ? "tick" : "start");
      return;
    }
    if (r.phase === "pitStop") {
      r.excursions.push(r.trail.slice(r.returnAt - 1));
      r.trail.length = r.returnAt;
      r.id = r.trail.at(-1);
      r.lane = 0;
      r.x = 0;
      r.ttl = 0;
      const nextId = through.get(r.id);
      if (nextId) aim(nextId);
      else finish();
      return;
    }
    if (r.phase === "junction" && r.choices.length > 2) {
      r.page = (r.page + 1) % (r.choices.length - 1);
      r.lane = 0;
      r.progress = 0;
    } else r.paused = !r.paused;
    panel();
  }
  function act(dir) {
    if (r.paused || !["junction", "gate"].includes(r.phase)) return;
    window.arcade?.cue(dir === 0 ? "brake" : "lane");
    if (dir === 0) r.brake = 0.85;
    else r.lane = Math.max(-1, Math.min(1, r.lane + dir));
    paintRide();
  }
  function tick(dt) {
    if (r.paused || !["junction", "gate"].includes(r.phase)) return;
    if (r.countdown > 0) {
      const before = Math.ceil(r.countdown);
      r.countdown = Math.max(0, r.countdown - dt);
      if (before !== Math.ceil(r.countdown))
        window.arcade?.cue(r.countdown ? "tick" : "start");
      return;
    }
    r.x += Math.sign(r.lane - r.x) * Math.min(Math.abs(r.lane - r.x), dt * 5);
    r.brake = Math.max(0, r.brake - dt);
    if (r.phase === "junction") {
      if (r.progress < 1) {
        r.progress = Math.min(1, r.progress + dt / 4);
        r.distance += dt;
      }
      if (r.progress === 1 && r.x === r.lane) {
        const exit = r.lane > 0;
        if (exit && through.has(r.id)) {
          r.returnAt = r.trail.length;
          r.detour = true;
        }
        const selected = choices()[exit ? 1 : 0];
        if (selected) aim(selected);
        else finish();
      }
      return;
    }
    if (session) sampleLine();
    r.time += dt;
    r.ttl -= dt;
    const speed = r.brake ? 0.55 : 1;
    r.distance += dt * speed;
    r.progress += (dt * speed) / 2.6;
    if (r.progress < 1) return;
    const aligned = Math.abs(r.x - r.target) < 0.25;
    const hit = aligned && (!r.slow || r.brake > 0);
    window.arcade?.cue(hit ? (r.merge ? "merge" : "pass") : "miss");
    if (hit) r.hits++;
    else r.penalty += 2;
    r.flash = hit ? "통과!" : aligned ? "제동 필요 +2초" : "차선 이탈 +2초";
    r.ttl = 0.55;
    r.trail.push(r.id);
    r.passed = (r.passed || 0) + 1;
    if (session) return strategyGate();
    proceed();
  }
  function graph() {
    const node = current(),
      svg = $("graph");
    // Draw the actual parent and child edges, including the unchosen side of a merge.
    const incoming = node.parents,
      outgoing =
        r.phase === "junction" ? choices().filter(Boolean) : node.children;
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
    const pit = r.phase === "pitStop";
    const show = home || done || pit;
    $("skip").hidden = true;
    $("jump").hidden = !firstExit || !show || pit;
    $("head").textContent = branch.name + " · " + short(branch.id);
    $("mode").textContent = home
      ? "TRACK / " + count + " 커밋"
      : done
        ? "FINISH"
        : fork
          ? "분기 선택"
          : "GATE " +
            ((r.passed || 0) + 1) +
            (r.detour ? "" : " / " + road.length);
    $("step").textContent = home
      ? (course.repo || "track") + " / " + branch.name
      : done
        ? "FINISH · " + short(branch.id)
        : fork
          ? "경로 선택 · " + (r.choices.length - 1) + "개 출구"
          : short(n.id) +
            " · " +
            (r.merge
              ? n.parents.length + "개 부모 병합"
              : n.files === null
                ? "GitHub 커밋"
                : n.files + "개 파일 변경");
    $("parts").innerHTML =
      "<span>분기 " + forks + "</span><span>병합 " + merges + "</span>";
    $("terminal").textContent = "COMMIT";
    $("log").textContent = short(n.id) + "\n" + n.subject;
    let title, hint;
    if (pit) {
      title = "미병합 브랜치 끝 · " + nameOf(n.id);
      hint =
        "여기서 본선으로 연결된 병합 기록이 없습니다. 출구로 돌아가 본선 주행을 이어가세요.";
    } else if (home) {
      title = branch.name + " 본선 · " + road.length + "개 게이트";
      hint =
        (forks || merges || count > road.length
          ? "본선은 직진, 출구는 →입니다."
          : "이 이력은 갈림길 없이 이어집니다.") +
        " ← → 로 차선을 맞추고 노란 게이트 직전에 ↓를 누르세요.";
    } else if (done) {
      title =
        (r.practice ? "출구 연습 완료! " : "완주! ") +
        r.hits +
        " / " +
        (r.passed || 0) +
        " 게이트 통과";
      hint =
        "전체 " +
        count +
        "개 중 " +
        (r.passed || 0) +
        "개 커밋을 지났습니다. 벌점 " +
        r.penalty +
        "초가 기록에 포함됐습니다.";
    } else if (fork) {
      const [direct, exit] = choices();
      title =
        "직진 " + (direct ? nameOf(direct) : "결승선") + " · → " + nameOf(exit);
      hint =
        "출구 " +
        (r.page + 1) +
        " / " +
        (r.choices.length - 1) +
        " · " +
        short(exit) +
        " " +
        byId.get(exit).subject;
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
    $("next").textContent = pit
      ? "본선 복귀 ↵"
      : home
        ? "실제 코스 출발 ↵"
        : done
          ? "다시 달리기 ↵"
          : fork && r.choices.length > 2
            ? "다른 길"
            : r.paused
              ? "계속"
              : "정지";
    if (session) {
      const { stage, results, path, early } = session;
      const active = stage === "race";
      $("jump").hidden = true;
      $("mode").textContent =
        "전략 " +
        (active || stage === "choice"
          ? results.length + 1
          : Math.max(1, results.length)) +
        "차 · " +
        Math.min(
          path.length,
          (r.passed || 0) + (done || stage === "choice" ? 0 : 1),
        ) +
        "/" +
        path.length;
      $("step").textContent =
        early == null
          ? "첫 게이트 뒤에 검사 시점 선택"
          : early
            ? "피트 · 중간 검사 +1턴"
            : "마지막에만 검사";
      if (active) {
        const spent =
          (r.passed || 0) * 2 +
          (early && r.passed ? (session.defect ? 3 : 1) : 0);
        $("parts").innerHTML =
          "<span>사용 " +
          spent +
          "턴</span><span>" +
          (results.length ? "1차 " + results[0].total + "턴" : "가상 비용") +
          "</span>";
        $("hint").textContent =
          (results.length ? "1차 기록 " + results[0].total + "턴 · " : "") +
          (session.defect ? "결함 있음" : "결함 없음") +
          " · " +
          hint;
      } else {
        $("title").textContent =
          stage === "plan"
            ? "전략 주행 준비"
            : stage === "choice"
              ? "피트에서 검사할까요?"
              : "전략 주행 완료";
        $("hint").textContent =
          "같은 구간에서 두 전략의 가상 비용을 비교합니다.";
        $("next").textContent =
          stage === "result" ? "결과 보기 ↵" : "전략 선택 ↵";
        for (const id of controls) $(id).hidden = true;
      }
    }
    $("sign").hidden = fork;
    const mark =
      n.tag ||
      (!n.parents.length
        ? "출발점"
        : n.id === branch.id
          ? "결승점"
          : n.parents.length > 1
            ? "병합"
            : !n.children.length
              ? "종점"
              : (n.index + 1) % 10 === 0
                ? "마일스톤 " + (n.index + 1)
                : "커밋");
    $("badge").textContent = mark + " · " + short(n.id);
    $("message").textContent = n.subject || "(제목 없음)";
    drawMap(map, session?.path || road, r);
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
    if (r.countdown > 0 && !r.paused)
      cue = "출발까지 " + Math.ceil(r.countdown) + "초";
    else if (r.phase === "pitStop") cue = "PIT · 미병합";
    else if (r.paused) cue = "일시 정지";
    else if (fork)
      cue =
        (r.lane > 0 ? "출구 진입 →" : "직진 · → 출구") +
        " " +
        Math.ceil(4 * (1 - r.progress)) +
        "s";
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
    } else cue = home ? short(root) + " → " + short(branch.id) : "FINISH";
    if (session && !gate)
      cue = home ? "STRATEGY" : r.phase === "choice" ? "PIT" : "FINISH";
    $("banner").textContent = cue;
    $("timer").textContent = home
      ? "GIT HISTORY"
      : (r.time + r.penalty).toFixed(2) + " s";
    for (const id of controls) $(id).className = id === guide ? "guide" : "";

    paint(
      {
        phase: fork ? "fork" : gate ? (r.merge ? "gitMerge" : "race") : "idle",
        x: r.x,
        ghost: gate ? r.ghost : undefined,
        brake: r.brake,
        progress: r.progress,
        gateProgress: r.progress,
        distance: r.distance,
        night: current().index >= count * 0.65,
        exit: fork,
        signs: fork ? [choices()[0] ? "↑ 직진" : "FINISH", "출구 →"] : null,
      },
      r.target,
      r.slow,
    );
  }
  return {
    launch() {
      next(true);
      r.countdown = 3;
      paintRide();
    },
    active: false,
    ref: branch.name,
    jump,
    reset(mode = Boolean(session)) {
      if (mode) return strategy();
      session = null;
      start();
    },
    next,
    act,
    text: () =>
      JSON.stringify({
        ...r,
        course: branch.name,
        tip: branch.id,
        choices: choices(),
        cue: $("banner").textContent,
      }),
    advance(ms) {
      while (ms > 0) {
        tick(Math.min(16, ms) / 1000);
        ms -= 16;
      }
      paintRide();
      window.arcade?.drive(r);
    },
  };
}
window.historyRide = makeHistoryRide(window.trackCourse);
function selectRide(history, strategy = false) {
  window.historyRide.active = history;
  $("githubBox").hidden = !history;
  $("strip").hidden = !history;
  $("atlas").hidden = $("routes").hidden = !history;
  if (!history) $("sign").hidden = true;
  $("history").setAttribute("aria-pressed", String(history && !strategy));
  $("importButton").textContent = strategy
    ? "전략 코스 생성"
    : "코스 생성 · 출발";
  $("strategy").setAttribute("aria-pressed", String(strategy));
  $("practice").setAttribute("aria-pressed", String(!history));
  $("source").textContent = history
    ? (window.trackCourse.repo || "track") + " / " + window.historyRide.ref
    : "Git 튜토리얼";
  $("notice").textContent = history
    ? window.trackCourse.source === "github"
      ? "GitHub 공개 이력 · 읽기 전용"
      : "로컬 Git 기록 · 실제 저장소는 변경되지 않습니다"
    : "모의 저장소 · 실제 Git은 변경되지 않습니다";
  $("keys").textContent = history
    ? "← → 차선 이동 · ↓ 제동 · Enter 출발 / 정지"
    : "자동 가속 · ← → 한 칸씩 이동 · ↓ 제동 · F 전체 화면";
  if (history) window.historyRide.reset(strategy);
  else {
    $("terminal").textContent = "TERMINAL";
    reset();
  }
}
$("history").onclick = () => selectRide(true);
$("strategy").onclick = () => selectRide(true, true);
$("practice").onclick = () => selectRide(false);
selectRide(true);
