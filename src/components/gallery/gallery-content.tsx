"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { useMemo, useState } from "react";
import type { Design } from "@/types";
import { Button } from "@/components/ui/button";
import { DesignFilters, defaultFilters, type GalleryFilters } from "./design-filters";
import { MasonryGrid } from "./masonry-grid";

interface GalleryContentProps {
  designs: Design[];
}

export function GalleryContent({ designs }: GalleryContentProps) {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<GalleryFilters>(defaultFilters);
  const filteredDesigns = useMemo(() => {
    return designs.filter((design) => {
      const styleMatch = filters.style === "all" || design.style === filters.style;
      const materialMatch = filters.material === "all" || design.materials.includes(filters.material);
      const sourceMatch = filters.source === "all" || design.authorType === filters.source;
      const tagMatch = filters.tag === "all" || design.models.some((model) => model.tags.includes(filters.tag));
      const tankLength = design.tankSize.length;
      const tankMatch =
        filters.tank === "all" ||
        (filters.tank === "small" && tankLength < 50) ||
        (filters.tank === "medium" && tankLength >= 50 && tankLength < 75) ||
        (filters.tank === "large" && tankLength >= 75);
      const priceMatch =
        filters.price === "all" ||
        (filters.price === "under-300" && design.priceMin < 300) ||
        (filters.price === "300-500" && design.priceMin <= 500 && design.priceMax >= 300) ||
        (filters.price === "over-500" && design.priceMax > 500);

      return styleMatch && materialMatch && sourceMatch && tagMatch && tankMatch && priceMatch;
    });
  }, [designs, filters]);

  return (
    <div className="space-y-7">
      <DesignFilters designs={designs} filters={filters} onChange={setFilters} />
      <section>
        {filteredDesigns.length > 0 ? (
          <MasonryGrid designs={filteredDesigns} />
        ) : (
          <div className="px-6 py-16 text-center">
            <h2 className="text-xl font-medium text-foreground">{t("没有匹配的设计")}</h2>
            <Button className="mt-6" onClick={() => setFilters(defaultFilters)}>{t("恢复全部")}</Button>
          </div>
        )}
      </section>
    </div>
  );
}
