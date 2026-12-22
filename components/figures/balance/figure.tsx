import { BalanceArt } from "./art";
import "@/components/iso/iso.css";
import "@/components/figures/story.css";
import "./balance.css";

/** The card (drawn by the live component) and its step-by-step narration underneath. */
export function BalanceFigure() {
  return (
    <div className="iso bal-wrap" data-theme="light">
      <BalanceArt />
    </div>
  );
}
