import { direction, gate, start, type Direction } from "./trail";
import { Notebook, useSaved } from "./checkpoint";
import { AudioCue } from "./Feedback";
import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { mountWorld } from "./world";
import "./adventure.css";

const names = ["덩굴 문", "이끼 문", "신전 문"];
export function Adventure({
  single = false,
  index,
  finished,
  round,
  topic,
  mission,
  story,
  image,
  children,
  exit,
  reduced,
}: {
  single?: boolean;
  index: number;
  finished: boolean;
  round: string;
  topic: string;
  mission: string;
  image: string;
  story: readonly string[];
  children: ReactNode;
  exit: () => void;
  reduced: boolean;
}) {
  const book = useContext(Notebook)!;
  const { groups, totalAt } = book.route;
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const maze = book.route.mazes[index];
  const { nodes } = maze;
  const dot = useRef<SVGCircleElement>(null);
  const [{ cell, next, taken }, move] = useState<{
    cell: number;
    next: number | null;
    taken: number[];
  }>({ cell: start, next: null, taken: [] });
  const rings = single
    ? maze.logs.length + 1
    : book.route.mazes.reduce((sum, m) => sum + m.logs.length + 1, 0);

  const [jump, setJump] = useState(false);
  const engine = useRef<ReturnType<typeof mountWorld> | null>(null);
  const [ready, setReady] = useState(false),
    [failed, fail] = useState(false),
    [near, arrive] = useState(false),
    [gems, setGems] = useState(0),
    [open, show] = useSaved("open", false);
  const { silent, toggle, play } = useContext(AudioCue);
  const initialScore = book.read("world", { score: 0 }).score;
  const [score, setScore] = useState(initialScore);
  const previousScore = useRef(initialScore);
  const [reward, setReward] = useState(false);
  useEffect(() => {
    const increased = score > previousScore.current;
    previousScore.current = score;
    if (!increased) {
      setReward(false);
      return;
    }
    setReward(true);
    const id = window.setTimeout(() => setReward(false), 1100);
    return () => window.clearTimeout(id);
  }, [score]);
  const review = new URLSearchParams(location.search).has("review");
  const active = review || open || finished;
  const [reading, read] = useSaved("reading", true);
  const [meters, setMeters] = useState(0);
  useEffect(() => {
    const d = dialog.current!;
    d.show();
    if (review) return () => d.close();
    let disposed = false;
    import("./world")
      .then(({ mountWorld }) => {
        if (disposed) return;
        engine.current = mountWorld(
          canvas.current!,
          (close, count, cell, next, taken) => {
            move({ cell, next, taken });
            arrive(close);
            setGems(count);
          },
          (x, z) => {
            dot.current?.setAttribute("cx", String(x));
            dot.current?.setAttribute("cy", String(z));
          },
          setJump,
          setMeters,
          () => show(true),
          reduced,
          play,
          setScore,
          book,
        );
        setReady(true);
      })
      .catch(() => {
        if (!disposed) fail(true);
      });
    return () => {
      disposed = true;
      engine.current?.dispose();
      engine.current = null;
      d.close();
    };
  }, []);
  useEffect(() => {
    if (ready) engine.current?.motion(reduced);
  }, [ready, reduced]);
  const previousStage = useRef(index);
  useEffect(() => {
    if (index === previousStage.current) return;
    previousStage.current = index;
    show(false);
    read(true);
  }, [index, round]);
  useEffect(() => {
    if (!ready && !review) return;
    engine.current?.update(index, active);
    if (active) {
      dialog.current?.querySelector(".j-task")?.scrollTo(0, 0);
      dialog.current
        ?.querySelector<HTMLButtonElement>(
          ".storybook button, .lab input, .lab select:not(:disabled), .choices button",
        )
        ?.focus();
    } else canvas.current?.focus();
  }, [ready, active, index, reading]);
  const exits =
    next === null
      ? nodes[cell].links
          .filter((n) => n !== gate || gems === totalAt(index))
          .map((n) => direction(nodes[cell], nodes[n]))
      : [direction(nodes[next], nodes[cell])];
  const arrows: [Direction, string][] = [
    ["left", "← 왼쪽"],
    ["up", "↑ 앞"],
    ["down", "↓ 뒤"],
    ["right", "→ 오른쪽"],
  ];
  return (
    <dialog
      ref={dialog}
      className={reduced ? "jungle-world quiet" : "jungle-world"}
      aria-label="정글 탐험"
      onCancel={exit}
    >
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="방향키로 이동, 스페이스로 점프, E로 미션 시작"
      />
      {!review && <div className="j-hud">
        <span>
          {round}　·　◆ {single ? Math.max(0, gems - totalAt(index - 1)) : gems}
          /{single ? groups[index] : 12}{" "}
          <b className="ring-score">
            ◎ {score}/{rings}
          </b>
        </span>
        <span className="j-direction">
          <b>{topic}</b>
          <small>
            {near
              ? names[index]
              : (single
                  ? "문까지 직선 "
                  : "숨은 문 " + (index + 1) + " / 3　·　") +
                meters +
                " m"}
          </small>
        </span>
        <button
          type="button"
          className="j-sound"
          onClick={toggle}
          aria-pressed={!silent}
        >
          소리 {silent ? "끔" : "켬"}
        </button>
        <button type="button" onClick={exit}>
          목록으로 ×
        </button>
      </div>}
      {ready && !active && (
        <svg
          className="j-map"
          aria-label="미로 지도. 흰 점은 내 위치, 하늘색 보석, 주황색 통나무, 위쪽은 문"
          viewBox={[-16, nodes[gate].z - 4, 32, 70].join(" ")}
        >
          {maze.edges.map(({ a, b }) => (
            <line
              key={a + "-" + b}
              stroke="#9dbfac"
              strokeWidth="1.3"
              strokeLinecap="round"
              x1={nodes[a].x}
              y1={nodes[a].z}
              x2={nodes[b].x}
              y2={nodes[b].z}
            />
          ))}
          {maze.logs.map(({ x, z, axis }, i) => (
            <rect
              key={i}
              x={x - 2}
              y={z - 0.78}
              width="4"
              height="1.56"
              rx=".45"
              fill="#ff903d"
              transform={
                axis === "x" ? "rotate(90 " + x + " " + z + ")" : undefined
              }
            />
          ))}
          <circle
            cx={maze.flower.x}
            cy={maze.flower.z}
            r="1.2"
            fill="#ff70ad"
          />
          {book.route.trail.map(
            ({ stage, x, z }, i) =>
              stage === index &&
              !taken.includes(i) && (
                <rect
                  key={i}
                  x={x - 1.46}
                  y={z - 1.46}
                  width="2.92"
                  height="2.92"
                  fill="#37ffff"
                  stroke="#034448"
                  strokeWidth=".36"
                  transform={"rotate(45 " + x + " " + z + ")"}
                />
              ),
          )}
          <rect
            x="-2"
            y={nodes[gate].z - 1.45}
            width="4"
            height="3"
            rx=".45"
            fill={gems === totalAt(index) ? "#ffdc54" : "#527369"}
            stroke="#ffdc54"
            strokeWidth=".65"
          />
          <circle
            ref={dot}
            r="1.85"
            fill="white"
            stroke="#15342f"
            strokeWidth=".62"
          />
        </svg>
      )}
      {reward && !active && (
        <div key={score} className="ring-toast" role="status">
          ◎ 황금 고리 +1
        </div>
      )}
      {!ready && !review ? (
        <div className="j-action">
          {failed
            ? "3D 화면을 열 수 없어요. WebGL을 지원하는 브라우저에서 다시 열어 주세요."
            : "정글을 준비하고 있어요…"}
        </div>
      ) : active ? (
        <div className="j-task">
          <div className="jungle-panel">
            <strong>
              {finished
                ? "✦ 보석 12개 · 세 관문 통과!"
                : single
                  ? mission
                  : names[index] + " · " + mission}
            </strong>
            {reading && !finished ? (
              <div className="storybook">
                <div
                  className="story-art"
                  style={{ backgroundImage: "url(" + image + ")" }}
                  aria-hidden="true"
                />
                {story.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <div className="choices">
                  <button type="button" onClick={() => read(false)}>
                    함께 도와주기 →
                  </button>
                </div>
              </div>
            ) : (
              children
            )}
            {!finished && !review && (
              <button type="button" onClick={() => show(false)}>
                문 앞으로 돌아가기
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="j-action">
          {near ? (
            <button type="button" onClick={() => show(true)}>
              E　{reading ? "이야기 듣기" : "이어서 풀기"}
            </button>
          ) : (
            <b>
              {jump
                ? "앗, 나무가 쓰러졌어요! 점프해서 넘어가요."
                : gems === totalAt(index)
                  ? "보석을 다 모았어요. 숲길 끝에 있는 문으로 가세요."
                  : cell === start
                    ? "지도에서 ◆ 보석을 찾아요. 방향을 한 번 누르면 한 칸 가요."
                    : next === null && exits.length === 1
                      ? "막다른 길이에요. 왔던 길로 돌아가요."
                      : "흰 점이 내 위치예요. 주황색 통나무 앞에서는 점프!"}
            </b>
          )}
          {!near && (
            <div className="j-controls">
              {arrows.map(([dir, label]) => (
                <button
                  type="button"
                  key={dir}
                  disabled={!exits.includes(dir)}
                  onClick={() => engine.current?.step(dir)}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  canvas.current?.focus();
                  engine.current?.jump();
                }}
              >
                ↥ 점프
              </button>
            </div>
          )}
          <small>WASD / 방향키 이동　·　Space 점프　·　Shift 달리기</small>
        </div>
      )}
    </dialog>
  );
}
