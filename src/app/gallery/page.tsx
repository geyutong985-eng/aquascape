"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { Footer, Header } from "@/components/layouts";
import styles from "@/components/layouts/interior.module.css";
import { GalleryContent } from "@/components/gallery";
import { publicDesigns } from "@/lib/designs";

export default function GalleryPage() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-5 pb-20 pt-28 md:pt-32 lg:px-9">
        <h1 className={`heading-1 mb-7 ${styles.enter}`}>{t("灵感图库")}</h1>
        <div className={styles.follow}>
          <GalleryContent designs={publicDesigns} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
