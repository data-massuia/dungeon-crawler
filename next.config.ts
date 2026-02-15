import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export — builds plain HTML/CSS/JS files (no Node.js server needed)
  // This lets us deploy to GitHub Pages just like our Vite projects
  output: "export",

  // Base path for GitHub Pages (your repo name)
  basePath: "/dungeon-crawler",

  // Needed for static export with images
  images: { unoptimized: true },
};

export default nextConfig;
