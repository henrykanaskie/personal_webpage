"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { bestMatch, scoreChoice, type Match } from "@/lib/capMatch";
import { spill } from "@/lib/spill";

// ─── Try the solver ─────────────────────────────────────────────────────────
// Example parts and a target. The visitor fills the four slots by hand, then
// sees what the solver picks from the same parts.

const DRAWER = [1, 2.2, 4.7, 10, 22, 33, 47, 68, 100, 150, 220, 330, 470, 1000];
const START_DRAWER = [1, 4.7, 10, 22, 47, 100, 220, 470];
type Slots = [number, number, number, number];
const SLOT_NAMES = ["A", "B", "C", "D"] as const;

const pf = (v: number) => (v > 0 && v < 0.005 ? "under 0.01 pF" : `${+v.toFixed(2)} pF`);
/** Each pair's own mismatch and the pairs against each other: what the solver adds up. */
const between = (m: Match) => Math.floor((Math.abs(m.a + m.c - m.b - m.d) * 100) / (m.a + m.b + m.c + m.d));

/** How far from evenly matched, all together: once within the allowed error, this is what counts. */
const unevenness = (m: Match) => m.mismatchAC + m.mismatchBD + between(m);

/** The network: A beside C, B beside D, the two pairs in a row. */
function Circuit({ m, label }: { m: Match; label: string }) {
  const cap = (x: number, y: number, name: string, v: number) => (
    <g key={name}>
      <path d={`M${x - 40} ${y}H${x - 5}M${x + 5} ${y}H${x + 40}`} />
      <path d={`M${x - 5} ${y - 15}V${y + 15}M${x + 5} ${y - 15}V${y + 15}`} strokeWidth={3} />
      <text x={x} y={y - 22} textAnchor="middle" stroke="none" fill="var(--ink)" fontSize={14} fontWeight={600}>
        {name} {+v.toFixed(2)}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 340 150" role="img" aria-label={label} className="block w-full h-auto" style={{ maxWidth: 360 }} fill="none" stroke="var(--ink-2)" strokeWidth={2} strokeLinecap="round">
      <path d="M8 82H50M50 44V120M130 44V120M130 82H190M190 44V120M270 44V120M270 82H318" />
      <circle cx={8} cy={82} r={3.5} fill="var(--ink)" stroke="none" />
      <circle cx={322} cy={82} r={3.5} fill="var(--ink)" stroke="none" />
      {cap(90, 44, "A", m.a)}
      {cap(90, 120, "C", m.c)}
      {cap(230, 44, "B", m.b)}
      {cap(230, 120, "D", m.d)}
    </svg>
  );
}

function Result({ title, m, target, allowed }: { title: string; m: Match; target: number; allowed: number }) {
  const rows: [string, string, boolean][] = [
    ["Together", pf(m.actual), true],
    ["Off target by", `${pf(Math.abs(m.actual - target))} (${m.inRange ? "allowed" : `over ${allowed}`})`, m.inRange],
    ["A against C", `${m.mismatchAC}% apart`, m.mismatchAC === 0],
    ["B against D", `${m.mismatchBD}% apart`, m.mismatchBD === 0],
    ["One pair against the other", `${between(m)}% apart`, between(m) === 0],
  ];
  return (
    <div className="flex-1 min-w-0">
      <h3 className="m-0 mb-2" style={{ fontSize: "1.05rem", fontWeight: 600 }}>
        {title}
      </h3>
      <Circuit m={m} label={`${title}: A ${m.a}, C ${m.c}, B ${m.b}, D ${m.d} picofarads`} />
      <dl className="m-0 mt-3" style={{ fontSize: "0.95rem" }}>
        {rows.map(([k, v, good]) => (
          <div key={k} className="flex justify-between gap-4 py-1.5" style={{ borderTop: "1px solid var(--hair)" }}>
            <dt style={{ color: "var(--ink-2)" }}>{k}</dt>
            <dd className="m-0 text-right" style={{ fontWeight: good ? 600 : 500, color: "var(--ink)" }}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const field: React.CSSProperties = {
  fontSize: 16,
  color: "var(--ink)",
  background: "color-mix(in srgb, var(--paper) 70%, transparent)",
  border: "1px solid var(--ink-3)",
  borderRadius: 10,
  padding: "9px 10px",
  minHeight: 44,
  width: "100%",
};

/** A number being typed: the text is kept as typed, the last good value is used. */
function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const n = Number(text);
  const ok = text.trim() !== "" && Number.isFinite(n) && n >= min && n <= max;
  return (
    <div style={{ width: 150 }}>
      <label htmlFor={id} className="block mb-1" style={{ fontSize: "0.92rem", fontWeight: 500 }}>
        {label}
      </label>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={text}
        aria-invalid={!ok}
        aria-describedby={ok ? undefined : `${id}-e`}
        onChange={(e) => {
          setText(e.target.value);
          const v = Number(e.target.value);
          if (e.target.value.trim() !== "" && Number.isFinite(v) && v >= min && v <= max) onChange(v);
        }}
        style={{ ...field, borderColor: ok ? "var(--ink-3)" : "#c8102e" }}
      />
      {!ok && (
        <p id={`${id}-e`} role="alert" className="!m-0 !mt-1" style={{ fontSize: "0.85rem", color: "var(--ink)" }}>
          A number from {min} to {max}. Still using {value}.
        </p>
      )}
    </div>
  );
}

export default function CapDemo() {
  const [target, setTarget] = useState(13.81);
  const [allowed, setAllowed] = useState(3);
  const [drawer, setDrawer] = useState(START_DRAWER);
  const [slots, setSlots] = useState<Slots>([22, 22, 4.7, 10]);
  const [solved, setSolved] = useState(false);
  const answer = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!solved) return;
    answer.current?.focus({ preventScroll: true });
    // its scroll margin keeps it clear of the pop-up's title, which stays at the top
    answer.current?.scrollIntoView({ block: "nearest" });
  }, [solved]);
  const id = useId();

  // A slot whose part was taken out of the drawer uses the nearest one left
  const inDrawer = (v: number) => (drawer.includes(v) ? v : drawer.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)));
  const mine = slots.map(inDrawer) as Slots;
  const byHand = scoreChoice(mine, target, allowed);
  const best = useMemo(() => bestMatch(drawer, target, allowed), [drawer, target, allowed]);

  const toggle = (v: number) => setDrawer((d) => (d.includes(v) ? (d.length > 1 ? d.filter((x) => x !== v) : d) : [...d, v].sort((a, b) => a - b)));
  const gap = best ? byHand.score - best.score : 0;
  const verdict = !best
    ? ""
    : gap <= 0
      ? best.inRange
        ? "Your selection is the best possible with these parts."
        : "No combination of these parts is within the allowed error. Your selection is the best compromise between distance and matching."
      : byHand.inRange && best.inRange
        ? unevenness(best) < unevenness(byHand)
          ? "Both are within the allowed error. The solver's parts are more evenly matched."
          : "Both are within the allowed error. The solver's set is closer to the target."
        : best.inRange
          ? "Your selection is outside the allowed error. The solver found one within it."
          : "No combination of these parts is within the allowed error. The solver shows its best compromise between distance and matching.";

  return (
    <div className="mt-6 rounded-2xl p-4 md:p-6" style={{ border: "1px solid var(--hair)", background: "color-mix(in srgb, var(--paper) 55%, transparent)", color: "var(--ink)" }}>
      <div className="flex flex-wrap gap-4">
        <NumberField label="Target (pF)" value={target} min={0.5} max={2000} onChange={setTarget} />
        <NumberField label="Allowed error (± pF)" value={allowed} min={0} max={500} onChange={setAllowed} />
      </div>

      <fieldset className="m-0 mt-5 p-0 border-0 min-w-0">
        <legend className="p-0 mb-2" style={{ fontSize: "0.92rem", fontWeight: 500 }}>
          Available parts (pF). Select to add or remove; each can be used more than once.
        </legend>
        <div className="flex flex-wrap gap-2">
          {DRAWER.map((v) => {
            const on = drawer.includes(v);
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(v)}
                className="rounded-full cursor-pointer"
                style={{
                  minWidth: 52,
                  minHeight: 44,
                  padding: "0 12px",
                  fontSize: "0.95rem",
                  fontWeight: on ? 600 : 400,
                  color: on ? "var(--paper)" : "var(--ink-2)",
                  background: on ? "var(--ink)" : "transparent",
                  border: `1px solid ${on ? "var(--ink)" : "var(--ink-3)"}`,
                }}
              >
                {v}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="m-0 mt-5 p-0 border-0 min-w-0">
        <legend className="p-0 mb-2" style={{ fontSize: "0.92rem", fontWeight: 500 }}>
          Your selection
        </legend>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" style={{ maxWidth: 480 }}>
          {SLOT_NAMES.map((name, i) => (
            <div key={name}>
              <label htmlFor={`${id}-${name}`} className="block mb-1" style={{ fontSize: "0.92rem" }}>
                {name}
              </label>
              <select id={`${id}-${name}`} value={mine[i]} onChange={(e) => setSlots(mine.map((s, j) => (j === i ? Number(e.target.value) : s)) as Slots)} style={field}>
                {drawer.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </fieldset>

      {/* Above the two, so it's in view with them; the keyboard goes here from "Run solver" */}
      <p ref={answer} tabIndex={-1} role="status" className="!mb-0 !mt-5 outline-none scroll-mt-20 scroll-mb-4" style={{ fontWeight: 600 }}>
        {solved ? verdict : ""}
      </p>
      <div className="flex flex-col md:flex-row gap-8 mt-5">
        <Result title="Your selection" m={byHand} target={target} allowed={allowed} />
        {solved && best ? (
          <Result title="Solver" m={best} target={target} allowed={allowed} />
        ) : (
          <div className="flex-1 min-w-0 flex flex-col items-start md:items-center justify-center gap-4">
            <p className="!m-0 md:text-center" style={{ maxWidth: "30ch", color: "var(--ink-2)" }}>
              Choose four parts, and then compare your result with the solver&apos;s.
            </p>
            <button type="button" onClick={() => setSolved(true)} className={`${spill("pill", 3)} rounded-full px-6 py-3 font-semibold cursor-pointer`}>
              <span>Run solver</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
