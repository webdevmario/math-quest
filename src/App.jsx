import { useEffect, useState } from "react";
import Home from "./screens/Home.jsx";
import Lesson from "./screens/Lesson.jsx";
import Practice from "./screens/Practice.jsx";
import Progress from "./screens/Progress.jsx";
import { useSaveFailed } from "./store.js";
import { BY_ID } from "./techniques.js";

// Hash routes so the phone's back gesture works and pages can be bookmarked:
//   #/  ·  #/learn/<id>  ·  #/practice/<id>  ·  #/drill/mixed  ·  #/drill/weak  ·  #/progress
function useRoute() {
  const get = () => location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => {
      setRoute(get());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

export default function App() {
  const [page, arg] = useRoute();
  const saveFailed = useSaveFailed();
  let screen;
  if (page === "learn" && BY_ID[arg]) screen = <Lesson id={arg} />;
  else if (page === "practice" && BY_ID[arg])
    screen = <Practice key={`t-${arg}`} mode="technique" techId={arg} />;
  else if (page === "drill" && (arg === "mixed" || arg === "weak"))
    screen = <Practice key={arg} mode={arg} />;
  else if (page === "progress") screen = <Progress />;
  else screen = <Home />;

  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="brand">
          <span className="brand-mark" aria-hidden>
            ∑
          </span>
          Math Quest
        </a>
        <nav>
          <a href="#/" className={!page ? "active" : ""}>
            Techniques
          </a>
          <a href="#/progress" className={page === "progress" ? "active" : ""}>
            Progress
          </a>
        </nav>
      </header>
      {saveFailed && (
        <p className="card attention" role="alert">
          This browser couldn't save your progress. Export a copy from Progress before you close this page.
        </p>
      )}
      <main>{screen}</main>
    </div>
  );
}
