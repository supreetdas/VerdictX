import {
  ArrowRight,
  Play,
  LayoutDashboard,
  ShieldCheck,
  TriangleAlert,
  CircleX,
  CircleCheck,
  FileCode2,
  ChevronRight,
  ScanLine,
  GitFork,
  Dna,
  Menu,
} from "lucide-react";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Forge } from "./Hero";
import { Logo, Jury, Safety, count, colors } from "./common";
import { audit } from "./audit";
import { demos } from "./data";
export function Landing({ demo }) {
  const [menu, set] = useState(false),
    a = useMemo(() => audit(demos[0]), []);
  return (
    <div className="landing">
      <header>
        <div className="wrap flex items-center justify-between">
          <Logo />
          <nav className={menu ? "show" : ""}>
            {[
              ["Overview", "top"],
              ["How it works", "how"],
              ["AI Jury", "jury"],
              ["Responsible AI", "safety"],
            ].map(([label, id]) => (
              <button
                key={id}
                onClick={() => {
                  document
                    .getElementById(id)
                    ?.scrollIntoView({ behavior: "smooth" });
                  set(false);
                }}
              >
                {label}
              </button>
            ))}
          </nav>
          <a className="btn" href="#dashboard">
            <LayoutDashboard />
            Dashboard
            <ArrowRight />
          </a>
          <button className="hamb" onClick={() => set(!menu)} aria-label="Menu">
            <Menu />
          </button>
        </div>
      </header>
      <main className="wrap" id="top">
        <div className="hero">
          <div className="copy">
            <div className="kicker">
              <span /> HOLOCRON 2026 <b> / </b> PROBLEM SETTER TOOLS
            </div>
            <h1>
              Every contest tests
              <br />
              its programmers.
              <br />
              <em>We test the contest.</em>
            </h1>
            <p>
              Detect ambiguous statements, incorrect samples, algorithmic
              inconsistencies and weak test cases before your competitive
              programming problem goes live.
            </p>
            <div className="actions">
              <a className="btn primary" href="#new">
                <ScanLine />
                Start New Audit
                <ArrowRight />
              </a>
              <button onClick={demo}>
                <Play />
                Try Interactive Demo
              </button>
            </div>
            <small className="flex items-center gap-2">
              <ShieldCheck size={16} /> Organiser-only workflow <b>·</b> No code
              execution
            </small>
          </div>
          <Forge />
        </div>
        <motion.div
          className="preview"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="bar flex items-center">
            <i />
            <i />
            <i />
            <span className="divider" />
            <FileCode2 size={17} /> Audit preview <ChevronRight size={15} />
            <strong>{demos[0].title}</strong>
            <small className="ml-auto">● &nbsp; Local demo</small>
          </div>
          <div className="previewbody">
            <div className="score">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="43" />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="43"
                  strokeLinecap="round"
                  style={{ stroke: "#a180ff" }}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: a.score / 100 }}
                  transition={{ duration: 1.3 }}
                />
              </svg>
              <strong>
                {a.score}
                <small>/100</small>
              </strong>
            </div>
            <div>
              <h3>Publication readiness</h3>
              <span className="red">{a.status}</span>
            </div>
            {[
              [CircleX, "Critical"],
              [TriangleAlert, "Warning"],
              [CircleCheck, "Passed"],
            ].map(([Icon, label]: any, i) => (
              <div className="metric" key={i}>
                <Icon color={colors[[0, 1, 3][i]]} />
                <strong>{count(a, label)}</strong>
                <small>
                  {["Critical issues", "Warnings", "Passed checks"][i]}
                </small>
              </div>
            ))}
            <button onClick={demo}>
              View audit <ArrowRight />
            </button>
          </div>
        </motion.div>
        <section id="how">
          <h2>Break the problem before it breaks the contest.</h2>
          <div className="three">
            {[
              [
                FileCode2,
                "01  ·  Submit",
                "Bring the statement, samples, tests and editorial into one private workspace.",
              ],
              [
                GitFork,
                "02  ·  Challenge",
                "Simulate conflicting interpretations and inspect evidence across components.",
              ],
              [
                Dna,
                "03  ·  Refine",
                "Check difficulty, compare revisions and export a health passport.",
              ],
            ].map(([Icon, t, d]: any) => (
              <article key={t}>
                <Icon />
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="jury">
          <h2>Five specialist review perspectives</h2>
          <Jury />
        </section>
        <Safety />
        <footer>
          ProblemForge AI &nbsp; / &nbsp; Better problems. Fairer contests.
        </footer>
      </main>
    </div>
  );
}
