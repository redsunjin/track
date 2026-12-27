// Each checkpoint is connected to the next via an actual parent edge.
function circuits(course) {
  const map = new Map(course.nodes.map((n) => [n.id, n]));
  const routes = [];
  for (const ref of [
    { name: course.ref, id: course.tip },
    ...(course.branches || []),
  ]) {
    const nodes = [];
    let node = map.get(ref.id);
    while (node && nodes.length < 6) {
      nodes.unshift(node);
      node = map.get(node.parents[0]);
    }
    if (nodes.length > 1) routes.push({ name: ref.name, nodes });
  }
  return routes;
}
// Each step is one turn. Timing and motion come from the same ledger.
function simulate(count, stops, fault) {
  const steps = [],
    cost = { work: 0, test: 0, repair: 0, redo: 0 };
  let fixed = false;
  function add(type, n, a, b, label) {
    cost[type] += n;
    for (let t = 1; t <= n; t++)
      steps.push({ at: a + ((b - a) * t) / n, type, label });
  }
  for (let i = 1; i <= count; i++) {
    add("work", 2, i - 1, i, i + "번 작업");
    if (i !== count && !stops.includes(i)) continue;
    add(
      "test",
      i === count ? 2 : 1,
      i,
      i,
      i === count ? "최종 검사" : i + "번 검사",
    );
    if (!fixed && fault > 0 && fault <= i) {
      fixed = true;
      add(
        "repair",
        2,
        i,
        fault,
        fault === i ? "결함 수정" : fault + "번 복귀 · 수정",
      );
      for (let j = fault + 1; j <= i; j++)
        add("redo", 2, j - 1, j, j + "번 재작업");
    }
  }
  return { cost, steps, total: steps.length };
}
