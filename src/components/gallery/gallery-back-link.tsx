"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "@/components/icons";

export function GalleryBackLink() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) {
          router.back();
        } else {
          router.push("/gallery");
        }
      }}
      className="group inline-flex h-10 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-brand"
    >
      <ArrowLeft className="size-4 motion-safe:transition-transform motion-safe:group-hover:-translate-x-1" />
      {t("返回上页")}
    </button>
  );
}
