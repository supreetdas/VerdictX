import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  permissions: ["clipboard-read", "clipboard-write"],
});
const errors = [];
p.setDefaultTimeout(5500);
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e);
});
p.on("console", (m) => {
  if (["warning", "error"].includes(m.type())) {
    console.log(m.text().slice(0, 260));
    if (m.type() === "error") errors.push(m.text());
  }
});
p.on("dialog", (d) => d.accept());
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const nav = async (k) => {
  await p.locator('aside [href="#' + k + '"]').click();
  await p.waitForURL("**/#" + k);
};
const check = (t) => p.getByText(t, { exact: true }).first().waitFor();
const submit = async () => {
  await p.getByRole("checkbox").first().check();
  await click("Run Comprehensive Audit");
  await check("Publication gate");
};
const snap = async (name) => {
  await p.waitForTimeout(350);
  await p.screenshot({ path: ".qa/" + name + ".png" });
};
try {
  await p.goto(process.env.QA_URL || "http://127.0.0.1:5173");
  await click("Try Interactive Demo");
  await check("Ambiguity simulator");
  await snap("results");
  await check("9");
  await check("7");
  await p.locator(".sim input").fill("8,8,6");
  await check("6");
  await click("Apply correction & edit");
  assert.match(
    await p.getByLabel("Problem statement").inputValue(),
    /distinct/,
  );
  await submit();
  await check("Revision comparison");
  console.log("simulator and re-audit OK");
  await nav("jury");
  await click("View findings");
  await nav("dna");
  await snap("dna");
  await nav("new");
  await p.getByLabel("Load demo problem").selectOption("1");
  await submit();
  await check("Publication blocked");
  await check("40,000,000,000");
  await nav("new");
  await p.getByLabel("Load demo problem").selectOption("2");
  await submit();
  await check("Ready for human approval");
  await nav("passport");
  const download = p.waitForEvent("download");
  await click("Export JSON");
  const file = await (await download).path();
  assert.equal(JSON.parse(fs.readFileSync(file)).score, 100);
  await click("Copy audit summary");
  assert.match(
    await p.evaluate(() => navigator.clipboard.readText()),
    /100\/100/,
  );
  await p.evaluate(() => {
    window.print = () => (window.printRequested = true);
  });
  await click("Download PDF");
  assert(await p.evaluate(() => window.printRequested));
  const pdf = await p.pdf({ path: ".qa/report.pdf", format: "A4" });
  assert(pdf.length > 5000);
  console.log("demo audits, JSON, clipboard, print PDF OK", pdf.length);
  await nav("new");
  await click("Clear form");
  await p.getByLabel("Problem title").fill("My index query");
  await p
    .getByLabel("Problem statement")
    .fill("Return the array value at index k.");
  await click("Add sample");
  await p.getByLabel("Remove Sample1").click();
  await click("Save draft");
  await nav("dashboard");
  await p.reload();
  await click("Continue saved draft");
  await submit();
  await p
    .locator("summary")
    .filter({ hasText: "Index ambiguity" })
    .first()
    .waitFor();
  await nav("history");
  await p.reload();
  await check("My index query");
  await p.getByPlaceholder("Search audit history").fill("My index");
  await click("Duplicate");
  await nav("history");
  await click("Delete");
  await nav("about");
  await nav("results");
  await nav("dashboard");
  console.log("custom, navigation, draft, history OK");
  await p.setViewportSize({ width: 390, height: 844 });
  for (const k of [
    "home",
    "new",
    "dashboard",
    "results",
    "jury",
    "dna",
    "passport",
    "history",
    "about",
  ]) {
    await p.goto(p.url().split("#")[0] + "#" + k);
    await snap("mobile-" + k);
    const w = await p.evaluate(() => document.body.scrollWidth);
    console.log(k, w);
    if (w > 390) errors.push(k + " overflow " + w);
  }
  await p.route("**/api/status", (r) =>
    r.fulfill({ json: { configured: true } }),
  );
  await p.route("**/api/review", (r) => r.fulfill({ json: { reviewers: [] } }));
  await p.goto(p.url().split("#")[0] + "#new");
  await p.reload();
  await p.getByLabel("Load demo problem").selectOption("0");
  await p.getByRole("checkbox").nth(1).check();
  await submit();
  await check(
    "AI review unavailable or invalid. Showing local rule-based analysis only.",
  );
  console.log("Invalid provider response fell back to local checks");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
