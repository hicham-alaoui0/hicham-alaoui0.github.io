import { projects } from "@/lib/data";
import { ogCard } from "@/lib/og";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.filter((p) => p.slug).map((p) => ({ slug: p.slug as string }));
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug)!;
  return ogCard({ eyebrow: "HICHAM ALAOUI · CASE STUDY", title: p.title, footer: `${p.metric.value} ${p.metric.label}` });
}
