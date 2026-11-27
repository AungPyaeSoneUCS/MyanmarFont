"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_FONT_SIZE,
  DEFAULT_LINE_HEIGHT,
  DEFAULT_PREVIEW_TEXT,
  useFontContext,
} from "@/Context/mmfontContext";
import { useFontCatalog } from "@/data/useFontCatalog";
import { DEVELOPER_NAME, GITHUB_REPO_URL } from "@/data/site";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const COLLAPSED_KEY = "mmfont-sidebar-group-collapsed-v1";

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const {
    fontSize,
    changeFontSize,
    lineHeight,
    changeLineHeight,
    previewText,
    changePreviewText,
    toggleGrid,
    selectedAuthorCategory,
    changeSelectedAuthorCategory,
    changeSearchTerm,
  } = useFontContext();
  const { fontCatalog, allFonts } = useFontCatalog();

  const [groupCollapsed, setGroupCollapsed] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(COLLAPSED_KEY);
      if (stored !== null) setGroupCollapsed(stored === "true");
    } catch {
      /* keep default */
    }
  }, []);

  const updateGroupCollapsed = (collapsed: boolean) => {
    setGroupCollapsed(collapsed);
    try {
      window.localStorage.setItem(COLLAPSED_KEY, String(collapsed));
    } catch {
      /* keep in-memory state */
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed left-0 top-0 z-50 flex h-[100dvh] w-[min(20rem,88vw)] max-w-none flex-col border-r border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out overscroll-contain dark:border-slate-700 dark:bg-slate-900
          lg:sticky lg:top-[64px] lg:z-0 lg:h-[calc(100dvh-64px)] lg:w-64 lg:shrink-0 lg:translate-x-0 lg:shadow-none
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          {/* Mobile header */}
          <div className="flex items-center justify-between border-b border-gray-100 p-4 dark:border-slate-800 lg:hidden">
            <span className="font-semibold text-gray-900 dark:text-slate-100">Filters</span>
            <button
              onClick={onClose}
              className="-mr-2 rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
              aria-label="Close filters"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-3 p-3 sm:p-4">
            <FilterSection
              title="Group"
              collapsed={groupCollapsed}
              onToggle={() => updateGroupCollapsed(!groupCollapsed)}
            >
              <CategoryItem
                label="All Groups"
                count={allFonts.length}
                active={selectedAuthorCategory === "all" || !selectedAuthorCategory}
                onClick={() => {
                  changeSelectedAuthorCategory("all");
                  changeSearchTerm("");
                }}
              />
              {fontCatalog.map((group) => (
                <CategoryItem
                  key={group.key}
                  label={group.title}
                  count={group.fonts.length}
                  active={selectedAuthorCategory === group.key}
                  onClick={() => {
                    changeSelectedAuthorCategory(group.key);
                    changeSearchTerm("");
                  }}
                />
              ))}
            </FilterSection>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs leading-relaxed text-gray-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
              <p className="font-semibold text-gray-800 dark:text-slate-100">
                About these fonts
              </p>
              <p className="mt-1">
                Unicode, Win, Zawgyi and older Myanmar fonts are all included from{" "}
                <code className="break-all">public/fonts/&lt;group&gt;/</code>. Files are
                previewed as-is — no encoding detection or conversion.
              </p>
            </div>

            {/* Reset everything */}
            <button
              onClick={() => {
                changeFontSize(DEFAULT_FONT_SIZE);
                changeLineHeight(DEFAULT_LINE_HEIGHT);
                changePreviewText(DEFAULT_PREVIEW_TEXT);
                toggleGrid(false);
                changeSelectedAuthorCategory("all");
                changeSearchTerm("");
                updateGroupCollapsed(false);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Reset to Default
            </button>
          </div>

          <div className="mt-auto border-t border-gray-100 p-4 text-center dark:border-slate-800">
            <p className="text-xs text-gray-400 dark:text-slate-500">Myanmar Fonts Preview</p>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-xs text-gray-500 transition-colors hover:text-gray-800 hover:underline dark:text-slate-400 dark:hover:text-slate-100"
            >
              Developed by {DEVELOPER_NAME}
            </a>
            <Link
              href="/admin"
              className="mt-1 block text-xs text-gray-400 transition-colors hover:text-gray-700 hover:underline dark:text-slate-500 dark:hover:text-slate-200"
            >
              Admin
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
};

const FilterSection: React.FC<{
  title: string;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, collapsed, onToggle, children }) => (
  <section>
    <button
      onClick={onToggle}
      aria-expanded={!collapsed}
      className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-800 dark:text-slate-400 dark:hover:bg-slate-950 dark:hover:text-slate-100"
    >
      <span>{title}</span>
      <svg
        className={`h-4 w-4 shrink-0 transition-transform ${collapsed ? "-rotate-90" : ""}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </button>
    {!collapsed && <nav className="mt-1 space-y-0.5">{children}</nav>}
  </section>
);

const CategoryItem: React.FC<{
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}> = ({ label, count, active, onClick }) => (
  <button
    onClick={onClick}
    aria-pressed={active}
    title={label}
    className={`
      flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors
      ${active ? "bg-gray-100 font-semibold text-black dark:bg-slate-800 dark:text-white" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"}
    `}
  >
    <span className="min-w-0 truncate text-left">{label}</span>
    <span
      className={`
        shrink-0 rounded-full px-1.5 py-0.5 text-xs font-semibold
        ${active ? "bg-black text-white dark:bg-white dark:text-black" : "bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-300"}
      `}
    >
      {count}
    </span>
  </button>
);
