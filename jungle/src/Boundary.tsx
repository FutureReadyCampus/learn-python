import { useContext } from "react";
import { Trip } from "./Trip";
import { useVerdict } from "./Feedback";
import { useSaved } from "./checkpoint";
import { Jungle } from "./Jungle";
import { totalAt } from "./trail";
import temple from "./boundary.webp";

const rules = {
  ">": (a: number, n: number) => a > n,
  ">=": (a: number, n: number) => a >= n,
  "<": (a: number, n: number) => a < n,
  "<=": (a: number, n: number) => a <= n,
};
type Rule = keyof typeof rules;
const meaning = {
  ">": "개보다 많으면",
  ">=": "개 이상이면",
  "<": "개보다 적으면",
  "<=": "개 이하면",
};
const gates = [
  {
    title: "토토와 잠꾸러기 문",
    story: [
      "아기 재규어 토토가 작은 발로 덩굴 문을 톡톡 두드렸어요.",
      "“보석 두 개만 있으면 열어 준댔는데… 두 개를 가져와도 문이 쿨쿨 자고 있어!”",
      "토토가 주머니에서 보석을 하나 더 꺼내자, 그제야 문이 삐걱 열렸어요. 왜 하나가 더 필요했을까요?",
    ],
    example: 2,
    limit: 4,
    broken: ">",
    correct: ">=",
    fixed: 4,
    tip: "파이썬에서 >는 ‘더 많다’, >=는 ‘같거나 더 많다’는 뜻이에요.",
  },
  {
    title: "이끼 다리가 간질간질",
    story: [
      "토토가 폭신한 이끼 다리 앞에서 걸음을 멈췄어요.",
      "“보석은 세 개까지 들고 건너도 돼.” 다리 끝에서 문지기가 외쳤어요.",
      "토토가 딱 세 개를 들고 가자 문이 철컥 잠겼어요. 하나를 내려놓으니 활짝 열렸죠. 어디서 꼬였을까요?",
    ],
    example: 3,
    limit: 7,
    broken: "<",
    correct: "<=",
    fixed: 7,
    tip: "파이썬에서 <는 ‘더 적다’, <=는 ‘같거나 더 적다’는 뜻이에요.",
  },
  {
    title: "한 알 차이로 열린 신전",
    story: [
      "신전 앞에 작은 원숭이가 보석 다섯 개를 꼭 쥐고 서 있었어요.",
      "“다섯 개보다 많이 가져와야 문이 열린대. 하나 더 찾아볼까?”",
      "그런데 원숭이가 돌아서기도 전에 문이 스르르 열렸어요. 토토가 눈을 동그랗게 떴어요. “벌써?”",
    ],
    example: 5,
    limit: 11,
    broken: ">=",
    correct: ">",
    fixed: 12,
    tip: "보석은 한 개씩 세니까 5개보다 많으면 6개부터예요. 하지만 >= 5는 5개도 포함해요.",
  },
] as const;
const result = (open: boolean) => (open ? "열림" : "닫힘");

export default function Boundary() {
  const { advance, nextLabel } = useContext(Trip);
  const [index, setIndex] = useSaved("index", 0);
  const [learning, explain] = useSaved("learning", true);
  const [sample, trySample] = useSaved<number | undefined>("sample", undefined);
  const [test, change] = useSaved("test", "");
  const [prediction, predict] = useSaved("prediction", "");
  const [found, prove] = useSaved("found", false);
  const [rule, select] = useSaved("rule", "");
  const { feedback, say } = useVerdict();
  const [won, win] = useSaved("won", false);
  const { example, limit, broken, correct, fixed, title, tip } = gates[index];
  const n = Number(test);
  const target = (value: number) => rules[correct](value, limit);
  function nextStart() {
    setIndex(0);
    explain(true);
    trySample(undefined);
    change("");
    predict("");
    prove(false);
    select("");
    say("");
    win(false);
  }
  function check() {
    if (won) {
      if (index === 2) return advance();
      nextStart();
      setIndex((index + 1) % gates.length);
      return;
    }
    if (!found) {
      if (!/^\d+$/.test(test) || n > 20)
        return say("보석 수를 0부터 20까지 숫자로 입력해 보세요.", "missing");
      if (!prediction)
        return say("지금 코드로 문이 열릴지 닫힐지 골라 보세요.", "missing");
      const actual = rules[broken](n, limit);
      if (prediction !== result(actual))
        return say(
          `${n} ${broken} ${limit} 조건을 볼까요? ${limit}${meaning[broken]} 열리니까 ${n}개일 때는 ‘${result(actual)}’이에요. 다시 골라 보세요.`,
        );
      if (actual === target(n))
        return say(
          `${n}개일 때는 둘 다 ‘${result(actual)}’이에요. 다른 보석 수로 시험해 보세요.`,
        );
      prove(true);
      say(`${n}개일 때 약속과 코드의 결과가 달라요.`, "prediction");
      return;
    }
    if (!rule)
      return say("gems와 숫자 사이에 넣을 기호를 골라 보세요.", "missing");
    const candidate = rules[rule as Rule];
    const bad = Array.from({ length: 21 }, (_, i) => i).find(
      (i) => candidate(i, fixed) !== target(i),
    );
    if (bad !== undefined)
      return say(
        `${bad}개일 때 고친 코드는 ‘${result(candidate(bad, fixed))}’, 약속은 ‘${result(target(bad))}’이에요. 기호를 바꿔 보세요.`,
      );
    win(true);
    say(
      index === 2
        ? "11개보다 많으려면 적어도 12개가 필요해요. 그래서 > 11과 >= 12는 같은 문을 열어요."
        : `0~20개를 모두 시험했어요. ${rule}에는 =가 있어서 ${limit}개일 때도 문이 열려요.`,
      "correct",
    );
  }
  function comparison(value: number, threshold: number) {
    const actual = rules[broken](value, threshold),
      expected = rules[correct](value, threshold);
    return (
      <div className="trail" aria-live="polite">
        <span>
          탐험가의 보석<b>{value}개</b>
        </span>
        <span className="good">
          문지기의 약속<b>{result(expected)}</b>
        </span>
        <span className={actual === expected ? "good" : "alert"}>
          {value} {broken} {threshold}
          <b>{result(actual)}</b>
        </span>
      </div>
    );
  }
  return (
    <Jungle
      image={temple}
      stage={won && index === 2 ? 3 : index}
      place={"재규어 신전　" + (index + 1) + " / 3"}
      topic={
        ["수 비교 · 이상 (>=)", "수 비교 · 이하 (<=)", "수 비교 · 초과 (>)"][
          index
        ]
      }
      mission={title}
      story={gates[index].story}
    >
      {learning ? (
        <div className="lab">
          <div>
            {index === 1
              ? "‘세 개까지’에는 세 개도 들어가요. 이런 약속을 ‘3개 이하’라고 써요."
              : "문지기가 한 말과 문에 적힌 명령이 달라요. 문을 움직이는 명령을 코드라고 해요."}{" "}
            {index === 0 && "‘두 개부터’라는 뜻을 ‘2개 이상’이라고 써요. "}
            코드에서 <b>gems</b>는 탐험가가 가진 보석 수예요.
          </div>
          <div className="formula">
            연습 · 문지기의 약속　 {example}
            {meaning[correct]} 열기
            <br />
            지금 코드　gems {broken} {example}　→　{example}
            {meaning[broken]} 열기
          </div>
          <div>
            아래의 보석 수를 하나씩 눌러 보세요. 언제 두 결과가 달라지나요?
          </div>
          <div className="choices">
            {[example - 1, example, example + 1].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={sample === v}
                onClick={() => trySample(v)}
              >
                {v}개
              </button>
            ))}
          </div>
          {sample !== undefined && comparison(sample, example)}
          <div className="jungle-hint" role="status">
            {sample !== undefined &&
              (sample === example
                ? "두 결과가 달라요! "
                : "이때는 두 결과가 같아요. ")}
            {tip}
          </div>
          <div className="choices">
            <button
              type="button"
              disabled={sample === undefined}
              onClick={() => explain(false)}
            >
              {sample === undefined
                ? "보석 수를 먼저 골라 보세요"
                : found || test
                  ? "퀴즈로 돌아가기"
                  : "퀴즈 시작"}
            </button>
          </div>
        </div>
      ) : (
        <form
          className="lab"
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <div className="formula">
            퀴즈 · 문지기의 약속　{limit}
            {meaning[correct]} 열기
            <br />
            지금 코드　　　gems {broken} {limit}
          </div>
          {!found ? (
            <>
              <div>
                나는 {totalAt(index)}개를 모았어요.{" "}
                {index === 2
                  ? "나는 통과할 수 있지만 다른 탐험가에게는 문이 잘못 열릴 수 있어요."
                  : "내 보석 수나 다른 탐험가의 보석 수로 시험해 보세요."}
              </div>
              <label>
                보석이 몇 개일 때 ‘문지기의 약속’과 ‘지금 코드’의 결과가
                다를까요?
                <input
                  aria-label="시험할 보석 수"
                  inputMode="numeric"
                  maxLength={2}
                  value={test}
                  onChange={(e) => {
                    change(e.target.value);
                    predict("");
                    say("");
                  }}
                />
                개
              </label>
              <label>
                입력한 보석 수로 지금 코드를 실행하면?
                <select
                  value={prediction}
                  onChange={(e) => {
                    predict(e.target.value);
                    say("");
                  }}
                >
                  <option value="">예측하기</option>
                  <option>열림</option>
                  <option>닫힘</option>
                </select>
              </label>
            </>
          ) : (
            <>
              {comparison(n, limit)}
              <div>
                {index === 2
                  ? "기준을 12로 바꿨어요. 11개보다 많을 때만 열리도록 기호를 골라 보세요."
                  : "문지기의 약속대로 열리도록 비교 기호를 바꿔 보세요."}
              </div>
              <label>
                고친 코드　gems
                <select
                  aria-label="비교 기호"
                  value={rule}
                  disabled={won}
                  onChange={(e) => {
                    select(e.target.value);
                    say("");
                  }}
                >
                  <option value="">기호</option>
                  {Object.keys(rules).map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                {fixed}
              </label>
            </>
          )}
          {feedback ?? (
            <div className="jungle-hint" role="status">
              {!found
                ? "0개부터 20개까지 시험할 수 있어요."
                : "기준보다 작은 수, 같은 수, 큰 수를 생각해 보세요."}
            </div>
          )}
          <div className="choices">
            {!won && (
              <button type="button" onClick={() => explain(true)}>
                설명 다시 보기
              </button>
            )}
            <button type="submit">
              {won
                ? index === 2
                  ? nextLabel
                  : "문 열고 전진 →"
                : found
                  ? "고친 코드 시험하기"
                  : "예측 확인하기"}
            </button>
          </div>
        </form>
      )}
    </Jungle>
  );
}
