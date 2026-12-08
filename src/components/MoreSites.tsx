import React from "react";
import { PROMOTED_SITES } from "@/data/site";

interface MoreSitesProps {
  /** Compact layout for sidebars and login cards. */
  compact?: boolean;
}

/**
 * Cross-promotes the other Myanmar tools. The links are defined once in
 * src/data/site.ts so every page stays in sync.
 */
export const MoreSites: React.FC<MoreSitesProps> = ({ compact = false }) => {
  if (compact) {
    return (
      <section aria-label="More Myanmar tools" className="space-y-2">
        <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500 dark:text-slate-400">
          More Myanmar tools
        </p>
        <div className="space-y-2">
          {PROMOTED_SITES.map((site) => (
            <a
              key={site.url}
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`Open ${site.name} in a new tab`}
              className="group flex items-start gap-2.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 transition-colors hover:border-gray-300 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:bg-slate-800"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-amber-400 text-[11px] font-bold text-white">
                {site.name.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-gray-800 group-hover:text-black dark:text-slate-100 dark:group-hover:text-white">
                  {site.name}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-gray-500 dark:text-slate-400">
                  {site.tag}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-xs text-gray-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gray-700 dark:text-slate-500 dark:group-hover:text-slate-200"
              >
                ↗
              </span>
            </a>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="More Myanmar tools"
      className="relative overflow-hidden rounded-2xl border border-rose-100 bg-gradient-to-r from-rose-50 via-amber-50 to-sky-50 p-4 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:p-5"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-rose-200/50 blur-2xl dark:bg-rose-500/10"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-600 dark:text-rose-300">
            More from the same maker
          </p>
          <h2 className="mt-1 text-sm font-bold text-gray-900 dark:text-slate-100 sm:text-base">
            Keep exploring Myanmar tools
          </h2>
        </div>
        <span className="rounded-full border border-white/70 bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-gray-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
          2 sites
        </span>
      </div>

      <div className="relative mt-3 grid gap-2 sm:grid-cols-2">
        {PROMOTED_SITES.map((site) => (
          <a
            key={site.url}
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`Open ${site.name} in a new tab`}
            className="group flex items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/85 px-3.5 py-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-white hover:shadow-md dark:border-slate-700 dark:bg-slate-900/80 dark:hover:border-slate-600"
          >
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-gray-900 group-hover:text-black dark:text-slate-100 dark:group-hover:text-white">
                  {site.name}
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:bg-slate-800 dark:text-slate-400">
                  {site.tag}
                </span>
              </span>
              <span className="mt-1 block text-xs leading-snug text-gray-500 dark:text-slate-400">
                {site.description}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm text-gray-500 transition-all group-hover:bg-black group-hover:text-white dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-white dark:group-hover:text-black"
            >
              ↗
            </span>
          </a>
        ))}
      </div>
    </section>
  );
};
