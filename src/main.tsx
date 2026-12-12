import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import {
  LayoutDashboard,
  History,
  FilePlus2,
  Users,
  ClipboardCheck,
  Dna,
  BookOpen,
  ShieldCheck,
  Menu,
  ArrowRight,
  Download,
} from "lucide-react";
import { Landing } from "./Landing";
const Workspace = React.lazy(() =>
  import("./Workspace").then((m) => ({ default: m.Workspace })),
);
const Results = React.lazy(() =>
  import("./Results").then((m) => ({ default: m.Results })),
);
import { Logo, Stats, Safety, Badge } from "./common";
import { blank, demos } from "./data";
import { responseSchema } from "./response";
import { audit, groups } from "./audit";
import "./style.css";
const nav = {
  dashboard: ["Dashboard", LayoutDashboard],
  new: ["New Problem Audit", FilePlus2],
  jury: ["AI Jury Room", Users],
  results: ["Audit Results", ClipboardCheck],
  dna: ["Difficulty DNA", Dna],
  passport: ["Problem Health Passport", BookOpen],
  history: ["Audit History", History],
  about: ["About & Responsible AI", ShieldCheck],
};
function load(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(k, x) {
  try {
    localStorage.setItem(k, JSON.stringify(x));
    return true;
  } catch {
    alert("Storage unavailable or full. Export your work before leaving.");
    return false;
  }
}
function download(a) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(a, null, 2)], { type: "application/json" }),
  );
  link.download = "ProblemForge-" + a.id + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
function Library({ list, open, edit, remove, dash, draft, resume }) {
  const [q, search] = useState(""),
    [status, filter] = useState("");
  const visible = list.filter(
    (a) =>
      a.p.title.toLowerCase().includes(q.toLowerCase()) &&
      (!status || a.status === status),
  );
  return (
    <>
      {dash && (
        <>
          <Stats
            items={[
              ["Total audits", list.length],
              ...[
                "Needs revision",
                "Publication blocked",
                "Ready for human approval",
                "Insufficient information",
              ].map((s) => [s, list.filter((a) => a.status === s).length]),
            ]}
          />
          <div className="actions">
            <a className="btn primary" href="#new">
              New Problem Audit <ArrowRight />
            </a>
            {draft && <button onClick={resume}>Continue saved draft</button>}
          </div>
          {list.length > 0 && (
            <div className="two">
              <article>
                <h3>Readiness trend · last 12</h3>
                <div className="trend">
                  {list
                    .slice(0, 12)
                    .reverse()
                    .map((a) => (
                      <div
                        title={a.p.title}
                        key={a.id}
                        style={{ height: 24 + a.score }}
                      >
                        {a.score}
                      </div>
                    ))}
                </div>
              </article>
              <article>
                <h3>Issues by category</h3>
                {groups.map((g) => (
                  <div className="line" key={g}>
                    {g}
                    <b>
                      {
                        list
                          .flatMap((a) => a.findings)
                          .filter(
                            (f) =>
                              f.category === g &&
                              ["Warning", "Critical"].includes(f.severity),
                          ).length
                      }
                    </b>
                  </div>
                ))}
              </article>
            </div>
          )}
        </>
      )}
      <article>
        <h2>{dash ? "Recent audits" : "Saved on this device"}</h2>
        {!dash && (
          <div className="two">
            <input
              placeholder="Search audit history"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <select value={status} onChange={(e) => filter(e.target.value)}>
              <option value="">All statuses</option>
              {Array.from(new Set<string>(list.map((x) => x.status))).map(
                (s) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </select>
          </div>
        )}
        {!visible.length && (
          <p>
            {list.length
              ? "No matching audits."
              : "No saved audits yet. Run an authorised review to start your history."}
          </p>
        )}
        {visible.slice(0, dash ? 5 : undefined).map((a) => (
          <div className="case line" key={a.id}>
            <div>
              <h3>{a.p.title}</h3>
              <small>
                {new Date(a.date).toLocaleString()} · {a.score}/100
              </small>
            </div>
            <Badge s={a.status} />
            <div className="actions">
              <button onClick={() => open(a)}>Open</button>
              <button onClick={() => edit(a)}>Duplicate</button>
              <button onClick={() => remove(a)}>Delete</button>
            </div>
          </div>
        ))}
      </article>
    </>
  );
}
function App() {
  const [page, pageSet] = useState(location.hash.slice(1) || "home"),
    [list, update] = useState(() => load("audits", [])),
    [a, select] = useState<any>(() => list[0]),
    [p, set] = useState<any>(blank),
    [parent, compare] = useState(null),
    [configured, config] = useState(false),
    [busy, work] = useState(false),
    [menu, toggle] = useState(false),
    [notice, tell] = useState("");
  const go = (k) => {
    location.hash = k;
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const change = () => {
      pageSet(location.hash.slice(1) || "home");
      window.scrollTo(0, 0);
      toggle(false);
    };
    window.addEventListener("hashchange", change);
    fetch("/api/status")
      .then((r) => r.json())
      .then((x) => config(x.configured))
      .catch(() => config(false));
    return () => window.removeEventListener("hashchange", change);
  }, []);
  function reset(v) {
    set(v);
    compare(null);
  }
  function edit(x, fix: { sentence: string; fix: string } | null = null) {
    set(
      fix
        ? {
            ...x.p,
            statement: x.p.statement.replace(fix.sentence, () => fix.fix),
          }
        : x.p,
    );
    compare(x);
    go("new");
  }
  function open(x) {
    select(x);
    tell("");
    go("results");
  }
  function demo() {
    open(audit(demos[0]));
    tell("Interactive demo · Edit and submit to save an authorised audit.");
  }
  async function run(external) {
    work(true);
    try {
      let result = audit(p, null, parent),
        message = "Local rule-based analysis";
      if (external)
        try {
          const r = await fetch("/api/review", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              authorized: true,
              external: true,
              problem: p,
            }),
            signal: AbortSignal.timeout(40000),
          });
          if (!r.ok) throw Error();
          result = audit(p, responseSchema.parse(await r.json()), parent);
          message = "Gemini suggestions + local checks";
        } catch {
          message =
            "AI review unavailable or invalid. Showing local rule-based analysis only.";
        }
      const next = [result, ...list];
      if (save("audits", next)) update(next);
      else message += " · Unsaved";
      open(result);
      tell(message);
    } catch (e) {
      alert(e.message);
    } finally {
      work(false);
    }
  }
  if (!Object.hasOwn(nav, page)) return <Landing demo={demo} />;
  const library = ["dashboard", "history"].includes(page),
    review = !library && !["new", "about"].includes(page);
  return (
    <div className="shell">
      <aside className={menu ? "show" : ""}>
        <Logo />
        <small>ORGANISER WORKSPACE</small>
        {Object.entries(nav).map(([k, [title, Icon]]: any) => (
          <a
            key={k}
            className={page === k ? "active" : ""}
            href={"#" + k}
            onClick={() => toggle(false)}
          >
            <Icon />
            {title}
          </a>
        ))}
        <p>HOLOCRON 2026</p>
      </aside>
      <main>
        <div className="line top">
          <button
            className="hamb"
            aria-label="Menu"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
          <small>ProblemForge AI &nbsp; / &nbsp; Organiser</small>
          <small>
            {review && a?.ai
              ? "Gemini + local checks"
              : configured
                ? "Gemini available"
                : "Local rule-based mode"}
          </small>
        </div>
        <h1>{nav[page][0]}</h1>
        {library ? (
          <Library
            list={list}
            open={open}
            dash={page === "dashboard"}
            draft={load("draft", null)}
            resume={() => {
              let d = load("draft", null);
              set(d.p);
              compare(list.find((x) => x.id === d.parent));
              go("new");
            }}
            edit={(x) => {
              reset(x.p);
              go("new");
            }}
            remove={(x) => {
              if (confirm("Delete this saved audit?")) {
                const next = list.filter((y) => y.id !== x.id);
                if (save("audits", next)) {
                  update(next);
                  if (x.id === a?.id) select(next[0]);
                }
              }
            }}
          />
        ) : page === "about" ? (
          <>
            <h2>Better problems. Fairer contests.</h2>
            <p>
              Every competitive programming contest tests its programmers. But
              who tests the contest itself?
            </p>
            <Safety />
          </>
        ) : page === "new" ? (
          <Workspace
            key={parent?.id || "form"}
            {...{ p, set, reset, run, busy, configured }}
            save={() => {
              if (save("draft", { p, parent: parent?.id }))
                alert("Draft saved on this device.");
            }}
          />
        ) : !a ? (
          <article>
            <h2>Run an audit to unlock this view</h2>
            <div className="actions">
              <a href="#new" className="btn primary">
                Start New Audit
              </a>
              <button
                onClick={() => {
                  select(audit(demos[0]));
                  tell("Interactive demo · Unsaved");
                }}
              >
                Try Interactive Demo
              </button>
            </div>
          </article>
        ) : (
          <>
            <h2>{a.p.title}</h2>
            <small>
              {new Date(a.date).toLocaleString()} · {a.id}
            </small>
            <p>
              {notice ||
                (a.ai
                  ? "Gemini suggestions + local checks"
                  : "Local rule-based analysis")}
            </p>
            <div className="actions noPrint">
              <button className="primary" onClick={() => edit(a)}>
                Re-audit problem
              </button>
              {page === "passport" ? (
                <>
                  <button
                    onClick={() => {
                      document
                        .querySelectorAll("details")
                        .forEach((d) => (d.open = true));
                      window.print();
                    }}
                  >
                    <Download />
                    Download PDF
                  </button>
                  <button onClick={() => download(a)}>Export JSON</button>
                  <button
                    onClick={async () => {
                      const t = [
                        a.p.title,
                        a.status,
                        a.score + "/100",
                        a.difficulty.range,
                        a.id,
                      ].join(" · ");
                      try {
                        await navigator.clipboard.writeText(t);
                        tell("Summary copied");
                      } catch {
                        prompt("Copy summary", t);
                      }
                    }}
                  >
                    Copy audit summary
                  </button>
                </>
              ) : (
                <a href="#passport" className="btn">
                  Health passport <ArrowRight />
                </a>
              )}
            </div>
            <Results
              a={a}
              page={page}
              key={a.id + page}
              edit={(x) => edit(a, x)}
            />
          </>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.Suspense fallback={<p>Opening workspace…</p>}>
    <App />
  </React.Suspense>,
);
