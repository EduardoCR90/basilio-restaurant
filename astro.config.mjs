import { defineConfig } from "astro/config";

export default defineConfig({
  site: process.env.SITE_URL || "https://eduardocr90.github.io/",
  base: process.env.SITE_BASE || "/basilio-restaurant",
  output: "static",
  image: { remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/**" }] },
  trailingSlash: "always",
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
});
