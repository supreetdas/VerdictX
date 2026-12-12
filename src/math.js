export const orders = [
  "O(1)",
  "O(log n)",
  "O(n)",
  "O(n log n)",
  "O(n²)",
  "O(n³)",
  "O(2ⁿ)",
  "O(n!)",
];
export function cost(n, i) {
  const l = Math.max(1, Math.log2(n));
  if (i === 7) {
    if (n > 170) return Infinity;
    let f = 1;
    for (let j = 2; j <= n; j++) f *= j;
    return f;
  }
  return [1, l, n, n * l, n * n, n ** 3, 2 ** n][i] ?? Infinity;
}
export const fmt = (n) =>
  !Number.isFinite(n)
    ? "Beyond numeric range"
    : n > 1e14 || (n > 0 && n < 0.0001)
      ? n.toExponential(2)
      : n.toLocaleString("en-US", { maximumFractionDigits: 5 });
export function estimate(n, i, t, rate = 1e8, cases = 1) {
  const ops = cost(n, i) * cases,
    seconds = ops / rate;
  let lo = 0,
    hi = 1e12;
  while (lo < hi) {
    let m = Math.ceil((lo + hi) / 2);
    if (cost(m, i) * cases <= t * rate) lo = m;
    else hi = m - 1;
  }
  return { ops, seconds, fits: seconds <= t, max: lo };
}
export function order(s) {
  const a = s
    .toLowerCase()
    .replaceAll("²", "2")
    .replaceAll("³", "3")
    .replaceAll("ⁿ", "n")
    .replace(/[\s*^]/g, "");
  const keys = [
    "o(1)",
    "o(logn)",
    "o(n)",
    "o(nlogn)",
    "o(n2)",
    "o(n3)",
    "o(2n)",
    "o(n!)",
  ];
  return keys.indexOf(
    keys
      .filter((k) => a.includes(k))
      .sort((x, y) => a.indexOf(x) - a.indexOf(y))[0],
  );
}
export function bounds(s) {
  const clean = s
    .toLowerCase()
    .replace(/≤/g, "<=")
    .replace(/[, _\t]/g, "")
    .replace(/(\d{1,15})\*?10\^(\d{1,3})/g, (_, n, p) => String(+n * 10 ** p))
    .replace(/10\^(\d+)/g, (_, p) => String(10 ** p));
  function pair(name) {
    const m = clean.match(
      new RegExp("(?:(-?\\d{1,16})(<=|<))?" + name + "(<=|<)(-?\\d{1,16})"),
    );
    if (!m) return [null, null];
    const min = m[1] ? +m[1] + Number(m[2] === "<") : null,
      max = +m[4] - Number(m[3] === "<");
    return [min, max].map((x) => (Number.isSafeInteger(x) ? x : null));
  }
  const [min, n] = pair("\\bn"),
    [low, high] = pair("(?:a\\[i\\]|ai)");
  return { min, n, low, high };
}
export function simulate(kind, a) {
  const sorted = [...a].sort((x, y) => y - x);
  if (kind === "Rank") return [sorted[1], Array.from(new Set(sorted))[1]];
  if (kind === "Range") return [a[1] - a[0] + 1, Math.max(0, a[1] - a[0] - 1)];
  return [a[1], a[0]];
}
export function ambiguities(s) {
  const arr = [];
  function add(kind, re, input, labels, reason, fix) {
    const sentence = s.split(/(?<=[.!?])\s+/).find((x) => re.test(x));
    if (sentence)
      arr.push({
        kind,
        sentence,
        input,
        labels,
        reason,
        fix: sentence + " " + fix,
      });
  }
  if (!/distinct|unique|count(?:ing)? duplicates|with multiplicity/i.test(s))
    add(
      "Rank",
      /second[- ]largest/i,
      [9, 9, 7, 5],
      ["Second position after sorting", "Second distinct value"],
      "A rank can count positions or different values. Ties separate the two readings.",
      "Count only distinct values. If all elements are equal, return -1.",
    );
  if (!/inclusive|exclusive|including both|excluding both|\[l,\s*r\]/i.test(s))
    add(
      "Range",
      /between|range from|range l/i,
      [2, 5],
      ["Count both endpoints", "Exclude both endpoints"],
      "“Between” can include or exclude the boundary integers.",
      "Include both endpoints (inclusive).",
    );
  if (
    !/(?:zero|one|0|1)[- ](?:based|indexed)|starts? (?:at|from) [01]/i.test(s)
  )
    add(
      "Index",
      /\bindex(?:es|ing)?\b|indices|position k/i,
      [12, 24, 36],
      ["Zero-based · index 1", "One-based · index 1"],
      "Programming languages and mathematical conventions use different starting indices.",
      "Use zero-based indexing throughout.",
    );
  return arr;
}
