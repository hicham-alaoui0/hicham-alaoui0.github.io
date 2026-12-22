/**
 * The truth behind the balance figure: paired comparisons from the llm-evalkit case study
 * (case_study/RESULTS.md), re-scored on methodology-rag's dev questions.
 *
 * Every question gets one of four outcomes when two versions answer it: both right, both wrong,
 * only A right, only B right. The exact McNemar test looks only at the last two. Everything the
 * figure shows (coins, rack, beam angle, needle, readout, the narration) is computed here.
 */

export interface Decision {
  /** Short name for the readout. */
  name: string;
  /** The two versions compared. */
  a: string;
  b: string;
  metric: "accuracy" | "recall@6";
  /** Questions in the comparison: 126 dev questions, 118 of them answerable (recall needs a gold page). */
  n: number;
  aRight: number;
  bRight: number;
  aOnly: number;
  bOnly: number;
}

// counts from RESULTS.md: A and B rates times n, and the "A-only / B-only right" column
export const DECISIONS: Decision[] = [
  { name: "Answer model", a: "qwen2.5:3b", b: "qwen3:4b-instruct", metric: "accuracy", n: 126, aRight: 88, bRight: 103, aOnly: 4, bOnly: 19 },
  { name: "Prompt v2", a: "prompt v1", b: "prompt v2, stricter citations", metric: "accuracy", n: 126, aRight: 88, bRight: 78, aOnly: 16, bOnly: 6 },
  { name: "Prompt v3", a: "prompt v1", b: "prompt v3, answer first", metric: "accuracy", n: 126, aRight: 88, bRight: 77, aOnly: 20, bOnly: 9 },
  { name: "Query rewrite", a: "plain question", b: "query rewrite + citation check", metric: "accuracy", n: 126, aRight: 89, bRight: 88, aOnly: 9, bOnly: 8 },
  { name: "Embeddings", a: "nomic-embed-text", b: "bge-m3", metric: "recall@6", n: 118, aRight: 89, bRight: 93, aOnly: 6, bOnly: 10 },
  { name: "Hybrid + rewrite", a: "hybrid search", b: "hybrid + LLM query rewrite", metric: "recall@6", n: 118, aRight: 99, bRight: 95, aOnly: 6, bOnly: 2 },
  { name: "MiniLM reranker", a: "no reranker", b: "MiniLM-L-6 reranker", metric: "recall@6", n: 118, aRight: 95, bRight: 101, aOnly: 5, bOnly: 11 },
  { name: "bge reranker", a: "no reranker", b: "bge-reranker-base", metric: "recall@6", n: 118, aRight: 95, bRight: 103, aOnly: 7, bOnly: 15 },
  { name: "Reranker swap", a: "MiniLM-L-6", b: "bge-reranker-base", metric: "recall@6", n: 118, aRight: 101, bRight: 103, aOnly: 6, bOnly: 8 },
];

/** Most coins one pan ever holds (prompt v3, 20 on A's side). */
export const SLOTS = Math.max(...DECISIONS.flatMap((d) => [d.aOnly, d.bOnly]));
export const RACK = Math.max(...DECISIONS.map((d) => d.n));

export const bothRight = (d: Decision) => d.aRight - d.aOnly;
export const bothWrong = (d: Decision) => d.n - bothRight(d) - d.aOnly - d.bOnly;

/** What "right" means for this comparison. */
export const rightVerb = (d: Decision) => (d.metric === "accuracy" ? "answered right" : "found the right page");

function choose(n: number, k: number) {
  let out = 1;
  for (let i = 1; i <= k; i++) out = (out * (n - k + i)) / i;
  return out;
}

/** Two-sided exact McNemar p, the same formula as evalkit.stats.mcnemar_exact. */
export function mcnemar(aOnly: number, bOnly: number) {
  const n = aOnly + bOnly;
  if (n === 0) return 1;
  let tail = 0;
  for (let i = 0; i <= Math.min(aOnly, bOnly); i++) tail += choose(n, i);
  return Math.min(1, (2 * tail) / 2 ** n);
}

export const THRESHOLD = 0.05;
/** The beam's travel. The scale is calibrated in p: 0 at p = 1, full travel at p = 0.001. */
export const MOST_TILT = 14;

/** How far the beam tips, in degrees; positive when B's pan (right) goes down. */
export function tiltOf(aOnly: number, bOnly: number) {
  if (aOnly === bOnly) return 0;
  const strength = Math.min(1, Math.log10(1 / mcnemar(aOnly, bOnly)) / 3);
  return Math.sign(bOnly - aOnly) * strength * MOST_TILT;
}

/** Scale marks: p values, and the tilt each sits at. */
export const MARKS = [0.5, 0.2, 0.1, 0.05, 0.01, 0.001].map((p) => ({ p, tilt: (Math.log10(1 / p) / 3) * MOST_TILT, major: p === THRESHOLD }));

export function pText(p: number) {
  if (p >= 0.995) return "1.00";
  if (p >= 0.1) return p.toFixed(2);
  return p.toFixed(4);
}

/** p as a share of the time, for the plain-language verdict. */
export function percentText(p: number) {
  const pc = p * 100;
  if (pc >= 99.5) return "100%";
  if (pc >= 10) return `${Math.round(pc)}%`;
  if (pc >= 1) return `${pc.toFixed(1)}%`;
  return `${pc.toFixed(2)}%`;
}

export const isReal = (aOnly: number, bOnly: number) => mcnemar(aOnly, bOnly) < THRESHOLD;

export function verdictOf(aOnly: number, bOnly: number) {
  if (!isReal(aOnly, bOnly)) return "could be luck";
  return bOnly > aOnly ? "B really better" : "A really better";
}

/** The card's readout, for the counts on the pans right now. */
export function readoutOf(d: Decision, aOnly = d.aOnly, bOnly = d.bOnly) {
  return `${aOnly} vs ${bOnly} · p ${pText(mcnemar(aOnly, bOnly))} · ${verdictOf(aOnly, bOnly)}`;
}

export function spokenOf(d: Decision) {
  const p = mcnemar(d.aOnly, d.bOnly);
  return `${d.name}: A is ${d.a}, B is ${d.b}. Of ${d.n} questions, ${bothRight(d)} both ${rightVerb(d)} and ${bothWrong(d)} both missed; they stay in the rack. Only A ${rightVerb(d)} on ${d.aOnly}, only B on ${d.bOnly}. If A and B were equally good, a split this lopsided would happen ${percentText(p)} of the time: ${verdictOf(d.aOnly, d.bOnly)}.`;
}
