"use client";

import * as React from "react";
import type { Point3, SolidPaths, Tone } from "@/components/iso/iso-kit";
import { IsoFigure, Line, Plate, Solid } from "@/components/iso/react/draw";
import { asksForStillness, follow, spring, useReadout, type Spring } from "@/components/iso/react/live";
import { beamFrame, dropOf, FLYING_COIN, hangOf, HOLE_AT, HOLES, knobPointer, placeAt, slotAt, type BeamFrame } from "./frame";
import { bothRight, bothWrong, DECISIONS, isReal, mcnemar, percentText, readoutOf, rightVerb, SLOTS, spokenOf, tiltOf, type Decision } from "./model";
import { HEIGHT, WIDTH } from "./view";

/* timing, in seconds after a comparison is picked */
const SORT_AT = 1.7; // step 2: the rack sorts into agreements and disagreements
const FLY_AT = 3.6; // step 3: the disagreements fly to their pans
const LIFT = 0.25; // old coins lifting off
const FLY = 0.62; // one token's flight from the rack to above its pan
const ARC = 30; // how high a flight rises, world units
const DROP = 0.3; // the last fall onto the stack
const FALL = 12;
const HOLD = 5; // the tour rests this long on a verdict
const STIFF = 16; // the beam: a lightly damped pendulum, as a real balance swings
const DRAG = 2.6;
const POOL = 16; // flying coins drawn at once
const FIRST_LOOK = 900; // ms after the figure first shows before it plays the first comparison

type Phase = "off" | "in" | "on" | "out";
type Hole = "neutral" | "right" | "wrong" | "a" | "b" | "out" | "none";
type Step = 1 | 2 | 3 | 4;
interface Coin {
  phase: Phase;
  t: number;
  /** The phase last written to the page, so settled coins aren't rewritten every frame. */
  shown?: Phase;
}
interface Flight {
  side: 0 | 1;
  slot: number;
  from: Point3;
  t: number;
  node: number;
}
interface Event {
  at: number;
  side: 0 | 1;
  hole: number;
}
interface Sim {
  sel: number;
  clock: number;
  t0: number;
  step: Step;
  tilt: Spring;
  knob: number;
  coins: [Coin[], Coin[]];
  queue: Event[];
  flights: Flight[];
  nextNode: number;
  placed: [number, number];
  landed: [number, number];
  holes: Hole[];
  doneAt: number | null;
  touring: boolean;
}

/** Interleave A and B in proportion, as the disagreements turn up question by question. */
function orderOf(d: Decision): (0 | 1)[] {
  const out: (0 | 1)[] = [];
  let a = 0;
  let b = 0;
  while (a < d.aOnly || b < d.bOnly) {
    const takeA = b >= d.bOnly || (a < d.aOnly && (a + 0.5) / d.aOnly <= (b + 0.5) / d.bOnly);
    out.push(takeA ? 0 : 1);
    if (takeA) a++;
    else b++;
  }
  return out;
}

/** Rack, row by row: both right, both wrong, then the disagreements in the order they leave, then unused holes. */
function sortedHoles(d: Decision, gone: number): Hole[] {
  const right = bothRight(d);
  const wrong = bothWrong(d);
  const order = orderOf(d);
  return HOLES.map((_, i) => {
    if (i < right) return "right";
    if (i < right + wrong) return "wrong";
    const k = i - right - wrong;
    if (k < order.length) return k < gone ? "out" : order[k] ? "b" : "a";
    return "none";
  });
}

const neutralHoles = (d: Decision): Hole[] => HOLES.map((_, i) => (i < d.n ? "neutral" : "none"));

function settledSim(sel: number): Sim {
  const d = DECISIONS[sel]!;
  const coins = [d.aOnly, d.bOnly].map((count) => Array.from({ length: SLOTS }, (_, k): Coin => ({ phase: k < count ? "on" : "off", t: 0 }))) as [Coin[], Coin[]];
  return {
    sel,
    clock: 0,
    t0: 0,
    step: 4,
    tilt: { at: tiltOf(d.aOnly, d.bOnly), rate: 0 },
    knob: sel,
    coins,
    queue: [],
    flights: [],
    nextNode: 0,
    placed: [d.aOnly, d.bOnly],
    landed: [d.aOnly, d.bOnly],
    holes: sortedHoles(d, d.aOnly + d.bOnly),
    doneAt: 0,
    touring: false,
  };
}

const REST = settledSim(0);
const REST_FRAME = beamFrame(REST.tilt.at);
const REST_KNOB = knobPointer(0);

function coinStyle(coin: Coin): { transform: string; opacity: string } {
  if (coin.phase === "on") return { transform: "", opacity: "1" };
  if (coin.phase === "off") return { transform: "", opacity: "0" };
  if (coin.phase === "in") {
    const u = Math.min(1, coin.t / DROP);
    // the last part of the fall, under gravity: distance fallen grows with the square of time
    return { transform: dropOf(FALL * (1 - u * u)), opacity: "1" };
  }
  const u = Math.min(1, coin.t / LIFT);
  return { transform: dropOf(5 * u), opacity: `${1 - u}` };
}

const smooth = (u: number) => u * u * (3 - 2 * u);

/** Where a flying token is, from its rack hole to just above its slot on the (moving) pan. */
function flightAt(f: Flight, tilt: number): Point3 {
  const u = Math.min(1, f.t / FLY);
  const e = smooth(u);
  const slot = slotAt(f.side, f.slot);
  const hang = hangOf(tilt, f.side);
  const to: Point3 = [slot[0] + hang[0], slot[1], slot[2] + hang[2] + FALL];
  return [f.from[0] + (to[0] - f.from[0]) * e, f.from[1] + (to[1] - f.from[1]) * e, f.from[2] + (to[2] - f.from[2]) * e + ARC * 4 * u * (1 - u)];
}

/* ── a solid whose paths are rewritten every frame ───────────────── */

interface SolidNodes {
  fill: SVGPathElement | null;
  shades: (SVGPathElement | null)[];
  top: SVGPathElement | null;
  crease: SVGPathElement | null;
  edge: SVGPathElement | null;
}
const solidNodes = (): SolidNodes => ({ fill: null, shades: [null, null, null, null], top: null, crease: null, edge: null });

function LiveSolid({ paths, nodes, tone, crease = "faint", lit = false }: { paths: SolidPaths; nodes: SolidNodes; tone: Tone; crease?: Tone; lit?: boolean }) {
  return (
    <g className="iso-solid" data-lit={lit ? "" : undefined}>
      <path ref={(n) => void (nodes.fill = n)} className="iso-fill" d={paths.fill} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} ref={(n) => void (nodes.shades[i] = n)} className="iso-shade" data-shade={i} d={paths.shades[i] ?? ""} />
      ))}
      <path ref={(n) => void (nodes.top = n)} className="iso-top" d={paths.top} />
      <path ref={(n) => void (nodes.crease = n)} className="iso-line iso-crease" data-tone={crease} d={paths.crease} />
      <path ref={(n) => void (nodes.edge = n)} className="iso-line iso-edge" data-tone={tone} d={paths.outline} />
    </g>
  );
}

function setSolid(nodes: SolidNodes, paths: SolidPaths) {
  nodes.fill?.setAttribute("d", paths.fill);
  nodes.shades.forEach((node, i) => node?.setAttribute("d", paths.shades[i] ?? ""));
  nodes.top?.setAttribute("d", paths.top);
  nodes.crease?.setAttribute("d", paths.crease);
  nodes.edge?.setAttribute("d", paths.outline);
}

interface Nodes {
  beam: SolidNodes;
  knife: SolidNodes;
  knives: [SolidNodes, SolidNodes];
  hub: SolidNodes;
  needle: SolidNodes;
  slots: SVGPathElement | null;
  hubRing: SVGPathElement | null;
  pins: (SVGCircleElement | null)[];
  hang: [SVGGElement | null, SVGGElement | null];
  coins: [(SVGGElement | null)[], (SVGGElement | null)[]];
  tokens: (SVGCircleElement | null)[];
  knob: SVGPathElement | null;
  digits: (SVGTextElement | null)[];
  flying: (SVGGElement | null)[];
}

function drawBeam(nodes: Nodes, frame: BeamFrame) {
  setSolid(nodes.beam, frame.beam);
  setSolid(nodes.knife, frame.knife);
  setSolid(nodes.knives[0], frame.knives[0]);
  setSolid(nodes.knives[1], frame.knives[1]);
  setSolid(nodes.hub, frame.hub);
  setSolid(nodes.needle, frame.needle);
  nodes.slots?.setAttribute("d", frame.slots);
  nodes.hubRing?.setAttribute("d", frame.hubRing);
  frame.pins.forEach(([x, y], i) => {
    nodes.pins[i]?.setAttribute("cx", x.toFixed(1));
    nodes.pins[i]?.setAttribute("cy", y.toFixed(1));
  });
  nodes.hang[0]?.setAttribute("transform", frame.hang[0]);
  nodes.hang[1]?.setAttribute("transform", frame.hang[1]);
}

const twoDigits = (count: number) => String(count).padStart(2, "0");

/* ── the narration under the card ────────────────────────────────── */

function Story({ d, index, step, playing, onPick, onToggle }: { d: Decision; index: number; step: Step; playing: boolean; onPick: (i: number) => void; onToggle: () => void }) {
  const right = bothRight(d);
  const missed = bothWrong(d);
  const split = d.aOnly + d.bOnly;
  const p = mcnemar(d.aOnly, d.bOnly);
  const real = isReal(d.aOnly, d.bOnly);
  const winner = d.bOnly > d.aOnly ? "B" : "A";
  const verb = rightVerb(d);
  const lines: React.ReactNode[] = [
    <>
      Both versions get the same <b>{d.n} questions</b>
      {d.metric === "recall@6" ? " (the 8 with no answer in the documents sit out)" : ""}. Each one is a token in the rack.
    </>,
    <>
      They agree on <b>{right + missed}</b>: {right} both {verb}, {missed} both missed. Those can&apos;t tell A from B, so they stay in the rack.
    </>,
    <>
      They disagree on <b>{split}</b>. Each one becomes a coin on the pan of the version that got it: <b className="bal-a">{d.aOnly} for A</b>,{" "}
      <b className="bal-b">{d.bOnly} for B</b>.
    </>,
    <>
      If A and B were equally good, a split at least this lopsided would happen <b>{percentText(p)}</b> of the time.{" "}
      {real ? (
        <>
          That&apos;s under 5%, so the needle is in the shaded band: <b className={winner === "B" ? "bal-b" : "bal-a"}>{winner} is really better</b>.
        </>
      ) : (
        <>
          That&apos;s not under 5%, so the needle stays in the middle: this <b>could be luck</b>.
        </>
      )}
    </>,
  ];
  return (
    <div className="fig-story">
      <div className="fig-head">
        <p className="fig-versions">
          <span className="fig-count">
            {index + 1} / {DECISIONS.length} · {d.name}
          </span>
          <span>
            <i className="fig-chip bal-a">A</i>
            {d.a}
          </span>
          <span>
            <i className="fig-chip bal-b">B</i>
            {d.b}
          </span>
        </p>
        <div className="fig-nav">
          <button type="button" aria-label="Previous change" onClick={() => onPick(index - 1)}>
            ‹
          </button>
          <button type="button" aria-label={playing ? "Pause the tour" : "Play the tour"} onClick={onToggle}>
            {playing ? "❚❚" : "▶"}
          </button>
          <button type="button" aria-label="Next change" onClick={() => onPick(index + 1)}>
            ›
          </button>
        </div>
      </div>
      <ol className="fig-steps">
        {lines.map((line, i) => (
          <li key={i} data-state={i + 1 < step ? "done" : i + 1 === step ? "now" : "later"}>
            <span className="fig-num">{i + 1}</span>
            <span>{line}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ── the figure ──────────────────────────────────────────────────── */

interface Props {
  label: string;
  base: React.ReactNode;
  stops: React.ReactNode;
  column: React.ReactNode;
  scale: React.ReactNode;
  panBack: [React.ReactNode, React.ReactNode];
  panFront: [React.ReactNode, React.ReactNode];
  /** One element per coin slot, already in painter's order; `order[i]` is that slot's index. */
  coins: [React.ReactNode[], React.ReactNode[]];
  order: number[];
  rack: React.ReactNode;
  counter: React.ReactNode;
  /** Transforms that lay the counter's digits in its two windows. */
  digits: string[];
  dial: React.ReactNode;
}

export function BalanceLive(props: Props) {
  const { anchor, say } = useReadout<HTMLDivElement>();
  const root = React.useRef<HTMLDivElement | null>(null);
  const nodes = React.useRef<Nodes>({
    beam: solidNodes(),
    knife: solidNodes(),
    knives: [solidNodes(), solidNodes()],
    hub: solidNodes(),
    needle: solidNodes(),
    slots: null,
    hubRing: null,
    pins: [],
    hang: [null, null],
    coins: [[], []],
    tokens: [],
    knob: null,
    digits: [],
    flying: [],
  });
  const sim = React.useRef<Sim>(settledSim(0));
  const drawn = React.useRef({ tilt: REST.tilt.at, knob: 0 });
  const frame = React.useRef(0);
  const last = React.useRef(0);
  const seen = React.useRef(false);
  const [visible, setVisible] = React.useState(false);
  const [hover, setHover] = React.useState(false);
  const [playing, setPlaying] = React.useState(true);
  const [sel, setSel] = React.useState(0);
  const [step, setStep] = React.useState<Step>(4);

  const draw = React.useCallback(() => {
    const s = sim.current;
    const n = nodes.current;
    if (Math.abs(s.tilt.at - drawn.current.tilt) > 1e-4) {
      drawBeam(n, beamFrame(s.tilt.at));
      drawn.current.tilt = s.tilt.at;
    }
    s.coins.forEach((side, si) =>
      side.forEach((coin, k) => {
        const node = n.coins[si as 0 | 1][k];
        if (!node || (coin.shown === coin.phase && (coin.phase === "on" || coin.phase === "off"))) return;
        coin.shown = coin.phase;
        const { transform, opacity } = coinStyle(coin);
        if (transform) node.setAttribute("transform", transform);
        else node.removeAttribute("transform");
        if (node.style.opacity !== opacity) node.style.opacity = opacity;
      }),
    );
    const flying = new Set<number>();
    for (const f of s.flights) {
      const node = n.flying[f.node];
      if (!node) continue;
      flying.add(f.node);
      node.setAttribute("transform", placeAt(flightAt(f, s.tilt.at)));
      node.dataset.side = f.side ? "b" : "a";
      node.style.opacity = "1";
    }
    n.flying.forEach((node, i) => {
      if (node && !flying.has(i) && node.style.opacity !== "0") node.style.opacity = "0";
    });
    s.holes.forEach((state, i) => {
      const node = n.tokens[i];
      if (node && node.dataset.state !== state) node.dataset.state = state;
    });
    if (Math.abs(s.knob - drawn.current.knob) > 1e-4) {
      n.knob?.setAttribute("d", knobPointer(s.knob));
      drawn.current.knob = s.knob;
    }
    s.landed.forEach((count, i) => {
      const node = n.digits[i];
      const text = twoDigits(count);
      if (node && node.textContent !== text) node.textContent = text;
    });
    const d = DECISIONS[s.sel]!;
    say(s.step < 3 ? d.name : readoutOf(d, s.landed[0], s.landed[1]));
  }, [say]);

  const select = React.useCallback((index: number, calm: boolean) => {
    const s = sim.current;
    const next = ((index % DECISIONS.length) + DECISIONS.length) % DECISIONS.length;
    const d = DECISIONS[next]!;
    if (calm) {
      const settled = settledSim(next);
      Object.assign(settled, { tilt: s.tilt, knob: s.knob, touring: s.touring, clock: s.clock, t0: s.clock, doneAt: s.clock });
      sim.current = settled;
    } else {
      s.sel = next;
      s.t0 = s.clock;
      s.step = 1;
      for (const side of s.coins) for (const coin of side) if (coin.phase === "in" || coin.phase === "on") Object.assign(coin, { phase: "out", t: 0 });
      s.flights = [];
      s.placed = [0, 0];
      s.landed = [0, 0];
      s.holes = neutralHoles(d);
      const order = orderOf(d);
      const gap = Math.min(0.2, Math.max(0.08, 2.6 / Math.max(1, order.length)));
      const first = bothRight(d) + bothWrong(d);
      s.queue = order.map((side, k) => ({ at: s.clock + FLY_AT + k * gap, side, hole: first + k }));
      s.doneAt = null;
    }
    setSel(next);
    setStep(sim.current.step);
  }, []);

  const stop = React.useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, []);

  const run = React.useCallback(() => {
    if (frame.current) return;
    last.current = 0;
    const tick = (now: number) => {
      const dt = last.current ? Math.min((now - last.current) / 1000, 1 / 30) : 1 / 60;
      last.current = now;
      const calm = asksForStillness();
      const s = sim.current;
      const d = DECISIONS[s.sel]!;
      s.clock += dt;
      const was = s.step;
      if (s.step === 1 && s.clock - s.t0 >= SORT_AT) {
        s.holes = sortedHoles(d, 0);
        s.step = 2;
      }
      if (s.step === 2 && s.clock - s.t0 >= FLY_AT) s.step = 3;
      while (s.queue.length && s.queue[0]!.at <= s.clock) {
        const ev = s.queue.shift()!;
        const slot = s.placed[ev.side]++;
        s.holes[ev.hole] = "out";
        s.flights.push({ side: ev.side, slot, from: HOLE_AT[ev.hole]!, t: 0, node: s.nextNode });
        s.nextNode = (s.nextNode + 1) % POOL;
      }
      s.flights = s.flights.filter((f) => {
        f.t += dt;
        if (f.t < FLY) return true;
        s.coins[f.side][f.slot] = { phase: "in", t: 0 };
        return false;
      });
      let moving = s.flights.length > 0;
      s.coins.forEach((side, si) =>
        side.forEach((coin) => {
          if (coin.phase === "in") {
            coin.t += dt;
            moving = true;
            if (coin.t >= DROP) {
              coin.phase = "on";
              s.landed[si as 0 | 1]++;
            }
          } else if (coin.phase === "out") {
            coin.t += dt;
            moving = true;
            if (coin.t >= LIFT) coin.phase = "off";
          }
        }),
      );
      const target = tiltOf(s.landed[0], s.landed[1]);
      const still = spring(s.tilt, target, dt, STIFF, DRAG, calm);
      s.knob = follow(s.knob, s.sel, dt, 0.18, calm);
      if (s.step === 3 && !s.queue.length && !moving && Math.abs(s.tilt.at - target) < 0.8) {
        s.step = 4;
        s.doneAt = s.clock;
      }
      draw();
      if (s.step !== was) setStep(s.step);
      if (s.touring && s.step === 4 && s.doneAt !== null && s.clock - s.doneAt > HOLD) select(s.sel + 1, calm);
      const busy = s.step < 4 || moving || !still || s.knob !== s.sel;
      frame.current = busy || s.touring ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [draw, select]);

  React.useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => setVisible(Boolean(entries.at(-1)?.isIntersecting)), { threshold: 0.35 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [stop]);

  const touring = visible && playing && !hover;

  React.useEffect(() => {
    const s = sim.current;
    if (!visible) {
      s.touring = false;
      stop();
      return;
    }
    const calm = asksForStillness();
    // the first time the figure comes into view, play the first comparison from the start
    if (!seen.current && !calm) {
      seen.current = true;
      const timer = window.setTimeout(() => {
        select(0, false);
        sim.current.touring = touring;
        run();
      }, FIRST_LOOK);
      return () => {
        window.clearTimeout(timer);
        seen.current = false;
      };
    }
    seen.current = true;
    s.touring = touring && !calm;
    run();
  }, [visible, touring, run, stop, select]);

  const go = (index: number) => {
    select(index, asksForStillness());
    run();
  };

  const d = DECISIONS[sel]!;
  const n = nodes.current;

  return (
    <div
      className="bal-stage"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}
    >
      <Plate fig="Fig 1" title="Which changes were real?" hint="Watch, or click and use ← →" readout={readoutOf(DECISIONS[0]!)}>
        <div
          ref={(node) => {
            root.current = node;
            anchor.current = node;
          }}
          className="bal"
          role="slider"
          tabIndex={0}
          aria-label="A balance comparing two versions on the same questions. Arrow keys pick one of nine changes."
          aria-valuemin={1}
          aria-valuemax={DECISIONS.length}
          aria-valuenow={sel + 1}
          aria-valuetext={spokenOf(d)}
          onClick={(e) => go(sim.current.sel + (e.shiftKey ? -1 : 1))}
          onKeyDown={(e) => {
            const at = sim.current.sel;
            let to: number | null = null;
            if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === " " || e.key === "Enter") to = at + 1;
            else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to = at - 1;
            else if (e.key === "Home") to = 0;
            else if (e.key === "End") to = DECISIONS.length - 1;
            if (to === null) return;
            e.preventDefault();
            if (e.repeat && (e.key === " " || e.key === "Enter")) return;
            go(to);
          }}
        >
          <IsoFigure width={WIDTH} height={HEIGHT} label={props.label}>
            {props.base}
            {props.stops}
            {props.column}
            {props.scale}
            <g>
              <LiveSolid paths={REST_FRAME.knife} nodes={n.knife} tone="mid" />
              <LiveSolid paths={REST_FRAME.beam} nodes={n.beam} tone="mid" />
              <path ref={(node) => void (n.slots = node)} className="iso-line" data-tone="faint" d={REST_FRAME.slots} />
              <g className="iso-dots" data-tone="mid">
                {REST_FRAME.pins.map(([x, y], i) => (
                  <circle key={i} ref={(node) => void (n.pins[i] = node)} cx={x.toFixed(1)} cy={y.toFixed(1)} r={0.5} />
                ))}
              </g>
              <LiveSolid paths={REST_FRAME.knives[0]} nodes={n.knives[0]} tone="mid" />
              <LiveSolid paths={REST_FRAME.knives[1]} nodes={n.knives[1]} tone="mid" />
              <LiveSolid paths={REST_FRAME.hub} nodes={n.hub} tone="mid" />
              <path ref={(node) => void (n.hubRing = node)} className="iso-line" data-tone="lo" d={REST_FRAME.hubRing} />
              <LiveSolid paths={REST_FRAME.needle} nodes={n.needle} tone="hi" crease="lo" lit />
            </g>
            {([0, 1] as const).map((side) => (
              <g key={side} ref={(node) => void (n.hang[side] = node)} transform={REST_FRAME.hang[side]}>
                {props.panBack[side]}
                {props.coins[side].map((coin, i) => {
                  const k = props.order[i]!;
                  const style = coinStyle(REST.coins[side][k]!);
                  return (
                    <g key={k} ref={(node) => void (n.coins[side][k] = node)} transform={style.transform || undefined} style={{ opacity: style.opacity }}>
                      {coin}
                    </g>
                  );
                })}
                {props.panFront[side]}
              </g>
            ))}
            {props.counter}
            <g>
              {props.digits.map((transform, i) => (
                <text
                  key={i}
                  ref={(node) => void (n.digits[i] = node)}
                  className={`iso-face-text bal-digits bal-${i ? "b" : "a"}`}
                  transform={transform}
                  fontSize={4.6}
                  textAnchor="middle"
                >
                  {twoDigits(REST.landed[i]!)}
                </text>
              ))}
            </g>
            {props.rack}
            <g className="bal-tokens">
              {HOLES.map(([x, y], i) => (
                <circle key={i} ref={(node) => void (n.tokens[i] = node)} className="bal-token" data-state={REST.holes[i]} cx={x.toFixed(1)} cy={y.toFixed(1)} r={1.25} />
              ))}
            </g>
            {props.dial}
            <path ref={(node) => void (n.knob = node)} className="iso-line bal-knob" data-tone="lit" d={REST_KNOB} />
            {/* tokens in flight from the rack to a pan, drawn over everything while they are in the air */}
            <g>
              {Array.from({ length: POOL }, (_, i) => (
                <g key={i} ref={(node) => void (n.flying[i] = node)} className="bal-coin bal-flying" style={{ opacity: 0 }}>
                  <Solid paths={FLYING_COIN.body} tone="hi" crease="lo" inner={<Line d={FLYING_COIN.face} tone="lo" />} />
                </g>
              ))}
            </g>
          </IsoFigure>
        </div>
      </Plate>
      <Story
        d={d}
        index={sel}
        step={step}
        playing={playing}
        onPick={go}
        onToggle={() => {
          const next = !playing;
          setPlaying(next);
          sim.current.touring = next && visible && !asksForStillness();
          if (next) run();
        }}
      />
    </div>
  );
}
