import { existsSync, readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { describe, expect, test } from "vitest";
import * as generatedCatalog from "@/data/fontCatalog.generated";
import * as fontCatalogModule from "@/data/fontCatalog";
import { allFonts, fontCatalog } from "@/data/fontCatalog.generated";
import { getPublicFontUrl } from "@/data/fontCatalog";

const root = process.cwd();
const fontsRoot = join(root, "public", "fonts");

const diskFiles = readdirSync(fontsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((group) =>
    readdirSync(join(fontsRoot, group.name), { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.ttf$/i.test(entry.name))
      .map((entry) => `${group.name}/${entry.name}`),
  )
  .sort();

const toDiskPath = (publicPath: string) =>
  join(
    root,
    "public",
    ...publicPath
      .split("/")
      .filter(Boolean)
      .map((segment) => decodeURIComponent(segment)),
  );

describe("scanned font catalog", () => {
  test("contains every TrueType file on disk, including uppercase .TTF files", () => {
    const catalogPaths = allFonts
      .map((font) => font.filePath.replace(/^\/fonts\//, ""))
      .sort();
    expect(catalogPaths).toEqual(diskFiles);
    expect(catalogPaths.some((path) => path.endsWith(".TTF"))).toBe(true);
  });

  test("every catalog path and variant points to a real TTF file", () => {
    expect(allFonts.length).toBeGreaterThan(0);
    for (const font of allFonts) {
      expect(extname(toDiskPath(font.filePath)).toLowerCase()).toBe(".ttf");
      expect(existsSync(toDiskPath(font.filePath))).toBe(true);
      expect(font.variants.length).toBeGreaterThan(0);
      for (const variant of font.variants) {
        expect(existsSync(toDiskPath(variant.filePath))).toBe(true);
        expect(variant.downloadFileName).toBe(variant.filePath.split("/").pop());
      }
      expect(font.previewFamily).toBe(`MMFont-${font.cssFamily}`);
    }
  });

  test("CSS families and IDs are unique so faces never collide", () => {
    expect(new Set(allFonts.map((font) => font.cssFamily)).size).toBe(allFonts.length);
    expect(new Set(allFonts.map((font) => font.id)).size).toBe(allFonts.length);
  });

  test("categories match the folders under public/fonts", () => {
    const folderNames = readdirSync(fontsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .map((entry) => entry.name)
      .sort();
    expect(fontCatalog.map((category) => category.title).sort()).toEqual(folderNames);
    expect(fontCatalog.map((category) => category.key)).toEqual(
      fontCatalog.map((category) => category.key.toLowerCase()),
    );
  });

  test("generated CSS has one face per scanned font, with no local() source", () => {
    const css = readFileSync(join(root, "public", "mmfonts.css"), "utf8");
    const faces = css.match(/@font-face\s*\{/g) ?? [];
    expect(faces).toHaveLength(diskFiles.length);
    expect(css).not.toContain("local(");
    for (const font of allFonts) {
      expect(css).toContain(`src:url("./${font.filePath.replace(/^\//, "")}")`);
    }
  });

  test("generated data has no style or language metadata", () => {
    expect("fontStyleCategories" in generatedCatalog).toBe(false);
    for (const font of allFonts) {
      expect(font).not.toHaveProperty("style");
      expect(font).not.toHaveProperty("languages");
    }
  });

  test("font URLs are local only, with no CDN helper", () => {
    expect("getCdnFontUrl" in fontCatalogModule).toBe(false);
    const spaced = allFonts.find((font) => font.filePath.includes(" "));
    expect(spaced).toBeDefined();
    const localUrl = getPublicFontUrl(spaced!.filePath);
    expect(localUrl).toContain("%20");
    expect(localUrl).not.toContain(" ");
    expect(localUrl.startsWith("/fonts/")).toBe(true);
    expect(localUrl).not.toContain("/docs/");
    expect(localUrl).not.toContain("cdn.jsdelivr");
  });
});
