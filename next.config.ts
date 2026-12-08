import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    // When product photos move to a CDN or storage bucket, allow its host here:
    // remotePatterns: [{ protocol: "https", hostname: "your-cdn.example.com" }],
  },
};

export default nextConfig;
