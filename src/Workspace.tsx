import { useState } from "react";
import EditorModule from "react-simple-code-editor";
import Prism from "prismjs";
import "prismjs/components/prism-python";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-java";
import "prismjs/themes/prism-tomorrow.css";
import { Upload, Save, Plus, ScanLine, Trash2 } from "lucide-react";
import { parse, demos, blank } from "./data";
import { orders } from "./math";
const Editor = (EditorModule as any).default ?? EditorModule;
export function Workspace({ p, set, save, run, configured, busy, reset }) {
  const [ok, confirmReview] = useState(false),
    [external, consent] = useState(false);
  const change = (k, v) => set({ ...p, [k]: v });
  async function upload(e, k) {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      if (f.size > 720000) throw Error("File too large.");
      const raw = await f.text();
      if (k === "json") {
        const data = JSON.parse(raw);
        reset(parse(data.p || data));
        confirmReview(false);
        consent(false);
      } else if (raw.length <= 180000 && !raw.includes("\0")) change(k, raw);
      else throw Error("Use a text file up to 180,000 characters.");
    } catch (err) {
      alert(err.message);
    }
  }
  const file = (k, title = "Upload") => (
    <label className="upload">
      <Upload size={14} />
      {title}
      <input
        type="file"
        hidden
        accept={k === "json" ? ".json" : ".txt,.md,.cpp,.py,.js,.java,.c"}
        onChange={(e) => upload(e, k)}
      />
    </label>
  );
  function field(k, title, rows = 0, ph = "", options = null) {
    const props = {
      value: p[k],
      onChange: (e) => change(k, e.target.value),
      required: k === "statement" || k === "title",
      placeholder: ph,
      "aria-label": title,
    };
    return (
      <div key={k} className="field">
        <div className="line">
          <span>
            {title}
            {props.required ? " *" : ""}
          </span>
          {rows > 1 && file(k)}
        </div>
        {options ? (
          <select {...props}>
            <option value="">Unspecified</option>
            {options.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : rows ? (
          <textarea {...props} rows={rows} />
        ) : (
          <input
            {...props}
            {...(["time", "rating", "memory"].includes(k)
              ? { type: "number", min: 0.001, step: "any", max: 1e9 }
              : {})}
          />
        )}
      </div>
    );
  }
  function cases(k, label) {
    return (
      <article>
        <div className="line">
          <h2>{label}s</h2>
          <button
            type="button"
            disabled={p[k].length >= 100}
            onClick={() =>
              change(k, [...p[k], { input: "", output: "", explanation: "" }])
            }
          >
            <Plus />
            Add {label.toLowerCase()}
          </button>
        </div>
        {p[k].map((row, i) => (
          <div className="case" key={i}>
            <div className="line">
              {label} {i + 1}
              <button
                type="button"
                aria-label={"Remove " + label + i}
                onClick={() =>
                  change(
                    k,
                    p[k].filter((_, j) => j !== i),
                  )
                }
              >
                <Trash2 />
              </button>
            </div>
            <div className="two">
              {["input", "output", "explanation"]
                .slice(0, k === "tests" ? 2 : 3)
                .map((key, j) => (
                  <label key={key}>
                    {["Input", "Expected output", "Explanation"][j]}
                    <textarea
                      rows={2}
                      value={row[key]}
                      onChange={(e) =>
                        change(
                          k,
                          p[k].map((x, n) =>
                            n === i ? { ...row, [key]: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
            </div>
          </div>
        ))}
      </article>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) run(external);
      }}
    >
      <fieldset disabled={busy}>
        <div className="actions">
          <select
            aria-label="Load demo problem"
            value=""
            onChange={(e) => {
              reset(demos[+e.target.value]);
              confirmReview(false);
              consent(false);
            }}
          >
            <option value="" disabled>
              Load demo problem
            </option>
            {demos.map((d, i) => (
              <option key={i} value={i}>
                {d.title}
              </option>
            ))}
          </select>
          {file("json", "Import problem JSON")}
          <button type="button" onClick={save}>
            <Save />
            Save draft
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm("Clear form and saved draft?")) {
                reset(blank);
                localStorage.removeItem("draft");
                confirmReview(false);
                consent(false);
              }
            }}
          >
            Clear form
          </button>
        </div>
        <a
          href="#new"
          onClick={(e) => {
            e.preventDefault();
            document
              .getElementById("consent")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
          className="jump"
        >
          Jump to review ↓
        </a>
        <p>
          * Required. All other fields are optional. Missing evidence can
          prevent approval.
        </p>
        <article>
          <h2>Problem details</h2>
          {field("title", "Problem title")}
          {field(
            "statement",
            "Problem statement",
            6,
            "Describe the task precisely…",
          )}
          <div className="two">
            {field("input", "Input format", 3)}
            {field("output", "Output format", 3)}
            {field(
              "constraints",
              "Constraints",
              3,
              "1 <= n <= 1000, 0 <= A[i] <= 100",
            )}
            <div className="two">
              {field("time", "Time limit (s)")}
              {field("memory", "Memory (MB)")}
            </div>
          </div>
        </article>
        {cases("samples", "Sample")}
        <article>
          <h2>Intended solution</h2>
          <div className="two">
            {field("algorithm", "Intended algorithm")}
            {field("tags", "Algorithm tags", 0, "Sorting, Arrays")}
            {field("complexity", "Time complexity", 0, "", orders)}
            {field("space", "Space complexity", 0, "", orders)}
            {field("rating", "Proposed difficulty rating")}
            {field("language", "Programming language", 0, "", [
              "Python",
              "C++",
              "C",
              "Java",
              "JavaScript",
              "Other",
            ])}
          </div>
          <div className="line">
            Reference solution · static review only {file("code")}
          </div>
          <div className="editor">
            <Editor
              value={p.code}
              onValueChange={(x) => change("code", x)}
              highlight={(x) =>
                Prism.highlight(
                  x,
                  Prism.languages[
                    p.language === "C++" ? "cpp" : p.language.toLowerCase()
                  ] || Prism.languages.plain,
                  "code",
                )
              }
              padding={16}
              textareaId="source"
            />
          </div>
          {field("editorial", "Editorial", 5)}
        </article>
        {cases("tests", "Test")}
        <article>
          {field("generation", "Test generation information", 2)}
          <label className="check" id="consent">
            <input
              type="checkbox"
              required
              checked={ok}
              onChange={(e) => confirmReview(e.target.checked)}
            />
            I confirm I am authorised to review this unpublished problem.
          </label>
          {configured ? (
            <label className="check">
              <input
                type="checkbox"
                checked={external}
                onChange={(e) => consent(e.target.checked)}
              />
              I have permission to send all fields, including confidential code,
              to Gemini for additional AI review.
            </label>
          ) : (
            <p>Local rule-based analysis · No external AI request</p>
          )}
          <button className="primary">
            <ScanLine />
            {busy ? "Waiting for Gemini…" : "Run Comprehensive Audit"}
          </button>
        </article>
      </fieldset>
    </form>
  );
}
