"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { useState } from "react";
import { hasEditorLayout } from "@/lib/designs";
import type { Design } from "@/types";
import { DesignVisual } from "./design-visual";

interface DesignPreviewPanelProps {
  design: Design;
}

export function DesignPreviewPanel({ design }: DesignPreviewPanelProps) {
  const { t } = useTranslation();
  const [activeImage, setActiveImage] = useState(design.coverImage);

  return (
    <div className="flex h-full flex-col">
      <DesignVisual image={activeImage} title={design.title} colors={design.colors} className="min-h-[420px] flex-1 rounded-lg border lg:min-h-0" />
      <div className="mt-3 grid grid-cols-3 gap-3">
        {design.galleryImages.map((image) => (
          <button
            key={image}
            type="button"
            onClick={() => setActiveImage(image)}
            className={`overflow-hidden rounded-md border transition-colors ${activeImage === image ? "border-brand" : "border-border"}`}
            aria-label={t("查看 {name} 预览", { name: t(design.title) })}
          >
            <DesignVisual image={image} title={design.title} colors={design.colors} className="aspect-[4/3]" />
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-lg border bg-card p-4">
        <p className="text-sm font-medium text-foreground">{hasEditorLayout(design) ? t("可编辑模板") : t("灵感参考")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{hasEditorLayout(design)
            ? t("可在 3D 编辑器中调整摩天轮和气泡群。鱼、水草和背景仅用于效果展示。")
            : t("这个案例暂未开放 3D 模板，可以选好鱼缸尺寸后自由搭建。")}</p>
      </div>
    </div>
  );
}
