// Deliberately narrow grammars. Return null for problem types we cannot classify.
export function structured(p, b) {
  const source = p.statement + " " + p.input + " " + p.constraints;
  function limits(symbol) {
    const match = p.constraints
      .replace(/[≤]/g, "<=")
      .replace(/[ ,]/g, "")
      .match(new RegExp("(\\d{1,9})<=" + symbol + "<=(\\d{1,9})\\b", "i"));
    return match ? [+match[1], +match[2]] : [null, null];
  }
  const [m0, m1] = limits("m"),
    [q0, q1] = limits("q");
  const graph =
    /\bgraph\b/i.test(source) &&
    /undirected/i.test(source) &&
    !/weighted|tree|queries/i.test(source) &&
    m0 === 0 &&
    m1 >= 1 &&
    b.min === 1 &&
    b.n >= 2;
  const queries =
    /queries/i.test(source) &&
    /each query.*(?:two integers|l and r)/i.test(p.input) &&
    !/array|distinct queries|unique queries/i.test(source) &&
    /1\s*(?:<=|≤)\s*l\s*(?:<=|≤)\s*r\s*(?:<=|≤)\s*n/i.test(source) &&
    q0 === 1 &&
    q1 >= 2 &&
    b.min === 1;
  if (!graph && !queries) return null;
  function read({ input }) {
    if (!/^[\d\s]+$/.test(input)) return null;
    const [n, k, ...pairs] = input.trim().split(/\s+/).map(Number);
    if (!(
      n >= 1 &&
      n <= b.n &&
      Number.isInteger(k) &&
      pairs.length === 2 * k &&
      pairs.every((x) => x >= 1 && x <= n)
    ))
      return null;
    if (queries) {
      if (k < 1 || k > q1) return null;
      const seen = new Set();
      for (let i = 0; i < pairs.length; i += 2) {
        if (pairs[i] > pairs[i + 1]) return null;
        seen.add(pairs[i] + "," + pairs[i + 1]);
      }
      return { repeated: seen.size < k };
    }
    if (k > m1) return null;
    const parent = new Map();
    function root(x) {
      while (parent.has(x)) {
        const next = parent.get(x);
        if (parent.has(next)) parent.set(x, parent.get(next));
        x = next;
      }
      return x;
    }
    let components = n;
    for (let i = 0; i < pairs.length; i += 2) {
      const a = root(pairs[i]),
        b = root(pairs[i + 1]);
      if (a !== b) {
        parent.set(a, b);
        components--;
      }
    }
    return { single: n === 1, disconnected: components > 1 };
  }
  const rows = p.tests.map(read);
  const cats = [];
  function add(name, prop, input, risk) {
    const hits = rows.map((x) => !!x?.[prop]);
    cats.push({
      name,
      hits,
      covered: hits.includes(true),
      input,
      risk,
      expected: "",
    });
  }
  if (graph) {
    add(
      "Single node",
      "single",
      "1 0",
      "A traversal may assume at least one edge.",
    );
    if (
      !/\bconnected\b|path between every/i.test(
        source.replace(/not necessarily connected/gi, ""),
      )
    )
      add(
        "Disconnected graph",
        "disconnected",
        "2 0",
        "One traversal may miss another component.",
      );
  } else
    add(
      "Repeated queries",
      "repeated",
      "1 2\n1 1\n1 1",
      "State retained between identical queries can change the answer.",
    );
  return cats;
}
