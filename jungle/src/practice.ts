import type { Task } from "./Workshop";

export function evaluate(task: Task, parts: string[]) {
  const { kind, answer, labels, guide, why } = task;
  const expected = kind === "filter" ? [...answer].sort() : answer;
  const actual = kind === "filter" ? [...parts].sort()
    : kind === "count" || kind === "share"
      ? parts.map(p => /^\d{1,3}$/.test(p) ? String(Number(p)) : "")
      : parts;
  const index = expected.findIndex((value, i) => actual[i] !== value);
  if (index < 0 && expected.length === actual.length)
    return { correct: true, message: why };
  const i = index < 0 ? expected.length : index;
  let message = "‘" + (labels?.[i] ?? (i + 1) + "번째 조각") + "’부터 다시 살펴보세요. " + guide;
  if (kind === "filter") message = actual.some(v => !expected.includes(v))
    ? "조건에 맞지 않는 것이 섞였어요." : "조건에 맞는 것이 더 있어요.";
  if (kind === "share") message = new Set(actual.slice(0, -1)).size > 1
    ? "둥지마다 받은 수가 달라요." : "삐리의 몫에서 한 바퀴 더 나눌 수 있는지 살펴보세요.";
  if (kind === "path") message = "마지막 상자를 닫고 찾을 이름과 자리 번호를 다시 살펴보세요.";
  return { correct: false, message };
}
