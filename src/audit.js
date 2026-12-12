import { parse } from "./data.js";
import { bounds, estimate, order, orders, fmt, ambiguities } from "./math.js";
import { coverage } from "./coverage.js";
export const roles = [
  "The Beginner",
  "The Adversary",
  "The Algorithm Expert",
  "The Test Engineer",
  "The Chief Reviewer",
];
export const groups = [
  "Statement clarity",
  "Sample consistency",
  "Algorithm feasibility",
  "Editorial completeness",
  "Test coverage",
  "Difficulty alignment",
];
export const risks = [
  "Reasonable interpretations may receive wrong-answer verdicts.",
  "Contestants may waste time debugging correct solutions.",
  "The solution may exceed resource limits or return incorrect values.",
  "Readers may learn an invalid argument or implementation.",
  "Incorrect implementations may pass the supplied suite.",
  "Contest progression may differ from the intended difficulty.",
];
export const levels = [
  "Critical",
  "Warning",
  "Informational",
  "Passed",
  "Not verified",
];
export function gate(list) {
  const scores = groups.map((category) => {
    const checks = list.filter(
      (f) =>
        f.category === category &&
        f.method !== "AI suggestion" &&
        f.severity !== "Informational",
    );
    return checks.length
      ? Math.round(
          checks.reduce(
            (v, f) =>
              v +
              (f.severity === "Passed"
                ? 100
                : f.severity === "Warning"
                  ? 40
                  : 0),
            0,
          ) / checks.length,
        )
      : 0;
  });
  const has = (s) => list.some((f) => f.severity === s);
  const score = Math.round(scores.reduce((a, b) => a + b) / 6);
  return {
    score,
    scores,
    status: has("Critical")
      ? "Publication blocked"
      : has("Not verified")
        ? "Insufficient information"
        : has("Warning") || score < 90
          ? "Needs revision"
          : "Ready for human approval",
  };
}
export function audit(raw, ai = null, parent = null) {
  const p = parse(raw);
  if (!p.title.trim() || !p.statement.trim())
    throw Error("Enter a title and statement.");
  const b = bounds(p.constraints),
    cv = coverage(p, b),
    amb = ambiguities(p.statement),
    findings = [];
  const C = "Critical",
    W = "Warning",
    P = "Passed",
    U = "Not verified";
  function add(
    id,
    g,
    r,
    severity,
    title,
    evidence,
    correction,
    component,
    description = "",
    method = "Local rule",
  ) {
    findings.push({
      id,
      category: groups[g],
      reviewer: roles[r],
      severity,
      title,
      evidence: evidence || "No information supplied",
      correction:
        severity === P ? "Retain this check during revision." : correction,
      component: component || groups[g],
      description: description || title,
      method,
      impact: severity === P ? "No issue detected by this check." : risks[g],
      confidence:
        method === "Calculation"
          ? "High within stated model"
          : "Heuristic · confirm manually",
    });
  }
  const s = p.statement;
  if (
    !p.constraints.trim() ||
    !b.n ||
    b.n < 1 ||
    (b.min !== null && b.min > b.n) ||
    (b.low !== null && b.low > b.high)
  )
    add(
      "bounds",
      2,
      2,
      U,
      "Unclear numeric bounds",
      p.constraints,
      "Supply consistent numeric bounds for n and each input value.",
      "Constraints",
    );
  if (!p.tests.length)
    add(
      "no-tests",
      4,
      3,
      U,
      "No tests supplied",
      "",
      "Supply input and expected output for boundary cases.",
      "Tests",
    );
  if (!p.tags.trim())
    add(
      "tags",
      5,
      4,
      U,
      "Prerequisites missing",
      "",
      "Supply the algorithm tags.",
      "Difficulty",
    );
  if (!p.generation.trim())
    add(
      "generation",
      4,
      3,
      U,
      "Test generation undocumented",
      "",
      "Describe how test data is produced.",
      "Tests",
    );
  if (
    /second[- ]largest/i.test(s) &&
    /distinct/i.test(s) &&
    /count duplicates|with multiplicity/i.test(p.output)
  )
    add(
      "distinct-output",
      0,
      1,
      C,
      "Conflicting duplicate rules",
      s + " / " + p.output,
      "Use one rank convention in both sections.",
      "Statement ↔ Formats",
    );
  if (
    /second[- ]largest/i.test(s) &&
    /distinct/i.test(s) &&
    !/distinct|unique/i.test(p.output)
  )
    add(
      "distinct-format",
      0,
      0,
      W,
      "Clarify distinctness in output",
      p.output,
      "Specify a distinct rank in the output format too.",
      "Statement ↔ Formats",
    );

  add(
    "format",
    0,
    0,
    !p.input.trim() || !p.output.trim()
      ? U
      : /array/i.test(s) && !/array|integers|sequence|values/i.test(p.input)
        ? W
        : P,
    "Statement and I/O format",
    p.input + " / " + p.output,
    "Specify the input structure and exact output.",
    "Statement ↔ Formats",
  );
  const vars = [
    ...new Set(
      (s.match(/\b[nmkqLR]\b/g) || []).filter(
        (v) => !(p.constraints + p.input).includes(v),
      ),
    ),
  ];
  add(
    "notation",
    0,
    0,
    vars.length ||
      s.split(/\s+/).length < 6 ||
      s.split(/[.!?]/).some((x) => x.split(/\s+/).length > 55)
      ? W
      : P,
    "Readability and variable definitions",
    vars.length ? "Check definitions for " + vars.join(", ") : s.slice(0, 250),
    "Define each symbol and split long or incomplete instructions.",
    "Statement",
  );
  amb.forEach((x) =>
    add(
      x.kind,
      0,
      1,
      C,
      x.kind + " ambiguity",
      x.sentence,
      x.fix,
      "Statement ↔ Samples",
      x.reason,
    ),
  );
  if (
    /second[- ]largest/i.test(s) &&
    !/all (?:elements |values )?(?:are )?equal|none exists|fewer than two|pairwise distinct|with multiplicity/i.test(
      s + p.output + p.constraints,
    )
  )
    add(
      "ties",
      0,
      1,
      W,
      "No fallback for equal values",
      s,
      "Specify the result when only one distinct value exists.",
      "Statement ↔ Tests",
    );
  if (
    /second[- ]largest/i.test(s) &&
    /distinct|unique/i.test(s) &&
    /with multiplicity|count duplicates/i.test(s)
  )
    add(
      "conflict",
      0,
      1,
      C,
      "Two incompatible ranking rules",
      s,
      "Choose one convention for duplicate elements.",
      "Statement",
    );
  if (!cv.samples.length)
    add(
      "samples",
      1,
      3,
      U,
      "No samples",
      "",
      "Supply an example with a known answer.",
    );
  cv.samples.forEach((x, i) =>
    add(
      "sample" + i,
      1,
      3,
      x.status,
      "Sample " +
        (i + 1) +
        (x.status === C ? " contradicts calculated output" : ""),
      x.input + " → " + x.output + " · calculated " + (x.actual || "unknown"),
      "Recalculate the output and explain the example.",
      "Statement ↔ Samples",
      x.note,
      "Calculation",
    ),
  );
  const bubble = /bubble\s*sort/i.test(p.algorithm),
    declared = order(p.complexity),
    i = bubble ? 4 : declared;
  const model =
    b.n > 0 && +p.time > 0 && i >= 0 ? estimate(b.n, i, +p.time) : null;
  add(
    "runtime",
    2,
    2,
    !model ? U : model.fits ? P : C,
    model && !model.fits ? "Time limit likely exceeded" : "Time budget",
    model
      ? orders[i] +
          " · " +
          fmt(model.ops) +
          " operations · " +
          fmt(model.seconds) +
          " s vs " +
          p.time +
          " s"
      : p.constraints + " " + p.complexity,
    "Specify n, complexity and time limit or choose a faster approach.",
    "Constraints ↔ Algorithm",
    "Assumes one maximum case at 100 million operations/s.",
    "Calculation",
  );
  add(
    "limits",
    2,
    2,
    p.algorithm.trim() && +p.memory > 0 && p.space && declared >= 0
      ? bubble && declared !== 4
        ? C
        : P
      : U,
    "Algorithm and resource declarations",
    [p.algorithm, p.space, p.memory + " MB", p.complexity].join(" · "),
    "Provide space, memory and worst-case running time. Bubble sort needs quadratic worst-case time.",
    "Algorithm ↔ Constraints",
  );
  const sorted = /sorted\(|\.sort\(|std::sort/.test(p.code),
    loops = (p.code.match(/\bfor\b/g) || []).length;
  add(
    "source",
    2,
    1,
    !p.code.trim()
      ? U
      : (bubble && sorted) ||
          (/distinct/i.test(p.algorithm) &&
            sorted &&
            !/set|unique|distinct/i.test(p.code))
        ? W
        : (bubble && loops >= 2) || (sorted && /sort/i.test(p.algorithm))
          ? P
          : U,
    "Reference implementation cues",
    p.algorithm + " · " + p.code.slice(0, 300),
    "Check the implementation against the declared strategy and duplicate handling.",
    "Algorithm ↔ Code",
    "Static text comparison only. No code execution.",
  );
  const magnitude = Math.max(Math.abs(b.high), Math.abs(b.low));
  if (
    /sum|product/i.test(s) &&
    (/product/i.test(s) ? magnitude ** b.n : b.n * magnitude) > 2147483647
  )
    add(
      "overflow",
      2,
      2,
      W,
      "Potential 32-bit overflow",
      p.constraints,
      "Check intermediate bounds and integer width.",
      "Constraints ↔ Code",
    );
  const e = p.editorial,
    eo = order(e.split(/space complexity/i)[0]);
  for (const [id, title, re, fix] of [
    [
      "proof",
      "Correctness argument",
      /because|proof|correctness|induction|invariant|therefore/i,
      "Prove why each step preserves the required property.",
    ],
    [
      "steps",
      "Algorithm steps",
      /first|then|iterate|repeat|loop|next/i,
      "Describe the steps in implementation order.",
    ],
    [
      "edge",
      "Boundary explanation",
      /if |edge case|empty|equal|minimum|boundary/i,
      "Explain the boundary behaviour.",
    ],
  ])
    add(
      id,
      3,
      4,
      !e.trim() ? U : re.test(e) ? P : W,
      title,
      e.slice(0, 500),
      fix,
      "Editorial",
      "Keyword screen only. Proof validity requires review.",
    );
  add(
    "claim",
    3,
    2,
    !e || i < 0 ? U : eo < 0 ? W : eo !== i ? C : P,
    "Editorial time complexity",
    e.slice(0, 600),
    "Justify the expected " +
      (orders[i] || "time bound") +
      " including preprocessing.",
    "Editorial ↔ Algorithm",
    "First recognised Big-O claim compared with expected time.",
  );
  if (
    (/(?:0|zero)[- ]based/i.test(s) && /(?:1|one)[- ]based/i.test(e)) ||
    (/(?:1|one)[- ]based/i.test(s) && /(?:0|zero)[- ]based/i.test(e))
  )
    add(
      "indexing",
      3,
      0,
      W,
      "Index convention changes",
      e.slice(0, 500),
      "Explain the conversion or use the same indexing.",
      "Editorial ↔ Statement",
    );
  if (
    e &&
    p.code &&
    ((/bubble sort/i.test(e) && sorted) ||
      (/distinct/i.test(e) && !/set|unique|distinct/i.test(p.code)))
  )
    add(
      "ec",
      3,
      4,
      W,
      "Check editorial against code",
      e.slice(0, 500),
      "Align the documented steps with the source.",
      "Editorial ↔ Code",
    );
  add(
    "coverage",
    4,
    3,
    cv.percent === null ? U : cv.percent === 100 ? P : W,
    "Boundary categories",
    cv.percent === null
      ? "Unsupported bounds or input type"
      : cv.percent +
          "% · " +
          cv.cats
            .filter((c) => !c.covered)
            .map((c) => c.name)
            .join(", "),
    "Add missing cases and verify expected answers.",
    "Tests ↔ Constraints",
  );
  cv.tests.forEach((t, j) => {
    if (t.status !== P)
      add(
        "test" + j,
        4,
        3,
        t.status,
        "Test " + (j + 1) + " answer",
        t.input + " → " + t.output,
        "Check format, bounds and expected answer.",
        "Tests ↔ Statement",
        t.note,
      );
    if (
      p.tests
        .slice(0, j)
        .some(
          (x) =>
            x.input.trim().replace(/\s+/g, " ") ===
            t.input.trim().replace(/\s+/g, " "),
        )
    )
      add(
        "dup" + j,
        4,
        3,
        W,
        "Duplicate test " + (j + 1),
        t.input,
        "Replace this duplicate with a different boundary condition.",
        "Tests",
      );
  });
  const advanced =
    /dynamic programming|segment tree|dijkstra|fenwick|\bdp\b|flow|suffix/i.test(
      p.algorithm + p.tags,
    );
  const dims = [
    ["Concept depth", advanced ? 85 : 35, "Algorithm and tags"],
    ["Reasoning", advanced ? 75 : 30, "Recognised advanced technique"],
    [
      "Implementation",
      Math.min(100, 20 + p.code.split("\n").length * 2),
      "Source length",
    ],
    [
      "Optimisation",
      model && !model.fits ? 100 : b.n > 1e5 ? 55 : 25,
      "Input size and budget",
    ],
    [
      "Edge cases",
      /distinct|second[- ]largest|graph/i.test(s) ? 55 : 25,
      "Tie or graph semantics",
    ],
    ["Prerequisites", advanced ? 90 : 30, "Declared concepts"],
  ];
  const mid =
    Math.round((400 + dims.reduce((sum, x) => sum + x[1], 0) * 3) / 100) * 100;
  const difficulty = {
    dims,
    range: mid - 200 + "–" + (mid + 200),
    category:
      mid < 1200 ? "Beginner" : mid < 1700 ? "Intermediate" : "Advanced",
    confidence: p.algorithm && p.tags && model && p.code ? "Moderate" : "Low",
  };
  add(
    "rating",
    5,
    4,
    !p.rating || !p.algorithm ? U : Math.abs(+p.rating - mid) > 200 ? W : P,
    "Proposed rating vs estimate",
    (p.rating || "Unset") + " vs " + difficulty.range,
    "Recalibrate with independent testers, accounting for optimisation and prerequisites.",
    "Difficulty ↔ Algorithm",
  );

  if (ai)
    for (const [j, f] of [
      ...ai.findings,
      ...ai.crossConsistencyIssues,
    ].entries())
      add(
        "ai" + j,
        groups.indexOf(f.category),
        roles.indexOf(f.reviewer),
        f.severity,
        f.title,
        f.evidence,
        f.correction,
        f.component,
        f.description,
        "AI suggestion",
      );
  const comparison = parent
    ? {
        id: parent.id,
        score: parent.score,
        range: parent.difficulty.range,
        coverage: parent.cv.percent,
        issues: issues(parent.findings),
      }
    : null;
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    p,
    b,
    cv,
    amb,
    findings,
    i,
    model,
    difficulty,
    ai,
    comparison,
    ...gate(findings),
  };
}
export const issues = (fs) =>
  fs
    .filter((f) => ["Critical", "Warning", "Not verified"].includes(f.severity))
    .map((f) => f.id + " · " + f.title);
