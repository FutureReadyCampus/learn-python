import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import DOMPurify from "dompurify";
import Anatomy from "./anatomy/Anatomy";
import catalog from "./catalog.json";
import "./review.css";

function prose(text: string) {
  const fragment = DOMPurify.sanitize(text, { RETURN_DOM_FRAGMENT: true });
  if (!fragment) return { __html: "" };
  for (const img of fragment.querySelectorAll("img")) {
    const code = document.createElement("pre");
    code.textContent = img.alt;
    img.replaceWith(code);
  }
  const container = document.createElement("div");
  container.append(fragment);
  return { __html: container.innerHTML };
}
function App() {
  const [key, select] = useState(location.hash.slice(1));
  const [old, toggle] = useState(false);
  const unit = catalog.find((x) => x.key === key) || catalog[0];
  useEffect(() => {
    function navigate() {
      toggle(false);
      select(location.hash.slice(1));
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    document
      .querySelector("a[aria-current]")
      ?.scrollIntoView({ block: "nearest" });
  }, [unit]);
  return (
    <>
      <aside>
        <strong>Python 개념 실험실</strong>
        {catalog.map((x) => (
          <div key={x.key}>
            {x.key.endsWith("-01") && (
              <h3>
                {Number(x.key.slice(0, 2))}장 {x.chapter}
              </h3>
            )}
            <a
              aria-current={x === unit ? "page" : undefined}
              href={"#" + x.key}
            >
              {x.key} {x.title}
            </a>
          </div>
        ))}
      </aside>
      <main>
        <header>
          {unit.lessons.every((s) => s.original) && (
            <button onClick={() => toggle(!old)}>
              {old ? "개선본 보기" : "기존 설명 보기"}
            </button>
          )}
        </header>
        <h1>{unit.title}</h1>
        {unit.lessons.map((s) => (
          <section key={s.path}>
            {!old && <Anatomy figures={s.figures} />}
            <div
              className="lesson-prose"
              dangerouslySetInnerHTML={prose(old ? s.original : s.text)}
            />
          </section>
        ))}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
