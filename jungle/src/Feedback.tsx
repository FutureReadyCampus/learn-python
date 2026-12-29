import { useSaved } from "./checkpoint";
import { createContext, useContext, useEffect, useRef, useState } from "react";

const labels = {
  correct: "✓ 정답이에요!",
  prediction: "✓ 예측 정답! 이제 코드를 고쳐요.",
  wrong: "✕ 틀렸어요. 다시 해봐요!",
  missing: "✎ 답을 채워 주세요.",
};
type Verdict = keyof typeof labels;
export type Cue = Verdict | "gem" | "ring" | "spring" | "jump";
export const AudioCue = createContext<ReturnType<typeof useSounds>>({
  silent: false,
  toggle: () => {},
  play: () => {},
});
const notes = {
  correct: [523, 659, 784, 1047],
  prediction: [587, 880],
  wrong: [330, 247],
  missing: [],
  gem: [988, 1319],
  ring: [740, 988, 1480],
  spring: [392, 523, 784],
  jump: [440],
};
export function useSounds() {
  const context = useRef<AudioContext | null>(null);
  const muted = useRef(sessionStorage.getItem("jungle-muted") === "true");
  const [silent, setSilent] = useState(muted.current);
  useEffect(
    () => () => {
      void context.current?.close();
      context.current = null;
    },
    [],
  );
  function play(cue: Cue) {
    if (muted.current || !window.AudioContext || cue === "missing") return;
    try {
      const audio = (context.current ??= new AudioContext());
      if (audio.state === "suspended") void audio.resume().catch(() => {});
      notes[cue].forEach((frequency, i) => {
        const tone = audio.createOscillator(),
          gain = audio.createGain();
        const start = audio.currentTime + i * (cue === "correct" ? 0.1 : 0.07);
        tone.type = "sine";
        tone.frequency.setValueAtTime(frequency, start);
        if (cue === "jump")
          tone.frequency.exponentialRampToValueAtTime(740, start + 0.1);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.045, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
        tone.connect(gain).connect(audio.destination);
        tone.start(start);
        tone.stop(start + 0.23);
      });
    } catch {
      /* Audio can be unavailable in embedded browsers. */
    }
  }
  function toggle() {
    muted.current = !muted.current;
    setSilent(muted.current);
    sessionStorage.setItem("jungle-muted", String(muted.current));
    if (!muted.current) play("gem");
  }
  return { silent, toggle, play };
}

export function useVerdict() {
  const [result, set] = useSaved<
    | {
        kind: Verdict;
        message: string;
        attempt: number;
      }
    | undefined
  >("verdict", undefined);
  const { play: sound } = useContext(AudioCue);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result) ref.current?.scrollIntoView({ block: "nearest" });
  }, [result]);
  function say(message: string, kind: Verdict = "wrong") {
    if (!message) {
      set(undefined);
      return;
    }
    sound(kind);
    set((prev) => ({ kind, message, attempt: (prev?.attempt ?? 0) + 1 }));
  }
  const feedback = result && (
    <div
      ref={ref}
      key={result.attempt}
      className={"quiz-result " + result.kind}
      role="status"
      aria-live="polite"
    >
      <b>{labels[result.kind]}</b>
      <span>{result.message}</span>
      {result.kind === "correct" && (
        <div className="j-confetti" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                animationDelay: (i % 5) * 0.06 + "s",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
  return { feedback, say };
}
