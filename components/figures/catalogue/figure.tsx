import { CatalogueArt } from "./art";
import "@/components/iso/iso.css";
import "@/components/figures/story.css";
import "./catalogue.css";

/** The card (drawn by the live component) and its step-by-step narration underneath. */
export function CatalogueFigure() {
  return (
    <div className="iso cat-wrap" data-theme="light">
      <CatalogueArt />
    </div>
  );
}
