/**
 * Generates the font catalog and preview stylesheet by scanning
 *   public/fonts/<group>/*.ttf
 *
 *   npm run fonts
 *
 * Every immediate subfolder of public/fonts is one font group (author/set),
 * and every TrueType file inside it is one font. File names are matched with
 * either .ttf or .TTF. fonts.json is now OPTIONAL OVERRIDES ONLY: it can rename
 * a font, pin a weight, or rename a group, but it never lists files. Add a TTF
 * to a folder and run `npm run fonts` — that is the workflow. Fonts are loaded
 * only from these local folders; docs/ and out/ are build artifacts, not sources.
 *
 * Outputs:
 *   src/data/fontCatalog.generated.ts - typed catalog the app imports
 *   public/mmfonts.css                - global @font-face stylesheet
 */
import { readdirSync, readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = join(ROOT, "public");
const FONTS_DIR = join(PUBLIC_DIR, "fonts");

// --- small text/name helpers ------------------------------------------------
const normalizeForFamily = (value) =>
  value
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const cleanDisplay = (value) =>
  (value ?? "")
    .replace(/\0/g, "")
    .replace(/^\s*_+/, "")
    .replace(/\s+/g, " ")
    .trim();

const cleanLocal = (value) =>
  (value ?? "").replace(/\0/g, "").replace(/\s+/g, " ").trim();

const fileNameBase = (file) => file.replace(/\.[^.]+$/, "");

// Some legacy fonts store UTF-16LE bytes under a UTF-16BE platform record.
// Choose the decoding that looks like real text (Latin or Myanmar script).
const textQuality = (value) => {
  let score = 0;
  for (const char of value) {
    const code = char.codePointAt(0);
    if (code === 0 || code === 0xfffd) score -= 8;
    else if (code >= 0x20 && code <= 0x7e) score += 2;
    else if (code >= 0x1000 && code <= 0x109f) score += 2; // Myanmar
    else if (code >= 0x0e00 && code <= 0x0e7f) score += 1; // Thai
    else if (code >= 0xa0 && code <= 0x24f) score -= 1; // mojibake
    else if (code < 0x20) score -= 5;
    else score -= 1;
  }
  return score;
};

const decodeNameBytes = (buffer, platformID) => {
  if (platformID === 1) return buffer.toString("latin1");
  const bytes = buffer.length % 2 ? buffer.subarray(0, buffer.length - 1) : buffer;
  const candidates = [
    Buffer.from(bytes).swap16().toString("utf16le"), // UTF-16BE (standard)
    bytes.toString("utf16le"), // UTF-16LE (found in some legacy files)
  ];
  // A few old fonts store UTF-8 bytes as UTF-16BE code units. Recover them by
  // reading each unit as one byte.
  const units = [];
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const unit = bytes.readUInt16BE(i);
    if (unit > 0xff) {
      units.length = 0;
      break;
    }
    units.push(unit);
  }
  if (units.length) candidates.push(Buffer.from(units).toString("utf8"));
  return candidates.reduce((best, value) =>
    textQuality(value) > textQuality(best) ? value : best,
  );
};

// Read the TTF `name` table, keyed by nameID.
const readNameTable = (filePath) => {
  const names = new Map();
  try {
    const buf = readFileSync(filePath);
    const numTables = buf.readUInt16BE(4);
    for (let i = 0; i < numTables; i += 1) {
      if (buf.toString("ascii", 12 + i * 16, 16 + i * 16) !== "name") continue;
      const tableOffset = buf.readUInt32BE(20 + i * 16);
      const count = buf.readUInt16BE(tableOffset + 2);
      const stringOffset = buf.readUInt16BE(tableOffset + 4);
      for (let j = 0; j < count; j += 1) {
        const rec = tableOffset + 6 + j * 12;
        const platformID = buf.readUInt16BE(rec);
        const nameID = buf.readUInt16BE(rec + 6);
        const length = buf.readUInt16BE(rec + 8);
        const offset = buf.readUInt16BE(rec + 10);
        if (names.has(nameID)) continue;
        const start = tableOffset + stringOffset + offset;
        const raw = buf.subarray(start, start + length);
        names.set(nameID, decodeNameBytes(raw, platformID));
      }
      break;
    }
  } catch {
    /* unreadable files are reported in the summary below */
  }
  return names;
};

const pickName = (names, ids) => {
  for (const id of ids) {
    const value = cleanLocal(names.get(id));
    if (value) return value;
  }
  return "";
};

const WEIGHT_RULES = [
  [900, /\bblack\b/i],
  [800, /\b(extra|ultra)[ -]?bold\b/i],
  [700, /\bbold\b/i],
  [600, /\b(semi|demi)[ -]?bold\b/i],
  [500, /\bmedium\b/i],
  [300, /\blight\b/i],
  [200, /\b(extra|ultra)[ -]?light\b/i],
  [100, /\bthin\b/i],
];
const detectWeight = (parts) => {
  const text = parts.join(" ");
  for (const [weight, pattern] of WEIGHT_RULES) {
    if (pattern.test(text)) return weight;
  }
  return 400;
};
const detectItalic = (parts) =>
  parts.some((part) => /\b(italic|oblique)\b/i.test(part));

// --- load optional overrides ------------------------------------------------
const rawOverrides = JSON.parse(readFileSync(join(ROOT, "fonts.json"), "utf8"));
if (Array.isArray(rawOverrides.authors) || Array.isArray(rawOverrides.fonts)) {
  // The old schema used an authors[] array and a fonts[] array. It is no longer
  // read: files under public/fonts are the source of truth.
  throw new Error(
    "fonts.json still uses the old authors[]/fonts[] schema. See the new optional-override format in README.md.",
  );
}
const groupOverrides = new Map(
  Object.entries(rawOverrides.groups ?? {}).map(([folder, value]) => [
    folder.toLowerCase(),
    value ?? {},
  ]),
);
const fontOverrides = new Map(
  Object.entries(rawOverrides.fonts ?? {}).map(([key, value]) => [
    key.toLowerCase(),
    value ?? {},
  ]),
);
const warnings = [];

// --- scan public/fonts/<group>/*.ttf ---------------------------------------
const entries = [];
const groups = [];
const seenIds = new Set();

if (!readdirSync(PUBLIC_DIR, { withFileTypes: true }).some((e) => e.name === "fonts" && e.isDirectory())) {
  throw new Error(`Font folder not found: ${FONTS_DIR}`);
}

const folders = readdirSync(FONTS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

for (const folder of folders) {
  const files = readdirSync(join(FONTS_DIR, folder), { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.ttf$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (files.length === 0) {
    warnings.push(`public/fonts/${folder} has no TrueType files; skipped`);
    continue;
  }

  const groupOverride = groupOverrides.get(folder.toLowerCase()) ?? {};
  const key = normalizeForFamily(folder).toLowerCase() || `group-${groups.length + 1}`;
  groups.push({
    folder,
    key,
    title: groupOverride.title || folder,
    description:
      groupOverride.description ||
      `${files.length} TrueType font${files.length === 1 ? "" : "s"} in the ${folder} collection.`,
    link: groupOverride.link ?? "",
  });

  for (const file of files) {
    const diskPath = join(FONTS_DIR, folder, file);
    const override = fontOverrides.get(`${folder}/${file}`.toLowerCase()) ?? {};
    const names = readNameTable(diskPath);
    const fallbackName = cleanDisplay(fileNameBase(file).replace(/[_-]+/g, " "));
    const embeddedFamily = pickName(names, [16, 1]);
    const embeddedFull = pickName(names, [4, 6]);
    const subfamily = pickName(names, [17, 2]);

    const displayName = cleanDisplay(override.name) ||
      cleanDisplay(embeddedFamily) ||
      cleanDisplay(embeddedFull) ||
      fallbackName;
    const localName =
      cleanLocal(override.localName) ||
      cleanLocal(embeddedFull) ||
      cleanLocal(embeddedFamily) ||
      fallbackName;

    const weight = Number.isFinite(override.weight)
      ? override.weight
      : detectWeight([subfamily, fileNameBase(file), displayName]);
    const italic =
      typeof override.italic === "boolean"
        ? override.italic
        : detectItalic([subfamily, fileNameBase(file), displayName]);
    const baseId = `${key}:${normalizeForFamily(fileNameBase(file)).toLowerCase() || entries.length + 1}`;
    let id = baseId;
    let idSuffix = 2;
    while (seenIds.has(id)) id = `${baseId}-${idSuffix++}`;
    seenIds.add(id);

    entries.push({
      id,
      folder,
      file,
      groupKey: key,
      displayName,
      localName,
      weight,
      italic,
      cssFamilyBase: normalizeForFamily(displayName) || `Font-${key}-${entries.length + 1}`,
      fileBase: normalizeForFamily(fileNameBase(file)) || "font",
    });
  }
}

if (entries.length === 0) throw new Error(`No .ttf files found under ${FONTS_DIR}`);

// Unique CSS family names: duplicate display names get their group suffix.
const baseCounts = new Map();
for (const entry of entries) {
  baseCounts.set(entry.cssFamilyBase, (baseCounts.get(entry.cssFamilyBase) ?? 0) + 1);
}
const usedFamilies = new Set();
for (const entry of entries) {
  let family =
    (baseCounts.get(entry.cssFamilyBase) ?? 0) > 1
      ? `${entry.cssFamilyBase}-${entry.groupKey}`
      : entry.cssFamilyBase;
  if (usedFamilies.has(family)) family = `${family}-${entry.fileBase}`;
  let suffix = 2;
  while (usedFamilies.has(family)) family = `${familyBase(family)}-${suffix++}`;
  usedFamilies.add(family);
  entry.cssFamily = family;
  entry.previewFamily = `MMFont-${normalizeForFamily(family)}`;
}
function familyBase(value) {
  return value.replace(/-\d+$/, "");
}

const WEIGHT_NAMES = {
  100: "Thin",
  200: "ExtraLight",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "SemiBold",
  700: "Bold",
  800: "ExtraBold",
  900: "Black",
};
const variantLabel = (weight, italic) => {
  const base = WEIGHT_NAMES[weight] ?? String(weight);
  if (!italic) return base;
  return weight === 400 ? "Italic" : `${base} Italic`;
};

const fontsByGroup = new Map();
for (const entry of entries) {
  if (!fontsByGroup.has(entry.groupKey)) fontsByGroup.set(entry.groupKey, []);
  fontsByGroup.get(entry.groupKey).push(entry);
}

// --- emit fontCatalog.generated.ts ------------------------------------------
const catalogLiteral = groups
  .map((group) => {
    const fonts = (fontsByGroup.get(group.key) ?? [])
      .map((f) => {
        const filePath = `/fonts/${f.folder}/${f.file}`;
        const variant =
          `{ weight: ${f.weight}, italic: ${f.italic}, ` +
          `label: ${JSON.stringify(variantLabel(f.weight, f.italic))}, ` +
          `filePath: ${JSON.stringify(filePath)}, ` +
          `downloadFileName: ${JSON.stringify(f.file)}, ` +
          `localName: ${JSON.stringify(f.localName)} }`;
        return (
          `      {\n` +
          `        id: ${JSON.stringify(f.id)},\n` +
          `        displayName: ${JSON.stringify(f.displayName)},\n` +
          `        category: ${JSON.stringify(group.key)},\n` +
          `        filePath: ${JSON.stringify(filePath)},\n` +
          `        cssFamily: ${JSON.stringify(f.cssFamily)},\n` +
          `        previewFamily: ${JSON.stringify(f.previewFamily)},\n` +
          `        localName: ${JSON.stringify(f.localName)},\n` +
          `        downloadFileName: ${JSON.stringify(f.file)},\n` +
          `        defaultWeight: ${f.weight},\n` +
          `        defaultItalic: ${f.italic},\n` +
          `        variants: [${variant}],\n` +
          `      },`
        );
      })
      .join("\n");
    return (
      `  {\n` +
      `    key: ${JSON.stringify(group.key)},\n` +
      `    title: ${JSON.stringify(group.title)},\n` +
      `    description: ${JSON.stringify(group.description)},\n` +
      `    link: ${JSON.stringify(group.link)},\n` +
      `    fonts: [\n${fonts}\n    ],\n` +
      `  },`
    );
  })
  .join("\n");

const keyUnion = groups.map((group) => JSON.stringify(group.key)).join(" | ") || "string";

const generatedTs = `// AUTO-GENERATED by scripts/generateFonts.mjs from public/fonts/<group>/*.ttf.
// Do NOT edit by hand. Run \`npm run fonts\` to regenerate.

export type FontCategoryKey = ${keyUnion};

/** One weight/style of a family (Google-Fonts style: 400 Regular, 700 Bold, ...). */
export interface FontVariant {
  weight: number;
  italic: boolean;
  label: string;
  filePath: string;
  downloadFileName: string;
  localName: string;
}

export interface FontDefinition {
  id: string;
  displayName: string;
  category: FontCategoryKey;
  /** Default variant's file — kept for callers that don't care about weights. */
  filePath: string;
  cssFamily: string;
  previewFamily: string;
  localName: string;
  downloadFileName: string;
  /** Always at least one entry (one entry per scanned TTF). */
  variants: FontVariant[];
  defaultWeight: number;
  defaultItalic: boolean;
}

export interface FontCategory {
  key: FontCategoryKey;
  title: string;
  description: string;
  link: string;
  fonts: FontDefinition[];
}

export const fontCatalog: FontCategory[] = [
${catalogLiteral}
];

export const allFonts: FontDefinition[] = fontCatalog.flatMap((category) => category.fonts);
`;

await writeFile(join(ROOT, "src/data/fontCatalog.generated.ts"), generatedTs, "utf8");

// --- emit public/mmfonts.css -------------------------------------------------
// Relative ./fonts/ URLs keep working when the site is served under a base path.
// No local() source: a same-named font installed on the visitor's computer must
// not silently replace the bundled TTF in a preview or copied CSS.
const css =
  entries
    .map((f) => {
      const url = `./fonts/${f.folder}/${f.file}`.replace(/"/g, "%22");
      return (
        `@font-face {\n` +
        `    font-family:"${f.cssFamily}";\n` +
        `    font-style: ${f.italic ? "italic" : "normal"};\n` +
        `    font-weight: ${f.weight};\n` +
        `    src:url("${url}") format('truetype');\n` +
        `}\n` +
        `.mmfont-${f.cssFamily} {\n` +
        `    font-family: "${f.cssFamily}";\n` +
        `}\n`
      );
    })
    .join("\n") + "\n";

await writeFile(join(PUBLIC_DIR, "mmfonts.css"), css, "utf8");

// --- report ------------------------------------------------------------------
console.log(`Scanned ${entries.length} TrueType files in ${groups.length} folders under public/fonts.`);
console.log(`Generated font catalog (${entries.length} fonts) and mmfonts.css.`);
console.log("Unicode, Win, Zawgyi and older Myanmar fonts are all included as-is from public/fonts.");
for (const overrideKey of fontOverrides.keys()) {
  const [folder, ...rest] = overrideKey.split("/");
  if (!rest.length || !entries.some((f) => `${f.folder}/${f.file}`.toLowerCase() === overrideKey)) {
    warnings.push(`fonts.json override "${overrideKey}" does not match a scanned file in public/fonts/${folder}`);
  }
}
for (const groupKey of groupOverrides.keys()) {
  if (!folders.some((folder) => folder.toLowerCase() === groupKey)) {
    warnings.push(`fonts.json group override "${groupKey}" has no matching folder in public/fonts`);
  }
}
if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  for (const warning of warnings) console.log(`  ! ${warning}`);
}
