"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { useState } from "react";
import Link from "next/link";
import { hasEditorLayout } from "@/lib/designs";
import type { Design } from "@/types";
import { Heart } from "@/components/icons";
import { DesignVisual } from "./design-visual";

interface DesignCardProps {
  design: Design;
}

export function DesignCard({ design }: DesignCardProps) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState(false);

  return (
    <article className="group relative mb-8 break-inside-avoid">
      <Link href={`/gallery/${design.id}`} className="block rounded-xl">
        <div className="relative overflow-hidden rounded-xl">
          {hasEditorLayout(design) && (
            <span className="absolute left-3 top-3 z-10 rounded-md bg-background/95 px-2.5 py-1 text-xs font-medium text-brand">
              {t("可编辑模板")}
            </span>
          )}
          <DesignVisual
            image={design.coverImage}
            sizes="(min-width: 1280px) 392px, (min-width: 640px) 50vw, 100vw"
            title={design.title}
            colors={design.colors}
            className={`aspect-[4/3] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-[1.035] ${design.height === "tall" ? "md:aspect-[5/4]" : design.height === "short" ? "md:aspect-[5/3]" : "md:aspect-[4/3]"}`}
          />
        </div>
        <h2 className="mt-3 truncate pr-10 text-lg font-medium group-hover:text-brand" title={t(design.title)}>{t(design.title)}</h2>
        <div className="mt-1 flex items-baseline justify-between gap-2 text-sm text-muted-foreground">
          <span className="truncate">{t(design.style)} · {design.tankSize.length} cm</span>
          <span className="shrink-0 tabular-nums">{t("参考 ¥")}{design.priceMin}–{design.priceMax}</span>
        </div>
      </Link>
      <button type="button" aria-pressed={saved} onClick={() => setSaved(!saved)}
        className="absolute -right-2 bottom-5 grid size-10 place-items-center rounded-full text-muted-foreground hover:text-brand aria-pressed:text-brand motion-safe:transition-transform motion-safe:active:scale-90"
        aria-label={saved ? t("取消收藏") : t("收藏设计")}>
        <Heart className={`size-[18px] ${saved ? "fill-current" : ""}`} />
      </button>
    </article>
  );
}
