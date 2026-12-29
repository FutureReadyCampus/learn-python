import { useState, useEffect } from "react";
import type { AnatomyFigure } from "../types";
import Machine from "./Machine";
import "./anatomy.css";

function Replay({ item }: { item: AnatomyFigure["cases"][number] }) {
  const [at, seek] = useState(0);
  const [running, play] = useState(false);
  const frames = item.trace!;
  const frame = frames[at];
  const last = frames.length - 1;
  useEffect(() => {
    if (!running) return;
    if (at === last) {
      play(false);
      return;
    }
    const id = window.setTimeout(() => seek(at + 1), 1400);
    return () => window.clearTimeout(id);
  }, [at, running, last]);
  return (
    <details
      onToggle={(e) => {
        if (!e.currentTarget.open) play(false);
      }}
    >
      <summary>한 줄씩 따라가기</summary>
      <pre>
        {item.code.split("\n").map((line, i) => (
          <span key={i} className={i + 1 === frame.line ? "pf-current" : ""}>
            {i + 1} {line}
            {"\n"}
          </span>
        ))}
      </pre>
      <div className="pf-options">
        <button
          type="button"
          disabled={!at}
          onClick={() => {
            play(false);
            seek(at - 1);
          }}
        >
          이전
        </button>
        <button
          type="button"
          onClick={() => {
            if (at === last) seek(0);
            play(!running);
          }}
        >
          {running ? "멈추기" : "자동 실행"}
        </button>
        <button
          type="button"
          disabled={at === last}
          onClick={() => {
            play(false);
            seek(at + 1);
          }}
        >
          다음 줄
        </button>
      </div>
      <div aria-live="polite">
        {at + 1} / {frames.length} · {frame.line}번째 줄 실행 후
        {frame.values && <pre>{frame.values}</pre>}
        <div>지금까지의 출력</div>
        <pre>{frame.output || "아직 없어요"}</pre>
      </div>
    </details>
  );
}
function Experiment({ figure: f }: { figure: AnatomyFigure }) {
  const [index, select] = useState(0);
  const [answer, guess] = useState<string | null>(null);
  const [shown, reveal] = useState(false);
  const example = f.cases[index];
  const outputs = [...new Set(f.cases.map((c) => c.output))].sort();
  function change(i: number) {
    select(i);
    guess(null);
    reveal(false);
  }
  return (
    <article className="python-figure">
      <h3>{f.title}</h3>
      <p>{f.intro}</p>
      <Machine kind={f.kind} item={example} shown={shown} />
      <p>{f.action}</p>
      <div className="pf-options">
        {f.cases.map((c, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={i === index}
            onClick={() => change(i)}
          >
            {c.label}
          </button>
        ))}
      </div>
      {example.files &&
        Object.entries(example.files).map(([name, content]) => (
          <div key={name}>
            {name}
            <pre>{content}</pre>
          </div>
        ))}
      {example.stdin !== undefined && (
        <p>키보드 입력　{example.stdin.trim() || "빈 줄"}</p>
      )}
      <pre>
        <code>{example.code}</code>
      </pre>
      {!shown && (
        <>
          <p>
            {outputs.length > 1
              ? "어떤 결과가 나올까요? 아래에서 골라 보세요."
              : "무슨 일이 일어날지 예상해 보세요."}
          </p>
          {outputs.some((v, i) =>
            outputs.some(
              (o, j) =>
                i !== j && v.replaceAll(" ", "") === o.replaceAll(" ", ""),
            ),
          ) && <small>선택지의 · 하나는 공백 한 칸이에요.</small>}
          <div className="pf-options">
            {outputs.length > 1 &&
              outputs.map((v) => (
                <button
                  type="button"
                  key={v}
                  onClick={() => {
                    guess(v);
                    reveal(true);
                  }}
                >
                  {(outputs.some(
                    (o) =>
                      o.replaceAll(" ", "") === v.replaceAll(" ", "") &&
                      o !== v,
                  )
                    ? v.replaceAll(" ", "·")
                    : v) || "출력 없음"}
                </button>
              ))}
            <button type="button" onClick={() => reveal(true)}>
              결과 보기
            </button>
          </div>
        </>
      )}
      <div aria-live="polite">
        {shown && (
          <div className="pf-result">
            <strong>
              {answer === null
                ? f.simulation
                  ? "모의 실습 결과"
                  : "실행 결과"
                : answer === example.output
                  ? "✓ 맞았어요!"
                  : "다시 살펴봐요. 고른 답과 결과가 달라요."}
            </strong>
            <pre>{example.output || "출력 없음"}</pre>
            {example.why}
            {example.trace?.length && <Replay key={index} item={example} />}
          </div>
        )}
      </div>
      <div className="pf-options pf-nav">
        <button type="button" onClick={() => change(0)}>
          처음부터
        </button>
        <button type="button" onClick={() => change(index)}>
          다시 예측
        </button>
        <button
          type="button"
          onClick={() => change((index + 1) % f.cases.length)}
        >
          다른 예시 →
        </button>
      </div>
    </article>
  );
}
export default function Anatomy({ figures }: { figures: AnatomyFigure[] }) {
  return (
    <>
      {figures.map((f, i) => (
        <Experiment key={i} figure={f} />
      ))}
    </>
  );
}
