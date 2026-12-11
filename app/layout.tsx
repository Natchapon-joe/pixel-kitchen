import type { Metadata } from "next";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/noto-sans-thai";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pixel Kitchen — ครัวปรุงพิกเซล",
  description: "ชมเต้าหู้ก้อนเดียวค่อย ๆ กลายเป็นโมเสกพิกเซลสามมิติบนเขียง Pixel Kitchen",
  icons: { icon: "/pixel.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
