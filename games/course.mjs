// Run from the repository root. Only committed history reachable from main is exported.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export function readCourse(cwd, ref = "main") {
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
  if (git("rev-parse", "--is-shallow-repository").trim() === "true")
    throw Error("Full history required.");
  const tip = git(
    "rev-parse",
    "--verify",
    "--end-of-options",
    ref + "^{commit}",
  ).trim();
  const output = git(
    "log",
    "--no-color",
    "--no-notes",
    "--no-show-signature",
    "--topo-order",
    "--reverse",
    "--no-renames",
    "--numstat",
    "--format=%x00%H%x00%P%x00%s",
    tip,
    "--",
  );
  const fields = output.split("\0");
  const nodes = [];
  for (let i = 1; i < fields.length; i += 3) {
    const id = fields[i],
      parents = fields[i + 1].split(" ").filter(Boolean);
    const [subject, ...stats] = fields[i + 2].split("\n");
    const files =
      parents.length > 1
        ? null
        : stats.filter((line) => /^(?:\d+|-)\t(?:\d+|-)\t/.test(line)).length;
    nodes.push({ id, parents, subject: subject.slice(0, 180), files });
  }
  const known = new Set();
  for (const n of nodes) {
    if (!n.parents.every((p) => known.has(p)))
      throw Error("Incomplete commit graph");
    known.add(n.id);
  }
  if (nodes.at(-1)?.id !== tip) throw Error("Missing tip");
  return { ref, tip, nodes };
}
export function serialize(course) {
  // Also safe for a single HTML document with inline scripts.
  return (
    "window.trackCourse = " +
    JSON.stringify(course, null, 2).replaceAll("<", "\\u003c") +
    ";\n"
  );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const course = readCourse(process.cwd(), process.argv[2] || "main");
  writeFileSync(
    new URL("./race/game/course-data.js", import.meta.url),
    serialize(course),
  );
  console.log(
    course.ref,
    course.tip.slice(0, 7),
    course.nodes.length,
    "commits",
    course.nodes.filter((n) => n.parents.length > 1).length,
    "merges",
  );
}
