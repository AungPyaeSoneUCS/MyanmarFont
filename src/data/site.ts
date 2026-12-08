/** Project-wide identity and links. Change these in one place only. */
export const DEVELOPER_NAME = "AungPyaeSoneUCS";
export const GITHUB_REPO_URL =
  "https://github.com/AungPyaeSoneUCS/myanmarfont";

/**
 * Font files always come from the local generated catalog
 * (public/fonts/<group>/<file> -> /fonts/<group>/<file>). This URL is only a
 * link to the source repository; it is never used to load fonts.
 */

/** Admin area (/admin). The password is stored as a SHA-256 digest, never in plain text. */
export const ADMIN_EMAIL = "aungpyaesone.ucsm@gmail.com";
export const ADMIN_PASSWORD_HASH =
  "19fe3c33b721dc303e067cd2b27eaf856c4091b45edac1002722aa9921d90ff9";
export const ADMIN_SESSION_KEY = "mmfont-admin-session";

/** Related sites promoted in the app. Change the list here to update every page. */
export interface PromotedSite {
  name: string;
  url: string;
  tag: string;
  description: string;
}

export const PROMOTED_SITES: PromotedSite[] = [
  {
    name: "Myanmar Typings",
    url: "https://myanmartypings.vercel.app/",
    tag: "Typing practice",
    description: "Learn Myanmar Unicode typing with lessons and word games.",
  },
  {
    name: "Myanmar Unicode Fonts",
    url: "https://myanmarunicodefonts.vercel.app/",
    tag: "Unicode fonts",
    description: "Explore Unicode fonts by style, script, and language.",
  },
];
