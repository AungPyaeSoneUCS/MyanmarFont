import type { NextConfig } from "next";

// `npm run build`        -> normal Next.js build (npm start)
// `npm run production`   -> static export into out/ + publish into ./docs/
// Set NEXT_PUBLIC_BASE_PATH=/repo-name when hosting under a sub-path.
const isStaticExport = process.env.STATIC_EXPORT === "1";
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  ...(isStaticExport
    ? {
        output: "export" as const,
        trailingSlash: true,
        distDir: ".next",
      }
    : {}),
};

export default nextConfig;
