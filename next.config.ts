import type { NextConfig } from "next";

const securityHeaders = [
  // Staff tool: never framed by another site, never listed by a search engine.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Page addresses can hold account and report ids; don't send them to other sites.
  { key: "Referrer-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // Both make `next dev` write its own rules into AGENTS.md, which holds only ours.
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
