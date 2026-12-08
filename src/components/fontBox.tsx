"use client";

import React, { useEffect, useRef, useState } from "react";
import { useFontContext } from "@/Context/mmfontContext";
import { useToast } from "@/Context/toastContext";
import {
  getPublicFontUrl,
  type AppFontDefinition,
  type FontVariant,
} from "@/data/fontCatalog";

interface FontBoxProps {
  fontDefinition: AppFontDefinition;
}

const FONT_STYLE_TAG_ID = "mmfont-preview-faces";
const injectedPreviewFamilies = new Set<string>();

// All weights of a family share one previewFamily and differ by font-weight /
// font-style. Only the bundled /fonts/<group>/<file> URL is a source: no
// local() fallback, so an identically named system font can never replace the
// TTF that was scanned into this catalog.
const ensurePreviewFaces = (fontDefinition: AppFontDefinition) => {
  if (
    typeof document === "undefined" ||
    injectedPreviewFamilies.has(fontDefinition.previewFamily)
  ) {
    return;
  }

  let styleTag = document.getElementById(FONT_STYLE_TAG_ID) as HTMLStyleElement | null;
  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = FONT_STYLE_TAG_ID;
    document.head.appendChild(styleTag);
  }

  // Fast Refresh can re-run this module without clearing the injected <style>.
  if (styleTag.textContent?.includes(`font-family:"${fontDefinition.previewFamily}"`)) {
    injectedPreviewFamilies.add(fontDefinition.previewFamily);
    return;
  }

  const rules = fontDefinition.variants
    .map(
      (variant) =>
        `@font-face{font-family:"${fontDefinition.previewFamily}";` +
        `font-weight:${variant.weight};font-style:${variant.italic ? "italic" : "normal"};` +
        `src:url("${getPublicFontUrl(variant.filePath)}") format("truetype");` +
        `font-display:swap;}`,
    )
    .join("");

  styleTag.appendChild(document.createTextNode(rules));
  injectedPreviewFamilies.add(fontDefinition.previewFamily);
};

const variantKey = (variant: FontVariant) => `${variant.weight}${variant.italic ? "i" : ""}`;

// navigator.clipboard needs a secure context; keep the old textarea technique as a fallback.
const copyToClipboard = async (text: string) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!copied) throw new Error("Copy command failed");
};

export const FontBox: React.FC<FontBoxProps> = React.memo(({ fontDefinition }) => {
  const { fontSize, lineHeight, typedPreviewText, isTyping } = useFontContext();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);
  const [selectedKey, setSelectedKey] = useState(
    `${fontDefinition.defaultWeight}${fontDefinition.defaultItalic ? "i" : ""}`,
  );

  useEffect(() => {
    ensurePreviewFaces(fontDefinition);
  }, [fontDefinition]);

  useEffect(
    () => () => {
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    },
    [],
  );

  const selected =
    fontDefinition.variants.find((v) => variantKey(v) === selectedKey) ??
    fontDefinition.variants[0];
  const hasWeights = fontDefinition.variants.length > 1;
  const fontUrl = getPublicFontUrl(selected.filePath);

  const copyCSS = async () => {
    // Copy the whole family so the caller can use any weight, not just the
    // one currently previewed.
    const cssText = fontDefinition.variants
      .map(
        (variant) =>
          `@font-face {font-family:"${fontDefinition.cssFamily}";` +
          `font-weight:${variant.weight};font-style:${variant.italic ? "italic" : "normal"};` +
          `src:url('${getPublicFontUrl(variant.filePath)}') format('truetype');}`,
      )
      .join("\n");

    try {
      await copyToClipboard(cssText);
      setCopied(true);
      showToast(`CSS for ${fontDefinition.displayName} copied!`, "success");
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy CSS:", err);
      showToast("Failed to copy CSS", "error");
    }
  };

  const downloadFont = async () => {
    const startDownload = (href: string, revoke = false) => {
      const link = document.createElement("a");
      link.href = href;
      link.download = selected.downloadFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (revoke) {
        window.setTimeout(() => window.URL.revokeObjectURL(href), 1000);
      }
    };

    try {
      // Admin uploads are data URLs — no network request needed.
      if (fontUrl.startsWith("data:")) {
        startDownload(fontUrl);
      } else {
        const response = await fetch(fontUrl);
        if (!response.ok) throw new Error("Download failed");
        const blob = await response.blob();
        startDownload(window.URL.createObjectURL(blob), true);
      }
      showToast(`${fontDefinition.displayName} ${selected.label} downloaded`, "success");
    } catch (err) {
      console.error("Failed to download:", err);
      showToast("Failed to download font", "error");
    }
  };

  return (
    <div className="group overflow-hidden rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-300 hover:border-gray-200 dark:hover:border-slate-700 hover:shadow-lg hover:shadow-gray-100">
      {/* Font name header */}
      <div className="flex items-center justify-between gap-2 border-b border-gray-50 px-3 py-2.5 dark:border-slate-800 sm:px-4 sm:py-3">
        <h3 className="flex min-w-0 items-baseline gap-1.5 pr-1 text-xs font-semibold text-gray-700 dark:text-slate-200 sm:text-sm">
          <span className="truncate">{fontDefinition.displayName}</span>
          {hasWeights && (
            <span className="shrink-0 text-xs font-normal text-gray-400 dark:text-slate-500">
              {fontDefinition.variants.length} weights
            </span>
          )}
        </h3>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            onClick={copyCSS}
            className={`rounded-lg p-2 transition-all duration-200 ${
              copied
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300"
                : "text-blue-500 hover:bg-blue-50 hover:text-blue-700 dark:text-blue-400 dark:hover:bg-blue-950 dark:hover:text-blue-200"
            }`}
            title="Copy CSS"
            aria-label={`Copy CSS for ${fontDefinition.displayName}`}
          >
            {copied ? (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </button>
          <button
            onClick={downloadFont}
            className="rounded-lg p-2 text-blue-500 transition-all duration-200 hover:bg-blue-50 hover:text-blue-700 dark:text-blue-400 dark:hover:bg-blue-950 dark:hover:text-blue-200"
            title="Download Font"
            aria-label={`Download ${fontDefinition.displayName}`}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Weight selector — only for families that ship more than one weight */}
      {hasWeights && (
        <div className="scrollbar-thin flex items-center gap-1 overflow-x-auto border-b border-gray-50 px-3 py-2 dark:border-slate-800 sm:px-4">
          {fontDefinition.variants.map((variant) => {
            const key = variantKey(variant);
            const isActive = key === selectedKey;
            return (
              <button
                key={key}
                onClick={() => setSelectedKey(key)}
                title={`${variant.label} ${variant.weight}`}
                aria-label={`${fontDefinition.displayName} ${variant.label} ${variant.weight}`}
                aria-pressed={isActive}
                className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium transition-colors duration-150 ${
                  isActive
                    ? "bg-blue-500 text-white dark:bg-blue-400 dark:text-slate-950"
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {variant.weight}
                {variant.italic && <span className="italic">i</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* Font preview */}
      <div className="min-h-[90px] px-3 py-3.5 sm:px-4 sm:py-4">
        <div className="scrollbar-thin max-h-[min(60vh,480px)] overflow-y-auto overflow-x-hidden pr-1">
          <div
            data-preview-text
            className="break-words text-gray-900 dark:text-slate-100"
            style={{
              fontFamily: `"${fontDefinition.previewFamily}", sans-serif`,
              fontSize: fontSize + "px",
              lineHeight: lineHeight,
              fontWeight: selected.weight,
              fontStyle: selected.italic ? "italic" : "normal",
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
            }}
          >
            {typedPreviewText}
            {isTyping && (
              <span className="mm-typing-caret" aria-hidden="true" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
