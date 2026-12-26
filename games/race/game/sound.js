// Procedural arcade effects. Audio starts only on a user gesture.
(() => {
  const button = document.getElementById("sound"),
    slider = document.getElementById("volume");
  const Engine = window.AudioContext || window.webkitAudioContext;
  if (!Engine) {
    button.parentElement.hidden = true;
    return;
  }
  let ctx,
    master,
    motor,
    engineGain,
    lastRPM = 0,
    rolling = false,
    muted = false,
    volume = 32;
  try {
    const v = localStorage.getItem("merge-run-volume");
    if (v !== null && Number(v) > 0 && Number(v) <= 100) volume = Number(v);
    muted = localStorage.getItem("merge-run-muted") === "1";
  } catch {}
  function refresh() {
    button.textContent = muted ? "소리 꺼짐" : "소리 켜짐";
    button.setAttribute("aria-pressed", String(!muted));
    slider.value = muted ? 0 : volume;
    if (ctx)
      master.gain.setTargetAtTime(
        muted || document.hidden ? 0 : volume / 100,
        ctx.currentTime,
        0.012,
      );
  }
  function enable() {
    if (!ctx) {
      try {
        ctx = new Engine();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        const filter = ctx.createBiquadFilter();
        filter.frequency.value = 340;
        engineGain = ctx.createGain();
        engineGain.gain.value = 0;
        motor = ctx.createOscillator();
        motor.type = "sawtooth";
        motor.frequency.value = 52;
        motor.connect(filter).connect(engineGain).connect(master);
        motor.start();
        refresh();
      } catch {
        ctx = null;
        button.parentElement.hidden = true;
        return;
      }
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  function unlock() {
    if (!muted) enable();
  }
  document.addEventListener("click", unlock, true);
  document.addEventListener(
    "keydown",
    (e) => {
      if (
        !e.repeat &&
        ["ArrowLeft", "ArrowRight", "ArrowDown", "Enter", " "].includes(e.key)
      )
        unlock();
    },
    true,
  );
  function beep(from, to, seconds, gain = 0.12, delay = 0, type = "square") {
    if (!ctx || muted || document.hidden) return;
    const t = ctx.currentTime + delay,
      osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + seconds);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(env).connect(master);
    osc.start(t);
    osc.stop(t + seconds + 0.01);
  }
  function cue(event) {
    switch (event) {
      case "tick":
        beep(490, 490, 0.16);
        break;
      case "start":
        beep(920, 1100, 0.33, 0.15);
        beep(90, 220, 0.35, 0.1, 0, "triangle");
        break;
      case "lane":
        beep(230, 350, 0.07, 0.065);
        break;
      case "brake":
        beep(390, 65, 0.32, 0.09, 0, "sawtooth");
        break;
      case "pass":
        beep(760, 1380, 0.15, 0.085);
        break;
      case "miss":
        beep(165, 63, 0.28, 0.12);
        break;
      case "fork":
        beep(435, 590, 0.12);
        beep(435, 590, 0.12, 0.11, 0.15);
        break;
      case "merge":
        beep(425, 840, 0.24);
        beep(1190, 840, 0.24, 0.075);
        break;
      case "finish":
        for (let i = 0; i < 4; i++)
          beep(400 + i * 180, 1000 + i * 190, 0.23, 0.11, i * 0.115);
        break;
    }
  }
  function drive(state) {
    if (!ctx) return;
    const active =
      !!state &&
      !state.paused &&
      !state.waiting &&
      !state.countdown &&
      [
        "race",
        "gate",
        "junction",
        "fork",
        "pit",
        "switch",
        "merge",
        "return",
      ].includes(state.phase);
    if (active !== rolling) {
      rolling = active;
      engineGain.gain.setTargetAtTime(
        active ? 0.09 : 0,
        ctx.currentTime,
        0.045,
      );
    }
    if (active) {
      const rpm = state.brake
        ? 44
        : Math.round(
            68 +
              14 * Math.sin(state.distance * 2.2) +
              5 * Math.sin(state.distance * 9),
          );
      if (rpm !== lastRPM) {
        motor.frequency.setTargetAtTime(rpm, ctx.currentTime, 0.07);
        lastRPM = rpm;
      }
    }
  }
  function save() {
    try {
      localStorage.setItem("merge-run-volume", String(volume));
      localStorage.setItem("merge-run-muted", muted ? "1" : "0");
    } catch {}
    refresh();
  }
  // Return steering to the road after pointer use. Tab users keep focus
  // so that arrows continue to adjust the range and Space toggles sound.
  for (const control of [button, slider]) {
    control.addEventListener("pointerup", () => control.blur());
  }
  button.onclick = () => {
    muted = !muted;
    if (!muted) enable();
    save();
    cue("pass");
  };
  slider.oninput = () => {
    muted = Number(slider.value) === 0;
    if (!muted) {
      volume = Number(slider.value);
      enable();
    }
    save();
  };
  slider.onchange = () => cue("lane");
  document.addEventListener("visibilitychange", refresh);
  window.arcade = { drive, cue };
  refresh();
})();
