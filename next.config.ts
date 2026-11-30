import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (see Dockerfile).
  output: "standalone",
  poweredByHeader: false,
  devIndicators: false,
  // Do not generate AGENTS.md during `next dev`.
  agentRules: false,
  turbopack: {
    // Pin the workspace root to this repo (ignore lockfiles in parent folders).
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
