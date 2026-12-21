"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { Footer, Header } from "@/components/layouts";
import { GalleryContent } from "@/components/gallery";
import { publicDesigns } from "@/lib/designs";

export default function GalleryPage() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 md:px-8">
        <h1 className="text-3xl font-medium text-foreground mb-8">{t("灵感图库")}</h1>
        <GalleryContent designs={publicDesigns} />
      </main>
      <Footer />
    </div>
  );
}
