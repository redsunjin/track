// All routes share one DAG. Following the first parent backwards defines
// the through road. Side roads are real parent-to-child edges.
function prepareMap(course) {
  const byId = new Map(
    course.nodes.map((node, index) => [
      node.id,
      { ...node, index, children: [], lane: -1 },
    ]),
  );
  for (const node of byId.values())
    for (const id of node.parents) byId.get(id).children.push(node.id);
  const refs = [{ id: course.tip, name: course.ref }];
  for (const b of course.branches || []) {
    if (!byId.has(b.id) || refs.some((x) => x.name === b.name && x.id === b.id))
      continue;
    if (
      b.name.startsWith("origin/") &&
      refs.some((x) => x.name === b.name.slice(7) && x.id === b.id)
    )
      continue;
    refs.push(b);
  }
  // Allocate the base lane first, then the remaining continuous first-parent runs.
  let lanes = 0;
  for (const tip of [course.tip, ...course.nodes.map((n) => n.id).reverse()]) {
    let n = byId.get(tip);
    if (n.lane >= 0) continue;
    const path = [];
    while (n && n.lane < 0) {
      path.push(n);
      n = byId.get(n.parents[0]);
    }
    const lane = lanes++;
    for (const point of path) point.lane = lane;
  }
  const forks = [...byId.values()].filter((n) => n.children.length > 1).length;
  const merges = course.nodes.filter((n) => n.parents.length > 1).length;
  const stats = refs.map((branch) => {
    const road = [];
    for (let n = byId.get(branch.id); n; n = byId.get(n.parents[0]))
      road.push(n.id);
    road.reverse();
    return {
      ...branch,
      road,
      mergeCount: road.filter((id) => byId.get(id).parents.length > 1).length,
    };
  });
  const labels = new Map();
  for (const b of stats)
    for (let i = b.road.length - 1; i >= 0; i--) {
      const id = b.road[i];
      if (labels.has(id)) break;
      labels.set(id, b.name);
    }
  return { byId, forks, merges, stats, lanes, labels };
}
function drawMap(map, road, r) {
  const { byId, lanes } = map;
  const xy = (id) => {
    const n = byId.get(id);
    return [
      10 + (n.index * 980) / Math.max(1, byId.size - 1),
      lanes === 1 ? 37 : 13 + (48 * n.lane) / (lanes - 1),
    ];
  };
  function path(ids, color, width) {
    if (!ids.length) return "";
    return (
      '<polyline points="' +
      ids.map((id) => xy(id).join(",")).join(" ") +
      '" fill="none" stroke="' +
      color +
      '" stroke-width="' +
      width +
      '"/>'
    );
  }
  let art = "";
  for (const n of byId.values())
    for (const parent of n.parents) art += path([parent, n.id], "#7783a7", 2);
  art += path(road, "#6b8cfe", 3);
  for (const trip of r.excursions) art += path(trip, "#4afad1", 4);
  art += path(r.trail, "#4afad1", 4);
  for (const n of byId.values()) {
    const [x, y] = xy(n.id);
    const milestone =
      n.tag || n.parents.length > 1 || !n.parents.length || !n.children.length;
    art +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (milestone ? 5 : 2.7) +
      '" fill="' +
      (milestone ? "#ffcc6a" : "#acbbe7") +
      '"/>';
  }
  const [x, y] = xy(r.id);
  $("overview").innerHTML =
    art +
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="9" stroke="white" stroke-width="3" fill="#f84564"/>';
  const pos = road.indexOf(r.id);
  $("position").textContent =
    (pos < 0 ? "출구 주행" : "본선 " + (pos + 1) + " / " + road.length) +
    " · " +
    r.id.slice(0, 7) +
    " · 전체 " +
    byId.size +
    "개";
}

function courseKey(course, branch) {
  return course.source === "github"
    ? "track:github:" + branch.road[0] + ":" + branch.id
    : "track:time:" + branch.id;
}
