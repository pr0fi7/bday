import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allows several dev servers in parallel (e.g. per-mission agents) without clobbering .next
  distDir: process.env.NEXT_DIST_DIR || ".next",
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
