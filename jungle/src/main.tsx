import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Expedition from "./Expedition";
import pages from "./topics.json";
import "./preview.css";

const review = new URLSearchParams(location.search).has("review");
const chapters = [...new Set(pages.map(p => p.chapter))];
function App() {
  const [id, select] = useState(location.hash.slice(1));
  const page = pages.find(p => p.id === id);
  useEffect(() => {
    const changed = () => select(location.hash.slice(1));
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  useEffect(() => {
    const nav = document.querySelector("nav")!;
    const link = nav.querySelector<HTMLElement>("[aria-current]");
    if (link) link.scrollIntoView({block: "nearest"});
    if (!page) nav.focus();
  }, [page]);
  return <>
    <nav tabIndex={-1} aria-label="정글 탐험 주제">
      <header><a href="#">정글 탐험</a>
        <a href={(review ? "./" : "./?review") + location.hash}>
          {review ? "미로로 전환" : "문제만 보기"}
        </a>
      </header>
      {chapters.map(chapter => {
        const topics = pages.filter(p => p.chapter === chapter);
        return <section key={chapter}>
          <h2>{chapter}장 · {topics[0].chapterName}</h2>
          {topics.map(p => <a key={p.id} href={"#" + p.id}
            aria-current={page === p ? "page" : undefined}>{p.title}</a>)}
        </section>;
      })}
    </nav>
    {page ? <Expedition key={page.id} owner={review ? "practice" : "maze"}
      page={page} pages={pages} navigate={next => { location.hash = next; }}
      exit={() => { location.hash = ""; }} />
    : <main className="welcome">
        <article>
          <small>PYTHON　 /　 10장 · {pages.length}개 주제</small>
          <h1>정글 탐험</h1>
          <p>방향키로 숲길을 걸으며 보석을 모아 보세요.<br/>
            통나무 앞에서는 스페이스로 점프하고, 문에 도착하면 E를 눌러요.</p>
          <div><a href={"./#" + pages[0].id}>첫 숲길로 →</a>
            <a href={"./?review#" + pages[0].id}>미로 없이 문제 보기</a></div>
          <p>왼쪽 목록에서 주제를 바로 고를 수도 있어요.<br/>
            연습 기록은 이 브라우저에만 남습니다.</p>
        </article>
      </main>}
  </>;
}
createRoot(document.getElementById("root")!).render(<App />);
