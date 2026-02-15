import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dungeon Crawler",
  description: "A roguelike dungeon crawler built with Next.js",
};

// This is a SERVER component (no "use client" directive)
// It runs on the server during build time — perfect for layout/metadata
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-900 text-slate-200 min-h-screen">
        {children}
      </body>
    </html>
  );
}
