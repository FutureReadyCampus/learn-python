import { useContext } from "react";
import { Trip } from "./Trip";
import { useVerdict } from "./Feedback";
import { useSaved } from "./checkpoint";
import { Jungle } from "./Jungle";
import { groups } from "./trail";
import camp from "./accumulation.webp";

const titles = [
  "물총새 삐리의 반짝이 상자",
  "사라진 여섯 알",
  "빗방울이 지운 숫자",
];
const stories = [
  [
    "폭포 옆에서 아기 물총새 삐리가 빈 상자를 발견했어요.",
    "보석 두 알을 넣으니 뚜껑에 ‘2’가 반짝! 세 알을 더 넣으니 ‘5’가 반짝!",
    "“어머, 이 상자는 안을 들여다보지도 않고 어떻게 세는 거지?”",
  ],
  [
    "삐리가 상자에 보석 여섯 알을 담고 두 알을 더 넣었어요.",
    "그런데 뚜껑에 뜬 숫자는 달랑 ‘2’. “내 보석 여섯 알은 어디 갔지?”",
    "뚜껑을 열어 보니 여덟 알이 그대로 있었어요. 숫자를 적는 장치에 무슨 일이 생겼나 봐요.",
  ],
  [
    "폭포에서 물방울이 튀어 삐리의 수첩이 홀딱 젖었어요.",
    "‘아침엔 여섯 알, 저녁엔 아홉 알.’ 그런데 낮에 주운 보석 수만 쏙 지워졌네요.",
    "“아침이랑 저녁에 몇 알이 있었는지 알면, 지워진 숫자도 찾을 수 있을까?”",
  ],
];
const fixes = [
  "total = number",
  "total = total + number",
  "total = total + total",
];
const lessons = [
  "상자에 든 보석을 모두 더한 수가 합계예요. 뚜껑에 합계를 적는 장치를 기록기라고 불러요. 지금까지 담은 수를 total, 이번에 받은 수를 number라고 해요.",
  "기록기는 보석을 담을 때마다 합계(total)를 적어요. 이번에 받은 수(number)만 적으면 앞서 담은 보석이 기록에서 빠져요.",
  "이번에는 보석 6개를 가지고 출발해요. 새로 받은 수를 모르면 이번 합계에서 바로 전 합계를 빼서 구해요.",
];

function Practice({
  stage,
  begin,
  returning,
}: {
  stage: number;
  begin: () => void;
  returning: boolean;
}) {
  const [changed, swap] = useSaved<boolean | undefined>(
    "changed" + stage,
    undefined,
  );
  const tried = returning || changed !== undefined;
  const before = stage === 0 ? (changed ? 2 : 0) : 6;
  const added =
    stage === 0 ? (changed ? 3 : 2) : stage === 1 ? 2 : changed ? 0 : 3;
  const after = before + added;
  return (
    <div className="lab">
      <div>연습 · {lessons[stage]}</div>
      <div className="trail" aria-live="polite">
        <span>
          이전 합계 · total<b>{before}개</b>
        </span>
        <span>
          받은 수 · number<b>{added}개</b>
        </span>
        <span className={stage === 1 && !changed ? "alert" : "good"}>
          {stage === 1 ? "기록기에 적힌 수" : "새 합계 · total"}
          <b>{stage === 1 && !changed ? added : after}개</b>
        </span>
      </div>
      <div className="formula">
        {stage === 0
          ? "total = 0\nfor number in [2, 3]:\n    total = total + number"
          : stage === 1
            ? fixes[changed ? 1 : 0]
            : "새로 받은 수 = 이번 합계 − 이전 합계\n" +
              after +
              " − " +
              before +
              " = " +
              added +
              "개"}
      </div>
      <div className="jungle-hint" role="status">
        {stage === 0
          ? "for는 2개, 3개를 차례로 꺼내 같은 일을 반복해요. = 오른쪽의 " +
            before +
            " + " +
            added +
            "부터 계산해요. 왼쪽 total에 결과를 저장하면 " +
            after +
            "개가 돼요."
          : stage === 1
            ? changed
              ? "이전 6개와 새로 받은 2개를 더하니 8개로 맞게 적혔어요."
              : "실제 보석은 8개인데 2개만 적혔어요. 기록에 이전 합계도 넣어 볼까요?"
            : changed
              ? "0개를 더 받아도 전에 모은 6개는 그대로 남아요."
              : "6개에서 9개가 됐다면 이번에 받은 수는 3개예요."}
      </div>
      <div className="choices">
        <button type="button" onClick={() => swap(!changed)}>
          {stage === 0
            ? changed
              ? "처음 2개 다시 보기"
              : "다음 3개 담기"
            : stage === 1
              ? changed
                ? "잘못된 기록 다시 보기"
                : "이전 합계 더하기"
              : changed
                ? "3개 받은 경우"
                : "0개 받은 경우"}
        </button>
        <button type="button" disabled={!tried} onClick={begin}>
          {!tried
            ? "왼쪽 버튼으로 연습해 보세요"
            : returning
              ? "퀴즈로 돌아가기"
              : "퀴즈 시작"}
        </button>
      </div>
    </div>
  );
}
export default function Accumulation() {
  const { advance, nextLabel } = useContext(Trip);
  const [stage, setStage] = useSaved("stage", 0);
  const [quiz, showQuiz] = useSaved<boolean | undefined>("quiz", undefined);
  const [entries, fill] = useSaved<string[]>("entries", []);
  const [rule, select] = useSaved("rule", "");
  const { feedback, say } = useVerdict();
  const [won, win] = useSaved("won", false);
  function start(i: number) {
    setStage(i);
    showQuiz(undefined);
    fill([]);
    select("");
    say("");
    win(false);
  }
  const items =
    stage === 0 ? [1, 2, 1] : stage === 1 ? groups.slice(0, 2) : [2, 0, 5];
  const initial = stage === 2 ? 5 : 0;
  const trace = items.map((_, i) =>
    items.slice(0, i + 1).reduce((a, b) => a + b, initial),
  );
  const answers =
    stage === 1
      ? [2, trace[1]]
      : stage === 2
        ? [trace[0], items[1], trace[2]]
        : trace;
  const labels =
    stage === 1
      ? ["처음 틀린 차례", "그때의 올바른 합계"]
      : [
          "첫 번째 합계",
          stage === 2 ? "두 번째 받은 수" : "두 번째 합계",
          "세 번째 합계",
        ];
  function check() {
    const bad = answers.findIndex(
      (a, i) => !/^\d+$/.test(entries[i] ?? "") || Number(entries[i]) !== a,
    );
    if (bad >= 0) {
      if (!/^\d+$/.test(entries[bad] ?? ""))
        return say("‘" + labels[bad] + "’ 칸에 숫자를 입력하세요.", "missing");
      if (stage === 1)
        return say(
          bad === 0
            ? "처음엔 빈 보석함에 4개를 담았어요. 기록한 수가 실제 보석 수와 처음 달라진 차례를 찾으세요."
            : "보석함에는 첫 구간에서 담은 4개도 남아 있어요. 다음 구간에서 받은 3개를 더해 보세요.",
        );
      if (stage === 2 && bad === 1)
        return say(
          "두 번째 칸에는 새로 받은 수를 적어요. 두 번째 합계에서 첫 번째 합계를 빼 보세요.",
        );
      return say(
        labels[bad] +
          "를 다시 보세요. 이전 합계 " +
          (bad === 0 ? initial : trace[bad - 1]) +
          "개에 이번 " +
          items[bad] +
          "개를 더하세요.",
      );
    }
    if (stage === 1 && rule !== fixes[1])
      return say(
        !rule
          ? "이전 합계를 이어 갈 코드를 고르세요."
          : rule === fixes[0]
            ? "이번에 받은 수만 기록하면 첫 구간의 보석이 기록에서 빠져요."
            : "이전 합계만 두 번 더하면 이번에 받은 수가 빠져요.",
        rule ? "wrong" : "missing",
      );
    win(true);
    say(
      stage === 1
        ? "두 번째 기록부터 달라졌어요. 이전 합계 4에 새 묶음 3을 더해야 7이 남아요."
        : stage === 2
          ? "두 번째에 0개를 받아도 합계 7은 그대로예요. 마지막에 5를 더해 12가 돼요."
          : "1 → 3 → 4 순서로 쌓였어요. 매번 계산한 결과가 다음 차례의 시작값이에요.",
      "correct",
    );
  }
  function cell(i: number) {
    return (
      <input
        aria-label={labels[i]}
        autoFocus={i === 0}
        inputMode="numeric"
        maxLength={3}
        disabled={won}
        value={entries[i] ?? ""}
        onChange={(e) => {
          const next = entries.slice();
          next[i] = e.target.value;
          fill(next);
          say("");
        }}
      />
    );
  }
  return (
    <Jungle
      image={camp}
      stage={won && stage === 2 ? 3 : stage}
      place={"폭포 캠프　" + (stage + 1) + " / 3"}
      topic={
        [
          "반복문 · 합계 쌓기",
          "반복문 · 잘못된 합계 고치기",
          "반복문 · 새로 받은 수 찾기",
        ][stage]
      }
      mission={titles[stage]}
      story={stories[stage]}
    >
      {!quiz ? (
        <Practice
          returning={quiz === false}
          key={stage}
          stage={stage}
          begin={() => showQuiz(true)}
        />
      ) : (
        <form
          className="lab"
          style={{ gap: 10 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (won && stage === 2) advance();
            else if (won) start(stage + 1);
            else check();
          }}
        >
          <div>
            {stage === 0
              ? "방금 모은 4개를 빈 보석함에 1개, 2개, 1개씩 다시 나누어 담아요. 담을 때마다 보석함에 모두 몇 개가 있는지 적으세요."
              : stage === 1
                ? "두 구간에서 4개와 3개를 차례로 담았어요. 보석은 그대로인데 기록이 이상해요. 처음 틀린 차례와 그때의 합계를 찾고 코드를 고쳐 보세요."
                : "다른 탐험대는 5개를 들고 출발했어요. 두 번째 합계는 7개예요. 가운데 칸에는 두 번째로 새로 받은 수(missing)를 적으세요."}
          </div>
          <div className="formula">
            {"total = " +
              initial +
              "\nfor number in [" +
              (stage === 2
                ? "2, " + (won ? items[1] : "missing") + ", 5"
                : items.join(", ")) +
              "]:\n    " +
              (stage === 1 && !won ? fixes[0] : fixes[1])}
          </div>
          <div className="trail">
            {items.map((n, i) => (
              <span key={i} className={stage === 2 && i === 1 ? "good" : ""}>
                {i + 1}번째
                {stage === 2 && i === 1 ? (
                  <>
                    {" "}
                    · 합계 7개<b>받은 수</b>
                    {cell(i)}
                  </>
                ) : (
                  <>
                    {" "}
                    · +{n}개
                    <b>
                      {stage === 1
                        ? "기록 " + (won ? trace[i] : n) + "개"
                        : "합계"}
                    </b>
                    {stage !== 1 && cell(i)}
                  </>
                )}
              </span>
            ))}
          </div>
          {stage === 1 && (
            <>
              <div className="trail">
                <label>처음 틀린 차례{cell(0)}번째</label>
                <label>그때의 올바른 합계{cell(1)}개</label>
              </div>
              <label>
                반복할 코드
                <select
                  aria-label="고친 코드"
                  value={rule}
                  disabled={won}
                  onChange={(e) => {
                    select(e.target.value);
                    say("");
                  }}
                >
                  <option value="">선택하기</option>
                  {fixes.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          {feedback ?? (
            <div role="status" className="jungle-hint">
              {"number는 이번에 받은 수, total은 지금까지 모은 수예요."}
            </div>
          )}
          <div className="choices">
            {!won && (
              <button type="button" onClick={() => showQuiz(false)}>
                설명 다시 보기
              </button>
            )}
            <button type="submit">
              {won
                ? stage === 2
                  ? nextLabel
                  : "문 열고 전진 →"
                : "기록 검증하기"}
            </button>
          </div>
        </form>
      )}
    </Jungle>
  );
}
