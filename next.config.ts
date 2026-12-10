import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  devIndicators: false,
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
