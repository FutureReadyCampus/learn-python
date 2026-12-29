import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const base = "47b2fe5059af0e37f4ffe43e1951ee8e60ee4ec4";
const path = "problem-solving-with-python/python-lessons/";
const units = new Map();
for (const file of readdirSync("../" + path).sort()) {
  if (!file.endsWith(".json")) continue;
  const s = JSON.parse(readFileSync("../" + path + file, "utf8"));
  if (!s.anatomy?.length) continue;
  const order = String(s.lesson.display_order).padStart(4, "0");
  const key = order.slice(0, 2) + "-" + order.slice(2);
  const u = units.get(key) ?? {
    key,
    title: s.lesson.sidebar_title || s.lesson.title,
    chapter: s.lesson.display_chapter_title,
    lessons: [],
  };
  let original;
  try {
    original = JSON.parse(
      execFileSync("git", ["show", base + ":" + path + file], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }),
    ).text;
  } catch {
    /* Source archives may not have history. */
  }
  u.lessons.push({ path: s.path, text: s.text, figures: s.anatomy, original });
  units.set(key, u);
}
const catalog = [...units.values()].sort((a, b) => a.key.localeCompare(b.key));
if (catalog.length !== 82 || catalog.flatMap((u) => u.lessons).length !== 83)
  throw Error("Check the course against #83");
for (const u of catalog) u.lessons.sort((a, b) => a.path.localeCompare(b.path));
const counts = new Map();
for (const unit of catalog) {
  const chapter = unit.key.slice(0, 2);
  // Published ordering can skip withdrawn lessons. Keep review links consecutive.
  const position = (counts.get(chapter) ?? 0) + 1;
  counts.set(chapter, position);
  unit.key = chapter + "-" + String(position).padStart(2, "0");
}
writeFileSync("src/catalog.json", JSON.stringify(catalog));
