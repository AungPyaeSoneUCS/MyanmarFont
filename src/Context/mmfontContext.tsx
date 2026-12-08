"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export const MIN_FONT_SIZE = 10;
export const MAX_FONT_SIZE = 150;
export const DEFAULT_FONT_SIZE = 14;
export const DEFAULT_LINE_HEIGHT = 1.5;
// The trailing spaces are intentional: they show how each font handles spacing.
export const DEFAULT_PREVIEW_TEXT = "uav;i,fcspfpzG,f     ";
/** Previous default sample, migrated automatically so returning visitors see the new one. */
const LEGACY_DEFAULT_PREVIEW_TEXT = "jrefrmjynfudk wdkhwpfawG cspfonf";
/** Slowest per-character step; longer text speeds up to stay reasonably short. */
export const TYPING_STEP_MS = 30;
const TYPING_MAX_TOTAL_MS = 1200;

interface FontContextProps {
  fontSize: number;
  lineHeight: number;
  previewText: string;
  /** Portion of previewText revealed so far by the shared typing effect. */
  typedPreviewText: string;
  isTyping: boolean;
  grid: boolean;
  searchTerm: string;
  leftPanelCollapsed: boolean;
  selectedAuthorCategory: string;
  changeFontSize: (newFontSize: number) => void;
  changeLineHeight: (newLineHeight: number) => void;
  changePreviewText: (newPreviewText: string) => void;
  toggleGrid: (grid: boolean) => void;
  changeSearchTerm: (searchTerm: string) => void;
  toggleLeftPanel: (collapsed: boolean) => void;
  changeSelectedAuthorCategory: (category: string) => void;
}

export const FontContext = createContext<FontContextProps | undefined>(undefined);

export const useFontContext = (): FontContextProps => {
  const context = useContext(FontContext);
  if (!context) {
    throw new Error("useFontContext must be used within a FontProvider");
  }
  return context;
};

enum StorageType {
  FontSize = "fontSize",
  LineHeight = "lineHeight",
  PreviewText = "previewText",
  Grid = "grid",
  SearchTerm = "searchTerm",
  LeftPanelCollapsed = "leftPanelCollapsed",
}

// The server render cannot read localStorage. Start from the defaults on both
// server and client (no hydration mismatch), then restore saved values in an
// effect before the user can meaningfully interact with the page.
const readStored = <T,>(key: StorageType, fallback: T, parse: (raw: string) => T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : parse(raw);
  } catch {
    return fallback;
  }
};

const writeStored = (key: StorageType, value: string | number | boolean) => {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* private mode / disabled storage: keep in-memory state anyway */
  }
};

const asFiniteNumber = (fallback: number) => (raw: string): number => {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
};

/** Keep restored and user-picked sizes inside the supported preview range. */
const clampFontSize = (value: number): number =>
  Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(value)));

// Split into grapheme clusters so a Myanmar base letter and its combining
// marks are typed as one visible character instead of breaking mid-glyph.
const segmentText = (text: string): string[] => {
  const Segmenter = (
    Intl as typeof Intl & {
      Segmenter?: new (
        locales?: string | string[],
        options?: { granularity: "grapheme" },
      ) => { segment(input: string): Iterable<{ segment: string }> };
    }
  ).Segmenter;

  if (Segmenter) {
    const segmenter = new Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }
  return Array.from(text);
};

export const FontProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fontSize, setFontSize] = useState<number>(DEFAULT_FONT_SIZE);
  const [lineHeight, setLineHeight] = useState<number>(DEFAULT_LINE_HEIGHT);
  const [previewText, setPreviewText] = useState<string>(DEFAULT_PREVIEW_TEXT);
  // Server and first client render both start empty, so hydration stays clean.
  const [restored, setRestored] = useState(false);
  const [typedPreviewText, setTypedPreviewText] = useState<string>("");
  const [isTyping, setIsTyping] = useState(false);
  const [grid, setGrid] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState<boolean>(false);
  const [selectedAuthorCategory, setSelectedAuthorCategory] = useState<string>("all");

  useEffect(() => {
    setFontSize(
      clampFontSize(
        readStored(StorageType.FontSize, DEFAULT_FONT_SIZE, asFiniteNumber(DEFAULT_FONT_SIZE)),
      ),
    );
    setLineHeight(
      readStored(StorageType.LineHeight, DEFAULT_LINE_HEIGHT, asFiniteNumber(DEFAULT_LINE_HEIGHT)),
    );
    // An empty string is a valid (cleared) preview — unlike the old truthy check.
    const storedPreviewText = readStored(
      StorageType.PreviewText,
      DEFAULT_PREVIEW_TEXT,
      (raw) => raw,
    );
    if (storedPreviewText === LEGACY_DEFAULT_PREVIEW_TEXT) {
      setPreviewText(DEFAULT_PREVIEW_TEXT);
      writeStored(StorageType.PreviewText, DEFAULT_PREVIEW_TEXT);
    } else {
      setPreviewText(storedPreviewText);
    }
    setGrid(readStored(StorageType.Grid, false, (raw) => raw === "true"));
    setSearchTerm(readStored(StorageType.SearchTerm, "", (raw) => raw));
    setLeftPanelCollapsed(
      readStored(StorageType.LeftPanelCollapsed, false, (raw) => raw === "true"),
    );
    setRestored(true);
  }, []);

  const changeFontSize = useCallback((value: number) => {
    const nextSize = clampFontSize(value);
    setFontSize(nextSize);
    writeStored(StorageType.FontSize, nextSize);
  }, []);
  const changeLineHeight = useCallback((value: number) => {
    setLineHeight(value);
    writeStored(StorageType.LineHeight, value);
  }, []);
  const changePreviewText = useCallback((value: string) => {
    setPreviewText(value);
    writeStored(StorageType.PreviewText, value);
  }, []);

  // One timer for the whole page: every card reads the same revealed text, so
  // they never drift apart. Editing the textarea restarts the animation.
  useEffect(() => {
    if (!restored) return;

    const segments = segmentText(previewText);
    if (segments.length === 0) {
      setTypedPreviewText("");
      setIsTyping(false);
      return;
    }

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      setTypedPreviewText(previewText);
      setIsTyping(false);
      return;
    }

    const stepMs = Math.max(
      12,
      Math.min(TYPING_STEP_MS, Math.round(TYPING_MAX_TOTAL_MS / segments.length)),
    );
    let revealed = 0;
    setIsTyping(true);
    setTypedPreviewText("");

    const timer = window.setInterval(() => {
      revealed += 1;
      setTypedPreviewText(segments.slice(0, revealed).join(""));
      if (revealed >= segments.length) {
        window.clearInterval(timer);
        setIsTyping(false);
      }
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [previewText, restored]);

  const toggleGrid = useCallback((value: boolean) => {
    setGrid(value);
    writeStored(StorageType.Grid, value);
  }, []);
  const changeSearchTerm = useCallback((value: string) => {
    setSearchTerm(value);
    writeStored(StorageType.SearchTerm, value);
  }, []);
  const toggleLeftPanel = useCallback((value: boolean) => {
    setLeftPanelCollapsed(value);
    writeStored(StorageType.LeftPanelCollapsed, value);
  }, []);

  // The selected group deliberately stays in memory only, as in the original app.
  const changeSelectedAuthorCategory = useCallback((category: string) => setSelectedAuthorCategory(category), []);

  const contextValue = useMemo<FontContextProps>(
    () => ({
      fontSize,
      lineHeight,
      previewText,
      typedPreviewText,
      isTyping,
      grid,
      searchTerm,
      leftPanelCollapsed,
      selectedAuthorCategory,
      changeFontSize,
      changeLineHeight,
      changePreviewText,
      toggleGrid,
      changeSearchTerm,
      toggleLeftPanel,
      changeSelectedAuthorCategory,
    }),
    [
      fontSize,
      lineHeight,
      previewText,
      typedPreviewText,
      isTyping,
      grid,
      searchTerm,
      leftPanelCollapsed,
      selectedAuthorCategory,
      changeFontSize,
      changeLineHeight,
      changePreviewText,
      toggleGrid,
      changeSearchTerm,
      toggleLeftPanel,
      changeSelectedAuthorCategory,
    ],
  );

  return <FontContext.Provider value={contextValue}>{children}</FontContext.Provider>;
};
