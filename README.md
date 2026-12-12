# ProblemForge AI

**Break the problem before it breaks the contest.**

HOLOCRON 2026 · Integrated CP Problem Design, Difficulty Calibration and Editorial Auditor

An organiser workspace for reviewing unpublished programming problems. Five review perspectives connect the statement, constraints, sample answers, reference source, tests and editorial. Local checks work without a key. Optional Gemini review sends one request for the whole jury.

## Run on your machine

Tested with Node 24 and npm 11. From the repository root, run the following commands.

```sh
npm ci
npm run dev
```

Open [ProblemForge AI](http://127.0.0.1:5173). One loopback Express process serves the API and the Vite frontend. On Windows, use `npm.cmd` if PowerShell blocks npm scripts.

For a production build, stop the dev server or choose a different PORT, then run the following.

```sh
npm run build
npm start
```

Build output goes to `dist/`. Browser storage is specific to the origin, including hostname and port. Use the same URL throughout the demo.

### Optional Gemini configuration

Copy `.env.example` to `.env`, set `GEMINI_API_KEY`, and optionally change `GEMINI_MODEL` and `PORT`. Restart the Node server. Keep the key out of client variables and version control. The app uses local checks by default. The additional consent box sends **all submission fields** through the server to Gemini. Do this only with explicit permission.

The server treats uploaded content as data and provides no tools or code execution to the model. It validates returned fields with Zod and requires one response per role. The client checks the response shape again. Invalid responses, HTTP errors and timeouts fall back to local findings. Model text may be wrong or influenced by the submitted material. Review every suggestion, especially evidence and proposed counterexamples.

## Live demo guide

1. Select **Try Interactive Demo**. In the ambiguity simulator, compare 9 and 7 for the repeated maximum. Change the array, then apply the suggested wording. The preview stays out of saved activity.
2. Update the output definition and samples in the editor. Use **Jump to review**, confirm authorisation and run the audit. Inspect the revision comparison. Each saved run remains available in history.
3. Under **New Problem Audit**, load **The Impossible Sorting Challenge**. Inspect the contradiction between bubble sort and the editorial. At 200,000 elements the quadratic model estimates 40 billion operations, or 400 seconds. Change complexity in the sandbox to explore alternatives without changing the report.
4. Load **Second Largest Distinct Value** and audit it. Inspect the category matrix, jury, Difficulty DNA and human approval recommendation. Open **Problem Health Passport**, then **Download PDF** and choose the browser's Save as PDF destination. Use **Export JSON** to save the full audit, including source code.

## Data and limits

- Text and source uploads fill individual fields. JSON import accepts a problem object or a previously exported audit with a `p` object. See `src/data.js` for editable example structures. Scalar fields are strings, including time in seconds, memory in MB and rating. Each sample or test has string `input`, `output` and optional `explanation`.
- The local engine requires title and statement. It accepts up to 100 samples, 100 tests and 180,000 serialised characters. Save draft retains one draft per browser origin. If local storage fills, export unsaved results before leaving.
- Sample calculations support simple ascending integer sorts and second-largest rank tasks. Use a count n followed by n integers. For numeric coverage, write bounds like `2 <= n <= 1000` and `-100 <= A[i] <= 100`. State the tie rule and fallback explicitly. The simulator also illustrates endpoint and index conventions. A simulated input may need adaptation to a particular problem.
- Array coverage uses tests only. Additional narrow grammars support unweighted undirected graphs with n, m and 1-based edge pairs or repeated queries with n, q and endpoint pairs. Other formats can remain unverified. Category hits measure the presence of an input pattern, independent of output validity. Check additional constraints manually.
- Feasibility uses one maximum case and 100 million operations per second by default. Adjust assumptions in the sandbox. Memory needs a space order and a bytes-per-unit estimate. The feasible-size search stops at 10¹². These models omit constants, language overhead and hardware variability.
- The publication score averages six equally weighted categories. Passed checks contribute 100 points, warnings 40 and critical or unverified checks zero. Each category mean is rounded. AI suggestions cannot add points. Critical findings block publication, missing verification prevents readiness and remaining warnings or a score below 90 require revision. Only an organiser can approve publication.
- Static rules inspect cues in source and editorial text. They cannot prove correctness or execute submissions. Difficulty uses heuristic weights without official calibration. A passing report still needs independent testing, proof review and human judgement.
- This is a single-user prototype. There is no login, access control, encrypted database or public sharing feed. Keep the server on loopback. Clear drafts and history on shared devices. Exported files contain private problem data.

## Code map and verification

React and TypeScript views live in `src/`. The deterministic engine is split across `audit.js`, `math.js`, `coverage.js` and `structured.js`. The API lives in `server.mjs`, with shared response validation in `src/response.js`.

Run `npm test` for engine and provider error tests. Run `npm run qa` with the server running and Chrome installed. Set `QA_URL` to target another origin. Playwright uses a fresh profile and writes screenshots and a sample PDF under ignored `.qa/`.

The production build and seven automated engine tests passed on Windows. Chrome checks covered all nine pages at 390 px, desktop navigation, demo and custom audits, corrections, saved drafts, history reload, JSON download, clipboard, print-to-PDF generation and malformed AI response fallback. Provider tests used mocks. A live Gemini call and the native print destination picker were not tested.
