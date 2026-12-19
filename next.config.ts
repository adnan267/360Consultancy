import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Lets `next dev` use the local D1 / R2 bindings from wrangler.jsonc. No effect in production builds.
initOpenNextCloudflareForDev();

const isDev = process.env.NODE_ENV !== "production";

// 'unsafe-inline' for scripts is required by Next.js inline bootstrap scripts
// unless nonces are wired through middleware. Everything else is locked down.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self' data:",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/umrah", destination: "/religious-tours/umrah", permanent: true },
      { source: "/hajj", destination: "/religious-tours/hajj", permanent: true },
      { source: "/spiritual-tours", destination: "/religious-tours", permanent: true },
      { source: "/holy-tours", destination: "/religious-tours", permanent: true },
      { source: "/destinations/:slug", destination: "/countries/:slug", permanent: true },
      { source: "/assessment", destination: "/wizard", permanent: true },
      { source: "/privacy-policy", destination: "/privacy", permanent: true },
      { source: "/terms-and-conditions", destination: "/terms", permanent: true },
      { source: "/refund", destination: "/refund-policy", permanent: true },
      { source: "/cancellation-policy", destination: "/refund-policy", permanent: true },
      { source: "/delivery-policy", destination: "/service-delivery-policy", permanent: true },
      { source: "/shipping-policy", destination: "/service-delivery-policy", permanent: true },
      { source: "/service-fulfillment-policy", destination: "/service-delivery-policy", permanent: true },
      { source: "/login", destination: "/portal/login", permanent: false },
      { source: "/register", destination: "/portal/register", permanent: false },
      { source: "/forgot-password", destination: "/portal/forgot", permanent: false },
      { source: "/dashboard", destination: "/portal", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/portal/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
