"use client";

import React from "react";
import { useFontContext } from "@/Context/mmfontContext";
import { GITHUB_REPO_URL } from "@/data/site";
import { PWAInstall } from "./PWAInstall";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  onMenuToggle: () => void;
  onPreviewToggle: () => void;
}

const iconButtonClass =
  "rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200";

export const Header: React.FC<HeaderProps> = ({
  onMenuToggle,
  onPreviewToggle,
}) => {
  const { searchTerm, changeSearchTerm, grid, toggleGrid } = useFontContext();

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-1.5 px-3 py-2 sm:gap-2 sm:px-4 lg:gap-3 lg:px-6">
        {/* Mobile menu button (left filters) */}
        <button
          onClick={onMenuToggle}
          className="-ml-2 rounded-lg p-2 text-gray-500 dark:text-slate-400 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-700 dark:hover:text-slate-200 lg:hidden"
          aria-label="Toggle filters"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Logo & title */}
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black dark:bg-white">
            <span className="text-sm font-bold text-white dark:text-black">M</span>
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-gray-900 dark:text-slate-100 lg:text-lg">Myanmar Fonts</h1>
            <p className="text-xs leading-tight text-gray-500 dark:text-slate-400">Font Preview</p>
          </div>
        </div>

        {/* Search bar (desktop) */}
        <div className="mx-auto hidden max-w-lg flex-1 md:flex">
          <div className="relative w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex pl-3.5 items-center">
              <svg className="h-[18px] w-[18px] text-gray-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search fonts..."
              value={searchTerm}
              onChange={(e) => changeSearchTerm(e.target.value)}
              className="h-10 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 pl-10 pr-10 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black"
            />
            {searchTerm && (
              <button
                onClick={() => changeSearchTerm("")}
                className="absolute inset-y-0 right-0 flex pr-3 items-center text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300"
                aria-label="Clear search"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* View mode — beside the GitHub icon */}
        <div role="group" aria-label="View Mode" className="flex items-center rounded-xl border border-gray-200 dark:border-slate-700 p-0.5">
          <span className="sr-only">View Mode</span>
          <button
            onClick={() => toggleGrid(false)}
            aria-label="List view"
            aria-pressed={!grid}
            title="List view"
            className={`rounded-lg p-1.5 transition-colors ${
              !grid ? "bg-black text-white dark:bg-white dark:text-black" : "text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <button
            onClick={() => toggleGrid(true)}
            aria-label="Grid view"
            aria-pressed={grid}
            title="Grid view"
            className={`rounded-lg p-1.5 transition-colors ${
              grid ? "bg-black text-white dark:bg-white dark:text-black" : "text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
          </button>
        </div>

        {/* Preview settings (right panel on small screens) */}
        <button
          onClick={onPreviewToggle}
          className={`${iconButtonClass} xl:hidden`}
          title="Preview settings"
          aria-label="Toggle preview settings"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5h16M4 12h16M4 19h16" />
            <circle cx="9" cy="5" r="2" fill="currentColor" stroke="none" />
            <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
            <circle cx="8" cy="19" r="2" fill="currentColor" stroke="none" />
          </svg>
        </button>

        {/* PWA install — only visible when the browser offers installation */}
        <PWAInstall />

        {/* Day / night switch, beside GitHub */}
        <ThemeToggle />

        {/* GitHub link */}
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={iconButtonClass}
          title="View source on GitHub"
          aria-label="View source on GitHub"
        >
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
            <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
          </svg>
        </a>
      </div>

      {/* Search bar (mobile) */}
      <div className="px-3 pb-2 sm:px-4 md:hidden">
        <div className="relative w-full">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex pl-3.5 items-center">
            <svg className="h-[18px] w-[18px] text-gray-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Search fonts..."
            value={searchTerm}
            onChange={(e) => changeSearchTerm(e.target.value)}
            className="h-10 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 pl-10 pr-10 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black"
          />
          {searchTerm && (
            <button
              onClick={() => changeSearchTerm("")}
              className="absolute inset-y-0 right-0 flex pr-3 items-center text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300"
              aria-label="Clear mobile search"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
