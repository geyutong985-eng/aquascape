import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LocaleProvider } from "@/lib/i18n/provider";
import { getServerLocale } from "@/lib/i18n/server";
import { createTranslator } from "@/lib/i18n/locale";

const smileySans = localFont({
  src: "../../public/fonts/SmileySans-Oblique.otf.woff2",
  variable: "--font-smiley-sans",
  weight: "400",
  display: "swap",
  fallback: ["Alibaba PuHuiTi", "Microsoft YaHei", "PingFang SC", "sans-serif"],
});

const alibabaPuHuiTi = localFont({
  src: [
    {
      path: "../../public/fonts/AlibabaPuHuiTi-3-55-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/AlibabaPuHuiTi-3-65-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/AlibabaPuHuiTi-3-75-SemiBold.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-alibaba-puhuiti",
  display: "swap",
  fallback: ["Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "sans-serif"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = createTranslator(await getServerLocale());
  return {
    title: t("Finscape - 定制你的理想鱼缸造景"),
    description: t("Finscape 让你按鱼缸尺寸在 3D 视图里试摆装饰，看看比例是否合适、鱼还有多少游动空间。"),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();
  return (
    <html lang={locale} className={`h-full antialiased ${smileySans.variable} ${alibabaPuHuiTi.variable}`}>
      <body className="min-h-full flex flex-col font-sans">
        <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
