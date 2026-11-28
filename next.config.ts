import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { z } from "zod";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Server-side settings. The build stops with the setting's name when one is not valid.
const env = z
  .object({
    // Spring Boot API (backend/). The browser calls /api/... on this site; Next.js forwards it here.
    BACKEND_URL: z.url().default("http://localhost:8080"),
  })
  .parse({ BACKEND_URL: process.env.BACKEND_URL || undefined });

const backendUrl = env.BACKEND_URL.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  async redirects() {
    // Browsers ask for /favicon.ico by habit; the icon is /icon.svg (src/app/icon.svg). Without this the
    // request falls into the [locale] segment and logs a 404 error in development.
    return [{ source: "/favicon.ico", destination: "/icon.svg", permanent: false }];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
  images: {
    // Uploaded covers/panels are served from object storage (local MinIO in development).
    remotePatterns: [
      { protocol: "http", hostname: "127.0.0.1", port: "9000", pathname: "/**" },
      { protocol: "http", hostname: "localhost", port: "9000", pathname: "/**" },
      ...(process.env.IMAGE_HOST
        ? [{ protocol: "https" as const, hostname: process.env.IMAGE_HOST, pathname: "/**" }]
        : []),
    ],
    // Next.js blocks optimizing images from private IPs; the local MinIO is one.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
  // Off: with partial prefetching, a client-side navigation on Vercel (e.g. header "Log in" from the home page)
  // showed the page without its Suspense content (blank login form, blank phone home) until a reload.
  partialPrefetching: false,
  turbopack: {
    rules: {
      // Tailwind for the global stylesheets. CSS modules (*.module.css, e.g. the webtoon text layer of T47) keep
      // Next.js' own module handling, so their class names stay local.
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
        condition: { not: { path: /\.module\.css$/ } },
      },
    },
  },
};

export default withNextIntl(nextConfig);
