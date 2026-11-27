# Myanmar Fonts

**Developer:** [AungPyaeSoneUCS](https://github.com/AungPyaeSoneUCS)
**Repository:** https://github.com/AungPyaeSoneUCS/myanmarfont

A Next.js (App Router) + Tailwind v4 app for previewing and downloading Myanmar
fonts. This is the only project in the repo; the former custom domain has been
removed, so the site uses the default GitHub Pages domain.

- **324 TrueType fonts in 20 folder groups**, discovered automatically from
  `public/fonts/`. Every `.ttf` / `.TTF` is kept, including duplicate copies in
  `U4 ABC` / `U4ABC` and `Shwe Thwe 1 TO 80` / `U4 Shwe Thway`. One scanned file
  = one font card.
- Unicode, Win, Zawgyi and older Myanmar fonts are all included as-is. There is
  no encoding detection, conversion, language filter or style filter.
- **Font files load only from `public/fonts/<group>/<file>`**, exposed locally as
  `/fonts/<group>/<file>`. `docs/` and `out/` are published build artifacts, not
  font sources; no CDN or external font URL is used.
- Preview `@font-face` rules use **only** that bundled URL — no `local()` source
  and no font-name fallback — so a same-named font installed on the visitor's
  computer cannot replace the scanned TTF.
- Live Myanmar text previews with the weight detected from each TTF.
- **Left side:** collapsible Group filter working with the search box, plus a
  short note about the included font encodings.
- **Right side:** free-form preview text, font size and line height.
- **Header:** search, list/grid view toggle and day/night switch beside the
  GitHub icon, PWA install button, and mobile drawers for both side panels.
- Responsive on phones, tablets and desktops: compact header rows on small
  screens, drawer filters/preview settings below the desktop breakpoints,
  `100dvh` panels with safe-area padding, and adaptive card grids.
- **Admin page** at `/admin` for uploading fonts and editing preview text.
- Installable PWA with a service worker, offline app shell and generated icons.
- Adding fonts permanently requires **only** a TTF file in a folder under
  `public/fonts/` — no catalog file to edit and no component change needed.

## Commands

Run everything from the repository root — no `cd` needed:

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Dev server at <http://localhost:3000> |
| `npm run build` | Production build (`.next/`) |
| `npm start` | Serve the production build |
| `npm run fonts` | Re-scan `public/fonts/` and regenerate the catalog + `mmfonts.css` |
| `npm run icons` | Regenerate the PWA icons |
| `npm run admin:hash -- "new-password"` | Print a SHA-256 hash for `src/data/site.ts` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` / `npm run test:watch` | Vitest suite |
| `npm run production` | Static export to `out/` and publish into `docs/` |
| `NEXT_PUBLIC_BASE_PATH=/myanmarfont npm run production` | Same, for a GitHub Pages project site |

## Project structure

```
./
├── fonts.json                     # OPTIONAL overrides (names, weights, group titles)
├── next.config.ts                 # strict mode, optional basePath, static export switch
├── postcss.config.mjs             # Tailwind v4 PostCSS plugin
├── tsconfig.json                  # TypeScript + "@/*" -> "./src/*" alias
├── vitest.config.mts              # Test runner config (jsdom + React plugin)
├── vitest.setup.ts                # jest-dom matchers + cleanup
├── scripts/
│   ├── generateFonts.mjs          # Scans public/fonts and generates catalog + CSS
│   ├── generateIcons.mjs          # Generates PNG PWA icons (no native deps)
│   ├── adminHash.mjs              # Hashes a new admin password
│   └── export.mjs                 # Static build + clean docs/ publish
├── public/
│   ├── fonts/<group>/*.ttf        # SOURCE OF TRUTH: one folder per group, TTFs inside (324 files)
│   ├── mmfonts.css                # GENERATED global @font-face stylesheet
│   ├── sw.js                      # Service worker (offline app shell)
│   ├── icons/*.png                # Generated PWA icons
│   ├── apple-touch-icon.png       # Generated iOS icon
│   └── .nojekyll                  # Keeps GitHub Pages from ignoring _next/
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Metadata, manifest, icons, global CSS link
│   │   ├── page.tsx               # Renders the client App
│   │   ├── admin/page.tsx         # Admin route (noindex via robots.txt)
│   │   ├── manifest.ts            # PWA manifest (force-static for export)
│   │   ├── robots.ts              # robots.txt (force-static for export)
│   │   └── globals.css            # Tailwind v4 + scrollbar utility
│   ├── App.tsx                    # "use client" boundary; providers + app shell
│   ├── Context/
│   │   ├── mmfontContext.tsx      # Settings, group filter, localStorage restore
│   │   ├── adminContext.tsx       # Admin session + browser-stored uploads
│   │   ├── themeContext.tsx       # Persisted light/dark theme
│   │   └── toastContext.tsx       # Toast queue
│   ├── components/
│   │   ├── Header.tsx             # Search, view mode, theme, install, repo link
│   │   ├── ThemeToggle.tsx        # Day/night switch beside the GitHub icon
│   │   ├── Sidebar.tsx            # LEFT group filter + encoding note + credit
│   │   ├── PreviewPanel.tsx       # RIGHT preview text + typography controls
│   │   ├── PWAInstall.tsx         # beforeinstallprompt button
│   │   ├── AdminPanel.tsx         # /admin login, upload, preview text, export
│   │   ├── MainContent.tsx        # Group filter + folder-group sections/colors
│   │   ├── fontList.tsx           # Grid/list switch
│   │   ├── fontBox.tsx            # Preview card, weights, copy, download
│   │   └── Toast.tsx
│   └── data/
│       ├── site.ts                # Developer, repo, admin credentials (one place)
│       ├── fontCatalog.generated.ts  # GENERATED typed catalog (never hand-edit)
│       ├── fontCatalog.ts            # Re-exports + local URL helper
│       └── useFontCatalog.ts         # Merges admin uploads into the catalog
├── docs/                          # Published static site (GitHub Pages)
└── tests/                         # Vitest + Testing Library
```

### One place for identity and links

All project links and the admin account live in `src/data/site.ts`:

```ts
DEVELOPER_NAME      = "AungPyaeSoneUCS"
GITHUB_REPO_URL     = "https://github.com/AungPyaeSoneUCS/myanmarfont"
ADMIN_EMAIL         = "aungpyaesone.ucsm@gmail.com"
ADMIN_PASSWORD_HASH = "<SHA-256 of the admin password>"
```

The header icon, sidebar credit, page metadata and copy/download buttons all
read from these constants. `GITHUB_REPO_URL` is just a link — font bytes never
come from it. To change the admin password, run
`npm run admin:hash -- "new-password"` and paste the printed hash into
`ADMIN_PASSWORD_HASH`.

## How the data flows

```
public/fonts/<group>/*.ttf  ──npm run fonts──>  src/data/fontCatalog.generated.ts
fonts.json (optional)       ─────────────────>  public/mmfonts.css
```

`scripts/generateFonts.mjs`:

1. Walks every immediate subfolder of `public/fonts`; the **folder name is the
   group title** (slugified into the filter key) and every `.ttf` / `.TTF`
   inside becomes a font card. Duplicate files in different folders are kept.
2. Reads each TTF's `name` table for the display name, internal name, subfamily
   and weight (Regular / Bold / Light / …). Legacy UTF-8 and mixed-endian name
   tables are decoded correctly.
3. Derives a unique CSS family per file (duplicate names get the group suffix),
   preview family, download name and local URL `/fonts/<group>/<file>`.
4. Treats every scanned file as a Myanmar font regardless of encoding, so
   Unicode, Win, Zawgyi and older Myanmar files are all shown without labels.
5. Writes the generated TypeScript and CSS and reports the scan summary.

`fonts.json` is **optional overrides only** — it never lists files:

```json
{
  "groups": {
    "Patauk": { "title": "Patauk", "description": "Font group" }
  },
  "fonts": {
    "Patauk/Padauk.ttf": {
      "name": "Padauk",
      "weight": 400,
      "localName": "Padauk",
      "italic": false
    }
  }
}
```

Keys are case-insensitive `folder/file` paths. Supported overrides: `name`,
`localName`, `weight`, `italic`.

## How the app works

- **Filters:** group plus search, with sidebar counts. The group section in the
  left panel can be collapsed independently and that state is remembered in
  `localStorage`.
- **Previews:** one `@font-face` per scanned TTF is injected into a single
  `<style id="mmfont-preview-faces">` tag. One scanned file = one card, and its
  face points only at that card's `/fonts/<group>/<file>` URL. The right-side
  panel controls the same sample text and typography for every card; each card
  differs only by the font file it renders. The default sample is
  `jrefrmjynfudk wdkhwpfawG cspfonf`, revealed with a shared typewriter effect
  and caret; editing the textarea restarts it from the first character. Reduced
  motion shows the full text immediately.
- **View mode:** list/grid buttons in the header next to the GitHub icon.
- **Theme:** a day/night switch, also beside the GitHub icon, toggles a `.dark`
  class on `<html>` with modern hover/select transitions across every page. The
  choice is saved in `localStorage` and applied before first paint so there is
  no flash; it also follows the OS preference on a first visit.
- **Copy / download:** copy emits the card's CSS using the same local
  `/fonts/<group>/<file>` URL the preview uses, with no `local()` or CDN source;
  download fetches the selected weight from that URL. Admin-uploaded fonts use
  their in-browser data URL.
- **Group headings** are plain titles with a count badge, colored by a stable
  hash of the folder key — adding folders needs no palette edit.
- **State:** preview settings, collapsed group section, theme and uploaded fonts
  persist in `localStorage` via effect-safe providers (no SSR hydration
  mismatch). The selected group and admin session stay in memory /
  `sessionStorage`.

## Admin page (`/admin`)

Open `/admin` and sign in with the email configured in `src/data/site.ts` and
the password whose SHA-256 hash is stored there. The dashboard lets you:

- change Preview Text (same store as the right-side preview panel) and copy it;
- upload one or more `.ttf` files (max 3 MB each), choose a font group (existing
  or new) and weight, then see the fonts in the preview immediately;
- remove individual uploads or clear them all;
- copy the optional `fonts.json` overrides for permanent publishing.

**Important:** this is a static GitHub Pages site with no server. Uploaded TTFs
are converted to data URLs and saved **in the current browser only**, and the
sign-in is a client-side convenience gate — not real server security. To share
a font with everyone, copy the file into `public/fonts/<group>/`, run
`npm run fonts` and `npm run production`. No manual catalog edit is required
unless you want to override the detected name or weight.

## PWA install

`public/sw.js` caches the app shell and same-origin assets from the local build
(network-first for navigation, cache-first for static files, including the
generated font files). `src/App.tsx` registers it in production. The manifest
points to generated 192/512 px icons, and the header shows an **Install** button
when the browser fires `beforeinstallprompt`. Already-installed users do not see
the button. Regenerate icons with `npm run icons` after changing the mark in
`scripts/generateIcons.mjs`.

## Adding fonts later (the only workflow you need)

1. Copy the `.ttf` or `.TTF` file(s) into `public/fonts/<group>/`. Create a new
   folder for a new group — its name becomes the heading and filter option.
2. *(Optional)* add an entry to `fonts.json` under `"fonts"` keyed by
   `"<folder>/<file>"` to rename the font or pin its weight.
3. Run:
   ```bash
   npm run fonts
   npm test && npm run typecheck && npm run build
   ```
4. Publish with `npm run production`.

Never hand-edit `fontCatalog.generated.ts` or `public/mmfonts.css`.

## Deployment

`npm run production` completely cleans `docs/`, writes a fresh static export
there, and is ready to commit/push to
https://github.com/AungPyaeSoneUCS/myanmarfont. No `CNAME` is written or
preserved — a custom domain is intentionally not used. The exported `docs/` and
`out/` folders only carry copies of the files that were read from
`public/fonts/`; they are never a font source in the app code.

For a project-site URL such as `https://aungpaesoneucs.github.io/myanmarfont/`:

```bash
NEXT_PUBLIC_BASE_PATH=/myanmarfont npm run production
```
