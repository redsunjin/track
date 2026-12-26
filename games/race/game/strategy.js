// Both laps use an immutable sequence of real parent edges. The selected
// branch's latest multi-commit side road makes a short teaching circuit.
function strategyPath(byId, road) {
  const main = new Set(road);
  for (const id of [...road].reverse()) {
    const merge = byId.get(id);
    for (const parent of merge.parents.slice(1)) {
      const path = [id];
      let cursor = parent;
      while (cursor && !main.has(cursor) && path.length < 6) {
        path.unshift(cursor);
        cursor = byId.get(cursor).parents[0];
      }
      if (path.length >= 3) return path;
    }
  }
  return road.slice(-5);
}

// These are invented teaching costs. No commit is classified as defective.
function strategyCost(gates, defect, early) {
  const work = gates * 2;
  const checks = early ? 3 : 2;
  const redo = defect && !early ? (gates - 1) * 2 : 0;
  const repair = defect ? 2 : 0;
  return { work, checks, repair, redo, total: work + checks + repair + redo };
}

function strategyDialog(session, byId, run, choose, exit) {
  const { path, results, stage, defect } = session;
  const body = details(
    stage === "plan"
      ? "전략 주행 · 두 바퀴 실험"
      : stage === "choice"
        ? "피트 진입 기회"
        : results.length === 1
          ? "1차 완주 · 전략 교대"
          : "전략 비교 · 결승선",
  );
  const add = (tag, text) => append(body, tag, text);
  function button(text, action) {
    const btn = add("button", text);
    btn.onclick = () => {
      $("details").close();
      action();
    };
    return btn;
  }
  add("small", session.branch + "　/　" + path.length + " GATES");
  if (path.length < 2) {
    add(
      "p",
      "비교하려면 연결된 커밋이 2개 이상 필요합니다. 다른 브랜치나 저장소를 선택하세요.",
    );
    button("코스 선택", exit);
    return;
  }
  if (stage === "plan") {
    add(
      "p",
      "내 저장소로 달리려면 창을 닫고 GitHub 주소를 입력하세요. 같은 코스를 두 번 달려, 마지막에만 검사할 때와 비용을 비교하세요.",
    );
    const list = add("ol", "");
    list.className = "strategyPath";
    for (const id of path)
      append(list, "li", id.slice(0, 7) + " · " + byId.get(id).subject);
    add(
      "p",
      "← → 차선 이동 · 노란 게이트 직전 ↓ 제동. 첫 게이트 뒤에 선택 창이 열립니다. 운전 벌점은 개발 비용에 영향을 주지 않습니다.",
    );
    add("strong", "가상 조건을 골라 출발하세요");
    add(
      "p",
      "두 바퀴 모두 같은 조건입니다. 실제 결함이나 개발 시간을 추정하지 않습니다.",
    );
    button("첫 작업에 결함 있음", () => run(true));
    button("결함 없음", () => run(false));
    return;
  }
  add(
    "p",
    defect
      ? "가정 · 첫 작업에 결함이 있습니다. 수정에 2턴이 듭니다."
      : "가정 · 이번 작업에는 결함이 없습니다.",
  );
  if (stage === "choice") {
    add(
      "strong",
      "중간 검사 1턴 vs. 나중에 다시 할 작업 " +
        (defect ? (path.length - 1) * 2 : 0) +
        "턴",
    );
    add(
      "p",
      "결함을 늦게 찾으면 뒤에 진행한 작업을 게이트당 2턴씩 다시 합니다. 마지막 통합 검사는 두 전략 모두 2턴입니다.",
    );
    button("피트에서 검사", () => choose(true));
    button("계속 주행", () => choose(false));
    return;
  }
  const table = add("table", "");
  table.className = "lapTable";
  const row = (...values) => {
    const tr = table.insertRow();
    values.forEach((v) => append(tr, "td", String(v)));
  };
  row(
    "비용 (턴)",
    ...results.map(
      (r, i) => i + 1 + "차 · " + (r.early ? "중간 검사" : "마지막만"),
    ),
  );
  for (const [label, key] of [
    ["구현", "work"],
    ["검사", "checks"],
    ["수정", "repair"],
    ["재작업", "redo"],
    ["합계", "total"],
  ])
    row(label, ...results.map((r) => r[key]));
  row("운전 (벌점 포함)", ...results.map((r) => r.seconds + "초"));
  row("게이트 통과", ...results.map((r) => r.hits + "/" + path.length));
  if (results.length === 1) {
    add(
      "p",
      "다음 바퀴에서는 같은 커밋과 차선을 달립니다. 반투명 차량은 1차 주행 라인입니다. 첫 게이트 뒤에 반대 전략이 자동 적용됩니다.",
    );
    button(
      results[0].early ? "2차 출발 · 마지막만 검사" : "2차 출발 · 중간 검사",
      () => run(defect),
    );
  } else {
    const [a, b] = results;
    const winner = a.total < b.total ? a : b;
    add(
      "strong",
      (winner.early ? "중간 검사로 " : "마지막에만 검사해 ") +
        Math.abs(a.total - b.total) +
        "턴 절약",
    );
    add(
      "p",
      defect
        ? "중간 검사에 1턴을 써서 후속 작업을 다시 하는 비용 " +
            (path.length - 1) * 2 +
            "턴을 줄였습니다."
        : "이번에는 다시 할 작업이 없어 중간 검사 비용만큼 차이가 났습니다.",
    );
    button(defect ? "결함 없이 다시 비교" : "결함을 넣어 다시 비교", () => {
      results.length = 0;
      run(!defect);
    });
    button("실제 Git 코스로", exit);
  }
  add(
    "p",
    "가상 비용 · 구현은 게이트당 2턴, 최종 검사 2턴, 중간 검사 1턴입니다. 운전 시간은 별도입니다.",
  );
}
