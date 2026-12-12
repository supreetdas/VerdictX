import {
  GraduationCap,
  ScanEye,
  BrainCircuit,
  FlaskConical,
  Gavel,
} from "lucide-react";
import { levels, roles } from "./audit";
export const icons = [
  GraduationCap,
  ScanEye,
  BrainCircuit,
  FlaskConical,
  Gavel,
];
export const tasks = [
  "Flags unclear wording and undefined symbols.",
  "Challenges assumptions with competing readings.",
  "Checks resource limits and algorithm claims.",
  "Checks examples and finds gaps in test coverage.",
  "Reviews the editorial and publication risks.",
];
export const colors = ["#ff7588", "#ffbd61", "#71d8ff", "#55e1b1", "#a5afc6"];
export const count = (a: any, s: string) =>
  a.findings.filter((f) => f.severity === s).length;
export function Logo() {
  return (
    <a href="#home" className="logo">
      <img src="/forge.svg" width="34" />
      ProblemForge <span>AI</span>
    </a>
  );
}
export function Badge({ s }) {
  const color =
    colors[levels.indexOf(s)] ||
    (s.startsWith("Ready")
      ? colors[3]
      : s.includes("blocked")
        ? colors[0]
        : colors[1]);
  return (
    <span className="badge" style={{ color, background: color + "15" }}>
      {s}
    </span>
  );
}
export function Jury({ a = null, pick = null }: any) {
  return (
    <div className="jury">
      {roles.map((role, i) => {
        const Icon = icons[i],
          f = a?.findings.filter((x) => x.reviewer === role);
        return (
          <article key={role}>
            <Icon
              size={28}
              color={["#9e8cff", "#ff799c", "#55d7fc", "#4fe6ba", "#ffc06a"][i]}
            />
            <h3>{role}</h3>
            <p>{tasks[i]}</p>
            {a && (
              <>
                <small>Review complete · {f.length} checks</small>
                <p>
                  {f.filter((x) => x.severity === "Critical").length} critical ·{" "}
                  {f.filter((x) => x.severity === "Warning").length} warnings
                </p>
                <p>{a.ai?.reviewers.find((x) => x.role === role)?.summary}</p>
                <button onClick={() => pick(role)}>View findings</button>
              </>
            )}
          </article>
        );
      })}
    </div>
  );
}
export function Stats({ items }) {
  return (
    <div className="stats">
      {items.map(([name, value, color]) => (
        <article key={name}>
          <small>{name}</small>
          <strong style={{ color }}>{value}</strong>
        </article>
      ))}
    </div>
  );
}
export function Safety() {
  return (
    <section id="safety">
      <h2>Responsible AI & fair competition</h2>
      <p>
        ProblemForge is for authorised pre-publication review. There is no
        public feed, live contest assistant or uploaded code execution.
        Organisers make the final decision.
      </p>
      <p>
        This prototype stores submissions in this browser without authentication
        or encryption. Anyone with access to the profile can read them. The
        consent checkbox records intent only. Use a private device and clear
        history and drafts after review.
      </p>
      <p>
        Local checks use rules. Optional Gemini feedback comes from five
        perspectives in one request. Never send confidential materials to an
        external provider without permission. Confirm all suggestions and proof
        claims independently.
      </p>
    </section>
  );
}
