"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Header, Footer } from "@/components/layouts";
import { useTranslation } from "@/lib/i18n/provider";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center px-6 pt-20 text-center">
        <p className="mb-3 text-sm font-semibold text-brand">404</p>
        <h1 className="heading-1">{t("页面未找到")}</h1>
        <p className="mt-4 text-muted-foreground">{t("这个页面可能已移动或不存在。")}</p>
        <Button asChild className="mt-6"><Link href="/">{t("返回首页")}</Link></Button>
      </main>
      <Footer />
    </div>
  );
}
