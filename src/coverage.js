import { structured } from "./structured.js";
export function coverage(p, b) {
  const { min, n, low, high } = b,
    s = p.statement;
  const array = /array|sequence of .*integers/i.test(s);
  const rank = array && /second[- ]largest/i.test(s);
  const sort =
    array &&
    !rank &&
    /sort\b/i.test(s) &&
    /ascending|non-decreasing/i.test(s + p.output) &&
    !/descending/i.test(s);
  const distinct = /distinct|unique/i.test(s),
    ties = /count(?:ing)? duplicates|with multiplicity/i.test(s);
  const unique =
    /pairwise distinct|all (?:elements|values) are distinct|no duplicates/i.test(
      s + p.constraints,
    );
  const valid =
    array &&
    /\bn\b/i.test(p.input) &&
    min >= 1 &&
    n >= min &&
    low !== null &&
    high !== null &&
    high >= low &&
    !unique &&
    !/queries|multiple test|permutation|subarray|subsequence|sum of|strictly increasing/i.test(
      s + p.constraints + p.input,
    );
  function read(raw) {
    if (!array || !raw.trim() || !/^[-+\d\s]+$/.test(raw)) return null;
    const a = raw.trim().split(/\s+/).map(Number);
    if (/\bn\b/i.test(p.input)) {
      if (a[0] !== a.length - 1) return null;
      a.shift();
    }
    return a.length && a.every(Number.isSafeInteger) ? a : null;
  }
  function allowed(a) {
    return (
      a &&
      (min === null || a.length >= min) &&
      (n === null || a.length <= n) &&
      (low === null || a.every((x) => x >= low)) &&
      (high === null || a.every((x) => x <= high))
    );
  }
  function answers(a) {
    if (!allowed(a)) return [];
    const asc = [...a].sort((x, y) => x - y);
    if (sort) return [asc.join(" ")];
    if (!rank || a.length < 2) return [];
    const u = [...new Set(asc)];
    return [
      ...new Set(
        [
          ...(distinct ? [] : [asc.at(-2)]),
          ...(ties
            ? []
            : [u.at(-2) ?? (/-1\b/.test(s + p.output) ? -1 : null)]),
        ]
          .filter((x) => x !== null)
          .map(String),
      ),
    ];
  }
  function verify(r) {
    const a = read(r.input),
      out = answers(a),
      want = r.output.trim().replace(/\s+/g, " ");
    const status =
      !valid || !want || !out.length
        ? "Not verified"
        : !out.includes(want)
          ? "Critical"
          : !valid || (rank && !distinct && !ties)
            ? "Not verified"
            : "Passed";
    return {
      ...r,
      status,
      actual: out.join(" or "),
      note:
        a && !allowed(a)
          ? "Outside parsed limits"
          : !out.length
            ? "Unsupported format or rule"
            : sort
              ? "Ascending integer sort"
              : distinct
                ? "Distinct descending rank"
                : ties
                  ? "Descending position"
                  : "Compared both rank conventions",
    };
  }
  const samples = p.samples.map(verify),
    tests = p.tests.map(verify);
  const rows = p.tests
    .map((x) => read(x.input))
    .map((a) => (allowed(a) ? a : null));
  const cats = structured(p, b) || [];
  function add(name, check, make, risk, size = Math.max(min, 2)) {
    if (!valid || size > n || size < 1) return;
    const hits = rows.map((a) => !!a && check(a));
    const a =
      size <= 1500 ? Array.from({ length: size }, (_, i) => make(i)) : null;
    if (a && !check(a)) return;
    const out = a ? answers(a) : [];
    cats.push({
      name,
      hits,
      covered: hits.includes(true),
      risk,
      input: a
        ? size + "\n" + a.join(" ")
        : "Generate " + size + " copies of " + low,
      expected: out.length === 1 && (sort || distinct || ties) ? out[0] : "",
    });
  }
  add(
    "Minimum size",
    (a) => a.length === min,
    () => low,
    "Base cases may access a missing position.",
    min,
  );
  add(
    "Maximum size",
    (a) => a.length === n,
    () => low,
    "Small tests hide time and allocation failures.",
    n,
  );
  add(
    "All equal",
    (a) => a.every((x) => x === a[0]),
    () => low,
    "A second distinct value may be absent.",
  );
  if (high > low) {
    add(
      "Repeated values",
      (a) => new Set(a).size < a.length && new Set(a).size > 1,
      (i) => (i === 0 ? low : high),
      "Duplicate maxima can shift a rank.",
      Math.max(3, min),
    );
    add(
      "Sorted",
      (a) => a[0] < a.at(-1) && a.every((x, i) => !i || x >= a[i - 1]),
      (i) => (i ? high : low),
      "Check early exit on ordered input.",
    );
    add(
      "Reverse sorted",
      (a) => a[0] > a.at(-1) && a.every((x, i) => !i || x <= a[i - 1]),
      (i) => (i ? low : high),
      "Exposes costly adjacent swaps and ordering assumptions.",
    );
  }
  if (low < 0)
    add(
      "Negative",
      (a) => a.some((x) => x < 0),
      () => low,
      "Zero initialisation may corrupt negative results.",
    );
  if (low <= 0 && high >= 0)
    add(
      "Zero",
      (a) => a.includes(0),
      () => 0,
      "A zero value may collide with a sentinel.",
    );
  return {
    samples,
    tests,
    cats,
    percent: cats.length
      ? Math.round((100 * cats.filter((c) => c.covered).length) / cats.length)
      : null,
  };
}
