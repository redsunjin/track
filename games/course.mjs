// A local, read-only Git export. Do not include paths, authors, messages beyond
// the subject, patches, or working tree contents in the playable file.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, basename } from "node:path";

export function readCourse(cwd, ref = "main") {
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 128 * 1024 * 1024,
    });
  if (git("rev-parse", "--is-shallow-repository").trim() === "true")
    throw Error("Full history required.");
  const tip = git(
    "rev-parse",
    "--verify",
    "--end-of-options",
    ref + "^{commit}",
  ).trim();
  const refs = git(
    "for-each-ref",
    "--format=%(refname)%09%(objectname)%09%(*objectname)%09%(symref)",
    "refs/heads",
    "refs/remotes",
    "refs/tags",
  ).trimEnd();
  const branches = [],
    tags = new Map();
  for (const line of refs.split("\n")) {
    const [name, id, peeled, sym] = line.split("\t");
    if (!name || sym) continue;
    if (name.startsWith("refs/tags/")) {
      tags.set(peeled || id, name.slice(10));
      continue;
    }
    branches.push({ name: name.replace(/^refs\/(heads|remotes)\//, ""), id });
  }
  const fields = git(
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
    "--branches",
    "--remotes",
    "--",
  ).split("\0");
  const nodes = [],
    known = new Map();
  for (let i = 1; i < fields.length; i += 3) {
    const id = fields[i],
      parents = fields[i + 1].split(" ").filter(Boolean);
    const [subject, ...stats] = fields[i + 2].split("\n");
    const files =
      parents.length > 1
        ? null
        : stats.filter((line) => /^(?:\d+|-)\t(?:\d+|-)\t/.test(line)).length;
    if (!parents.every((p) => known.has(p)))
      throw Error("Incomplete commit graph");
    const node = {
      id,
      parents,
      subject: subject.slice(0, 180),
      files,
      tag: tags.get(id),
    };
    nodes.push(node);
    known.set(id, node);
  }
  if (!known.has(tip)) throw Error("Missing tip");
  // Only roads reachable from the main first-parent root are drivable.
  let root = known.get(tip);
  while (root.parents.length) root = known.get(root.parents[0]);
  const reachable = new Set([root.id]);
  const connected = nodes.filter((n) => {
    if (n.parents.some((p) => reachable.has(p))) reachable.add(n.id);
    if (!reachable.has(n.id)) return false;
    n.parents = n.parents.filter((p) => reachable.has(p));
    return true;
  });
  return {
    repo: basename(git("rev-parse", "--show-toplevel").trim()),
    ref,
    tip,
    branches: branches.filter((b) => reachable.has(b.id)),
    nodes: connected,
  };
}
export function serialize(course) {
  return (
    "window.trackCourse = " +
    JSON.stringify(course, null, 2).replaceAll("<", "\\u003c") +
    ";\n"
  );
}
export function standalone(course) {
  const read = (name) =>
    readFileSync(new URL("./race/game/" + name, import.meta.url), "utf8");
  return read("index.html")
    .replace(
      '<link rel="stylesheet" href="style.css" />',
      () => "<style>" + read("style.css") + "</style>",
    )
    .replace(
      /<script src="([a-z-]+\.js)"><\/script>/g,
      (_, file) =>
        "<script>" +
        (file === "course-data.js" ? serialize(course) : read(file)) +
        "</script>",
    );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const args = process.argv.slice(2);
  const option = (flag) =>
    args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined;
  const cwd = resolve(option("--repo") || ".");
  const out = option("--out");
  if (args.includes("--repo") && !out)
    throw Error(
      "Use --out /path/to/ride.html to keep personal history separate.",
    );
  if (out && !out.endsWith(".html")) throw Error("Expected an .html file");
  const course = readCourse(
    cwd,
    option("--base") || (!args[0]?.startsWith("-") && args[0]) || "main",
  );
  if (out) writeFileSync(out, standalone(course), { flag: "wx" });
  else
    writeFileSync(
      new URL("./race/game/course-data.js", import.meta.url),
      serialize(course),
    );
  console.log(
    course.repo,
    course.ref,
    course.tip.slice(0, 7),
    course.nodes.length,
    "commits",
    course.nodes.filter((n) => n.parents.length > 1).length,
    "merges",
  );
}
