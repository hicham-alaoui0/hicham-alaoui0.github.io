"use client";

import { useEffect, useRef, useState } from "react";
import Viz from "@/components/viz";
import type { Project } from "@/lib/data";

export const STATUS: Record<Project["status"], string> = {
  production: "in production",
  shipped: "shipped",
  building: "building now",
};

/** Dark animated card used in the project rows and on case-study pages. */
export default function VizPanel({
  project,
  size = "row",
}: {
  project: Project;
  size?: "row" | "page";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (!project.viz) return null;
  const draft = process.env.NODE_ENV !== "production" && !project.verified;

  return (
    <div
      ref={ref}
      data-inview={inView}
      className={`dot-card viz relative flex h-full flex-col bg-near text-white ${
        size === "page" ? "rounded-lg p-4 sm:p-6 md:p-10" : "rounded-md p-4 sm:p-6 lg:p-7"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        {project.vizLabel && (
          <span className="rounded-pill bg-white/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-white/70">
            {project.vizLabel}
          </span>
        )}
        <span className="inline-flex items-center gap-2 rounded-pill border border-white/15 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-white/70">
          <span className={project.status === "shipped" ? "inline-block h-1.5 w-1.5 rounded-full bg-white/50" : "dot-live"} />
          {STATUS[project.status]}
        </span>
        {draft && (
          <span
            title="Some numbers aren't confirmed yet — set verified: true in lib/data.ts once they are. Hidden in production builds."
            className="ml-auto rounded-xs bg-[#ff9f1c] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-black"
          >
            Unconfirmed
          </span>
        )}
      </div>

      <div className={`mt-5 flex-1 ${size === "row" ? "flex flex-col justify-center" : ""}`}>
        <Viz kind={project.viz} />
      </div>
    </div>
  );
}
