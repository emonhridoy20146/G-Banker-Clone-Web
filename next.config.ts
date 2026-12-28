import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server in .next/standalone for a VPS or Docker image (no node_modules needed at run time).
  output: "standalone",
};

export default nextConfig;
