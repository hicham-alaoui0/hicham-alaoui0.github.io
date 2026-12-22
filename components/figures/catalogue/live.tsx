"use client";

import * as React from "react";
import type { Flat, Point3, SolidPaths, Tone } from "@/components/iso/iso-kit";
import { IsoFigure, Plate, Solid } from "@/components/iso/react/draw";
import { asksForStillness, useReadout } from "@/components/iso/react/live";
import { FLYING_CARD, flightsOf, LISTS, paper, placeAt, raise, SLIP_CLIP, SLIPS } from "./frame";
import { dropped, firstSentence, goldInTray, HELD_OUT, label, ordinal, REPLAYS, shorten, spokenOf, verdictOf, type Replay } from "./model";
import { HEIGHT, lift, rankSlot, TRAY_CARDS, WIDTH } from "./view";

/* the timeline of one replay, in seconds; every frame is a pure function of the time since it started */
const Q_IN = 0.4;
const R_IN = 1.3;
const PASS = [2.8, 5.6]; // the two searches: question, then rewrite
const MERGE = 8.4;
const FLY_START = 8.7;
const FLY_GAP = 0.22;
const FLY = 0.7;
const PRINT = 10.8;
const PRINT_FOR = 1.8;
const TAGS = 12.8;
const VERDICT = 13.4;
const END = 14.2;
const HOLD = 6; // the tour rests this long on a verdict
const EXIT = 0.35; // the previous replay fades out first
const ARC = 26;
const FIRST_LOOK = 700;

type Step = 1 | 2 | 3 | 4 | 5;
const stepAt = (e: number): Step => (e < PASS[0]! ? 1 : e < MERGE ? 2 : e < PRINT ? 3 : e < VERDICT ? 4 : 5);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (u: number) => u * u * (3 - 2 * u);
const ramp = (e: number, start: number, length: number) => smooth(clamp((e - start) / length));

/* ── a solid whose paths are rewritten every frame ───────────────── */

interface SolidNodes {
  fill: SVGPathElement | null;
  shades: (SVGPathElement | null)[];
  top: SVGPathElement | null;
  crease: SVGPathElement | null;
  edge: SVGPathElement | null;
}
const solidNodes = (): SolidNodes => ({ fill: null, shades: [null, null, null, null], top: null, crease: null, edge: null });

function LiveSolid({ paths, nodes, tone, crease = "faint" }: { paths: SolidPaths; nodes: SolidNodes; tone: Tone; crease?: Tone }) {
  return (
    <g className="iso-solid">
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

/* ── what every part shows at time e of a replay ─────────────────── */

interface TrayState {
  up: number;
  text: string;
  gold: boolean;
}
interface View {
  q: number;
  r: number;
  qLit: boolean;
  rLit: boolean;
  trays: TrayState[][];
  flying: { at: Point3; text: string; show: boolean }[];
  rack: { show: number; text: string; gold: boolean; tag: string; tagShow: number; dots: boolean[] }[];
  paper: number;
  slip: number;
  printing: boolean;
  fade: number;
}

const FLIGHTS = REPLAYS.map(flightsOf);

function cited(r: Replay, card: { doc: string; page: number }) {
  if (r.kept.some((k) => k.doc === card.doc && k.page === card.page)) return "✓ CITED";
  if (r.cited.some((k) => k.doc === card.doc && k.page === card.page)) return "✗ DROPPED";
  return "";
}

function viewAt(index: number, e: number, fade = 1): View {
  const r = REPLAYS[index]!;
  const pass = e >= PASS[1]! - 0.05 ? 1 : 0;
  const amount = (p: number) => {
    const start = PASS[p]! + 0.1;
    const end = p === 0 ? PASS[1]! - 0.1 : MERGE - 0.1;
    return (k: number) => ramp(e, start + k * 0.12, 0.45) - ramp(e, end, 0.35);
  };
  const trays: TrayState[][] = [0, 1].map((t) => {
    const slots: TrayState[] = Array.from({ length: TRAY_CARDS }, () => ({ up: 0, text: "", gold: false }));
    const list = LISTS.find((l) => l.tray === t && l.pass === pass)!;
    const up = amount(pass);
    r.lists[list.name].forEach((card, k) => {
      const slot = slots[rankSlot(k + 1)]!;
      slot.up = lift(k + 1) * up(k);
      slot.text = label(card);
      slot.gold = Boolean(card.gold);
    });
    return slots;
  });
  const flying = FLIGHTS[index]!.map(({ from, to }, i) => {
    const u = clamp((e - FLY_START - i * FLY_GAP) / FLY);
    const s = smooth(u);
    const at: Point3 = [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s, from[2] + (to[2] - from[2]) * s + ARC * 4 * u * (1 - u)];
    return { at, text: label(r.tray[i]!), show: u > 0 && u < 1 };
  });
  const tagShow = ramp(e, TAGS, 0.4);
  const rack = r.tray.map((card, i) => ({
    show: (e >= FLY_START + i * FLY_GAP + FLY ? 1 : 0) * fade,
    text: label(card),
    gold: e >= VERDICT && Boolean(card.gold),
    tag: cited(r, card),
    tagShow,
    dots: (["keyword", "keywordRewrite", "meaning", "meaningRewrite"] as const).map((name) => card.lists.includes(name)),
  }));
  const slip = SLIPS[index]!.final * ramp(e, PRINT, PRINT_FOR);
  return {
    q: ramp(e, Q_IN, 0.5) * fade,
    r: ramp(e, R_IN, 0.5) * fade,
    qLit: e >= PASS[0]! && e < PASS[1]!,
    rLit: e >= PASS[1]! && e < MERGE,
    trays,
    flying,
    rack,
    paper: slip * fade,
    slip,
    printing: e >= PRINT && e < PRINT + PRINT_FOR,
    fade,
  };
}

/* ── the narration ───────────────────────────────────────────────── */

function where(rank: number | null) {
  return rank === null ? "not in the top 30" : ordinal(rank);
}

function linesOf(r: Replay): React.ReactNode[] {
  const gold = r.gold.map(label).join(", ");
  const inTray = goldInTray(r);
  const docs = [...new Set(r.tray.map((c) => c.doc))].join(", ");
  const drop = dropped(r);
  return [
    <>
      The question{r.style === "paraphrase" ? ", in everyday words" : ""}: <q>{r.question}</q> An LLM also rewrites it in rulebook vocabulary:{" "}
      <q>{shorten(r.rewrite, 170)}</q>
    </>,
    r.answerable ? (
      <>
        Both cards are searched two ways: <b className="cat-keyword">KEYWORD</b> matches the exact words, <b className="cat-meaning">MEANING</b> matches similar ideas. The
        right page, <b>{gold}</b>, comes <b className="cat-keyword">{where(r.goldRank.keyword)}</b> by keyword and{" "}
        <b className="cat-meaning">{where(r.goldRank.meaning)}</b> by meaning; with the rewrite, <b className="cat-keyword">{where(r.goldRank.keywordRewrite)}</b> and{" "}
        <b className="cat-meaning">{where(r.goldRank.meaningRewrite)}</b>.
      </>
    ) : (
      <>
        Both cards are searched two ways: <b className="cat-keyword">KEYWORD</b> matches the exact words, <b className="cat-meaning">MEANING</b> matches similar ideas. None of
        the 1,082 pages covers this index, so both return the nearest pages they have ({docs}).
      </>
    ),
    <>
      Pages near the top of several lists score highest. The <b>6 best</b> go to the model
      {inTray ? (
        <>
          ; the right page is <b>{ordinal(inTray)}</b>
        </>
      ) : null}
      . The dots on each card show which of the four searches found it.
    </>,
    r.refused ? (
      <>
        A 4B model answers only from those 6 pages, or says it can&apos;t. Here it prints <b>NOT FOUND</b>.
      </>
    ) : (
      <>
        A 4B model answers only from those 6 pages: <q>{firstSentence(r.answer)}</q> A check keeps a citation only if that page holds the answer&apos;s numbers:{" "}
        <b>{r.kept.map(label).join(", ")} ✓</b>
        {drop.length ? (
          <>
            , <b>{drop.map(label).join(", ")} ✗</b>
          </>
        ) : null}
        .
      </>
    ),
    !r.answerable ? (
      <>
        None of the documents covers this index, so NOT FOUND is the right answer: <b className="cat-ok">✓ correct</b>. All 14 held-out questions like it were refused.
      </>
    ) : r.correct ? (
      <>
        Graded against the label: the answer states <b>{r.facts.join(" and ")}</b> and cites the right page, {gold}: <b className="cat-ok">✓ correct</b>.
      </>
    ) : (
      <>
        <b className="cat-miss">✗ Wrong.</b> The answer ({r.facts.join(", ")}) is on {gold}, the {ordinal(inTray ?? 0)} card in the rack, but the model didn&apos;t use it. That&apos;s
        typical of what&apos;s left: in {HELD_OUT.missesWithPage} of the {HELD_OUT.misses} held-out misses, the right page was in the six.
      </>
    ),
  ];
}

function readoutAt(r: Replay, step: Step) {
  if (step === 1) return `held-out ${r.id}`;
  if (step === 2) return r.answerable ? `right page: ${where(r.goldRank.keyword)} by keyword · ${where(r.goldRank.meaning)} by meaning` : "nothing to find";
  if (step === 3) {
    const g = goldInTray(r);
    return g ? `right page: ${ordinal(g)} of 6` : "6 nearest pages";
  }
  if (step === 4) return r.refused ? "NOT FOUND" : `cites ${r.kept.map(label).join(", ")}`;
  return verdictOf(r);
}

function Story({ index, step, playing, onPick, onToggle }: { index: number; step: Step; playing: boolean; onPick: (i: number) => void; onToggle: () => void }) {
  const r = REPLAYS[index]!;
  const lines = linesOf(r);
  return (
    <div className="fig-story">
      <div className="fig-head">
        <p className="fig-versions">
          <span className="fig-count">
            Replay {index + 1} / {REPLAYS.length} · held-out question {r.id}
          </span>
          <span className="cat-total">
            Whole held-out set: {HELD_OUT.correct} of {HELD_OUT.total} correct
          </span>
        </p>
        <div className="fig-nav">
          <button type="button" aria-label="Previous question" onClick={() => onPick(index - 1)}>
            ‹
          </button>
          <button type="button" aria-label={playing ? "Pause the tour" : "Play the tour"} onClick={onToggle}>
            {playing ? "❚❚" : "▶"}
          </button>
          <button type="button" aria-label="Next question" onClick={() => onPick(index + 1)}>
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
  stand: React.ReactNode;
  question: React.ReactNode;
  rewrite: React.ReactNode;
  trayBack: [React.ReactNode, React.ReactNode];
  trayCards: [React.ReactNode[], React.ReactNode[]];
  trayFront: [React.ReactNode, React.ReactNode];
  trayText: { label: string; star: string }[][];
  rack: React.ReactNode;
  /** Back (rank 6) to front (rank 1). */
  rackCards: React.ReactNode[];
  rackText: { rank: number; label: string; star: string; tag: string; dots: Flat[] }[];
  printer: React.ReactNode;
  led: Flat;
}

interface Nodes {
  q: SVGGElement | null;
  r: SVGGElement | null;
  trays: { card: SVGGElement | null; text: SVGTextElement | null; star: SVGTextElement | null }[][];
  flying: { g: SVGGElement | null; text: SVGTextElement | null }[];
  rack: { g: SVGGElement | null; text: SVGTextElement | null; star: SVGTextElement | null; tag: SVGTextElement | null; dots: (SVGCircleElement | null)[] }[];
  paper: SolidNodes;
  slip: SVGGElement | null;
  slipLines: SVGPathElement | null;
  slipCite: SVGTextElement | null;
  slipCiteLines: (SVGTSpanElement | null)[];
  slipBig: SVGTextElement | null;
  led: SVGCircleElement | null;
}

const setText = (node: SVGTextElement | null, text: string) => {
  if (node && node.textContent !== text) node.textContent = text;
};
const setFlag = (node: Element | null, name: string, on: boolean) => {
  if (!node) return;
  if (on && !node.hasAttribute(name)) node.setAttribute(name, "");
  if (!on && node.hasAttribute(name)) node.removeAttribute(name);
};
const setOpacity = (node: SVGElement | null, value: number) => {
  if (!node) return;
  const text = value >= 0.999 ? "1" : value.toFixed(3);
  if (node.style.opacity !== text) node.style.opacity = text;
};

const REST = viewAt(0, END);
const REST_PAPER = paper(REST.paper);

export function CatalogueLive(props: Props) {
  const { anchor, say } = useReadout<HTMLDivElement>();
  const root = React.useRef<HTMLDivElement | null>(null);
  const nodes = React.useRef<Nodes>({
    q: null,
    r: null,
    trays: [0, 1].map(() => Array.from({ length: TRAY_CARDS }, () => ({ card: null, text: null, star: null }))),
    flying: Array.from({ length: 6 }, () => ({ g: null, text: null })),
    rack: Array.from({ length: 6 }, () => ({ g: null, text: null, star: null, tag: null, dots: [null, null, null, null] })),
    paper: solidNodes(),
    slip: null,
    slipLines: null,
    slipCite: null,
    slipCiteLines: [null, null, null],
    slipBig: null,
    led: null,
  });
  const clock = React.useRef({ index: 0, e: END, prev: null as number | null, exit: 0, touring: false, held: 0 });
  const frame = React.useRef(0);
  const last = React.useRef(0);
  const seen = React.useRef(false);
  const shownSlip = React.useRef(REST.paper);
  const [visible, setVisible] = React.useState(false);
  const [hover, setHover] = React.useState(false);
  const [playing, setPlaying] = React.useState(true);
  const [index, setIndex] = React.useState(0);
  const [step, setStep] = React.useState<Step>(5);

  const draw = React.useCallback(
    (v: View, at: number) => {
      const n = nodes.current;
      const slipData = SLIPS[at]!;
      const r = REPLAYS[at]!;
      for (const [node, amount, lit] of [
        [n.q, v.q, v.qLit],
        [n.r, v.r, v.rLit],
      ] as const) {
        if (!node) continue;
        node.setAttribute("transform", raise((1 - amount) * 12));
        setOpacity(node, amount);
        setFlag(node, "data-lit", lit);
      }
      v.trays.forEach((slots, t) =>
        slots.forEach((slot, i) => {
          const node = n.trays[t]![i]!;
          node.card?.setAttribute("transform", raise(slot.up));
          setFlag(node.card, "data-on", slot.up > 0.3);
          setFlag(node.card, "data-gold", slot.gold && slot.up > 0.3);
          setText(node.text, slot.text);
          setOpacity(node.text, clamp(slot.up / 3));
          setOpacity(node.star, slot.gold ? clamp(slot.up / 3) : 0);
        }),
      );
      v.flying.forEach((f, i) => {
        const node = n.flying[i]!;
        node.g?.setAttribute("transform", placeAt(f.at));
        setOpacity(node.g, f.show ? 1 : 0);
        setText(node.text, f.text);
      });
      v.rack.forEach((card, i) => {
        // rack nodes are stored front (rank 1) first
        const node = n.rack[i]!;
        setOpacity(node.g, card.show);
        setText(node.text, card.text);
        setFlag(node.g, "data-gold", card.gold);
        setOpacity(node.star, card.gold ? 1 : 0);
        setText(node.tag, card.tag);
        setFlag(node.tag, "data-bad", card.tag.startsWith("✗"));
        setOpacity(node.tag, card.tag ? card.tagShow : 0);
        card.dots.forEach((on, j) => setFlag(node.dots[j] ?? null, "data-on", on));
      });
      if (Math.abs(v.paper - shownSlip.current) > 0.01) {
        setSolid(n.paper, paper(v.paper));
        shownSlip.current = v.paper;
      }
      n.slip?.setAttribute("transform", raise(v.slip - slipData.final));
      setOpacity(n.slip, v.fade);
      n.slipLines?.setAttribute("d", slipData.lines);
      n.slipCite?.setAttribute("transform", slipData.cite);
      n.slipBig?.setAttribute("transform", slipData.big);
      const cites = r.refused ? [] : [...r.kept.map((c) => `${label(c)} ✓`), ...dropped(r).map((c) => `${label(c)} ✗`)];
      n.slipCiteLines.forEach((node, k) => setText(node, cites[k] ?? ""));
      setText(n.slipBig, r.refused ? "NOT FOUND" : "");
      setFlag(n.led, "data-on", v.printing);
    },
    [],
  );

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
      const c = clock.current;
      if (c.prev !== null) {
        c.exit += dt;
        const fade = 1 - clamp(c.exit / EXIT);
        draw(viewAt(c.prev, END, fade), c.prev);
        if (c.exit >= EXIT) c.prev = null;
      } else {
        c.e += dt;
        const v = viewAt(c.index, Math.min(c.e, END));
        draw(v, c.index);
        const s = stepAt(c.e);
        setStep((was) => (was === s ? was : s));
        say(readoutAt(REPLAYS[c.index]!, s));
        if (c.e >= END) c.held += dt;
      }
      if (c.touring && c.prev === null && c.e >= END && c.held > HOLD) pick(c.index + 1);
      const busy = c.prev !== null || c.e < END;
      frame.current = busy || c.touring ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw, say]);

  const pick = React.useCallback(
    (to: number) => {
      const c = clock.current;
      const next = ((to % REPLAYS.length) + REPLAYS.length) % REPLAYS.length;
      if (asksForStillness()) {
        c.index = next;
        c.e = END;
        c.prev = null;
        draw(viewAt(next, END), next);
        say(readoutAt(REPLAYS[next]!, 5));
        setStep(5);
      } else {
        c.prev = c.index;
        c.exit = 0;
        c.index = next;
        c.e = 0;
        setStep(1);
      }
      c.held = 0;
      setIndex(next);
      run();
    },
    [draw, run, say],
  );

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
    const c = clock.current;
    if (!visible) {
      c.touring = false;
      stop();
      return;
    }
    const calm = asksForStillness();
    c.touring = touring && !calm;
    // the first time the figure comes into view, play the first question from the start
    if (!seen.current && !calm) {
      seen.current = true;
      const timer = window.setTimeout(() => {
        c.prev = null;
        c.index = 0;
        c.e = 0;
        c.held = 0;
        setIndex(0);
        setStep(1);
        run();
      }, FIRST_LOOK);
      return () => {
        window.clearTimeout(timer);
        seen.current = false;
      };
    }
    seen.current = true;
    run();
  }, [visible, touring, run, stop]);

  const n = nodes.current;
  const r = REPLAYS[index]!;
  const restSlip = SLIPS[0]!;

  return (
    <div className="cat-stage" onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}>
      <Plate fig="Fig 1" title="How an answer is found" hint="Watch, or click and use ← →" readout={verdictOf(REPLAYS[0]!)}>
        <div
          ref={(node) => {
            root.current = node;
            anchor.current = node;
          }}
          className="cat"
          role="slider"
          tabIndex={0}
          aria-label="A card catalogue replaying real questions through the RAG system. Arrow keys pick one of four questions."
          aria-valuemin={1}
          aria-valuemax={REPLAYS.length}
          aria-valuenow={index + 1}
          aria-valuetext={spokenOf(r)}
          onClick={(e) => pick(clock.current.index + (e.shiftKey ? -1 : 1))}
          onKeyDown={(e) => {
            const at = clock.current.index;
            let to: number | null = null;
            if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === " " || e.key === "Enter") to = at + 1;
            else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to = at - 1;
            else if (e.key === "Home") to = 0;
            else if (e.key === "End") to = REPLAYS.length - 1;
            if (to === null) return;
            e.preventDefault();
            if (e.repeat && (e.key === " " || e.key === "Enter")) return;
            pick(to);
          }}
        >
          <IsoFigure width={WIDTH} height={HEIGHT} label={props.label}>
            {props.base}
            {/* the rewrite card stands in the back slot, the question in front of it */}
            <g ref={(node) => void (n.r = node)} className="cat-qcard" transform={raise((1 - REST.r) * 12)}>
              {props.rewrite}
            </g>
            {props.stand}
            <g ref={(node) => void (n.q = node)} className="cat-qcard" transform={raise((1 - REST.q) * 12)}>
              {props.question}
            </g>
            {([0, 1] as const).map((t) => (
              <g key={t}>
                {props.trayBack[t]}
                {props.trayCards[t].map((card, i) => {
                  const text = props.trayText[t]![i]!;
                  const slot = REST.trays[t]![i]!;
                  return (
                    <g
                      key={i}
                      ref={(node) => void (n.trays[t]![i]!.card = node)}
                      className="cat-lift"
                      transform={raise(slot.up)}
                      data-on={slot.up > 0.3 ? "" : undefined}
                    >
                      {card}
                      <text ref={(node) => void (n.trays[t]![i]!.text = node)} className="iso-face-text cat-card-label" transform={text.label} fontSize={3.3} style={{ opacity: 0 }}>
                        {slot.text}
                      </text>
                      <text
                        ref={(node) => void (n.trays[t]![i]!.star = node)}
                        className="iso-face-text cat-star"
                        transform={text.star}
                        fontSize={3.6}
                        textAnchor="end"
                        style={{ opacity: 0 }}
                      >
                        ★
                      </text>
                    </g>
                  );
                })}
                {props.trayFront[t]}
              </g>
            ))}
            {props.rack}
            {props.rackCards.map((card, back) => {
              const text = props.rackText[back]!;
              const i = text.rank - 1;
              const state = REST.rack[i]!;
              return (
                <g key={text.rank} ref={(node) => void (n.rack[i]!.g = node)} className="cat-rack-card" style={{ opacity: state.show }} data-gold={state.gold ? "" : undefined}>
                  {card}
                  <text ref={(node) => void (n.rack[i]!.text = node)} className="iso-face-text cat-card-label" transform={text.label} fontSize={3.4}>
                    {state.text}
                  </text>
                  <text
                    ref={(node) => void (n.rack[i]!.star = node)}
                    className="iso-face-text cat-star"
                    transform={text.star}
                    fontSize={3.8}
                    textAnchor="end"
                    style={{ opacity: state.gold ? 1 : 0 }}
                  >
                    ★
                  </text>
                  {text.dots.map(([x, y], j) => (
                    <circle
                      key={j}
                      ref={(node) => void (n.rack[i]!.dots[j] = node)}
                      className={`cat-dot cat-${j < 2 ? "keyword" : "meaning"}`}
                      cx={x.toFixed(1)}
                      cy={y.toFixed(1)}
                      r={1.05}
                      data-on={state.dots[j] ? "" : undefined}
                    />
                  ))}
                  <text
                    ref={(node) => void (n.rack[i]!.tag = node)}
                    className="iso-face-text cat-tag"
                    transform={text.tag}
                    fontSize={2.8}
                    textAnchor="end"
                    data-bad={state.tag.startsWith("✗") ? "" : undefined}
                    style={{ opacity: state.tag ? state.tagShow : 0 }}
                  >
                    {state.tag}
                  </text>
                </g>
              );
            })}
            {props.printer}
            <circle ref={(node) => void (n.led = node)} className="cat-led" cx={props.led[0].toFixed(1)} cy={props.led[1].toFixed(1)} r={0.9} />
            <LiveSolid paths={REST_PAPER} nodes={n.paper} tone="hi" crease="lo" />
            <clipPath id="cat-slip">
              <path d={SLIP_CLIP} />
            </clipPath>
            <g clipPath="url(#cat-slip)">
              <g ref={(node) => void (n.slip = node)} transform={raise(REST.slip - restSlip.final)}>
                <path ref={(node) => void (n.slipLines = node)} className="iso-line" data-tone="mid" data-free="" d={restSlip.lines} />
                <text ref={(node) => void (n.slipCite = node)} className="iso-face-text cat-slip-cite" transform={restSlip.cite} fontSize={2.6}>
                  {[0, 1, 2].map((k) => {
                    const first = [...REPLAYS[0]!.kept.map((c) => `${label(c)} ✓`), ...dropped(REPLAYS[0]!).map((c) => `${label(c)} ✗`)];
                    return (
                      <tspan key={k} ref={(node) => void (n.slipCiteLines[k] = node)} x={0} dy={k ? restSlip.citeGap : 0}>
                        {first[k] ?? ""}
                      </tspan>
                    );
                  })}
                </text>
                <text ref={(node) => void (n.slipBig = node)} className="iso-face-text cat-slip-big" transform={restSlip.big} fontSize={4.6} textAnchor="middle" />
              </g>
            </g>
            {/* cards in flight from a tray to the rack, drawn over everything while they are in the air */}
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i} ref={(node) => void (n.flying[i]!.g = node)} className="cat-rack-card" style={{ opacity: 0 }}>
                <Solid paths={FLYING_CARD.body} tone="hi" crease="lo" />
                <text ref={(node) => void (n.flying[i]!.text = node)} className="iso-face-text cat-card-label" transform={FLYING_CARD.label} fontSize={3.4} />
              </g>
            ))}
          </IsoFigure>
        </div>
      </Plate>
      <Story
        index={index}
        step={step}
        playing={playing}
        onPick={pick}
        onToggle={() => {
          const next = !playing;
          setPlaying(next);
          clock.current.touring = next && visible && !asksForStillness();
          if (next) run();
        }}
      />
    </div>
  );
}

