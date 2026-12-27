import path from "node:path";
import { createPalette, type RenderOptions } from "./ansi.js";
import { pitwallQueue } from "./pitwall.js";
import { sanitizeInlineText as clean } from "./security.js";
import type { PitwallEntry } from "./types.js";
import { circuitDocument } from "./pitwall-html.js";

export function circuitProjects(entries: PitwallEntry[]) {
  const queued = new Set(pitwallQueue(entries));
  return entries.map((entry, index) => {
    const { metrics: m, summary: s } = entry;
    return {
      id: String(index + 1).padStart(2, "0"),
      name: clean(s.projectName, clean(path.basename(entry.repoPath))),
      repo: clean(path.basename(entry.repoPath)),
      percent: Math.min(100, Math.max(0, s.percentComplete)),
      health: s.health,
      stale: m.staleState === "stale",
      age: m.lastEventAt,
      blocked: clean(s.blockedReason, ""),
      attention: queued.has(entry),
      owner: clean(s.currentOwner, "—"),
      lap: clean(s.activeLapLabel, "—"),
      checkpoint: clean(s.activeCheckpointTitle, "—"),
      next: clean(s.nextAction, "—"),
      activeTasks: m.activeTaskCount,
      blockedTasks: m.blockedTaskCount
    };
  });
}

// A common scale for differently sized roadmaps. Stack cars in separate
// lanes instead of shifting their progress when they share a position.
export function renderPitwallCircuit(root: string, entries: PitwallEntry[], options?: RenderOptions): string {
  const p = createPalette(options);
  const cars = circuitProjects(entries);
  const lines = [
    p.header("Pitwall // Circuit") + "   " + clean(root),
    "PROJECTS " + cars.length + "   QUEUE " + cars.filter(c => c.attention).length +
      "   BLOCKED " + cars.filter(c => c.blocked).length + "   STALE " + cars.filter(c => c.stale).length
  ];
  if (!cars.length) return lines.join("\n") + "\nNO TRACK PROJECTS FOUND";
  const lanes: string[][] = [];
  const width = Math.max(3, String(cars.length).length + 1);
  const count = Math.max(10, Math.floor(Math.min(72, (process.stdout.columns || 80) - 6) / width));
  for (const car of cars) {
    const pos = Math.round(car.percent * (count - 1) / 100);
    let lane = lanes.find(l => !l[pos]);
    if (!lane) {
      lane = Array(count).fill("");
      lanes.push(lane);
    }
    lane[pos] = p.health(car.health, car.id.padStart(width - 1) + "›");
  }
  const span = count * width;
  lines.push("  0%" + "50%".padStart(Math.floor(span / 2)) + "100%".padStart(Math.ceil(span / 2) - 2));
  lines.push("╭" + "─".repeat(span) + "╮");
  for (const lane of lanes) lines.push("│" + lane.map(v => v || p.muted("·".padEnd(width))).join("") + "│");
  lines.push("╰" + "─".repeat(span) + "╯");
  for (const car of cars) {
    const flags = [car.health.toUpperCase(), car.blocked && "BLOCKED", car.stale && "STALE"].filter(Boolean).join(" ");
    lines.push(p.health(car.health, car.id + " " + flags) + "  " + car.percent + "%  " + car.name + "  @" + car.owner);
    lines.push("   " + car.checkpoint + " → " + (car.blocked || car.next));
    lines.push("   --detail " + car.repo);
  }
  return lines.join("\n");
}

export function renderCircuitHtml(entries: PitwallEntry[], warnings: string[], now = new Date()): string {
  const payload = {
    projects: circuitProjects(entries),
    incomplete: warnings.length,
    captured: now.toISOString()
  };
  // The JSON script element can otherwise be closed by a project title.
  return circuitDocument(JSON.stringify(payload).replaceAll("<", "\\u003c"));
}
