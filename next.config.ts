import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  serverExternalPackages: ["pdfjs-dist"],
  experimental: {
    agentFeedback: true,
    cpus: 1,
    workerThreads: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
