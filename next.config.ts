import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static site only: no server, no API routes. Trade data never leaves the browser.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
