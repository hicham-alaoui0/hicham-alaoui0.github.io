"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { projects, profile } from "@/lib/data";

type Cmd = { group: string; label: string; hint?: string; href: string };

const COMMANDS: Cmd[] = [
  { group: "Sections", label: "Home", href: "/" },
  { group: "Sections", label: "Work", href: "/#projects" },
  { group: "Sections", label: "Experience", href: "/#experience" },
  { group: "Sections", label: "Capabilities", href: "/#skills" },
  { group: "Sections", label: "Services", href: "/#services" },
  { group: "Sections", label: "Contact", href: "/#contact" },
  ...projects
    .filter((p) => p.slug)
    .map((p) => ({ group: "Case studies", label: p.title, hint: p.category, href: `/projects/${p.slug}/` })),
  { group: "Links", label: "Download CV", hint: "PDF", href: profile.cv },
  { group: "Links", label: "GitHub", href: profile.github },
  { group: "Links", label: "LinkedIn", href: profile.linkedin },
  { group: "Links", label: "Email Hicham", href: `mailto:${profile.email}` },
];

/** Search dialog (Ctrl/Cmd + K). A combobox that owns a grouped listbox; focus stays in the input. */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const run = useCallback(
    ({ href }: Cmd) => {
      setOpen(false);
      if (href.startsWith("mailto:")) window.open(href, "_self");
      else if (href.startsWith("http") || href.endsWith(".pdf")) window.open(href, "_blank", "noopener");
      else router.push(href);
    },
    [router]
  );

  // every word typed has to appear somewhere in the entry
  const filtered = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return COMMANDS.filter((c) => {
      const text = `${c.group} ${c.label} ${c.hint ?? ""}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-palette", onOpen);
    };
  }, []);

  // while open: focus the input and hold the page still; on close, hand focus back
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.documentElement.style.overflow;
    setQuery("");
    setIndex(0);
    inputRef.current?.focus();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      before?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [index, query]);

  if (!open) return null;

  const groups = [...new Set(filtered.map((c) => c.group))];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 px-4 pt-[14vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search this site"
        className="palette w-full max-w-xl overflow-hidden rounded-md border border-line bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
            <circle cx={7} cy={7} r={4.5} />
            <path d="M10.5 10.5 14 14" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={filtered[index] ? `palette-${index}` : undefined}
            aria-label="Search sections, case studies and links"
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(i + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && filtered[index]) {
                e.preventDefault();
                run(filtered[index]);
              } else if (e.key === "Tab") {
                e.preventDefault(); // the input is the dialog's only tab stop
              }
            }}
            placeholder="Search sections, case studies, links…"
            className="w-full bg-transparent py-4 text-base text-ink placeholder-muted outline-none! md:text-sm"
          />
          <kbd className="rounded-xs border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">esc</kbd>
        </div>

        <div ref={listRef} id="palette-list" role="listbox" aria-label="Results" className="max-h-[min(24rem,50vh)] overflow-y-auto p-2">
          {groups.map((g) => (
            <div key={g} role="group" aria-label={g}>
              <p aria-hidden className="px-3 pb-1.5 pt-3 font-mono text-[10px] uppercase tracking-wider text-muted">
                {g}
              </p>
              {filtered.map((c, i) =>
                c.group !== g ? null : (
                  <div
                    key={c.label}
                    id={`palette-${i}`}
                    role="option"
                    aria-selected={i === index}
                    onClick={() => run(c)}
                    onMouseMove={() => setIndex(i)}
                    className="flex cursor-pointer items-baseline justify-between gap-4 rounded-sm px-3 py-2.5 text-sm text-ink aria-selected:bg-stone"
                  >
                    <span>{c.label}</span>
                    {c.hint && <span className="shrink-0 text-xs text-muted max-sm:hidden">{c.hint}</span>}
                  </div>
                )
              )}
            </div>
          ))}
        </div>
        {filtered.length === 0 && (
          <p role="status" className="px-5 pb-6 pt-2 text-sm text-slate">
            Nothing matches “{query}”.
          </p>
        )}
        <div aria-hidden className="border-t border-line px-5 py-2.5 font-mono text-[10px] uppercase tracking-wider text-muted max-md:hidden">
          ↑↓ navigate · ↵ open · esc close
        </div>
      </div>
    </div>
  );
}
