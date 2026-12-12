import { useState } from "react";
import { groups, roles, levels, issues } from "./audit";
import { Stats, Badge, colors, count, Jury } from "./common";
import { Calculator, Simulator, DNA } from "./Labs";
import { fmt } from "./math";
export function Detail({ f }) {
  return (
    <details>
      <summary>
        <Badge s={f.severity} /> {f.title} <small> · {f.reviewer}</small>
      </summary>
      <p>{f.description}</p>
      <pre>{f.evidence}</pre>
      <p>{f.impact}</p>
      <h3>{f.correction}</h3>
      <small>
        {f.id} · {f.component} · {f.category} · {f.method} · {f.confidence}
      </small>
    </details>
  );
}
function Findings({ a, jury }) {
  const [filters, set] = useState(["", "", ""]);
  const visible = a.findings.filter((f) =>
    [f.severity, f.category, f.reviewer].every(
      (v, i) => !filters[i] || v === filters[i],
    ),
  );
  return (
    <>
      {jury && <Jury a={a} pick={(r) => set(["", "", r])} />}
      <article id="findings">
        <h2>Review findings</h2>
        <div className="actions">
          {[levels, groups, roles].map((list, i) => (
            <select
              key={i}
              aria-label={["Severity", "Category", "Reviewer"][i]}
              value={filters[i]}
              onChange={(e) =>
                set(filters.map((v, j) => (i === j ? e.target.value : v)))
              }
            >
              <option value="">
                All {["severities", "categories", "reviewers"][i]}
              </option>
              {list.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
        </div>
        {levels.map((l) =>
          visible
            .filter((f) => f.severity === l)
            .map((f) => <Detail key={f.id} f={f} />),
        )}
        {!visible.length && <p>No matching checks.</p>}
      </article>
    </>
  );
}
function Graph({ a }) {
  const links = a.findings.filter((f) => f.component.includes(" ↔ ")),
    nodes = Array.from(
      new Set<string>(links.flatMap((f) => f.component.split(" ↔ "))),
    );
  const [focus, set] = useState("");
  const pos = (k) => {
    let t = (2 * Math.PI * nodes.indexOf(k)) / nodes.length;
    return [300 + 215 * Math.cos(t), 165 + 139 * Math.sin(t)];
  };
  return (
    <article>
      <h2>Cross-consistency</h2>
      <p>
        Select a component or link to inspect checks. Red signals a conflict,
        amber a concern and grey incomplete evidence.
      </p>
      <svg viewBox="0 0 600 330" className="graph">
        {links.map((f) => {
          const [u, v] = f.component.split(" ↔ "),
            [x, y] = pos(u),
            [w, z] = pos(v);
          return (
            <line
              key={f.id}
              x1={x}
              x2={w}
              y1={y}
              y2={z}
              stroke={colors[levels.indexOf(f.severity)]}
              strokeWidth="4"
              opacity=".8"
              onClick={() => set(f.component)}
            />
          );
        })}
        {nodes.map((k) => (
          <g
            transform={"translate(" + pos(k).join(" ") + ")"}
            key={k}
            onClick={() => set(k)}
          >
            <rect
              x="-60"
              y="-17"
              rx="9"
              width="120"
              height="34"
              fill={focus === k ? "#5639ad" : "#1a2038"}
              stroke="#685b9b"
            />
            <text fill="white" textAnchor="middle" y="5">
              {k}
            </text>
          </g>
        ))}
      </svg>
      {links
        .filter((f) =>
          focus
            ? f.component.includes(focus)
            : ["Critical", "Warning"].includes(f.severity),
        )
        .map((f) => (
          <Detail f={f} key={f.id} />
        ))}
    </article>
  );
}
function Matrix({ a }) {
  const cv = a.cv;
  return (
    <article>
      <h2>
        Test coverage ·{" "}
        {cv.percent === null ? "Not verified" : cv.percent + "%"}
      </h2>
      <p>
        Rows count recognised input categories covered by supplied tests. This
        does not prove correctness. Recommendations use parsed numeric bounds
        only. Verify additional restrictions.
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              {cv.tests.map((_, i) => (
                <th key={i}>T{i + 1}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cv.cats.map((c) => (
              <tr key={c.name}>
                <td>{c.name}</td>
                {c.hits.map((v, i) => (
                  <td key={i}>{v ? "✓" : "–"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {cv.cats
        .filter((c) => !c.covered)
        .map((c) => (
          <details key={c.name}>
            <summary>
              <Badge s="Warning" /> Add {c.name.toLowerCase()}
            </summary>
            <p>{c.risk}</p>
            <pre>{c.input}</pre>
            <p>
              Expected ·{" "}
              {c.expected ? "Calculated " + c.expected : "Not verified"}
            </p>
          </details>
        ))}
    </article>
  );
}
function Comparison({ a }) {
  const old = a.comparison,
    now = issues(a.findings);
  if (!old) return null;
  return (
    <article>
      <h2>Revision comparison</h2>
      <div className="two">
        {[
          [old.score, old.range, old.coverage],
          [a.score, a.difficulty.range, a.cv.percent],
        ].map(([s, d, c], i) => (
          <article key={i}>
            <h3>
              {i ? "Current" : "Previous"} · {s}/100
            </h3>
            Difficulty {d} · Coverage {c === null ? "unknown" : c + "%"}
          </article>
        ))}
      </div>
      {Object.entries({
        Resolved: old.issues.filter((x) => !now.includes(x)),
        Remaining: now.filter((x) => old.issues.includes(x)),
        New: now.filter((x) => !old.issues.includes(x)),
      }).map(([k, v]) => (
        <p key={k}>
          <b>{k}</b> &nbsp; {v.join(" / ") || "None"}
        </p>
      ))}
    </article>
  );
}
export function Results({ a, page, edit }) {
  if (page === "dna") return <DNA a={a} />;
  if (page === "jury")
    return (
      <>
        <p>
          {a.ai
            ? "Five AI perspectives in one request, alongside local checks."
            : "Five local rule-based review perspectives. No live AI."}
        </p>
        <Findings a={a} jury />
      </>
    );
  const passport = page === "passport";
  return (
    <>
      <article>
        <div className="line">
          <h2>Publication gate</h2>
          <Badge s={a.status} />
        </div>
        <Stats
          items={[
            ["Readiness", a.score + "/100", "#b39aff"],
            ["Difficulty", a.difficulty.range],
            ...levels
              .filter((l) => l !== "Informational")
              .map((l) => [l, count(a, l), colors[levels.indexOf(l)]]),
            [
              "Coverage",
              a.cv.percent === null ? "Unknown" : a.cv.percent + "%",
            ],
          ]}
        />
        <details>
          <summary>How the score works</summary>
          <p>
            Each category has equal weight. Passed = 100, warning = 40, critical
            or unverified = 0. Category averages are rounded before averaging.
            AI suggestions do not add points. Critical findings block
            publication, unverified checks prevent approval, and warnings or
            scores below 90 require revision.
          </p>
          {groups.map((g, i) => (
            <div className="line" key={g}>
              {g}
              <b>{a.scores[i]}</b>
            </div>
          ))}
        </details>
      </article>
      <Comparison a={a} />
      {!passport &&
        a.amb.map((x) => <Simulator key={x.kind} x={x} apply={edit} />)}
      {a.ai?.ambiguityCases.map((x, j) => (
        <article key={j} className="sim">
          <h2>Proposed AI counterexample · verification required</h2>
          <blockquote>{x.sentence}</blockquote>
          <pre>{x.input}</pre>
          <div className="two">
            {[
              [x.readingA, x.outputA],
              [x.readingB, x.outputB],
            ].map(([r, v], k) => (
              <article key={k}>
                <h3>{r}</h3>
                <pre>{v}</pre>
              </article>
            ))}
          </div>
          <p>{x.fix}</p>
          {!passport && a.p.statement.includes(x.sentence) && (
            <button onClick={() => edit(x)}>Apply suggestion & edit</button>
          )}
        </article>
      ))}
      <article>
        <h2>Contest risk</h2>
        {[
          ...new Set<string>(
            a.findings
              .filter((f) => ["Critical", "Warning"].includes(f.severity))
              .map((f) => f.impact),
          ),
        ].map((x) => (
          <p key={x}>• {x}</p>
        ))}
        {!count(a, "Critical") && !count(a, "Warning") && (
          <p>
            No flagged risks. Verify outstanding evidence before publication.
          </p>
        )}
      </article>
      {passport ? (
        <article>
          <h2>Reviewer findings & outstanding checks</h2>
          {a.findings.map((f) => (
            <Detail f={f} key={f.id} />
          ))}
          <h2>Constraint analysis</h2>
          <p>
            {a.p.algorithm} · {a.p.complexity} · {a.p.time} s · {a.p.memory} MB
          </p>
          <pre>{a.p.constraints}</pre>
          <p>
            {a.model
              ? fmt(a.model.ops) +
                " operations · " +
                fmt(a.model.seconds) +
                " s at 100M ops/s · max n " +
                fmt(a.model.max)
              : "Not verified"}
          </p>
        </article>
      ) : (
        <>
          <Findings a={a} jury={false} />
          <Graph a={a} />
          <Calculator a={a} />
          <DNA a={a} />
        </>
      )}
      <article>
        <h2>Sample validation</h2>
        {!a.cv.samples.length && <p>Not verified</p>}
        {a.cv.samples.map((x, i) => (
          <div className="case" key={i}>
            <Badge
              s={
                x.status === "Passed" ? "Deterministically verified" : x.status
              }
            />
            <pre>
              Input · {x.input}
              {"\n"}Expected · {x.output}
              {"\n"}Calculated · {x.actual || "Unavailable"}
            </pre>
            <p>
              {x.note} · {x.explanation}
            </p>
          </div>
        ))}
      </article>
      <Matrix a={a} />
      <article>
        <h2>Editorial completeness · {a.scores[3]}%</h2>
        <p>Heuristic screen. Proof gaps need human assessment.</p>
        {a.findings
          .filter((f) => f.category === groups[3])
          .map((f) => (
            <Detail f={f} key={f.id} />
          ))}
      </article>
      {a.ai && (
        <article>
          <h2>AI-reviewed, not execution-verified.</h2>
          <p>All AI examples and suggestions require verification.</p>
          {Object.entries(a.ai)
            .filter(
              ([k]) =>
                ![
                  "findings",
                  "reviewers",
                  "crossConsistencyIssues",
                  "ambiguityCases",
                ].includes(k),
            )
            .map(([k, v]) => (
              <div key={k}>
                <h3>{k.replace(/([A-Z])/g, " $1")}</h3>
                {Array.isArray(v) ? (
                  v.map((note, i) => <p key={i}>{note}</p>)
                ) : (
                  <p>{String(v)}</p>
                )}
              </div>
            ))}
        </article>
      )}
      <p>
        ProblemForge AI · Organiser review only. No code was executed. Estimates
        and suggestions require independent verification. Human approval is
        required.
      </p>
    </>
  );
}
