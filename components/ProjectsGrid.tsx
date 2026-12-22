"use client";

import { useState } from "react";
import Link from "next/link";
import VizPanel from "@/components/VizPanel";
import { TAGS, type Project, type Tag } from "@/lib/data";

type Filter = "All" | Tag;

export default function ProjectsGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<Filter>("All");

  const match = (p: Project) => filter === "All" || p.tags.includes(filter);
  const count = (f: Filter) =>
    f === "All" ? projects.length : projects.filter((p) => p.tags.includes(f)).length;

  const shownFeatured = projects.filter((p) => p.featured && match(p));
  const shownMore = projects.filter((p) => !p.featured && match(p));
  const filters: Filter[] = ["All", ...TAGS];

  return (
    <>
      {/* filters */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            data-active={filter === f}
            aria-pressed={filter === f}
            className="pill-outline"
          >
            {f}
            <span className="pill-count">{count(f)}</span>
          </button>
        ))}
      </div>

      {/* featured: one row each, the visual grows into place as the row scrolls in (.grow-in in globals.css) */}
      {shownFeatured.length > 0 && (
        <div className="mt-10 border-b border-line">
          {shownFeatured.map((p) => {
            const href = p.slug ? `/projects/${p.slug}/` : undefined;
            return (
              <article
                key={p.title}
                className="group relative grid gap-6 border-t border-line py-8 md:grid-cols-[0.8fr_1.2fr] md:gap-10 md:py-10 lg:gap-14"
              >
                <div className="flex flex-col">
                  <p className="t-mono text-slate">{p.category}</p>
                  <h3 className="t-row mt-3 text-ink">
                    {href ? (
                      <Link href={href} className="after:absolute after:inset-0">
                        {p.title}
                      </Link>
                    ) : (
                      p.title
                    )}
                  </h3>
                  <p className="mt-4 text-[15px] leading-relaxed text-slate">{p.hook ?? p.approach}</p>

                  <div className="mt-auto pt-6">
                    <p className="font-display text-3xl tracking-tight text-ink md:text-4xl">{p.metric.value}</p>
                    <p className="mt-1.5 text-sm leading-snug text-slate">{p.metric.label}</p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
                    {href && (
                      <span aria-hidden className="btn-secondary group-hover:text-blue!">
                        Read case study
                        <span className="transition-transform group-hover:translate-x-1">→</span>
                      </span>
                    )}
                    {p.code && (
                      <a href={p.code} target="_blank" rel="noopener noreferrer" className="btn-secondary relative z-10">
                        View code
                      </a>
                    )}
                    {p.site && (
                      <a href={p.site} target="_blank" rel="noopener noreferrer" className="btn-secondary relative z-10">
                        Project site
                      </a>
                    )}
                  </div>
                </div>

                <div className="grow-in max-md:order-first">
                  <VizPanel project={p} />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* more work: one line each */}
      {shownMore.length > 0 && (
        <div className="mt-16">
          <h3 className="t-mono text-slate">More work</h3>
          <div className="mt-6 border-t border-line">
            {shownMore.map((p) => (
              <article
                key={p.title}
                className="group relative grid gap-x-10 gap-y-3 border-b border-line py-5 md:grid-cols-[13rem_1fr_auto] md:items-baseline"
              >
                <div>
                  <p className="font-display text-2xl tracking-tight text-ink">{p.metric.value}</p>
                  <p className="mt-1 text-xs leading-snug text-slate">{p.metric.label}</p>
                </div>
                <div className="max-md:order-first">
                  <h4 className="t-feature text-ink">
                    {p.slug ? (
                      <Link
                        href={`/projects/${p.slug}/`}
                        className="underline-offset-4 after:absolute after:inset-0 group-hover:underline"
                      >
                        {p.title}
                      </Link>
                    ) : (
                      p.title
                    )}
                  </h4>
                  <p className="mt-1.5 line-clamp-2 max-w-2xl text-sm leading-relaxed text-slate">{p.approach}</p>
                </div>
                <p className="hidden font-mono text-[11px] uppercase tracking-wider text-muted md:block md:text-right">
                  {p.slug ? (
                    <span aria-hidden className="text-sm text-ink transition-transform group-hover:translate-x-1">→</span>
                  ) : (
                    p.category.split("·")[0]
                  )}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {shownFeatured.length + shownMore.length === 0 && (
        <p className="mt-12 text-sm text-slate">No projects match this filter — try another one.</p>
      )}
    </>
  );
}
