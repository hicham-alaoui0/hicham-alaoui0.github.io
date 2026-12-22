/**
 * Animated SVG visuals for the dark project cards.
 * Mostly illustrative — they explain each system at a glance; they are not live data.
 * Exception: EvalsViz plots real results (llm-evalkit case study on methodology-rag).
 * Animations are pure CSS (see globals.css: .flow .draw .fade-in .glow .bar-grow .bar-grow-x)
 * and pause until the card scrolls into view (VizPanel sets data-inview).
 */
import TailChart from "@/components/TailChart";
import type { VizKey } from "@/lib/data";

const W = 560;
const H = 200;
const mono = "IBM Plex Mono, ui-monospace, monospace";
const CORAL = "#ff7759";
const CORAL_SOFT = "#ffad9b";
const DIM = "rgba(255,255,255,0.22)";
const TXT = "rgba(255,255,255,0.55)";

function Label({ x, y, children, anchor = "start", fill = TXT, className = "" }: {
  x: number;
  y: number;
  children: React.ReactNode;
  anchor?: "start" | "middle" | "end";
  fill?: string;
  className?: string;
}) {
  return (
    <text className={`viz-text ${className}`} x={x} y={y} textAnchor={anchor} fontFamily={mono} fontSize={10} fill={fill} letterSpacing="0.04em">
      {children}
    </text>
  );
}

/**
 * When the drawing is small (phones, the tablet column) it is cropped to `small.w` units from `small.x`, its labels
 * are set at `small.text` and `viz-note` labels are dropped, so it stays readable (.viz-frame in globals.css).
 */
function Frame({ label, small, children }: {
  label: string;
  small?: { x?: number; w?: number; text?: number };
  children: React.ReactNode;
}) {
  const vars = { "--x": small?.x ?? 0, "--w": small?.w ?? W, "--text": `${small?.text ?? 13}px` } as React.CSSProperties;
  return (
    <div className="viz-frame">
      <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg h-auto w-full" style={vars} role="img" aria-label={label}>
        {children}
      </svg>
    </div>
  );
}

const toPath = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

/* ── Agents → skills ─────────────────────────────────────────────── */
function AgentsViz() {
  const agents = ["rebalance", "review", "data", "reporting", "design"];
  const ay = (i: number) => 44 + i * 30;
  const cols = 8;
  const skill = (k: number) => ({ x: 340 + (k % cols) * 28, y: 40 + Math.floor(k / cols) * 25 });
  const active: [number, number][] = [[0, 3], [0, 10], [1, 14], [2, 20], [2, 27], [3, 33], [4, 38], [4, 45]];
  const hot = new Set(active.map(([, s]) => s));
  return (
    <Frame small={{ x: 138, w: 412, text: 12 }} label="Illustration: an analyst task is routed to 5 agents, which call a subset of 46 skills.">
      <Label x={20} y={22}>TASK</Label>
      <Label x={150} y={22}>5 AGENTS</Label>
      <Label x={340} y={22}>46 SKILLS</Label>

      {agents.map((_, i) => (
        <path key={`t${i}`} className="flow" d={`M 56 104 C 100 104, 110 ${ay(i)}, 150 ${ay(i)}`} fill="none" stroke="rgba(255,255,255,0.3)" />
      ))}
      {active.map(([a, s], i) => {
        const p = skill(s);
        return (
          <path
            key={`a${i}`}
            className="flow"
            style={{ animationDelay: `${i * 0.15}s` }}
            d={`M 250 ${ay(a)} C 295 ${ay(a)}, 300 ${p.y}, ${p.x - 5} ${p.y}`}
            fill="none"
            stroke="rgba(255,119,89,0.55)"
          />
        );
      })}

      <circle cx={40} cy={104} r={16} fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" />
      <circle className="glow" cx={40} cy={104} r={4} fill={CORAL} />

      {agents.map((a, i) => (
        <g key={a} className="fade-in" style={{ animationDelay: `${0.2 + i * 0.1}s` }}>
          <rect x={150} y={ay(i) - 10} width={100} height={20} rx={4} fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.25)" />
          <Label x={200} y={ay(i) + 3.5} anchor="middle" fill="rgba(255,255,255,0.8)">{a}</Label>
        </g>
      ))}

      {Array.from({ length: 46 }, (_, k) => {
        const p = skill(k);
        const on = hot.has(k);
        return (
          <circle
            key={k}
            className={on ? "glow" : "fade-in"}
            style={{ animationDelay: `${on ? (k % 5) * 0.3 : 0.3 + k * 0.015}s` }}
            cx={p.x}
            cy={p.y}
            r={on ? 5 : 4}
            fill={on ? CORAL : DIM}
          />
        );
      })}
    </Frame>
  );
}

/* ── Aloi: figures in the answer are looked up in the tool result ──
   Values are from the recorded run in lib/aloi-recording.ts (FRED, 8 Oct 2026). */
function AloiViz() {
  const rows = [
    { k: "1Y", v: "4.44" },
    { k: "2Y", v: "4.75", hit: true },
    { k: "5Y", v: "4.99" },
    { k: "10Y", v: "5.22", hit: true },
    { k: "20Y", v: "5.64" },
    { k: "30Y", v: "5.60" },
  ];
  const ry = (i: number) => 34 + i * 24;
  const chips = [
    { text: "4.75%", y: 58, row: 1 },
    { text: "5.22%", y: 106, row: 3 },
  ];
  return (
    <Frame small={{ x: 158, w: 402, text: 12 }} label="From a recorded run: the two percentages in the model's answer are looked up in the yield-curve data the tool returned, and both are found.">
      <Label x={10} y={22}>ANSWER</Label>
      <Label x={168} y={22}>FIGURES</Label>
      <Label x={330} y={22}>TOOL RESULT</Label>

      <rect x={10} y={36} width={140} height={96} rx={6} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.18)" />
      <Label className="viz-note" x={20} y={58} fill="rgba(255,255,255,0.85)">…the 10Y-2Y spread</Label>
      <Label className="viz-note" x={20} y={74} fill="rgba(255,255,255,0.85)">was +47 bp (10Y</Label>
      <Label className="viz-note" x={20} y={90} fill="rgba(255,255,255,0.85)">5.22% vs 2Y 4.75%),</Label>
      <Label className="viz-note" x={20} y={106} fill="rgba(255,255,255,0.85)">up from +41 bp a</Label>
      <Label className="viz-note" x={20} y={122} fill="rgba(255,255,255,0.85)">month earlier…</Label>

      {chips.map((c, i) => (
        <g key={c.text}>
          <path className="flow" d={`M 150 ${c.y + 9} L 166 ${c.y + 9}`} stroke="rgba(255,255,255,0.4)" />
          <g className="fade-in" style={{ animationDelay: `${0.3 + i * 0.2}s` }}>
            <rect x={168} y={c.y} width={58} height={18} rx={4} fill="rgba(255,119,89,0.1)" stroke="rgba(255,119,89,0.6)" />
            <Label x={197} y={c.y + 12.5} anchor="middle" fill={CORAL_SOFT}>{c.text}</Label>
          </g>
          <path
            className="flow"
            style={{ animationDelay: `${i * 0.2}s` }}
            d={`M 226 ${c.y + 9} C 274 ${c.y + 9}, 284 ${ry(c.row) + 9}, 326 ${ry(c.row) + 9}`}
            fill="none"
            stroke="rgba(255,119,89,0.55)"
          />
        </g>
      ))}

      {rows.map((r, i) => (
        <g key={r.k} className="fade-in" style={{ animationDelay: `${0.1 + i * 0.07}s` }}>
          <rect
            x={330}
            y={ry(i)}
            width={150}
            height={18}
            rx={3}
            fill={r.hit ? "rgba(255,119,89,0.14)" : "rgba(255,255,255,0.05)"}
            stroke={r.hit ? "rgba(255,119,89,0.55)" : "rgba(255,255,255,0.14)"}
          />
          <Label x={342} y={ry(i) + 12.5} fill={r.hit ? "rgba(255,255,255,0.9)" : TXT}>{r.k}</Label>
          <Label x={468} y={ry(i) + 12.5} anchor="end" fill={r.hit ? CORAL_SOFT : TXT}>{r.v}</Label>
          {r.hit && (
            <text className="fade-in" style={{ animationDelay: `${1 + i * 0.1}s` }} x={494} y={ry(i) + 13} fontFamily={mono} fontSize={12} fill={CORAL}>
              ✓ found
            </text>
          )}
        </g>
      ))}

      <Label className="viz-note" x={10} y={190} fill="rgba(255,255,255,0.4)">a figure with no source is flagged, never passed on quietly</Label>
    </Frame>
  );
}

/* ── AgentDeck: an agent asks, the island (or the phone) answers ──── */
function IslandViz() {
  const agents = [
    { name: "claude code", line: "needs a yes", waiting: true },
    { name: "codex", line: "editing 3 files…", waiting: false },
  ];
  const ay = (i: number) => 46 + i * 62;
  return (
    <Frame small={{ x: 188, w: 372, text: 11 }} label="Illustration: an agent's permission request goes to the island on the PC and, sealed, to the phone. Allow from either one goes back to the agent.">
      <Label x={10} y={22}>AGENTS</Label>
      <Label x={280} y={22} anchor="middle">ISLAND · ON THE PC</Label>
      <Label x={500} y={22} anchor="middle">PHONE</Label>

      {agents.map((a, i) => (
        <g key={a.name} className="fade-in" style={{ animationDelay: `${0.1 + i * 0.12}s` }}>
          <rect
            x={10}
            y={ay(i)}
            width={132}
            height={44}
            rx={6}
            fill="rgba(255,255,255,0.06)"
            stroke={a.waiting ? "rgba(255,119,89,0.55)" : "rgba(255,255,255,0.18)"}
          />
          <circle className={a.waiting ? "glow" : undefined} cx={24} cy={ay(i) + 15} r={3.5} fill={a.waiting ? CORAL : DIM} />
          <Label x={34} y={ay(i) + 18.5} fill="rgba(255,255,255,0.85)">{a.name}</Label>
          <Label x={20} y={ay(i) + 34} fill={a.waiting ? CORAL_SOFT : TXT}>{a.line}</Label>
        </g>
      ))}

      {/* the question travels to the island, the answer travels back */}
      <path className="flow" d="M 142 60 C 172 60, 176 96, 200 96" fill="none" stroke="rgba(255,255,255,0.4)" />
      <path
        className="flow"
        style={{ animationDirection: "reverse", animationDelay: "0.4s" }}
        d="M 142 78 C 166 78, 172 128, 200 128"
        fill="none"
        stroke="rgba(255,119,89,0.6)"
      />
      <Label x={150} y={148} fill={CORAL_SOFT}>allow</Label>

      {/* the island: a pill at the top of the screen, and the request that drops from it */}
      <rect x={219} y={32} width={124} height={20} rx={10} fill="#000" stroke="rgba(255,255,255,0.3)" />
      <circle cx={236} cy={42} r={4} fill={CORAL} className="glow" />
      <circle cx={248} cy={42} r={4} fill="rgba(255,255,255,0.35)" />
      <Label x={260} y={45.5} fill="rgba(255,255,255,0.85)">1 needs you</Label>

      <g className="fade-in" style={{ animationDelay: "0.5s" }}>
        <rect x={200} y={60} width={160} height={98} rx={10} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.22)" />
        <Label x={212} y={80} fill="rgba(255,255,255,0.9)">webshop wants to run</Label>
        <rect x={212} y={88} width={136} height={20} rx={4} fill="rgba(0,0,0,0.45)" />
        <Label x={220} y={101.5} fill="rgba(255,255,255,0.8)">npm test</Label>
        <Label x={212} y={122} fill={TXT}>medium risk · 12s</Label>
        <rect x={212} y={130} width={64} height={20} rx={6} fill="rgba(255,255,255,0.08)" />
        <Label x={244} y={143.5} anchor="middle" fill={TXT}>deny</Label>
        <rect className="glow" x={284} y={130} width={64} height={20} rx={6} fill={CORAL} />
        <Label x={316} y={143.5} anchor="middle" fill="#17171c">allow</Label>
      </g>

      {/* the same request, sealed, on the phone */}
      <path className="flow" style={{ animationDelay: "0.2s" }} d="M 360 108 L 448 108" fill="none" stroke="rgba(255,255,255,0.4)" />
      <Label x={404} y={100} anchor="middle" fill={TXT}>sealed</Label>
      <g className="fade-in" style={{ animationDelay: "0.8s" }}>
        <rect x={452} y={32} width={96} height={136} rx={14} fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.3)" />
        <rect x={460} y={41} width={80} height={31} rx={7} fill="rgba(255,255,255,0.1)" />
        <Label x={468} y={53.5} fill="rgba(255,255,255,0.85)">AgentDeck</Label>
        <Label x={468} y={66} fill={TXT}>needs you</Label>
        <circle cx={500} cy={96} r={13} fill="rgba(255,119,89,0.16)" stroke="rgba(255,119,89,0.6)" />
        <circle cx={495.5} cy={94} r={1.8} fill="#fff" />
        <circle cx={504.5} cy={94} r={1.8} fill="#fff" />
        <rect x={462} y={124} width={36} height={16} rx={5} fill="rgba(255,255,255,0.08)" />
        <rect x={502} y={124} width={36} height={16} rx={5} fill="rgba(255,255,255,0.85)" />
        <rect x={488} y={152} width={24} height={3} rx={1.5} fill="rgba(255,255,255,0.3)" />
      </g>

      <Label className="viz-note" x={10} y={190} fill="rgba(255,255,255,0.4)">not running? the agent asks in its own terminal, as before</Label>
    </Frame>
  );
}

/* ── RAG: hybrid retrieve → answer → cite ────────────────────────── */
function RagViz() {
  const chunks = [
    { p: "p.14 §3.2", s: 0.91 },
    { p: "p.15 §3.3", s: 0.87 },
    { p: "p.41 §7.1", s: 0.82 },
    { p: "p.9  §2.4", s: 0.58 },
    { p: "p.63 §9.0", s: 0.37 },
  ];
  return (
    <Frame small={{ x: 170, w: 390, text: 11 }} label="Illustration: a question retrieves five document chunks by hybrid search; the top three are cited in the answer.">
      <Label x={10} y={24}>QUERY</Label>
      <Label x={180} y={24}>HYBRID RETRIEVAL</Label>
      <Label x={410} y={24}>ANSWER</Label>

      <rect x={10} y={62} width={140} height={76} rx={6} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.18)" />
      <Label x={22} y={86} fill="rgba(255,255,255,0.85)">Max weight per</Label>
      <Label x={22} y={102} fill="rgba(255,255,255,0.85)">stock in the</Label>
      <Label x={22} y={118} fill="rgba(255,255,255,0.85)">index at rebal?</Label>
      <path className="flow" d="M 150 100 L 176 100" stroke="rgba(255,255,255,0.4)" />

      {chunks.map((c, i) => {
        const y = 42 + i * 28;
        const top = i < 3;
        return (
          <g key={c.p}>
            <Label x={180} y={y + 11} fill={top ? "rgba(255,255,255,0.8)" : TXT}>{c.p}</Label>
            <rect
              className="bar-grow-x"
              style={{ animationDelay: `${0.3 + i * 0.12}s` }}
              x={250}
              y={y}
              width={c.s * 110}
              height={14}
              rx={2}
              fill={top ? CORAL : DIM}
            />
            <Label x={366} y={y + 11} fill={top ? CORAL_SOFT : TXT}>{c.s.toFixed(2)}</Label>
            {top && (
              <path className="flow" style={{ animationDelay: `${i * 0.2}s` }} d={`M 396 ${y + 7} C 405 ${y + 7}, 400 100, 408 100`} fill="none" stroke="rgba(255,119,89,0.5)" />
            )}
          </g>
        );
      })}

      <rect className="fade-in" style={{ animationDelay: "0.9s" }} x={410} y={52} width={140} height={96} rx={6} fill="rgba(255,119,89,0.08)" stroke="rgba(255,119,89,0.45)" />
      <g className="fade-in" style={{ animationDelay: "1.1s" }}>
        <Label x={422} y={76} fill="rgba(255,255,255,0.9)">Capped at 10%</Label>
        <Label x={422} y={92} fill="rgba(255,255,255,0.9)">per constituent</Label>
        <Label x={422} y={108} fill="rgba(255,255,255,0.9)">at each rebal.</Label>
        <Label x={422} y={130} fill={CORAL}>[p.14] [p.15]</Label>
      </g>
      <Label x={550} y={190} anchor="end" fill={TXT}>no evidence → “not found”</Label>
    </Frame>
  );
}

/* ── Evals: which changes were real? (actual llm-evalkit result) ──── */
function EvalsViz() {
  // methodology-rag decisions re-analysed with llm-evalkit: change in points, exact McNemar p
  const rows = [
    { name: "answer model", d: 11.9, p: "0.003" },
    { name: "bge reranker", d: 6.8, p: "0.13" },
    { name: "MiniLM reranker", d: 5.1, p: "0.21" },
    { name: "bge-m3 embeddings", d: 3.4, p: "0.45" },
    { name: "query rewrite", d: -0.8, p: "1.0" },
    { name: "prompt v2", d: -7.9, p: "0.053" },
    { name: "prompt v3", d: -8.7, p: "0.061" },
  ];
  const zero = 320;
  const scale = 9; // px per point
  return (
    <Frame small={{ text: 15 }} label="Seven design changes in a RAG project, as points gained or lost with their p-values; only the answer-model change is statistically significant.">
      <Label x={10} y={22}>CHANGE</Label>
      <Label x={zero} y={22} anchor="middle">Δ POINTS</Label>
      <Label x={550} y={22} anchor="end">P</Label>
      <line x1={zero} x2={zero} y1={32} y2={186} stroke="rgba(255,255,255,0.25)" />

      {rows.map((r, i) => {
        const y = 38 + i * 21;
        const sig = r.d > 0 && r.p === "0.003";
        const w = Math.abs(r.d) * scale;
        return (
          <g key={r.name}>
            <Label x={10} y={y + 10} fill={sig ? "rgba(255,255,255,0.9)" : TXT}>{r.name}</Label>
            <rect
              className="bar-grow-x"
              style={{ animationDelay: `${0.2 + i * 0.1}s`, transformOrigin: r.d < 0 ? "right" : "left" }}
              x={r.d < 0 ? zero - w : zero}
              y={y}
              width={w}
              height={13}
              rx={2}
              fill={sig ? CORAL : DIM}
            />
            <Label x={r.d < 0 ? zero - w - 6 : zero + w + 6} y={y + 10} anchor={r.d < 0 ? "end" : "start"} fill={sig ? CORAL_SOFT : TXT}>
              {`${r.d > 0 ? "+" : ""}${r.d}`}
            </Label>
            <Label x={550} y={y + 10} anchor="end" fill={sig ? CORAL : TXT}>{r.p}</Label>
          </g>
        );
      })}
      <Label x={10} y={196} fill="rgba(255,255,255,0.4)">only p &lt; 0.05 counts as a real gain</Label>
    </Frame>
  );
}

/* ── ERP Copilot: a question passes the guard, a DELETE does not ──── */
function ErpViz() {
  const MINT = "#7ddba3";
  return (
    <Frame small={{ x: 0, w: 356, text: 11 }} label="Illustration: a finance question passes the read-only guard and reads an approved view; a DELETE is stopped at the guard and never reaches the database.">
      <Label x={10} y={22}>QUESTION</Label>
      <Label x={280} y={22} anchor="middle">READ-ONLY GUARD</Label>
      <Label x={550} y={22} anchor="end">APPROVED VIEWS</Label>

      {/* allowed: a finance question */}
      <rect x={10} y={40} width={160} height={50} rx={6} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.18)" />
      <Label x={22} y={61} fill="rgba(255,255,255,0.85)">Who is most overdue</Label>
      <Label x={22} y={77} fill="rgba(255,255,255,0.85)">past 60 days?</Label>
      <path className="flow" d="M 170 65 L 214 65" stroke="rgba(255,255,255,0.4)" />
      <rect x={214} y={50} width={132} height={30} rx={15} fill="rgba(125,219,163,0.1)" stroke="rgba(125,219,163,0.55)" />
      <Label x={280} y={69} anchor="middle" fill={MINT}>ar_aging() ✓</Label>
      <path className="flow" style={{ animationDelay: "0.3s" }} d="M 346 65 L 390 65" stroke="rgba(255,255,255,0.4)" />
      <rect className="fade-in" style={{ animationDelay: "0.6s" }} x={390} y={40} width={160} height={50} rx={6} fill="rgba(255,119,89,0.08)" stroke="rgba(255,119,89,0.45)" />
      <g className="fade-in" style={{ animationDelay: "0.8s" }}>
        <Label x={402} y={61} fill="rgba(255,255,255,0.9)">Griffin-Stafford</Label>
        <Label x={402} y={77} fill={CORAL}>$33,639.41 · SQL shown</Label>
      </g>

      {/* blocked: a write */}
      <rect x={10} y={112} width={160} height={50} rx={6} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" />
      <Label x={22} y={133}>DELETE FROM</Label>
      <Label x={22} y={149}>dbo.arinvc</Label>
      <path className="flow" style={{ animationDelay: "0.5s" }} d="M 170 137 L 214 137" stroke="rgba(255,119,89,0.5)" />
      <rect className="fade-in" style={{ animationDelay: "0.9s" }} x={214} y={122} width={132} height={30} rx={15} fill="rgba(255,119,89,0.12)" stroke="rgba(255,119,89,0.6)" />
      <Label x={280} y={141} anchor="middle" fill={CORAL}>✕ blocked</Label>
      <line x1={354} y1={137} x2={390} y2={137} stroke={DIM} strokeDasharray="3 4" />
      <Label x={402} y={133}>never reaches</Label>
      <Label x={402} y={149}>the database</Label>

      <Label x={10} y={190} fill="rgba(255,255,255,0.4)">login: SELECT on approved views only<tspan className="viz-note"> · every attempt logged</tspan></Label>
    </Frame>
  );
}

/* ── Equity curve: strategy vs benchmark ─────────────────────────── */
function EquityViz() {
  const n = 60;
  let s = 100;
  let b = 100;
  const S: number[] = [s];
  const B: number[] = [b];
  for (let i = 1; i < n; i++) {
    s *= 1 + 0.0018 + 0.011 * Math.sin(i * 1.7) + 0.007 * Math.sin(i * 0.53 + 1);
    b *= 1 + 0.0011 + 0.01 * Math.sin(i * 1.7 + 0.4) + 0.006 * Math.sin(i * 0.41);
    S.push(s);
    B.push(b);
  }
  const all = [...S, ...B];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const x = (i: number) => 20 + (i * 470) / (n - 1);
  const y = (v: number) => 165 - ((v - lo) / (hi - lo)) * 125;
  const sp: [number, number][] = S.map((v, i) => [x(i), y(v)]);
  const bp: [number, number][] = B.map((v, i) => [x(i), y(v)]);
  const area = `${toPath(sp)} L ${x(n - 1)} 170 L ${x(0)} 170 Z`;
  return (
    <Frame label="Illustration: the paper portfolio's equity curve ends above its benchmark.">
      <defs>
        <linearGradient id="eqfill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={CORAL} stopOpacity="0.22" />
          <stop offset="1" stopColor={CORAL} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={20} x2={520} y1={170} y2={170} stroke="rgba(255,255,255,0.15)" />
      <path className="fade-in" style={{ animationDelay: "1.2s" }} d={area} fill="url(#eqfill)" />
      <path className="draw" pathLength={1} d={toPath(bp)} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={1.5} />
      <path className="draw" pathLength={1} d={toPath(sp)} fill="none" stroke={CORAL} strokeWidth={2} />
      <circle className="glow" cx={sp[n - 1][0]} cy={sp[n - 1][1]} r={4} fill={CORAL} />
      <Label x={498} y={sp[n - 1][1] + 4} fill={CORAL}>+11.4%</Label>
      <Label x={498} y={bp[n - 1][1] + 4} fill={TXT}>+7.2%</Label>
      <Label x={20} y={24} fill={CORAL}>— strategy</Label>
      <Label x={110} y={24}>— benchmark</Label>
      <Label x={520} y={190} anchor="end" fill="rgba(255,255,255,0.35)">6 months · paper trading</Label>
    </Frame>
  );
}

/* ── Training loss ───────────────────────────────────────────────── */
function LossViz() {
  const n = 50;
  const train = Array.from({ length: n + 1 }, (_, i) => 1.25 + 2.95 * Math.exp(-i / 8) + 0.04 * Math.sin(i * 1.9));
  const val = Array.from({ length: n + 1 }, (_, i) => 1.46 + 2.8 * Math.exp(-i / 8.5) + 0.03 * Math.sin(i * 1.3 + 1));
  const x = (i: number) => 50 + (i * 470) / n;
  const y = (v: number) => 165 - ((v - 1) / 3.5) * 130;
  return (
    <Frame label="Illustration: training and validation loss curves falling, ending at a validation loss of 1.47.">
      {[1.5, 2.5, 3.5, 4.5].map((v) => (
        <g key={v}>
          <line x1={50} x2={520} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.07)" />
          <Label x={42} y={y(v) + 3} anchor="end" fill="rgba(255,255,255,0.35)">{v.toFixed(1)}</Label>
        </g>
      ))}
      <path className="draw" pathLength={1} d={toPath(train.map((v, i) => [x(i), y(v)]))} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={1.5} />
      <path className="draw" pathLength={1} style={{ animationDelay: "0.5s" }} d={toPath(val.map((v, i) => [x(i), y(v)]))} fill="none" stroke={CORAL} strokeWidth={2} />
      <circle className="glow" cx={x(n)} cy={y(val[n])} r={4} fill={CORAL} />
      <Label x={520} y={y(val[n]) - 12} anchor="end" fill={CORAL}>VAL LOSS 1.47</Label>
      <Label x={60} y={24} fill="rgba(255,255,255,0.6)">— train</Label>
      <Label x={130} y={24} fill={CORAL}>— val</Label>
      <Label x={520} y={190} anchor="end" fill="rgba(255,255,255,0.35)">steps → 5,000</Label>
      <Label x={60} y={190} fill="rgba(255,255,255,0.35)">10.8M params</Label>
    </Frame>
  );
}

/* ── Rebalancing runs grid ───────────────────────────────────────── */
function RunsViz() {
  const rows = 7;
  const cols = 12;
  const months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  return (
    <Frame label="Illustration: a grid of monthly rebalancing runs per index, mostly OK, with a few warnings and exceptions flagged.">
      {months.map((m, c) => (
        <Label key={c} x={86 + c * 38} y={24} anchor="middle" fill="rgba(255,255,255,0.35)">{m}</Label>
      ))}
      {Array.from({ length: rows }, (_, r) => (
        <g key={r}>
          <Label x={12} y={44 + r * 20} fill="rgba(255,255,255,0.4)">{`IDX-0${r + 1}`}</Label>
          {Array.from({ length: cols }, (_, c) => {
            const exc = (r * 5 + c * 3) % 23 === 0 && c > 0;
            const warn = !exc && (r * 7 + c * 2) % 11 === 0;
            const live = c === cols - 1;
            return (
              <rect
                key={c}
                className={live ? "glow" : "fade-in"}
                style={{ animationDelay: live ? `${r * 0.2}s` : `${0.2 + c * 0.06 + r * 0.02}s` }}
                x={70 + c * 38}
                y={34 + r * 20}
                width={32}
                height={14}
                rx={2}
                fill={live ? "transparent" : exc ? CORAL : warn ? "rgba(255,173,155,0.45)" : "rgba(255,255,255,0.14)"}
                stroke={live ? "rgba(255,255,255,0.5)" : "none"}
                strokeDasharray={live ? "3 2" : undefined}
              />
            );
          })}
        </g>
      ))}
      <rect x={70} y={184} width={10} height={8} rx={1} fill="rgba(255,255,255,0.14)" />
      <Label x={86} y={191}>ok</Label>
      <rect x={120} y={184} width={10} height={8} rx={1} fill="rgba(255,173,155,0.45)" />
      <Label x={136} y={191}>warning</Label>
      <rect x={200} y={184} width={10} height={8} rx={1} fill={CORAL} />
      <Label x={216} y={191}>exception caught</Label>
      <Label x={522} y={191} anchor="end">running ▸</Label>
    </Frame>
  );
}

/* ── Pricing: ranked promo actions vs margin floor ───────────────── */
function PricingViz() {
  const acts = [
    { a: "−10% · coffee", v: 18.4 },
    { a: "bundle · snacks", v: 14.9 },
    { a: "−15% · dairy", v: 12.2 },
    { a: "2-for-1 · juice", v: 9.8 },
    { a: "−20% · bakery", v: 4.1 },
    { a: "−25% · frozen", v: -1.4 },
  ];
  const zero = 200;
  const k = 16;
  const floor = 6;
  return (
    <Frame label="Illustration: promotion actions ranked by expected margin uplift; actions above the margin floor are recommended.">
      <Label x={12} y={22}>PROMO ACTION</Label>
      <Label x={zero} y={22}>EXPECTED MARGIN UPLIFT (k€)</Label>
      <line x1={zero} x2={zero} y1={32} y2={172} stroke="rgba(255,255,255,0.25)" />
      <line x1={zero + floor * k} x2={zero + floor * k} y1={32} y2={172} stroke={CORAL_SOFT} strokeDasharray="4 4" />
      <Label x={zero + floor * k + 4} y={186} fill={CORAL_SOFT}>margin floor</Label>
      {acts.map((d, i) => {
        const yy = 36 + i * 23;
        const ok = d.v >= floor;
        const w = Math.abs(d.v) * k;
        return (
          <g key={d.a}>
            <Label x={zero - 32} y={yy + 11} anchor="end" fill={ok ? "rgba(255,255,255,0.85)" : TXT}>{d.a}</Label>
            <rect
              className="bar-grow-x"
              style={{ animationDelay: `${0.3 + i * 0.1}s` }}
              x={d.v >= 0 ? zero : zero - w}
              y={yy}
              width={w}
              height={15}
              rx={2}
              fill={ok ? CORAL : DIM}
            />
            <Label x={(d.v >= 0 ? zero + w : zero) + 6} y={yy + 11} fill={ok ? CORAL_SOFT : TXT}>
              {d.v > 0 ? `+${d.v}` : d.v}
            </Label>
          </g>
        );
      })}
    </Frame>
  );
}

/* ── CO2 drivers ─────────────────────────────────────────────────── */
function Co2Viz() {
  const d = [
    { k: "Livestock", v: 41 },
    { k: "Fertilizer", v: 27 },
    { k: "Energy use", v: 14 },
    { k: "Land use", v: 11 },
    { k: "Other", v: 7 },
  ];
  const zero = 130;
  const k = 7.5;
  return (
    <Frame label="Illustration: share of emissions variance by driver; livestock and fertilizer together explain 68%.">
      <Label x={12} y={22}>DRIVER</Label>
      <Label x={zero} y={22}>SHARE OF VARIANCE EXPLAINED</Label>
      {d.map((r, i) => {
        const yy = 38 + i * 28;
        const top = i < 2;
        return (
          <g key={r.k}>
            <Label x={zero - 10} y={yy + 12} anchor="end" fill={top ? "rgba(255,255,255,0.85)" : TXT}>{r.k}</Label>
            <rect className="bar-grow-x" style={{ animationDelay: `${0.3 + i * 0.12}s` }} x={zero} y={yy} width={r.v * k} height={17} rx={2} fill={top ? CORAL : DIM} />
            <Label x={zero + r.v * k + 8} y={yy + 12} fill={top ? CORAL_SOFT : TXT}>{`${r.v}%`}</Label>
          </g>
        );
      })}
      <path className="fade-in" style={{ animationDelay: "1s" }} d="M 470 40 L 480 40 L 480 83 L 470 83" fill="none" stroke={CORAL} />
      <text className="fade-in" style={{ animationDelay: "1.1s" }} x={488} y={67} fontFamily="Space Grotesk, sans-serif" fontSize={22} fill={CORAL}>
        68%
      </text>
    </Frame>
  );
}

export default function Viz({ kind }: { kind: VizKey }) {
  switch (kind) {
    case "tail":
      return <TailChart />;
    case "agents":
      return <AgentsViz />;
    case "aloi":
      return <AloiViz />;
    case "island":
      return <IslandViz />;
    case "rag":
      return <RagViz />;
    case "evals":
      return <EvalsViz />;
    case "erp":
      return <ErpViz />;
    case "equity":
      return <EquityViz />;
    case "loss":
      return <LossViz />;
    case "runs":
      return <RunsViz />;
    case "pricing":
      return <PricingViz />;
    case "co2":
      return <Co2Viz />;
  }
}
