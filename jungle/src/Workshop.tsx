import { useContext } from "react";
import { evaluate } from "./practice";
import { useSaved } from "./checkpoint";
import { Trip } from "./Trip";
import { useVerdict } from "./Feedback";
import "./workshop.css";

type Tree = string | number | Tree[] | { [name: string]: Tree };
type Mode = "count" | "share" | "build" | "order" | "filter" | "path" | "match";
export type Task = {
  story: string;
  example: string;
  guide: string;
  question: string;
  kind: Mode;
  tiles?: string[];
  labels?: string[];
  answer: string[];
  why: string;
  tree?: Tree;
  total?: number;
};
const instructions: Record<Mode, string> = {
  share: "＋로 한 알씩 나눠요. −로 다시 가져올 수 있어요.",
  count: "칸마다 숫자를 입력하거나 ＋와 −로 맞춰 보세요.",
  match: "아래 조각을 누르면 빈칸에 들어가요. 채운 칸을 누르면 비워져요.",
  order: "먼저 할 일부터 눌러요. 놓은 조각을 누르면 다시 뺄 수 있어요.",
  build:
    "아래 조각으로 빈칸을 채워요. 놓은 조각을 누르면 그 칸을 고칠 수 있어요.",
  filter: "해당하는 것을 모두 눌러요. 다시 누르면 선택이 풀려요.",
  path: "상자를 눌러 한 단계씩 열어요. 잘못 열었다면 한 단계 돌아가세요.",
};
function branches(node: Tree): [string, Tree][] {
  return typeof node === "object"
    ? Object.entries(node).map(([k, v]) => [
        Array.isArray(node) ? "[" + k + "]" : '["' + k + '"]',
        v,
      ])
    : [];
}
function display(value: string) {
  return value === "↵" ? "↵ 줄바꿈" : value === "내일␣" ? "내일 + 공백" : value;
}
export function Challenge({ task }: { task: Task }) {
  const { advance, nextLabel, exit, hasNext } = useContext(Trip);
  const {
    kind,
    tiles = [],
    labels = [],
    total = 0,
    answer: { length: slots },
  } = task;
  const [quiz, setQuiz] = useSaved("quiz", false);
  const [won, win] = useSaved("won", false);
  const [parts, setParts] = useSaved<string[]>("pieces", []);
  const { feedback, say } = useVerdict();
  const locked = won;
  const counting = kind === "count" || kind === "share";
  const rest = total - parts.reduce((n, v) => n + Number(v || 0), 0);
  const node = parts.reduce<Tree>(
    (n, k) => branches(n).find(([name]) => name === k)?.[1] ?? n,
    task.tree ?? "",
  );
  function update(next: string[]) {
    if (locked) return;
    say("");
    setParts(next);
  }
  function put(i: number, v: string) {
    const next = Array.from(
      { length: slots },
      (_, j) => parts[j] ?? (kind === "share" ? "0" : ""),
    );
    next[i] = v;
    update(next);
  }
  const full = parts.length === slots && !parts.includes("");
  function check() {
    if (locked) return;
    if (kind === "path" && branches(node).length)
      return say("찾는 값이 나올 때까지 상자를 열어 보세요.", "missing");
    if (kind === "share" && rest > 0)
      return say("아직 나누지 않은 열매가 " + rest + "개 있어요.", "missing");
    if (kind === "filter" ? !parts.length : kind !== "path" && !full)
      return say("비어 있는 칸을 채워 보세요.", "missing");
    const result = evaluate(task, parts);
    win(result.correct);
    say(result.message, result.correct ? "correct" : "wrong");
  }
  if (!quiz)
    return (
      <div className="lab">
        <div className="formula">{task.example}</div>
        <p>{task.guide}</p>
        <div className="choices">
          <button onClick={() => setQuiz(true)}>직접 풀어 보기 →</button>
        </div>
      </div>
    );
  return (
    <div className="lab workshop">
      <b>{task.question}</b>
      <small>{instructions[kind]}</small>
      {kind === "share" && (
        <div className="fruit-bank">
          남은 열매 {rest}개{" "}
          <span aria-hidden="true">{"●".repeat(Math.max(0, rest))}</span>
        </div>
      )}
      {counting ? (
        <div className="tiles">
          {labels.map((label, i) => {
            const v = parts[i] ?? (kind === "share" ? "0" : "");
            const n = Number(v);
            return (
              <div className="counter" key={i}>
                <strong>{label}</strong>
                {kind === "share" && (
                  <div className="nest" aria-hidden="true">
                    {"●".repeat(n)}
                  </div>
                )}
                <div>
                  <button
                    aria-label={label + " 빼기"}
                    disabled={locked || !n}
                    onClick={() => put(i, String(n - 1))}
                  >
                    −
                  </button>
                  {kind === "share" ? (
                    <output aria-label={label}>{v}</output>
                  ) : (
                    <input
                      aria-label={label}
                      inputMode="numeric"
                      value={v}
                      disabled={locked}
                      onChange={(e) => {
                        if (/^\d{0,3}$/.test(e.target.value))
                          put(i, e.target.value);
                      }}
                    />
                  )}
                  <button
                    aria-label={label + " 더하기"}
                    disabled={
                      locked || (kind === "share" ? rest === 0 : n >= 999)
                    }
                    onClick={() => put(i, String(n + 1))}
                  >
                    ＋
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : kind === "path" ? (
        <>
          <div className="formula">
            a{parts.join("")} → {JSON.stringify(node)}
          </div>
          <div className="tiles">
            {branches(node).map(([name, v]) => (
              <button
                key={name}
                disabled={locked}
                onClick={() => update([...parts, name])}
              >
                {name} {typeof v === "object" ? "▣" : String(v)}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          {kind !== "filter" && (
            <div className="tiles assembly">
              {Array.from({ length: slots }, (_, i) => (
                <button
                  key={i}
                  disabled={locked || !parts[i]}
                  onClick={() => put(i, "")}
                >
                  {labels[i] && <small>{labels[i]}</small>}
                  {parts[i] ? display(parts[i]) : "〔 " + (i + 1) + " 〕"}
                </button>
              ))}
            </div>
          )}
          {kind === "build" && parts.length > 0 && (
            <div className="formula">
              {parts
                .map((p) => p || "＿")
                .join(
                  tiles.includes("cd") ||
                    tiles.includes("git") ||
                    tiles.includes("git add") ||
                    tiles.includes("from") ||
                    !tiles.some(
                      (t) => t.includes("(") || t.includes('"') || t === "[",
                    )
                    ? " "
                    : "",
                )
                .replaceAll("↵", "\n")
                .replaceAll("␣", " ")}
            </div>
          )}
          <div className="tiles">
            {tiles.map((t) => (
              <button
                key={t}
                disabled={
                  locked ||
                  (kind !== "filter" && full) ||
                  (kind === "order" && parts.includes(t))
                }
                aria-pressed={kind === "filter" ? parts.includes(t) : undefined}
                onClick={() => {
                  if (["match", "order", "build"].includes(kind))
                    put(
                      Array.from(
                        { length: slots },
                        (_, i) => parts[i],
                      ).findIndex((v) => !v),
                      t,
                    );
                  else if (kind === "filter" && parts.includes(t))
                    update(parts.filter((x) => x !== t));
                  else update([...parts, t]);
                }}
              >
                {kind === "filter" && parts.includes(t) ? "✓ " : ""}
                {display(t)}
              </button>
            ))}
          </div>
        </>
      )}
      {feedback}
      <div className="choices">
        {won ? (
          <>
            {hasNext && <button onClick={exit}>전체 목록으로</button>}
            <button onClick={advance}>{nextLabel}</button>
          </>
        ) : (
          <>
            <button onClick={() => setQuiz(false)}>
              설명 다시 보기
            </button>
            <button
              disabled={!parts.length}
              onClick={() => update(kind === "path" ? parts.slice(0, -1) : [])}
            >
              {kind === "path" ? "한 단계 뒤로" : "다시 놓기"}
            </button>
            <button onClick={check}>
              결과 확인
            </button>
          </>
        )}
      </div>
    </div>
  );
}
