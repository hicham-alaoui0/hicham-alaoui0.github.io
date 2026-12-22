/**
 * The truth behind the RAG figure: four held-out questions replayed through methodology-rag's frozen system
 * (scripts/rag_figure_data.py re-runs retrieval, checks it matches the saved run, and writes replays.json).
 * The narration, the cards and the verdicts all come from this data.
 */
import data from "./replays.json";

export type ListName = "keyword" | "keywordRewrite" | "meaning" | "meaningRewrite";
export interface Card {
  doc: string;
  page: number;
  chunk: number;
  gold?: boolean;
}
export interface TrayCard extends Card {
  lists: ListName[];
}
export interface Replay {
  id: string;
  question: string;
  rewrite: string;
  style: string;
  answerable: boolean;
  gold: { doc: string; page: number }[];
  facts: string[];
  lists: Record<ListName, Card[]>;
  goldRank: Record<ListName, number | null>;
  tray: TrayCard[];
  answer: string;
  refused: boolean;
  cited: { doc: string; page: number }[];
  kept: { doc: string; page: number }[];
  correct: boolean;
}

export const REPLAYS = data.replays as Replay[];
export const CANDIDATES = data.candidates;

/** The whole held-out run, from the saved results (77 of 94 correct; 9 of 17 misses had the right page in the six). */
export const HELD_OUT = { total: 94, correct: 77, misses: 17, missesWithPage: 9 };

export const label = (c: { doc: string; page: number }) => `${c.doc} p.${c.page}`;
export const ordinal = (n: number) => {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix}`;
};

/** A citation the check removed: cited by the model, not kept. */
export const dropped = (r: Replay) => r.cited.filter((c) => !r.kept.some((k) => k.doc === c.doc && k.page === c.page));
/** A page the check added in place of the model's own choice. */
export const added = (r: Replay) => r.kept.filter((k) => !r.cited.some((c) => c.doc === k.doc && c.page === k.page));

export const goldInTray = (r: Replay) => {
  const i = r.tray.findIndex((c) => c.gold);
  return i < 0 ? null : i + 1;
};

/** The answer's first sentence, without its [n] markers, for the narration. */
export function firstSentence(text: string) {
  const plain = text.replace(/\s*\[\d+\]/g, "").trim();
  const end = plain.search(/\.(\s|$)/);
  const sentence = end > 0 ? plain.slice(0, end + 1) : plain;
  return sentence.length > 190 ? `${sentence.slice(0, 187).trimEnd()}…` : sentence;
}

export const shorten = (text: string, most = 150) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);

export function verdictOf(r: Replay) {
  if (!r.answerable) return r.refused ? "✓ correctly says NOT FOUND" : "✗ answered anyway";
  return r.correct ? "✓ correct" : "✗ wrong";
}

export function spokenOf(r: Replay) {
  const gold = r.gold.map(label).join(", ");
  return `Question: ${r.question} ${r.answerable ? `The answer is on ${gold}.` : "The documents don't cover it."} ${r.refused ? "The system said NOT FOUND" : `The system answered, citing ${r.kept.map(label).join(", ")}`}: ${verdictOf(r)}.`;
}
