import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(
  new URL("./race/game/sound.js", import.meta.url),
  "utf8",
);
function boot(storage = new Map(), supported = true) {
  const control = () => ({
    parentElement: {},
    focused: true,
    blur() {
      this.focused = false;
    },
    setAttribute(name, value) {
      this[name] = value;
    },
    addEventListener(event, handler) {
      this[event] = handler;
    },
  });
  const sound = control(),
    volume = control();
  const document = {
    ...control(),
    getElementById: (id) => ({ sound, volume })[id],
  };
  const gains = [],
    oscillators = [];
  const param = () => ({
    setTargetAtTime(v) {
      this.value = v;
    },
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  const connect = (node) => node;
  class AudioContext {
    state = "running";
    currentTime = 0;
    createGain() {
      const gain = param();
      gains.push(gain);
      return { gain, connect };
    }
    createBiquadFilter() {
      return { frequency: param(), connect };
    }
    createOscillator() {
      const osc = {
        frequency: param(),
        connect,
        start() {},
        stop(t) {
          this.end = t;
        },
      };
      oscillators.push(osc);
      return osc;
    }
  }
  const window = supported ? { AudioContext } : {};
  runInNewContext(source, {
    window,
    document,
    localStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
  });
  return { document, sound, volume, gains, oscillators, audio: window.arcade };
}
test("Audio stays idle until input, fades on pause and hides without Web Audio", () => {
  const { document, audio, oscillators, gains } = boot();
  audio.cue("start");
  assert.equal(oscillators.length, 0);
  document.keydown({ key: "Enter" });
  audio.drive({ phase: "race", distance: 1 });
  assert.ok(gains[1].value > 0);
  audio.drive({ phase: "race", paused: true });
  assert.equal(gains[1].value, 0);
  document.hidden = true;
  document.visibilitychange();
  assert.equal(gains[0].value, 0);
  assert.equal(boot(undefined, false).sound.parentElement.hidden, true);
});
test("Each race cue schedules finite voices; mute and volume survive reload", () => {
  const storage = new Map();
  const { document, audio, oscillators, volume, sound, gains } = boot(storage);
  document.click();
  for (const cue of [
    "tick",
    "start",
    "lane",
    "brake",
    "pass",
    "miss",
    "fork",
    "merge",
    "finish",
  ]) {
    const before = oscillators.length;
    audio.cue(cue);
    assert.ok(oscillators.length > before, cue);
    assert.ok(oscillators.slice(before).every((osc) => osc.end > 0));
  }
  volume.value = 44;
  volume.oninput();
  assert.equal(gains[0].value, 0.44);
  sound.onclick();
  const before = oscillators.length;
  audio.cue("lane");
  assert.equal(oscillators.length, before);
  const restored = boot(storage);
  assert.equal(restored.sound["aria-pressed"], "false");
  restored.sound.onclick();
  assert.equal(restored.volume.value, 44);
});
test("Pointer release returns control to driving without stealing keyboard focus", () => {
  const { sound, volume } = boot();
  volume.value = 20;
  volume.oninput();
  assert.ok(volume.focused);
  for (const control of [sound, volume]) {
    control.pointerup();
    assert.equal(control.focused, false);
  }
});
