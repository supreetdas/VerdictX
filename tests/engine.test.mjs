import test from "node:test";
import assert from "node:assert/strict";
import { audit, gate, groups, roles } from "../src/audit.js";
import {
  cost,
  estimate,
  bounds,
  simulate,
  order,
  orders,
  ambiguities,
} from "../src/math.js";
import { blank, demos } from "../src/data.js";
import { review } from "../server.mjs";
test("demos run independently of titles", () => {
  const [bad, slow, good] = demos.map((p) => audit({ ...p, title: "custom" }));
  assert.equal(bad.status, "Publication blocked");
  assert.equal(bad.cv.samples[1].status, "Critical");
  assert.equal(bad.cv.samples[0].status, "Not verified");
  assert.equal(slow.model.seconds, 400);
  assert.equal(
    slow.findings.find((f) => f.id === "claim").severity,
    "Critical",
  );
  assert.equal(good.status, "Ready for human approval");
  assert.equal(good.cv.percent, 100);
  assert.equal(audit({ ...good.p, tests: [] }).cv.percent, 0);
});
test("all complexity classes and bounded search", () => {
  orders.forEach((s, i) => assert.equal(order(s), i));
  assert.deepEqual(
    orders.map((_, i) => cost(4, i)),
    [1, 2, 4, 8, 16, 64, 16, 24],
  );
  assert.equal(order("O(n log n) time O(n) space"), 3);
  assert.equal(estimate(200000, 4, 1).max, 10000);
  assert.equal(estimate(200000, 4, 1).ops, 4e10);
  assert.equal(estimate(50000, 7, 1).fits, false);
  assert.equal(estimate(1000, 4, 1, 1e8, 101).fits, false);
  assert.equal(bounds("1 ≤ n ≤ 2 * 10^5").n, 200000);
  assert.equal(bounds("1 <= n <= 10^5").n, 100000);
});
test("counterexamples are calculated, corrections remove ambiguity", () => {
  assert.deepEqual(simulate("Rank", [9, 9, 7, 5]), [9, 7]);
  assert.deepEqual(simulate("Index", [6, 7]), [7, 6]);
  assert.deepEqual(simulate("Range", [1, 5]), [5, 3]);
  for (const s of [
    "Count integers between L and R.",
    "Find the second largest element.",
    "Return the value at index k.",
  ]) {
    const [x] = ambiguities(s);
    assert.equal(ambiguities(x.fix).length, 0);
  }
});
test("publication gate overrides points", () => {
  const pass = groups.map((category) => ({ category, severity: "Passed" }));
  assert.equal(
    gate([...pass, { severity: "Critical", method: "AI suggestion" }]).status,
    "Publication blocked",
  );
  assert.equal(
    gate([...pass, { severity: "Not verified" }]).status,
    "Insufficient information",
  );
  assert.equal(
    gate([...pass, { severity: "Warning" }]).status,
    "Needs revision",
  );
  assert.equal(
    audit({ ...blank, title: "t", statement: "Find x." }).status,
    "Insufficient information",
  );
  assert.equal(
    audit({ ...demos[2], code: "" }).status,
    "Insufficient information",
  );
});
test("unsupported and invalid samples never pass", () => {
  for (const input of ["garbage", "2 1", "2 1 999999999999", ""]) {
    assert.equal(
      audit({ ...demos[2], samples: [{ input, output: "1" }] }).cv.samples[0]
        .status,
      "Not verified",
    );
  }
  assert.throws(() => audit(blank));
  assert.throws(() => audit({ ...demos[0], title: "x".repeat(180001) }));
  assert.throws(() => audit({ ...demos[0], time: "Infinity" }));
});
test("graph and repeated-query categories depend on constraints", () => {
  const graph = {
    ...blank,
    title: "g",
    statement: "Given an undirected graph.",
    constraints: "1 <= n <= 20\n0 <= m <= 20",
    tests: [{ input: "1 0", output: "" }],
  };
  assert.equal(audit(graph).cv.percent, 50);
  assert.equal(
    audit({ ...graph, statement: "Given a connected undirected graph." }).cv
      .cats.length,
    1,
  );
  const q = {
    ...graph,
    statement: "Answer queries.",
    input: "Each query contains two integers L and R.",
    constraints: "1 <= n <= 20\n1 <= q <= 5\n1 <= L <= R <= n",
    tests: [{ input: "1 2\n1 1\n1 1", output: "" }],
  };
  assert.equal(audit(q).cv.percent, 100);
});
test("AI schema, missing key, network, timeout and malformed replies", async () => {
  const ok = {
    reviewers: roles.map((role) => ({ role, summary: "Check" })),
    findings: [],
    ambiguityCases: [],
    complexityAnalysis: "x",
    difficultyAssessment: "x",
    sampleValidation: [],
    editorialAnalysis: "x",
    testCoverage: [],
    crossConsistencyIssues: [],
    suggestedCorrections: [],
    contestRisks: [],
    limitations: [],
  };
  const reply = (x) => async () => ({
    ok: true,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(x) }] } }],
    }),
  });
  assert.deepEqual(await review(blank, "fake", reply(ok)), ok);
  await assert.rejects(review(blank, ""));
  for (const send of [
    reply({}),
    reply({ ...ok, reviewers: Array(5).fill(ok.reviewers[0]) }),
    async () => ({ ok: false }),
    async () => {
      throw Error("network");
    },
    async () => {
      throw new DOMException("timeout", "TimeoutError");
    },
  ])
    await assert.rejects(review(blank, "fake", send));
});
