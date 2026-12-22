import { ogCard } from "@/lib/og";

export const dynamic = "force-static";

export function GET() {
  return ogCard({
    eyebrow: "HICHAM ALAOUI",
    title: "I build AI systems finance teams actually use.",
    footer: "AI Engineer · LLM Systems for Finance",
  });
}
