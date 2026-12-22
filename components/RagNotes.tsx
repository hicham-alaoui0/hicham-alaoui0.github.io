import { CatalogueFigure } from "@/components/figures/catalogue/figure";

/** The RAG case study: real held-out questions replayed through the system, drawn as a card catalogue. */
export default function RagNotes() {
  return (
    <section className="mt-16">
      <h2 className="t-mono text-slate">How an answer is found</h2>
      <p className="t-lead mt-4 text-ink">
        Four real questions from the held-out set, replayed through the frozen system: the same pages, the same answers, the same grades.
      </p>
      <div className="mt-8 xl:-mx-[100px]">
        <CatalogueFigure />
      </div>
    </section>
  );
}
