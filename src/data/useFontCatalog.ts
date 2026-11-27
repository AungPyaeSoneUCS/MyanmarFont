"use client";

import { useMemo } from "react";
import { useAdmin } from "@/Context/adminContext";
import {
  fontCatalog as baseCatalog,
  type AppFontCategory,
  type AppFontDefinition,
} from "./fontCatalog";

/** The generated catalog plus fonts uploaded in /admin. */
export const useFontCatalog = () => {
  const { customFonts } = useAdmin();

  return useMemo(() => {
    const fontCatalog: AppFontCategory[] = baseCatalog.map((category) => ({
      ...category,
      fonts: [...category.fonts],
    }));
    const byKey = new Map(fontCatalog.map((category) => [category.key, category]));

    for (const font of customFonts) {
      let category = byKey.get(font.category);
      if (!category) {
        category = {
          key: font.category,
          title: font.customCategoryTitle ?? font.category,
          description: "Fonts uploaded from the admin area (this browser only).",
          link: "",
          fonts: [],
        };
        fontCatalog.push(category);
        byKey.set(font.category, category);
      }
      category.fonts.push(font);
    }

    const allFonts: AppFontDefinition[] = fontCatalog.flatMap(
      (category) => category.fonts,
    );

    return { fontCatalog, allFonts };
  }, [customFonts]);
};
