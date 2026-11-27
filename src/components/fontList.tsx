"use client";

import React from "react";
import { FontBox } from "./fontBox";
import { useFontContext } from "@/Context/mmfontContext";
import type { AppFontDefinition } from "@/data/fontCatalog";

interface FontListProps {
  fonts: AppFontDefinition[];
}

export const FontList: React.FC<FontListProps> = React.memo(({ fonts }) => {
  const { grid } = useFontContext();

  if (fonts.length === 0) return null;

  return (
    <div
      className={
        grid
          ? "grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-2 2xl:grid-cols-3"
          : "flex flex-col gap-3 sm:gap-4"
      }
    >
      {fonts.map((font) => (
        <FontBox key={font.id} fontDefinition={font} />
      ))}
    </div>
  );
});
