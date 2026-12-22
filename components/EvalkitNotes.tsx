import { BalanceFigure } from "@/components/figures/balance/figure";

/** The evaluation toolkit's case study: the paired test, drawn as a balance. */
export default function EvalkitNotes() {
  return (
    <section className="mt-16">
      <h2 className="t-mono text-slate">How a paired test decides</h2>
      <p className="t-lead mt-4 text-ink">
        Two versions answer the same questions. Questions both get right, or both get wrong, say nothing about which is better, so the exact
        McNemar test sets them aside and weighs only the disagreements.
      </p>
      <div className="mt-8 xl:-mx-[100px]">
        <BalanceFigure />
      </div>
    </section>
  );
}
