// Original low-resolution coastal road. Perspective is evaluated per scanline.
const ctx = document.querySelector("canvas").getContext("2d");
function box(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function polygon(c, ...pts) {
  ctx.fillStyle = c;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2)
    ctx.lineTo(Math.round(pts[i]), Math.round(pts[i + 1]));
  ctx.closePath();
  ctx.fill();
}
function sky(night) {
  let gradient = ctx.createLinearGradient(0, 0, 0, 132);
  (night
    ? ["#111637", "#392778", "#b74794", "#fb7777"]
    : ["#362673", "#9c458c", "#fc7073", "#ffbf68"]
  ).forEach((c, i) => gradient.addColorStop(i / 3, c));
  box(0, 0, 480, 140, gradient);
  for (let i = 0; i < 65; i++)
    box((i * 157) % 480, (i * i * 11) % 84, 1, 1, "#fff2d4");
  for (let y = -35; y <= 35; y++) {
    let w = Math.sqrt(1225 - y * y);
    if (night || y < 0 || y % 6 < 4)
      box(
        306 - w,
        84 + y,
        2 * w + 1,
        1,
        night ? "#ffe7cb" : y < 0 ? "#fff38f" : "#ffb361",
      );
  }
  for (let j = 0; j < 2; j++)
    for (let x = 0; x < 480; x += 2) {
      const h =
        ((Math.sin(x * 0.045 + j * 10) + Math.sin(x * 0.12) * 0.3 + 1.4) *
          Math.abs(x - 274)) /
          13 +
        6;
      box(x, 127 - h, 2, h + 2, j ? "#4a3467" : "#894876");
    }
  box(0, 123, 480, 147, "#39356a");
  for (let i = 0; i < 110; i++)
    box(
      (i * i * 13) % 480,
      124 + ((i * 17) % 53),
      4 + (i % 19),
      1,
      i % 3 ? "#775498" : "#ff907e",
    );
  for (let i = 0; i < 20; i++) {
    let x = 318 + i * 9,
      h = ((i * 31) % 41) + 6;
    box(x, 125 - h, 9, h, "#242044");
    box(x + 4, 120 - h, 1, 7, "#242044");
    for (let y = 129 - h; y < 123; y += 5)
      box(x + 2, y, 4, 2, y % 3 ? "#f78684" : "#64d1dc");
  }
}
function palm(x, y, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  polygon("#171632", -4, 0, 4, 0, 10, -64, 6, -64);
  for (let i = -3; i <= 3; i++) {
    let a = i * 0.65;
    for (let j = 0; j < 23; j++)
      box(
        7 + Math.sin(a) * j * 1.7,
        -60 - Math.cos(a) * j * 2 + j * j * 0.065,
        4,
        3 + Math.floor((23 - j) / 4),
        "#171632",
      );
  }
  ctx.restore();
}
function car(x, y, braking) {
  ctx.save();
  ctx.translate(Math.round(x), y);
  box(-52, 3, 104, 8, "#111126");
  box(-43, -11, 14, 20, "#0d1021");
  box(29, -11, 14, 20, "#0d1021");
  polygon(
    "#ff5864",
    -46,
    -18,
    -34,
    -23,
    -23,
    -38,
    23,
    -38,
    34,
    -23,
    46,
    -18,
    44,
    3,
    -44,
    3,
  );
  polygon("#241f40", -31, -22, -21, -35, 21, -35, 31, -22);
  polygon("#554777", -28, -24, -21, -34, 9, -34, -12, -24);
  box(-43, -20, 86, 5, "#c92a52");
  box(-41, -24, 82, 3, "#ff8d78");
  box(-46, -16, 92, 13, "#97204a");
  box(-44, -15, 88, 9, "#321735");
  for (let j of [-41, 21])
    for (let i = 0; i < 3; i++)
      box(j + i * 7, -14, 6, 6, braking ? "#fff7ae" : "#ff515c");
  box(-44, -4, 88, 3, "#ff4258");
  box(-11, -9, 22, 8, "#ffdfaa");
  ctx.fillStyle = "#10132a";
  ctx.font = "bold 7px monospace";
  ctx.fillText("GIT", -6, -3);
  box(-40, 1, 80, 4, "#1b1a36");
  for (let j of [-33, 27]) box(j, 2, 6, 3, "#a3acca");
  ctx.restore();
}
function paint(s, lane, slow) {
  const race = s.phase === "race" || s.phase === "gitMerge",
    night = s.night ?? s.refs.main === "M",
    travel = s.distance;
  sky(night);
  const split = s.phase === "merge" || s.phase === "gitMerge";
  const forked = ["fork", "switch", "return"].includes(s.phase);
  // t is inverse depth measured down the screen. All road furniture uses
  // the same ground contact, lateral offset and height scale at each t.
  const ground = (t) => 126 + 144 * t;
  const width = (t) => 13 + 201 * t;
  const center = (t) =>
    240 +
    (race ? Math.sin(travel * 1.5) * 45 * Math.max(0, 1 - t / 0.74) ** 2 : 0);
  const fork = (t) =>
    forked ? Math.max(0, 1 - t / (0.51 + 0.48 * s.progress)) * 87 : 0;
  const edge = (side, t, offset = 0) =>
    center(t) +
    side *
      ((s.exit ? (side === 1 ? 134 * (1 - t) : 0) : fork(t)) +
        width(t) * (1 + offset));
  const laneCenter = (lane, t) => center(t) + (lane * width(t) * 2) / 3;
  const path = (t) => Math.max(0, t - 0.14) * 36;
  function road(t) {
    const y = ground(t),
      w = width(t),
      x = center(t);
    const band = Math.floor(6 / (t + 0.09) + travel * 12) % 2;
    box(x - w - 11 * t, y, 2 * w + 22 * t + 1, 1, band ? "#ff5472" : "#ffe3cf");
    box(x - w, y, 2 * w + 1, 1, band ? "#292841" : "#2d2d49");
    for (const side of [-1, 1]) {
      box(x + side * w * 0.94, y, 1 + 3 * t, 1, "#eeecfa");
      if (band && !forked) box(x + (side * w) / 3, y, 1 + 3 * t, 1, "#c2bad5");
    }
  }
  for (let j = 0; j < 144; j++) {
    const t = j / 144;
    if (j > 33)
      box(
        0,
        126 + j,
        480,
        1,
        Math.floor(5 / (t + 0.1) + travel * 12) % 2 ? "#613656" : "#532e52",
      );
    if (forked) {
      // Two independent shoulders converge at the decision line.

      const gap = Math.max(0, 1 - t / (0.26 + 0.38 * s.progress)) * 74;
      const band = Math.floor(6 / (t + 0.09) + travel * 12) % 2;
      for (const side of [-1, 1]) {
        const shoulder = edge(side, t),
          inner = s.exit ? 306 + side * gap * 0.71 : 240 + side * gap;
        box(
          Math.min(shoulder, inner),
          126 + j,
          Math.abs(shoulder - inner) + 1,
          1,
          band ? "#292841" : "#2d2d49",
        );
        box(
          shoulder,
          ground(t),
          side * 10 * t,
          1,
          band ? "#ff5472" : "#ffe3cf",
        );
        box(
          shoulder - side * 5 * t,
          ground(t),
          side * (1 + 2 * t),
          1,
          "#fff5e5",
        );
        if (gap > 0 || band)
          box(
            inner,
            126 + j,
            side * (1 + 3 * t),
            1,
            side < 0 ? "#63ffda" : "#ffcb6b",
          );
      }
    } else road(t);
    if (split) {
      box(center(t) - path(t), 126 + j, path(t) * 2 + 1, 1, "#17172b");
      for (const side of [-1, 1])
        box(
          center(t) + side * path(t),
          126 + j,
          2 + t * 2,
          1,
          side < 0 ? "#5affd5" : "#ffcb51",
        );
    }
  }
  for (let side of [-1, 1]) {
    for (let i = 7; i >= 0; i--) {
      let t = 0.95 / (1 + ((i + 8 - ((travel * 2) % 8)) % 8));
      palm(edge(side, t, 0.55), ground(t), t * 2.45);
    }
    // Posts are equally spaced in world distance. Project each post onto
    // the shoulder, then draw the continuous rail over the post tops.
    const phase = (travel * 12) % 2;
    for (let z = 92; z >= 4; z -= 2) {
      const t = 6 / (z - phase) - 13 / 201;
      if (t < 0 || t > 1) continue;
      const scale = width(t) / 201;
      const x = edge(side, t, 0.19),
        y = ground(t);
      const w = Math.max(1, Math.round(5 * scale));
      box(x - w / 2, y - 16 * scale, w, 16 * scale, "#181633");
      box(x - w / 2, y - 16 * scale, Math.max(1, w / 3), 15 * scale, "#926587");
    }
    // Project the two lips of the rail along the same curved road edge.
    // A single polygon per strip avoids cracks between adjacent spans.
    function strip(top, bottom, color) {
      const points = [];
      for (let row = 0; row <= 144; row++) {
        const t = row / 144;
        points.push(edge(side, t, 0.19), ground(t) - (top * width(t)) / 201);
      }
      for (let row = 144; row >= 0; row--) {
        const t = row / 144;
        points.push(edge(side, t, 0.19), ground(t) - (bottom * width(t)) / 201);
      }
      polygon(color, ...points);
    }
    strip(23, 9, "#181633");
    strip(22, 12, "#ff6579");
    strip(22, 16, "#faf1d9");
  }
  if (forked) {
    for (let side of [-1, 1]) {
      let x = s.exit ? (side < 0 ? 240 : 374) : 240 + side * 86,
        c = side < 0 ? "#63ffda" : "#ffcb6b";
      box(x - 36, 108, 3, 29, "#171832");
      box(x + 33, 108, 3, 29, "#171832");
      if ((s.exit && !s.lane ? -1 : s.lane) === side) {
        polygon(c, x - 9, 74, x + 9, 74, x, 84);
        box(x - 47, 84, 94, 32, "#ffffff");
      }
      box(x - 44, 87, 88, 26, c);
      box(x - 42, 89, 84, 22, "#191833");
      ctx.font = "bold 14px monospace";
      ctx.fillStyle = c;
      ctx.textAlign = "center";
      ctx.fillText(
        s.signs ? s.signs[side < 0 ? 0 : 1] : side < 0 ? "← main" : "feature →",
        x,
        105,
      );
      ctx.textAlign = "left";
    }
  }
  let x = 240 + s.x * 108;
  if (split) {
    ctx.globalAlpha = 0.55;
    car(center(0.63) + 108 * (1 - s.progress), 217, false);
    ctx.globalAlpha = 1;
  }
  if (s.phase === "pit" || s.phase === "merge" || s.phase.startsWith("learn")) {
    const destination = s.target;
    const y = 160 + Math.min(1, s.progress) * 71;
    const t = (y - 126) / 144,
      back = t - 19 / 144;
    const gx = laneCenter(destination, t),
      farX = laneCenter(destination, back);
    const w = width(t) * 0.3,
      farW = width(back) * 0.3;
    const color =
      s.phase === "pit" || s.phase === "learnBrake" ? "#ffcf61" : "#58ffdb";
    polygon(
      color + "55",
      gx - w,
      y,
      gx + w,
      y,
      farX + farW,
      y - 19,
      farX - farW,
      y - 19,
    );
    box(gx - w, y, w * 2, 3, color);
    ctx.textAlign = "center";
    ctx.font = "bold 14px monospace";
    ctx.fillStyle = color;
    ctx.fillText(
      s.phase === "pit"
        ? "PIT"
        : s.phase === "merge"
          ? "MERGE"
          : s.phase === "learnBrake"
            ? "STOP"
            : "GO",
      gx,
      y - 22,
    );
    ctx.textAlign = "left";
  }
  if (night)
    for (let side of [-1, 1])
      polygon(
        "#ffebaa36",
        x + side * 36,
        220,
        2 + center(0.1) + side * 44,
        143,
        center(0.1),
        143,
        x,
        211,
      );
  if (race) {
    let t =
      0.045 + 0.69 * Math.pow(s.gateProgress ?? (travel % 2.6) / 2.6, 1.7);
    let gx = laneCenter(lane, t),
      y = ground(t),
      w = width(t) * 0.295,
      h = width(t) * 0.52,
      c = slow ? "#ffcb51" : "#5affd5";
    box(gx - w, y - h, 2 * w, h, c + "30");
    box(gx - w, y - h, 2 * w, Math.max(2, width(t) * 0.028), c);
    const post = Math.max(1, Math.round(width(t) * 0.028));
    for (let side of [-1, 1]) box(gx + side * w - post / 2, y - h, post, h, c);
    box(gx - w, y - 3, 2 * w, 3, c);
    ctx.font = "bold 15px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = c;
    box(gx - 10, y - h - 21, 20, 18, "#121926");
    ctx.fillStyle = c;
    ctx.fillText(["좌", "중", "우"][lane + 1], gx, y - h - 5);
    ctx.textAlign = "left";
  }
  if (Number.isFinite(s.ghost)) {
    ctx.save();
    ctx.globalAlpha = 0.38;
    car(240 + s.ghost * 108, 222, false);
    ctx.restore();
  }
  car(x, 233, s.brake > 0);
}
