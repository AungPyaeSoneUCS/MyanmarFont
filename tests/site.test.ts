import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import manifest from "@/app/manifest";
import robots from "@/app/robots";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD_HASH,
  DEVELOPER_NAME,
  GITHUB_REPO_URL,
} from "@/data/site";
import * as site from "@/data/site";

const collectSourceFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });

describe("project identity", () => {
  test("points at the new repository and developer", () => {
    expect(DEVELOPER_NAME).toBe("AungPyaeSoneUCS");
    expect(GITHUB_REPO_URL).toBe(
      "https://github.com/AungPyaeSoneUCS/myanmarfont",
    );
  });

  test("defines the admin account without a plain-text password", () => {
    expect(ADMIN_EMAIL).toBe("aungpyaesone.ucsm@gmail.com");
    expect(ADMIN_PASSWORD_HASH).toMatch(/^[a-f0-9]{64}$/);
  });

  test("does not expose a font CDN or the old repository name", () => {
    expect("CDN_BASE_URL" in site).toBe(false);
    for (const file of collectSourceFiles(join(process.cwd(), "src"))) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toContain("cdn.jsdelivr");
      expect(source).not.toContain("getCdnFontUrl");
      expect(source).not.toContain("CDN_BASE_URL");
      expect(source).not.toContain("NEXT_PUBLIC_CDN_BRANCH");
      expect(source).not.toContain("MyanmarUnicodeFonts");
    }
  });

  test("does not publish the old custom domain", () => {
    expect(existsSync(join(process.cwd(), "docs", "CNAME"))).toBe(false);
  });
});

describe("PWA", () => {
  test("manifest is installable and has icons", () => {
    const result = manifest();
    expect(result.display).toBe("standalone");
    expect(result.start_url).toBe("/");
    expect(result.icons?.length).toBeGreaterThanOrEqual(2);
    expect(result.icons?.some((icon) => icon.sizes === "512x512")).toBe(true);
  });

  test("manifest naming is Myanmar-only", () => {
    const result = manifest();
    expect(result.name).toBe("Myanmar Fonts — Font Preview");
    expect(result.name).not.toMatch(/language/i);
    expect(result.description).not.toMatch(/language/i);
  });

  test("admin area is not indexed", () => {
    expect(robots().rules).toMatchObject({ disallow: "/admin" });
  });
});
