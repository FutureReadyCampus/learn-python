import { Challenge, type Task } from "./Workshop";
import { Notebook, notebook } from "./checkpoint";
import { useState, useContext } from "react";
import missions from "../missions.json";
import type topics from "./topics.json";
type Page = (typeof topics)[number];
import { Adventure } from "./Adventure";
import { Trip } from "./Trip";
import { AudioCue, useSounds } from "./Feedback";
import Boundary from "./Boundary";
import Accumulation from "./Accumulation";
import temple from "./boundary.webp";
import camp from "./accumulation.webp";
import "./expedition.css";

function Forest({
  page,
  title,
  route,
}: {
  page: Page;
  title: string;
  route: number;
}) {
  const { exit, reduced } = useContext(Trip);
  const task = missions[page.id as keyof typeof missions] as Task;
  const ch = page.chapter;
  return (
    <Adventure
      single
      reduced={reduced}
      index={route}
      finished={false}
      round={"숲길 " + ch}
      topic={title}
      mission={title}
      story={[task.story]}
      image={ch % 2 ? temple : camp}
      exit={exit}
    >
      <Challenge task={task} />
    </Adventure>
  );
}
export default function Expedition({
  owner,
  page,
  pages,
  navigate,
  exit,
}: {
  page: Page;
  owner: string;
  pages: Page[];
  navigate: (id: string) => void;
  exit: () => void;
}) {
  const [failed, fail] = useState(false);
  const create = () => notebook(owner, page.id, () => fail(true));
  const [book, setBook] = useState(create);
  const [restart, ask] = useState(false);
  const [revision, bump] = useState(0);
  const sounds = useSounds();
  const i = pages.findIndex((p) => p.id === page.id);
  const next = pages[i + 1];
  const title = page.title;
  const [reduced, setReduced] = useState(
    () =>
      sessionStorage.getItem("jungle-reduced") === "true" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const advance = () => (next ? navigate(next.id) : exit());
  const nextLabel = next
    ? "다음 탐험 · " + next.title + " →"
    : "전체 목록으로 →";
  return (
    <main id="lesson" className="expedition-page" tabIndex={-1}>
      <header>
        <strong>
          정글 탐험{" "}
          <small>
            주제 {i + 1} / {pages.length}
          </small>
        </strong>
        <div className="resume-tools">
          <span role="status">
            {failed
              ? "이 브라우저에 저장할 수 없어요"
              : restart
                ? "이 주제 기록을 지울까요?"
                : book.resumed
                  ? "이어하기 · 이 기기에 저장"
                  : "이 기기에 자동 저장"}
          </span>
          {restart && (
            <button
              onClick={() => {
                book.reset();
                setBook(create());
                ask(false);
                bump((n) => n + 1);
              }}
            >
              기록 지우고 시작
            </button>
          )}
          <button onClick={() => ask(!restart)}>
            {restart ? "취소" : "처음부터"}
          </button>
          <button
            aria-pressed={!reduced}
            onClick={() => {
              sessionStorage.setItem("jungle-reduced", String(!reduced));
              setReduced(!reduced);
            }}
          >
            효과 {reduced ? "끔" : "켬"}
          </button>
        </div>
      </header>
      <Notebook.Provider value={book} key={revision}>
        <div className="jungle">
          <AudioCue.Provider value={sounds}>
            <Trip.Provider
              value={{ exit, reduced, advance, nextLabel, hasNext: !!next }}
            >
              {page.id === "ConditionComparisons" ? (
                <Boundary />
              ) : page.id === "LoopAccumulation" ? (
                <Accumulation />
              ) : (
                <Forest page={page} title={title} route={i % 3} />
              )}
            </Trip.Provider>
          </AudioCue.Provider>
        </div>
      </Notebook.Provider>
    </main>
  );
}
