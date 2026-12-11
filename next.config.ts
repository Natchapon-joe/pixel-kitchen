import type { NextConfig } from "next";

const staticExport = process.env.PIXEL_KITCHEN_STATIC_EXPORT === "true";

const nextConfig: NextConfig = {
  devIndicators: false,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  ...(staticExport && { output: "export", trailingSlash: true }),
};

export default nextConfig;
