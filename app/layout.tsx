import type { Metadata } from "next";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/noto-sans-thai";
import { publicAsset } from "@/lib/public-assets";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pixel Kitchen",
  description: "Watch a block of tofu become a 3D pixel mosaic in a full-screen kitchen.",
  icons: { icon: publicAsset("/pixel.svg") },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
