"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useAdmin } from "@/Context/adminContext";
import { useFontContext } from "@/Context/mmfontContext";
import { useToast } from "@/Context/toastContext";
import type { AppFontDefinition } from "@/data/fontCatalog";
import { useFontCatalog } from "@/data/useFontCatalog";
import { ADMIN_EMAIL, GITHUB_REPO_URL } from "@/data/site";
import { MoreSites } from "./MoreSites";

const MAX_FONT_BYTES = 3 * 1024 * 1024;
const NEW_OPTION = "__new__";

const stripExtension = (name: string) => name.replace(/\.ttf$/i, "");

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "custom";

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });

const copyText = async (text: string) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  document.body.removeChild(area);
};

export const AdminPanel: React.FC = () => {
  const { isAuthenticated, login, logout, customFonts, addFont, removeFont, clearFonts } =
    useAdmin();
  const { previewText, changePreviewText } = useFontContext();
  const { showToast } = useToast();
  const { fontCatalog } = useFontCatalog();

  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [files, setFiles] = useState<File[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [authorKey, setAuthorKey] = useState(fontCatalog[0]?.key ?? "");
  const [newAuthor, setNewAuthor] = useState("");
  const [weight, setWeight] = useState(400);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Fonts are discovered from public/fonts/<group>/*.ttf. The admin export is
  // therefore only the OPTIONAL fonts.json overrides for the uploaded files.
  const exportSnippet = useMemo(() => {
    const groups: Record<string, { title: string }> = {};
    const fonts: Record<
      string,
      { name: string; localName: string; weight: number; italic: boolean }
    > = {};
    for (const font of customFonts) {
      const folder = font.customCategoryTitle ?? font.category;
      if (font.customCategoryTitle) groups[folder] = { title: font.customCategoryTitle };
      fonts[`${folder}/${font.downloadFileName}`] = {
        name: font.displayName,
        localName: font.localName,
        weight: font.defaultWeight,
        italic: font.defaultItalic,
      };
    }
    return JSON.stringify({ groups, fonts }, null, 2);
  }, [customFonts]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    const result = await login(email, password);
    setLoggingIn(false);
    if (!result.ok) {
      setLoginError(result.error ?? "Login failed.");
      return;
    }
    setPassword("");
    showToast("Admin area unlocked", "success");
  };

  const handleFiles = (selected: FileList | null) => {
    const all = Array.from(selected ?? []);
    const valid = all.filter((file) => /\.ttf$/i.test(file.name));
    const tooLarge = valid.find((file) => file.size > MAX_FONT_BYTES);
    if (tooLarge) {
      setUploadError(`${tooLarge.name} is larger than 3 MB — please use a smaller TTF.`);
      setFiles([]);
      return;
    }
    setUploadError(
      valid.length < all.length ? "Only .ttf files were kept from your selection." : "",
    );
    setFiles(valid);
    if (valid.length === 1) setDisplayName(stripExtension(valid[0].name));
  };

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploadError("");
    if (files.length === 0) {
      setUploadError("Choose at least one .ttf file first.");
      return;
    }

    let categoryKey = authorKey;
    let categoryTitle: string | undefined;
    if (authorKey === NEW_OPTION) {
      categoryTitle = newAuthor.trim();
      if (!categoryTitle) {
        setUploadError("Enter a font group folder name.");
        return;
      }
      categoryKey = slugify(categoryTitle);
      if (fontCatalog.some((category) => category.key === categoryKey)) {
        categoryKey = `${categoryKey}-custom`;
      }
    }

    const finalWeight = Number.isFinite(weight)
      ? Math.min(900, Math.max(100, weight))
      : 400;

    setUploading(true);
    try {
      const stamp = Date.now().toString(36);
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        const dataUrl = await readAsDataUrl(file);
        const name = files.length === 1 ? displayName.trim() || stripExtension(file.name) : stripExtension(file.name);
        const safeName = name.replace(/[^A-Za-z0-9]/g, "") || `Custom${stamp}${index}`;
        const definition: AppFontDefinition = {
          id: `custom:${categoryKey}:${safeName}:${stamp}:${index}`,
          displayName: name,
          category: categoryKey,
          customCategoryTitle: categoryTitle,
          custom: true,
          filePath: dataUrl,
          cssFamily: safeName,
          previewFamily: `MMFont-Custom-${safeName}-${stamp}-${index}`,
          localName: name,
          downloadFileName: file.name,
          variants: [
            {
              weight: finalWeight,
              italic: false,
              label: finalWeight === 400 ? "Regular" : String(finalWeight),
              filePath: dataUrl,
              downloadFileName: file.name,
              localName: name,
            },
          ],
          defaultWeight: finalWeight,
          defaultItalic: false,
        };
        const result = addFont(definition);
        if (!result.ok) {
          setUploadError(result.error ?? "Could not save the font.");
          break;
        }
      }
      setFiles([]);
      setDisplayName("");
      setNewAuthor("");
      showToast("Fonts added to this browser's preview", "success");
    } catch (error) {
      console.error("Font upload failed:", error);
      setUploadError("Could not read the selected file.");
    } finally {
      setUploading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-gray-50 px-4 py-8 dark:bg-slate-950">
        <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-black text-lg font-bold text-white dark:bg-white dark:text-black">
              M
            </div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">Admin area</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Sign in to manage fonts and preview text.</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            {loginError && <p className="text-sm text-red-600">{loginError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-black transition-colors hover:bg-gray-800 dark:hover:bg-slate-200 disabled:opacity-60"
            >
              {loggingIn ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div className="mt-6 flex items-center justify-between border-t border-gray-100 dark:border-slate-800 pt-4 text-xs text-gray-500 dark:text-slate-400">
            <Link href="/" className="hover:text-black hover:underline dark:hover:text-white">
              ← Back to preview
            </Link>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:text-black hover:underline dark:hover:text-white">
              Repository
            </a>
          </div>
        </div>
        <div className="w-full max-w-sm">
          <MoreSites compact />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-slate-950">
      <header className="sticky top-0 z-30 border-b border-gray-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
          <div>
            <h1 className="text-lg font-bold text-gray-900 dark:text-slate-100">Admin area</h1>
            <p className="text-xs text-gray-500 dark:text-slate-400">Fonts and preview text for this browser</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-xl border border-gray-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-slate-200 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800"
            >
              Open preview
            </Link>
            <button
              onClick={logout}
              className="rounded-xl bg-black px-3 py-2 text-sm font-medium text-white dark:bg-white dark:text-black transition-colors hover:bg-gray-800 dark:hover:bg-slate-200"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-2 lg:px-6">
        {/* Preview text */}
        <section className="rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-base font-bold text-gray-900 dark:text-slate-100">Preview Text</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            Saved in this browser and used by every font card.
          </p>
          <textarea
            rows={7}
            value={previewText}
            onChange={(e) => changePreviewText(e.target.value)}
            className="mt-4 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <div className="mt-3">
            <button
              type="button"
              onClick={async () => {
                await copyText(previewText);
                showToast("Preview text copied", "success");
              }}
              className="rounded-lg bg-gray-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700"
            >
              Copy text
            </button>
          </div>
        </section>

        {/* Upload form */}
        <section className="rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-base font-bold text-gray-900 dark:text-slate-100">Upload Font</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            .ttf only, up to 3 MB per file. Files stay in this browser.
          </p>
          <form onSubmit={handleUpload} className="mt-4 space-y-4">
            <div>
              <label htmlFor="font-file" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Font file(s)
              </label>
              <input
                id="font-file"
                type="file"
                accept=".ttf,font/ttf"
                multiple
                onChange={(e) => handleFiles(e.target.files)}
                className="w-full text-xs text-gray-600 dark:text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-black file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white file:transition-colors hover:file:bg-gray-800 dark:file:bg-white dark:file:text-black dark:hover:file:bg-slate-200"
              />
              {files.length > 0 && (
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                  {files.length} file{files.length !== 1 ? "s" : ""} selected
                </p>
              )}
            </div>

            <div>
              <label htmlFor="font-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Display name
              </label>
              <input
                id="font-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Auto-filled from file name"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="font-author" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Font group (folder)
              </label>
              <select
                id="font-author"
                value={authorKey}
                onChange={(e) => setAuthorKey(e.target.value)}
                className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 pr-10 text-sm font-medium text-gray-800 shadow-sm outline-none transition-all hover:border-gray-400 hover:bg-white hover:shadow focus:border-gray-900 focus:ring-4 focus:ring-gray-900/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-700 dark:focus:border-white dark:focus:ring-white/10"
              >
                {fontCatalog.map((category) => (
                  <option key={category.key} value={category.key}>
                    {category.title}
                  </option>
                ))}
                <option value={NEW_OPTION}>+ New font group…</option>
              </select>
              {authorKey === NEW_OPTION && (
                <input
                  type="text"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="New folder name"
                  className="mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              )}
            </div>

            <div className="w-32">
              <label htmlFor="font-weight" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Weight
              </label>
              <input
                id="font-weight"
                type="number"
                min={100}
                max={900}
                step={100}
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 pr-10 text-sm font-medium text-gray-800 shadow-sm outline-none transition-all hover:border-gray-400 hover:bg-white hover:shadow focus:border-gray-900 focus:ring-4 focus:ring-gray-900/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-700 dark:focus:border-white dark:focus:ring-white/10"
              />
            </div>

            {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}
            <button
              type="submit"
              disabled={uploading}
              className="w-full rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-black transition-colors hover:bg-gray-800 dark:hover:bg-slate-200 disabled:opacity-60"
            >
              {uploading ? "Reading files…" : "Add font to preview"}
            </button>
          </form>
        </section>

        {/* Uploaded fonts */}
        <section className="rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-slate-100">
                Uploaded fonts <span className="text-sm font-normal text-gray-400 dark:text-slate-500">({customFonts.length})</span>
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                Grouped by the folder you choose; stored in this browser only.
              </p>
            </div>
            {customFonts.length > 0 && (
              <button
                onClick={() => {
                  if (window.confirm("Remove all uploaded fonts from this browser?")) {
                    clearFonts();
                    showToast("Uploaded fonts cleared", "success");
                  }
                }}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
              >
                Clear all
              </button>
            )}
          </div>
          {customFonts.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400 dark:text-slate-500">Nothing uploaded yet.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {customFonts.map((font) => (
                <li
                  key={font.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 dark:bg-slate-950 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-800 dark:text-slate-100">{font.displayName}</p>
                    <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                      {font.customCategoryTitle ?? font.category}
                    </p>
                  </div>
                  <button
                    onClick={() => removeFont(font.id)}
                    className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
                    aria-label={`Remove ${font.displayName}`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Permanent publishing */}
        <section className="rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-base font-bold text-gray-900 dark:text-slate-100">Publish to the repository</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            Browser uploads are only visible here. To publish a font, copy the
            TTF into <code>public/fonts/&lt;group-folder&gt;/</code> and run{" "}
            <code>npm run fonts</code> then <code>npm run production</code>.
            No catalog edit is needed — the generator scans every folder for
            TrueType files. The JSON below is only needed to rename a font or
            pin its weight.
          </p>
          <pre className="mt-3 max-h-64 overflow-auto rounded-xl bg-gray-900 p-3 text-xs leading-relaxed text-gray-100 dark:bg-slate-100 dark:text-slate-900">
            {customFonts.length === 0 ? "// Upload a font to generate optional fonts.json overrides" : exportSnippet}
          </pre>
          {customFonts.length > 0 && (
            <button
              onClick={async () => {
                await copyText(exportSnippet);
                showToast("fonts.json overrides copied", "success");
              }}
              className="mt-3 rounded-xl border border-gray-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800"
            >
              Copy JSON overrides
            </button>
          )}
          {customFonts.some((font) => font.customCategoryTitle) && (
            <p className="mt-3 text-xs text-gray-500 dark:text-slate-400">
              For a new group, create a folder with that exact name under{" "}
              <code>public/fonts/</code>.
            </p>
          )}
          <p className="mt-4 border-t border-gray-100 dark:border-slate-800 pt-3 text-xs text-gray-400 dark:text-slate-500">
            This sign-in is a client-side gate for convenience, not server security.
          </p>
        </section>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-8 lg:px-6">
        <MoreSites />
      </div>
    </main>
  );
};
