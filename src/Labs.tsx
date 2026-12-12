import { useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { orders, estimate, fmt, cost, simulate } from "./math";
import { Stats, Badge } from "./common";
export function Simulator({ x, apply }) {
  const [input, set] = useState(x.input.join(", "));
  const a = input
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);
  const ok =
    a.length >= 2 &&
    a.every((v) => Number.isSafeInteger(v) && Math.abs(v) < 1e12) &&
    (x.kind !== "Range" || (a.length === 2 && a[0] <= a[1]));
  const answers = ok ? simulate(x.kind, a) : [];
  return (
    <article className="sim">
      <div className="line">
        <h2>Ambiguity simulator</h2>
        <Badge s="Critical" />
      </div>
      <blockquote>“{x.sentence}”</blockquote>
      <label>
        Counterexample ·{" "}
        {x.kind === "Range"
          ? "lower and upper integers"
          : x.kind === "Index"
            ? "array at index 1"
            : "array"}
        <input
          maxLength={5000}
          value={input}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {!ok && <p>Enter valid integers in the indicated format.</p>}
      <div className="two">
        {x.labels.map((l, i) => (
          <article key={i}>
            <small>INTERPRETATION {i ? "B" : "A"}</small>
            <h3>{l}</h3>
            <strong>{answers[i] ?? "Undefined"}</strong>
          </article>
        ))}
      </div>
      <p>
        {x.reason}{" "}
        {ok && answers[0] === answers[1]
          ? "These outputs agree for this input."
          : "Contestants following either convention could receive a wrong answer."}{" "}
        This illustrates the convention only. Confirm input constraints.
      </p>
      <h3>Suggested wording</h3>
      <p>{x.fix}</p>
      <button onClick={() => apply(x)}>Apply correction & edit</button>
    </article>
  );
}
export function Calculator({ a }) {
  const [v, set] = useState([
      Math.min(a.b.n || 200000, 1e12),
      1,
      +a.p.time || 1,
      +a.p.memory || 256,
      1e8,
      0,
    ]),
    [i, choose] = useState(a.i < 0 ? 4 : a.i);
  const [n, c, t, m, r, bytes] = v,
    model = estimate(n, i, t, r, c);
  const space = a.p.space ? orders.indexOf(a.p.space) : -1,
    mem = bytes && space >= 0 ? (cost(n, space) * bytes) / 1048576 : null;
  const series = Array.from({ length: 41 }, (_, j) => {
    const size = Math.max(1, Math.round((n * j) / 40));
    return {
      n: size,
      selected: Math.min(16, Math.log10(cost(size, i) * c)),
      linear: Math.log10(size * c),
      quadratic: Math.min(16, Math.log10(size * size * c)),
    };
  });
  function update(j, x) {
    set(v.map((y, k) => (j === k ? x : y)));
  }
  return (
    <article>
      <div className="line">
        <h2>Constraint reality check</h2>
        <Badge s={model.fits ? "Passed" : "Warning"} />
      </div>
      <p>
        Interactive sandbox ·{" "}
        {a.model
          ? "Starting from submitted limits"
          : "Illustrative defaults for missing values"}
        . Changes here do not alter the audit.
      </p>
      <div className="three">
        {[
          "Maximum n",
          "Test cases",
          "Time limit (s)",
          "Memory (MB)",
          "Operations / s",
          "Bytes per space unit",
        ].map((l, j) => {
          const min = j === 5 ? 0 : j === 2 ? 0.001 : 1,
            max = [1e12, 1e7, 1e9, 1e9, 1e12, 1e6][j];
          return (
            <label key={j}>
              {l}
              <input
                type="number"
                step="any"
                value={v[j]}
                min={min}
                max={max}
                onChange={(e) =>
                  update(
                    j,
                    Math.min(
                      max,
                      Math.max(
                        min,
                        j === 2 ? +e.target.value : Math.floor(+e.target.value),
                      ),
                    ),
                  )
                }
              />
              <input
                aria-label={l + " slider"}
                type="range"
                value={Math.log10(v[j] + 1)}
                min={Math.log10(min + 1)}
                max={Math.log10(max + 1)}
                step=".001"
                onChange={(e) =>
                  update(
                    j,
                    Math.max(min, Math.round(10 ** +e.target.value - 1)),
                  )
                }
              />
            </label>
          );
        })}
      </div>
      <label>
        Algorithm complexity{" "}
        <select value={i} onChange={(e) => choose(+e.target.value)}>
          {orders.map((x, j) => (
            <option key={x} value={j}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <Stats
        items={[
          ["Operations", fmt(model.ops)],
          [
            "Seconds / limit",
            fmt(model.seconds) + " / " + t,
            model.fits ? "#55e1b1" : "#ff7588",
          ],
          ["Max feasible n", fmt(model.max) + (model.max === 1e12 ? "+" : "")],
          [
            "Memory · " + (a.p.space || "unknown"),
            mem === null ? "Unknown" : fmt(mem) + " MiB",
            mem !== null && mem > m ? "salmon" : undefined,
          ],
        ]}
      />
      <p>
        Selected (violet) · Linear (cyan) · Quadratic (amber) · Time budget
        (dashed)
      </p>
      <AreaChart width="100%" height={235} responsive data={series}>
        <CartesianGrid stroke="#252a40" />
        <XAxis dataKey="n" minTickGap={40} />
        <YAxis tickFormatter={(v) => "10^" + v} />
        <Tooltip
          contentStyle={{ background: "#111526" }}
          formatter={(v) => "10^" + Number(v).toFixed(2)}
        />
        <ReferenceLine
          y={Math.log10(t * r)}
          stroke="white"
          strokeDasharray="5 4"
        />
        {["linear", "quadratic", "selected"].map((k, j) => (
          <Area
            key={k}
            dataKey={k}
            stroke={["#55ddee", "#ffbc66", "#a586ff"][j]}
            fill={j === 2 ? "#845aff33" : "transparent"}
            strokeWidth={j === 2 ? 3 : 1}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
      <p>
        Estimated seconds = growth term × cases ÷ operations per second.{" "}
        {model.fits ? "Likely within time." : "Likely over time."} Heuristic
        only, without benchmarking. Log₂ is floored at 1. Graph caps at 10¹⁶
        operations. Memory uses the declared space order × bytes per unit for
        one case.
      </p>
    </article>
  );
}
export function DNA({ a }) {
  const d = a.difficulty;
  return (
    <article>
      <h2>Difficulty DNA</h2>
      <p>Unofficial Codeforces-style estimate · {d.confidence} confidence</p>
      <Stats
        items={[
          ["Proposed", a.p.rating || "Unknown"],
          ["Estimated", d.range],
          ["Category", d.category],
        ]}
      />
      <div className="two">
        <RadarChart
          width="100%"
          height={300}
          responsive
          outerRadius="67%"
          data={d.dims.map(([name, value]) => ({
            name: name.split(" ")[0],
            value,
          }))}
        >
          <PolarGrid stroke="#41445c" />
          <PolarAngleAxis
            dataKey="name"
            tick={{ fontSize: 10, fill: "#c6c8da" }}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            dataKey="value"
            stroke="#a689ff"
            fill="#8155ff"
            fillOpacity={0.42}
            isAnimationActive={false}
          />
        </RadarChart>
        <div>
          {d.dims.map(([k, x, r]) => (
            <div className="case" key={k}>
              <div className="line">
                {k} <b>{x}/100</b>
              </div>
              <small>{r}</small>
            </div>
          ))}
        </div>
      </div>
      <p>
        Prerequisites to check · {a.p.tags || a.p.algorithm || "Undeclared"}.
        The midpoint rounds 400 + 3 × the sum of these six heuristic weights to
        the nearest hundred. A proposal outside ±200 merits review. Missing
        evidence reduces confidence. No historical calibration.
      </p>
    </article>
  );
}
