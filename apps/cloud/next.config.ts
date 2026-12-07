import type { NextConfig } from "next";

function publicDevHostname(): string[] {
  if (process.env.NODE_ENV !== "development" || !process.env.CONCUR_PUBLIC_URL) return [];
  try {
    const url = new URL(process.env.CONCUR_PUBLIC_URL);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash || url.hostname.includes("*")) return [];
    return [url.hostname];
  } catch {
    return [];
  }
}

const config: NextConfig = {
  transpilePackages: ["@concur/contracts"],
  allowedDevOrigins: publicDevHostname(),
  headers() {
    return [{
      source: "/auth/:path*",
      headers: [
        { key: "Cache-Control", value: "no-store, max-age=0" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    }];
  },
};
export default config;
