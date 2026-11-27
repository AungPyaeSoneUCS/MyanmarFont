"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export const DEFAULT_FONT_SIZE = 14;
export const DEFAULT_LINE_HEIGHT = 1.5;
export const DEFAULT_PREVIEW_TEXT =
  "မြန်မာစာ ဆိုသည်မှာ မြန်မာနိုင်ငံ၏ ရုံးသုံးဘာသာစကားဖြစ်သော မြန်မာဘာသာစကားကို ရေးသားရာတွင် အသုံးပြုသည့် အက္ခရာစာပေဖြစ်သည်။ ပျူစာရေးနည်းစနစ်ကို အခြေခံ၍ ပုဂံခေတ် (၁၂ ရာစုဝန်းကျင်) တွင် စတင်ထွန်းကားလာခဲ့ပြီး ပါဠိနှင့် သက္ကတဘာသာစကားတို့၏ လွှမ်းမိုးမှုများ ပါဝင်သည်။ အဝိုင်းပုံသဏ္ဌာန်ရှိသော ဗျည်းအက္ခရာ (၃၃) လုံးနှင့် သရများဖြင့် ဖွဲ့စည်းထားကာ 'ကတ္တား - ကံ - ကိရိယာ' ဝါကျတည်ဆောက်ပုံစနစ်ကို အသုံးပြုသည်။";

interface FontContextProps {
  fontSize: number;
  lineHeight: number;
  previewText: string;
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

export const FontProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fontSize, setFontSize] = useState<number>(DEFAULT_FONT_SIZE);
  const [lineHeight, setLineHeight] = useState<number>(DEFAULT_LINE_HEIGHT);
  const [previewText, setPreviewText] = useState<string>(DEFAULT_PREVIEW_TEXT);
  const [grid, setGrid] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState<boolean>(false);
  const [selectedAuthorCategory, setSelectedAuthorCategory] = useState<string>("all");

  useEffect(() => {
    setFontSize(
      readStored(StorageType.FontSize, DEFAULT_FONT_SIZE, asFiniteNumber(DEFAULT_FONT_SIZE)),
    );
    setLineHeight(
      readStored(StorageType.LineHeight, DEFAULT_LINE_HEIGHT, asFiniteNumber(DEFAULT_LINE_HEIGHT)),
    );
    // An empty string is a valid (cleared) preview — unlike the old truthy check.
    setPreviewText(readStored(StorageType.PreviewText, DEFAULT_PREVIEW_TEXT, (raw) => raw));
    setGrid(readStored(StorageType.Grid, false, (raw) => raw === "true"));
    setSearchTerm(readStored(StorageType.SearchTerm, "", (raw) => raw));
    setLeftPanelCollapsed(
      readStored(StorageType.LeftPanelCollapsed, false, (raw) => raw === "true"),
    );
  }, []);

  const changeFontSize = useCallback((value: number) => {
    setFontSize(value);
    writeStored(StorageType.FontSize, value);
  }, []);
  const changeLineHeight = useCallback((value: number) => {
    setLineHeight(value);
    writeStored(StorageType.LineHeight, value);
  }, []);
  const changePreviewText = useCallback((value: string) => {
    setPreviewText(value);
    writeStored(StorageType.PreviewText, value);
  }, []);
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
