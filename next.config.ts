import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Product and banner artwork is served from /public today. When images move
  // to a hosted store (Cloudinary, S3, UploadThing…), add the hostname here.
  images: {
    remotePatterns: [],
    formats: ["image/avif", "image/webp"],
  },
  // Keep AI agent rule files out of the repository; project docs live in docs/.
  agentRules: false,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
