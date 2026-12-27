import { readFileSync, writeFileSync } from "node:fs";
const source = (file) =>
  readFileSync(new URL("game/" + file, import.meta.url), "utf8");
const html = source("index.html")
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => "<style>" + source("style.css") + "</style>",
  )
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, file) => "<script>" + source(file) + "</script>",
  );
writeFileSync(process.argv[2], html);
