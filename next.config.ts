import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't tell visitors which framework runs the site.
  poweredByHeader: false,
  // Next 16.5 otherwise writes an AGENTS.md into the project on every run.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Browsers must trust the file type we send, not guess one.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Other sites see only our domain, never the code in the form link.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // No other site can show the admin pages inside its own page and trick
        // William into clicking them.
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
};

export default nextConfig;
