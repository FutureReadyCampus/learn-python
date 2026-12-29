import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const lessons = "../problem-solving-with-python/python-lessons/";
const ids = new Set(["ConditionComparisons", "LoopAccumulation", ...Object.keys(JSON.parse(readFileSync("missions.json", "utf8")))]);
const topics = new Map();
for (const file of readdirSync(lessons).sort()) {
  if (!file.endsWith(".json")) continue;
  const {lesson_id: id, lesson} = JSON.parse(readFileSync(lessons + file, "utf8"));
  if (!ids.has(id) || !lesson?.display_order) continue;
  topics.set(id, {
    id, title: lesson.sidebar_title || lesson.title,
    chapter: lesson.display_chapter, chapterName: lesson.chapter_sidebar_title || lesson.display_chapter_title,
    order: lesson.display_order,
  });
}
if (topics.size !== ids.size) throw Error("Missing topics: " + [...ids].filter(id => !topics.has(id)));
const pages = [...topics.values()].sort((a,b) => a.order - b.order);
writeFileSync("src/topics.json", JSON.stringify(pages, null, 2));
