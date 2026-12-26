import type { NextConfig } from "next";
import { showroomOrigin } from "./src/server/catalog/showroom-manifest.ts";

const development = process.env.NODE_ENV === "development";
const media = showroomOrigin() ?? (process.env.VERCEL_ENV ? "" : "https://media.example.test");
const policy = [
  "default-src 'none'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'" + (development ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  `img-src 'self' data: blob: ${media}`,
  `connect-src 'self' blob: https://www.gstatic.com/draco/versioned/decoders/1.5.7/ ${media}` +
    (process.env.VERCEL_ENV ? "" : " data:") + (development ? " ws:" : ""),
  "worker-src 'self' blob:",
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: policy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ...(process.env.VERCEL_ENV === "production"
          ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
          : []),
      ],
    }];
  },
};

export default config;
