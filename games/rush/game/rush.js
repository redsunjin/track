const $ = (id) => document.getElementById(id),
  canvas = document.querySelector("canvas"),
  g = canvas.getContext("2d");
let inspecting = false,
  selected = -1;
let track,
  c,
  paused = false,
  keys = {},
  traces = [],
  dot,
  loading = false,
  route;
const cyan = "#39f2ff",
  pink = "#fc48b2",
  gold = "#ffe241";
const rect = (color, x, y, w, h) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};
function overview(open) {
  inspecting = open;
  selected = -1;
  $("map").classList.toggle("full", open);
  $("overview").textContent = open ? "지도 닫기" : "지도";
  $("inspect").hidden = !open || !track.ramps.length;
  for (const el of $("map").querySelectorAll("path"))
    el.removeAttribute("style");
}
$("overview").onclick = () => {
  if (!paused) pause();
  overview(!inspecting);
  draw();
};
$("inspect").onclick = () => {
  selected = (selected + 1) % track.ramps.length;
  $("map")
    .querySelectorAll("path")
    .forEach(
      (el, i) =>
        (el.style.stroke = i === selected + 1 ? gold : track.paths[i].color),
    );
  const r = track.ramps[selected];
  $("feed").textContent = "분기 " + (selected + 1) + " / " + track.ramps.length;
  $("commit").textContent =
    [track.main[r.start], ...r.via, track.main[r.end]]
      .map((n) => n.id.slice(0, 7))
      .join(" → ") +
    " · " +
    track.main[r.end].subject;
};
function reset() {
  overview(false);
  c = vehicle(track);
  traces = [];
  keys = {};
  paused = false;
  $("pause").textContent = "정지";
  draw();
}
function install(data) {
  track = makeCircuit(data);
  route = data;
  $("repo").textContent = (data.repo || "track") + " / " + data.ref;
  let svg = '<svg viewBox="-2040 -2040 4080 4080" width="100%" height="100%">';
  for (const path of track.paths) {
    const { pts, ramp } = path;
    path.color = ramp ? pink : cyan;
    const line =
      "M" + pts.map((p) => p.x.toFixed(2) + " " + p.y.toFixed(2)).join("L");
    path.shape = new Path2D(line);
    svg +=
      '<path d="' +
      line +
      '" fill="none" stroke="' +
      path.color +
      '" stroke-width="68"/>';
  }
  $("map").innerHTML =
    svg +
    '<circle r="146" fill="#ffe241" stroke="#111" stroke-width="36"/></svg>';
  dot = $("map").querySelector("circle");
  reset();
}
function city(x, y) {
  let seed = (track.seed ^ (x * 92821 + y * 15277)) >>> 0;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  g.save();
  g.translate(x, y);
  const accent = [cyan, pink, "#775eff", gold][Math.floor(rand() * 4)];
  rect("#131535", 0, 0, 236, 236);
  rect("#28244b", 10, 10, 215, 215);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      const w = 68 + rand() * 24,
        h = 61 + rand() * 33;
      g.save();
      g.translate(i * 104 + 19, j * 104 + 21);
      rect("#0c0e24", 7, 10, w, h);
      rect("#484878", 0, 0, w, h);
      rect("#1b1c40", 3, 3, w - 6, h - 6);
      rect("#2a2956", 10, 12, w - 20, h - 24);
      for (let l = 5; l < w - 5; l += 10)
        rect(rand() < 0.4 ? accent : "#575488", l, h - 3, 6, 3);
      rect("#141832", 15, 17, 23, 23);
      rect("#454775", 16, 18, 19, 18);
      for (let k = 0; k < 4; k++) rect("#242845", 19, 20 + k * 4, 13, 2);
      if (rand() < 0.35) {
        rect(accent, -1, -1, w, 3);
        rect(accent, -1, 0, 3, h * 0.45);
      }
      g.restore();
    }
  g.restore();
}
function car() {
  g.save();
  g.translate(c.x, c.y);
  g.rotate(c.h);
  const beam = g.createLinearGradient(24, 0, 215, 0);
  beam.addColorStop(0, "#b0faff59");
  beam.addColorStop(1, "#81eaff00");
  g.fillStyle = beam;
  g.fill(new Path2D("M24 -15 L215 -78 V78 L24 15Z"));
  g.shadowColor = c.burning ? cyan : "#ff2055";
  g.shadowBlur = 16;
  for (const i of [-1, 1])
    rect(
      c.burning ? cyan : "#ff2044",
      -32 - (c.burning ? 52 : 6),
      i * 10 - 2,
      c.burning ? 52 : 6,
      5,
    );
  g.shadowBlur = 0;
  rect("#090c1e", -31, -17, 62, 34);
  rect("#db3027", -28, -16, 54, 32);
  rect("#ff652d", -26, -15, 54, 30);
  rect("#ffb32a", -21, -14, 46, 28);
  rect("#12162e", -18, -13, 31, 26);
  rect("#344e72", 5, -10, 7, 20);
  rect("#ff7531", -10, -11, 13, 22);
  rect("#fff7c6", 14, -3, 14, 6);
  rect("#fff7c6", -10, -3, 13, 6);
  for (let i of [-1, 1]) {
    rect("white", 26, i * 10 - 3, 4, 6);
    rect("#ff2244", -31, i * 10 - 3, 4, 6);
  }
  rect("#0a0c24", -27, -18, 5, 36);
  rect("#f39845", -27, -17, 2, 34);
  g.restore();
}
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpr = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(w * dpr) ||
    canvas.height !== Math.round(h * dpr)
  ) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const v = Math.hypot(c.vx, c.vy),
    zoom = Math.min(1.3, Math.max(0.63, w / 850)) / (1 + v * 0.0008);
  const x = c.x + c.vx * 0.32,
    y = c.y + c.vy * 0.32;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  rect("#080a1e", 0, 0, w, h);
  g.translate(w / 2, h / 2);
  g.scale(zoom, zoom);
  g.translate(-x, -y);
  for (
    let i = Math.floor((x - w / zoom / 2) / 252) * 252;
    i < x + w / zoom / 2;
    i += 252
  )
    for (
      let j = Math.floor((y - h / zoom / 2) / 252) * 252;
      j < y + h / zoom / 2;
      j += 252
    )
      city(i, j);
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const width of [222, 204, 195, 186, 172, 4]) {
    for (const p of track.paths) {
      g.strokeStyle =
        width === 222
          ? "#090d21"
          : width === 204
            ? p.color
            : width === 195
              ? "#101128"
              : width === 186
                ? "#524b73"
                : width === 172
                  ? "#25263f"
                  : p.color + "80";
      g.lineWidth = width;
      g.setLineDash(width === 4 ? [24, 25] : []);
      g.stroke(p.shape);
    }
  }
  g.setLineDash([]);
  for (const p of track.paths)
    for (let i = 8; i < p.pts.length; i += 19) {
      const a = p.pts[i],
        b = p.pts[i - 1];
      g.save();
      g.translate(a.x, a.y);
      g.rotate(Math.atan2(a.y - b.y, a.x - b.x));
      g.fillStyle = p.color;
      g.fill(new Path2D("M-7 -10 L6 0 L-7 10 H1 L14 0 L1 -10Z"));
      g.restore();
    }
  g.save();
  g.translate(track.start.x, track.start.y);
  g.rotate(track.heading);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 2; j++)
      rect(
        (i + j) % 2 ? "#101124" : "#ecf2ff",
        -48 + j * 11,
        -88 + i * 11,
        11,
        11,
      );
  g.restore();
  for (const r of track.ramps) {
    const pt = track.xy(track.at[r.start]);
    g.save();
    g.translate(pt.x, pt.y);
    rect("#130f2b", -55, -19, 110, 29);
    g.fillStyle = pink;
    g.font = "bold 16px monospace";
    g.fillText("BRANCH", -29, 1);
    g.restore();
  }
  for (const t of traces) {
    g.save();
    g.translate(t.x, t.y);
    g.rotate(t.h);
    g.globalAlpha = t.life;
    for (let j of [-1, 1]) rect("#08081d", -24, j * 12, 12, 5);
    g.fillStyle = "#beb6ff44";
    g.beginPath();
    g.arc(-28, t.side * 13, 5 + 16 * (1 - t.life), 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  car();
  dot.setAttribute("cx", c.x);
  dot.setAttribute("cy", c.y);
  $("speed").textContent = String(Math.round(v * 0.62)).padStart(3, "0");
  $("score").textContent = "DRIFT　" + Math.floor(c.score);
  $("charge").style.width = c.boost + "%";
  $("lap").textContent = "LAP " + (c.lap + 1) + "　" + c.time.toFixed(1) + "s";
  const road = track.nearest(c.x, c.y);
  $("feed").textContent = c.slip
    ? "DRIFT +"
    : c.burning
      ? "BOOST"
      : road.side
        ? "BRANCH"
        : c.last && c.time < 3
          ? "LAP " + c.last.toFixed(2) + "s"
          : "";
  $("help").textContent = paused
    ? "일시 정지 · 계속"
    : !c.time
      ? "▲ 가속 · 조향 중 Space 또는 DRIFT"
      : "";
  if (inspecting) {
    $("help").textContent = "청록 본선 · 분홍 분기 · 노란 현재 위치";
    $("feed").textContent = "전체 코스";
  }
  const n = track.markers.reduce((a, b) =>
    Math.hypot(a.x - c.x, a.y - c.y) < Math.hypot(b.x - c.x, b.y - c.y) ? a : b,
  ).n;
  $("commit").textContent =
    track.ramps.length +
    "개 분기 · 청록 본선 / 분홍 지름길　" +
    n.id.slice(0, 7) +
    "　" +
    n.subject;
}
function advance(ms) {
  if (paused || loading) return;
  while (ms > 0) {
    const dt = Math.min(ms, 1000 / 90) / 1000;
    ms -= dt * 1000;
    drive(track, c, keys, dt);
    if (c.slip)
      traces.push({ ...c, life: 1, side: traces.length % 2 ? 1 : -1 });
    traces = traces.filter((t) => (t.life -= dt * 0.68) > 0);
  }
  draw();
}
const codes = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "drift",
  ShiftLeft: "boost",
  ShiftRight: "boost",
};
function pause() {
  overview(false);
  paused = !paused;
  keys = {};
  $("pause").textContent = paused ? "계속" : "정지";
  draw();
}
$("pause").onclick = pause;
$("reset").onclick = reset;
window.onkeydown = (e) => {
  if (e.target.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey)
    return;
  if (codes[e.code]) {
    e.preventDefault();
    keys[codes[e.code]] = true;
  }
  if (!e.repeat && e.code === "KeyR") reset();
  if (!e.repeat && e.code === "KeyP") pause();
};
window.onkeyup = (e) => {
  delete keys[codes[e.code]];
};
window.onblur = () => {
  keys = {};
  if (c.time && !paused) pause();
};
for (const b of document.querySelectorAll("[data-k]")) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys[b.dataset.k] = true;
  };
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      () => delete keys[b.dataset.k];
}
document.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  if (loading) return;
  loading = $("load").disabled = true;
  keys = {};
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 30000),
    input = document.querySelector("input");
  try {
    const data = await loadGithubCourse(
      input.value,
      ctrl.signal,
      (msg) => ($("status").textContent = msg),
    );
    install(data);
    input.blur();
    $("status").textContent = data.limited ? "일부 이력만 사용합니다." : "";
  } catch (err) {
    $("status").textContent =
      err instanceof TypeError
        ? "GitHub 연결 실패 · 기본 코스나 이전 코스로 계속 달릴 수 있습니다."
        : err.message;
  } finally {
    clearTimeout(timer);
    loading = $("load").disabled = false;
  }
};
window.render_game_to_text = () =>
  JSON.stringify({
    ...c,
    paused,
    repo: route.repo,
    ramps: track.ramps.length,
    road: track.nearest(c.x, c.y),
    coordinates: "x right, y down, heading radians",
  });
window.advanceTime = advance;
install(window.trackCourse);
let prev = performance.now();
function frame(t) {
  advance(Math.min(80, Math.max(0, t - prev)));
  prev = t;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
