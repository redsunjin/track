function makeCircuit(course) {
  const byId = new Map(course.nodes.map((n) => [n.id, n])),
    main = [],
    ramps = [];
  for (let n = byId.get(course.tip); n; n = byId.get(n.parents[0]))
    main.push(n);
  main.reverse();
  if (!main.length) throw Error("본선 이력이 없습니다.");
  const index = new Map(main.map((n, i) => [n.id, i]));
  // Require a real secondary-parent path back to this spine.
  for (let end = main.length - 1; end > 0 && ramps.length < 4; end--) {
    for (const id of main[end].parents.slice(1)) {
      const via = [];
      let p = byId.get(id);
      while (p && !index.has(p.id)) {
        via.push(p);
        p = byId.get(p.parents[0]);
      }
      if (!p || !via.length) continue;
      const start = index.get(p.id);
      if (start >= end || ramps.some((r) => start < r.end && end > r.start))
        continue;
      ramps.push({ start, end, via: via.reverse() });
      break;
    }
  }
  ramps.reverse();
  // Reserve room for consecutive merges and the artificial lap connector.
  const weights = main.map(() => 1);
  for (const r of ramps)
    for (let i = r.start; i < r.end; i++)
      weights[i] += (main.length * 0.38) / (r.end - r.start);
  weights[weights.length - 1] += main.length * 0.18;
  const sum = weights.reduce((a, b) => a + b, 0);
  let t = 0;
  const at = weights.map((w) => {
    const v = t;
    t += w / sum;
    return v;
  });
  let seed = 2166136261;
  for (const n of main)
    for (const c of n.id)
      seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
  const tau = 2 * Math.PI,
    base = 1150 + ramps.length * 110;
  const origin = ramps.length ? at[ramps[0].start] - 0.049 : 0;
  const phase = (seed / 4294967296) * tau;
  function xy(u, ramp) {
    const a = Math.PI + tau * (u - origin);
    let radius =
      base +
      115 * Math.sin(a * 3 + phase) +
      65 * Math.cos(a * 5 + phase * 3) +
      38 * Math.sin(a * 7 + phase * 2);
    if (ramp) {
      const s = (u - at[ramp.start]) / (at[ramp.end] - at[ramp.start]);
      radius -=
        (242 + Math.min(ramp.via.length, 5) * 7) * Math.sin(Math.PI * s) ** 1.4;
    }
    return { x: Math.cos(a) * radius, y: Math.sin(a) * radius };
  }
  const paths = [];
  function road(a, b, ramp) {
    const size = Math.ceil((b - a) * 640);
    const pts = Array.from({ length: size + 1 }, (_, i) =>
      xy(a + ((b - a) * i) / size, ramp),
    );
    paths.push({ pts, ramp });
  }
  road(0, 1);
  for (const r of ramps) road(at[r.start], at[r.end], r);
  const start = xy(origin),
    next = xy(origin + 0.001);
  const heading = Math.atan2(next.y - start.y, next.x - start.x);
  const markers = main
    .map((n, i) => ({ ...xy(at[i]), n, i }))
    .filter(
      (m) =>
        m.i % Math.ceil(main.length / 26) === 0 ||
        m.i === main.length - 1 ||
        m.n.parents.length > 1,
    );
  for (const r of ramps)
    r.via.forEach((n, j) =>
      markers.push({
        ...xy(
          at[r.start] +
            ((at[r.end] - at[r.start]) * (j + 1)) / (r.via.length + 1),
          r,
        ),
        n,
        side: true,
      }),
    );
  function nearest(x, y) {
    let best = Infinity,
      result;
    for (const path of paths) {
      const pts = path.pts;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i],
          dx = b.x - a.x,
          dy = b.y - a.y;
        const f = Math.max(
          0,
          Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)),
        );
        const px = a.x + dx * f,
          py = a.y + dy * f,
          d2 = (x - px) ** 2 + (y - py) ** 2;
        if (d2 < best) {
          best = d2;
          result = {
            x: px,
            y: py,
            heading: Math.atan2(dy, dx),
            side: !!path.ramp,
          };
        }
      }
    }
    return { ...result, distance: Math.sqrt(best) };
  }
  return { paths, ramps, main, markers, seed, start, heading, nearest, xy, at };
}
function vehicle(track) {
  return {
    ...track.start,
    h: track.heading,
    vx: 0,
    vy: 0,
    boost: 25,
    score: 0,
    lap: 0,
    progress: 0,
    time: 0,
    last: 0,
    slip: false,
  };
}
function drive(track, c, k, dt) {
  const road = track.nearest(c.x, c.y);
  const speed = Math.hypot(c.vx, c.vy),
    steer = Number(!!k.right) - Number(!!k.left);
  const forward = c.vx * Math.cos(c.h) + c.vy * Math.sin(c.h);
  const slide = k.drift && speed > 85;
  c.h +=
    steer *
    Math.min(1, speed / 60) *
    (forward < 0 ? -1 : 1) *
    (slide ? 2.95 : 2.12) *
    dt;
  const dx = Math.cos(c.h),
    dy = Math.sin(c.h);
  let long = c.vx * dx + c.vy * dy,
    lat = c.vy * dx - c.vx * dy;
  c.burning = !!(k.boost && c.boost > 0 && long > 20);
  c.slip = !!(slide && Math.abs(lat) > 24);
  if (c.slip) {
    c.score += Math.abs(lat) * dt;
    c.boost = Math.min(100, c.boost + dt * 30);
  }
  if (c.burning) c.boost = Math.max(0, c.boost - 45 * dt);
  long +=
    dt *
    ((k.up ? 255 : 0) -
      (k.down ? (long > 0 ? 490 : 160) : 0) +
      (c.burning ? 450 : 0));
  long = Math.max(
    -115,
    Math.min(
      c.burning ? 525 : 355,
      long * Math.exp(-dt * (road.distance > 83 ? 2.9 : k.up ? 0.42 : 1.08)),
    ),
  );
  lat *= Math.exp(-dt * (slide ? 2.25 : 12));
  c.vx = dx * long - dy * lat;
  c.vy = dy * long + dx * lat;
  const before = Math.atan2(c.y, c.x);
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  if (road.distance > 104) {
    c.x = road.x + (c.x - road.x) * 0.9;
    c.y = road.y + (c.y - road.y) * 0.9;
  }
  const da = Math.atan2(c.y, c.x) - before;
  c.progress += Math.atan2(Math.sin(da), Math.cos(da)) / (Math.PI * 2);
  if (speed > 1 || c.time) c.time += dt;
  if (c.progress >= 1) {
    c.lap++;
    c.progress--;
    c.last = c.time;
    c.time = 0;
  }
}
