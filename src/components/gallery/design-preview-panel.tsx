"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { useState } from "react";
import Image from "next/image";
import type { Design } from "@/types";
import { DesignVisual } from "./design-visual";

interface DesignPreviewPanelProps {
  design: Design;
}

export function DesignPreviewPanel({ design }: DesignPreviewPanelProps) {
  const { t } = useTranslation();
  const [activeImage, setActiveImage] = useState(design.coverImage);

  return (
    <div className="min-w-0">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
        {design.galleryImages.map(image => (
          <div key={image} aria-hidden={activeImage !== image}
            className={`absolute inset-0 motion-safe:transition-opacity motion-safe:duration-500 motion-safe:ease-out ${activeImage === image ? "opacity-100" : "opacity-0"}`}>
            {/* Keep the cached thumbnail visible while the larger image loads. */}
            <DesignVisual image={image} title={design.title} colors={design.colors} sizes="150px" className="h-full" />
            {activeImage === image && image.startsWith("/") && (
              <Image src={image} alt="" fill loading="eager"
                sizes="(min-width: 1280px) 812px, (min-width: 1024px) calc(100vw - 444px), calc(100vw - 40px)"
                className="object-cover" />
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-3">
        {design.galleryImages.map((image, index) => (
          <button
            key={image}
            type="button"
            onClick={() => setActiveImage(image)}
            aria-pressed={activeImage === image}
            className="w-1/4 max-w-28 overflow-hidden rounded-md opacity-65 ring-brand ring-offset-2 ring-offset-background transition-opacity hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2 motion-reduce:transition-none"
            aria-label={`${t("查看 {name} 预览", { name: t(design.title) })} ${index + 1}`}
          >
            <DesignVisual image={image} title={design.title} colors={design.colors} sizes="150px" className="aspect-video" />
          </button>
        ))}
      </div>
    </div>
  );
}
