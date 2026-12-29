import { test, expect } from "@playwright/test";
import { evaluate } from "./src/practice";
import type { Task } from "./src/Workshop";
import missions from "./missions.json" with { type: "json" };

test("all 80 standalone tasks accept complete answers and reject mistakes", () => {
  expect(Object.keys(missions)).toHaveLength(80);
  for (const [id, mission] of Object.entries(missions)) {
    const task = mission as Task;
    const answer = [...task.answer];
    if (task.kind === "filter") answer.reverse();
    expect(evaluate(task, answer).correct, id).toBeTruthy();
    expect(evaluate(task, answer.slice(1)).correct, id).toBeFalsy();
    expect(evaluate(task, ["?", ...answer.slice(1)]).correct, id).toBeFalsy();
  }
});
