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
