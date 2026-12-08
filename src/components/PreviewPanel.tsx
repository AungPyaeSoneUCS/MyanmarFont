"use client";

import React from "react";
import {
  DEFAULT_FONT_SIZE,
  DEFAULT_LINE_HEIGHT,
  DEFAULT_PREVIEW_TEXT,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  useFontContext,
} from "@/Context/mmfontContext";

const FONT_SIZE_PRESETS = [MIN_FONT_SIZE, DEFAULT_FONT_SIZE, 24, 48, 96, MAX_FONT_SIZE];

interface PreviewPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Preview controls live on the right; filters live on the left. */
export const PreviewPanel: React.FC<PreviewPanelProps> = ({ isOpen, onClose }) => {
  const {
    fontSize,
    changeFontSize,
    lineHeight,
    changeLineHeight,
    previewText,
    changePreviewText,
  } = useFontContext();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm xl:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed right-0 top-0 z-50 flex h-[100dvh] w-[min(20rem,88vw)] max-w-none transform flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out overscroll-contain dark:border-slate-700 dark:bg-slate-900
          xl:sticky xl:top-[64px] xl:z-0 xl:h-[calc(100dvh-64px)] xl:w-64 xl:shrink-0 xl:translate-x-0 xl:shadow-none
          ${isOpen ? "translate-x-0" : "translate-x-full"}
        `}
      >
        <div className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto pb-[env(safe-area-inset-bottom)]">
          {/* Mobile header */}
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 p-4 xl:hidden">
            <span className="font-semibold text-gray-900 dark:text-slate-100">Preview settings</span>
            <button
              onClick={onClose}
              className="-mr-2 rounded-lg p-2 text-gray-400 dark:text-slate-500 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-600 dark:hover:text-slate-300"
              aria-label="Close preview settings"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-5 p-4">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Preview Text
              </label>
              <textarea
                rows={7}
                value={previewText}
                onChange={(e) => changePreviewText(e.target.value)}
                placeholder="Type Myanmar text to preview..."
                className="w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  Font Size
                </label>
                <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-sm font-bold text-black dark:bg-slate-800 dark:text-white">
                  {fontSize}px
                </span>
              </div>
              <input
                type="range"
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                step={1}
                value={fontSize}
                onChange={(e) => changeFontSize(Number(e.target.value))}
                aria-label="Font size"
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-gray-200 dark:bg-slate-700 accent-black"
              />
              <div className="mt-1 flex justify-between text-xs text-gray-400 dark:text-slate-500">
                <span>{MIN_FONT_SIZE}px</span>
                <span>{MAX_FONT_SIZE}px</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {FONT_SIZE_PRESETS.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => changeFontSize(size)}
                    aria-label={`Set font size to ${size}px`}
                    aria-pressed={fontSize === size}
                    className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                      fontSize === size
                        ? "bg-black text-white dark:bg-white dark:text-black"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  Line Height
                </label>
                <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-sm font-bold text-black dark:bg-slate-800 dark:text-white">
                  {lineHeight}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="3"
                step={0.1}
                value={lineHeight}
                onChange={(e) => changeLineHeight(Number(e.target.value))}
                aria-label="Line height"
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-gray-200 dark:bg-slate-700 accent-black"
              />
              <div className="mt-1 flex justify-between text-xs text-gray-400 dark:text-slate-500">
                <span>1</span>
                <span>3</span>
              </div>
            </div>

            <button
              onClick={() => {
                changeFontSize(DEFAULT_FONT_SIZE);
                changeLineHeight(DEFAULT_LINE_HEIGHT);
                changePreviewText(DEFAULT_PREVIEW_TEXT);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm text-gray-500 dark:text-slate-400 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-700 dark:hover:text-slate-200"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Reset preview
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
