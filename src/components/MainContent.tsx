"use client";

import React, { useMemo } from "react";
import { useFontContext } from "@/Context/mmfontContext";
import { FontList } from "./fontList";
import { MoreSites } from "./MoreSites";
import type { AppFontCategory } from "@/data/fontCatalog";
import { useFontCatalog } from "@/data/useFontCatalog";

export const MainContent: React.FC = () => {
  const { searchTerm, selectedAuthorCategory } = useFontContext();
  const { fontCatalog } = useFontCatalog();

  const filteredCatalog = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    // Narrow group folders first, then filter their fonts by the search box.
    const groupFiltered =
      selectedAuthorCategory && selectedAuthorCategory !== "all"
        ? fontCatalog.filter((c) => c.key === selectedAuthorCategory)
        : fontCatalog;

    return groupFiltered
      .map((group) => ({
        ...group,
        fonts: search
          ? group.fonts.filter((f) =>
              f.displayName.toLowerCase().includes(search),
            )
          : group.fonts,
      }))
      .filter((group) => group.fonts.length > 0);
  }, [selectedAuthorCategory, searchTerm, fontCatalog]);

  const totalFontCount = useMemo(
    () => filteredCatalog.reduce((sum, group) => sum + group.fonts.length, 0),
    [filteredCatalog],
  );

  const groupTitle =
    selectedAuthorCategory && selectedAuthorCategory !== "all"
      ? fontCatalog.find((c) => c.key === selectedAuthorCategory)?.title
      : null;

  const viewLabel = groupTitle || "All Fonts";

  return (
    <main className="mx-auto w-full min-w-0 max-w-[1600px] flex-1">
      {/* Title bar: two rows on phones, one row from md up. */}
      <div className="sticky top-[116px] z-20 border-b border-gray-100 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 md:top-[64px]">
        <div className="flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4 lg:px-6">
          <h2 className="min-w-0 truncate text-base font-bold text-gray-900 dark:text-slate-100 sm:text-lg">
            {viewLabel}
          </h2>
          <span className="shrink-0 text-xs text-gray-500 dark:text-slate-400 sm:text-sm">
            {totalFontCount} font{totalFontCount !== 1 ? "s" : ""}
          </span>
        </div>
        {searchTerm && searchTerm.trim() !== "" && (
          <div className="truncate px-3 pb-2 text-xs text-gray-500 dark:text-slate-400 sm:px-4 lg:px-6">
            {totalFontCount} result{totalFontCount !== 1 ? "s" : ""} for
            &ldquo;{searchTerm}&rdquo;
          </div>
        )}
      </div>

      {/* Font sections grouped by the folder names under public/fonts. */}
      <div className="space-y-6 px-3 py-5 sm:px-4 sm:py-6 lg:px-6">
        <MoreSites />
        {filteredCatalog.length > 0 ? (
          filteredCatalog.map((group) => (
            <GroupSection key={group.key} category={group} />
          ))
        ) : (
          <div className="py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-slate-800">
              <svg
                className="h-8 w-8 text-gray-400 dark:text-slate-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.231 13.481L15 17.25m-4.5-15H5.625c-.621 0-1.125.504-1.125 1.125v16.5c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9zm3.75 11.625a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
                />
              </svg>
            </div>
            <p className="font-medium text-gray-500 dark:text-slate-400">No fonts found</p>
            <p className="mt-1 text-sm text-gray-400 dark:text-slate-500">
              Try a different group or search term
            </p>
          </div>
        )}
      </div>
    </main>
  );
};

interface CategoryPalette {
  bg: string;
  text: string;
  dot: string;
}

// Font groups come from the folder names under public/fonts, so they are
// discovered automatically. Every group gets a stable color from its key;
// there is no hard-coded palette to maintain when folders are added.
// Class names are literal so Tailwind's scanner keeps them in the build.
const FALLBACK_PALETTES: CategoryPalette[] = [
  { bg: "bg-sky-50 dark:bg-sky-950", text: "text-sky-700 dark:text-sky-300", dot: "bg-sky-400" },
  { bg: "bg-indigo-50 dark:bg-indigo-950", text: "text-indigo-700 dark:text-indigo-300", dot: "bg-indigo-400" },
  { bg: "bg-fuchsia-50 dark:bg-fuchsia-950", text: "text-fuchsia-700 dark:text-fuchsia-300", dot: "bg-fuchsia-400" },
  { bg: "bg-yellow-50 dark:bg-yellow-950", text: "text-yellow-700 dark:text-yellow-300", dot: "bg-yellow-400" },
  { bg: "bg-emerald-50 dark:bg-emerald-950", text: "text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-400" },
  { bg: "bg-violet-50 dark:bg-violet-950", text: "text-violet-700 dark:text-violet-300", dot: "bg-violet-400" },
  { bg: "bg-pink-50 dark:bg-pink-950", text: "text-pink-700 dark:text-pink-300", dot: "bg-pink-400" },
  { bg: "bg-stone-50 dark:bg-stone-900", text: "text-stone-700 dark:text-stone-300", dot: "bg-stone-400" },
];

const paletteFor = (key: string): CategoryPalette => {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];
};

const GroupSection: React.FC<{
  category: AppFontCategory;
}> = ({ category }) => {
  const colors = paletteFor(category.key);

  return (
    <section className="min-w-0">
      <div className="mb-3 flex min-w-0 items-center gap-2 sm:mb-4">
        <span className={`h-2 w-2 shrink-0 rounded-full ${colors.dot}`} />
        <h2 className="min-w-0 truncate text-sm font-bold text-gray-900 dark:text-slate-100 sm:text-base">
          {category.title}
        </h2>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${colors.bg} ${colors.text}`}
        >
          {category.fonts.length}
        </span>
      </div>
      <FontList fonts={category.fonts} />
    </section>
  );
};
