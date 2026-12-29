"use client";

import { useTranslation } from "@/lib/i18n/provider";

import type { Design } from "@/types";
import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

export interface GalleryFilters {
  style: string;
  material: string;
  price: string;
  source: string;
  tank: string;
  tag: string;
}

interface DesignFiltersProps {
  designs: Design[];
  filters: GalleryFilters;
  onChange: (filters: GalleryFilters) => void;
}

export const defaultFilters: GalleryFilters = {
  style: "all",
  material: "all",
  price: "all",
  source: "all",
  tank: "all",
  tag: "all",
};

const priceRanges = [
  { label: "全部价格", value: "all" },
  { label: "¥300 以下", value: "under-300" },
  { label: "¥300-500", value: "300-500" },
  { label: "¥500 以上", value: "over-500" },
];

const sourceOptions = [
  { label: "全部来源", value: "all" },
  { label: "官方精选", value: "official" },
  { label: "用户作品", value: "user" },
];

const tankOptions = [
  { label: "全部尺寸", value: "all" },
  { label: "小型缸", value: "small" },
  { label: "标准缸", value: "medium" },
  { label: "大型缸", value: "large" },
];

export function DesignFilters({ designs, filters, onChange }: DesignFiltersProps) {
  const { t } = useTranslation();
  const styles = Array.from(new Set(designs.map((design) => design.style)));
  const materials = Array.from(new Set(designs.flatMap((design) => design.materials)));
  const tags = Array.from(new Set(designs.flatMap((design) => design.models.flatMap((model) => model.tags))));
  const [open, setOpen] = useState(false);
  const count = Object.values(filters).filter(value => value !== "all").length;
  const options = (all: string, values: string[]) => [
    { label: all, value: "all" },
    ...values.map(value => ({ label: value, value })),
  ];
  const groups = [
    ["source", "来源", sourceOptions],
    ["style", "风格", options("全部风格", styles)],
    ["material", "材质", options("全部材质", materials)],
    ["tank", "鱼缸尺寸", tankOptions],
    ["tag", "功能", options("全部功能", tags)],
    ["price", "参考价格", priceRanges],
  ] as const;

  return (
    <aside aria-label={t("筛选")} className="flex flex-wrap items-center justify-between gap-2 border-y border-brand/15 py-2">
      <button type="button" className="flex h-10 items-center gap-2 text-sm font-medium text-brand lg:hidden"
        aria-controls="gallery-filters" aria-expanded={open} onClick={() => setOpen(!open)}>
        <SlidersHorizontal className="size-4" />
        {t("筛选")}{count ? " · " + count : ""}
        <ChevronDown className={`size-4 motion-safe:transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div id="gallery-filters" className={`${open ? "grid" : "hidden"} order-last w-full grid-cols-2 gap-2 pb-2 lg:order-none lg:grid lg:w-auto lg:flex-1 lg:grid-cols-6 lg:pb-0`}>
        {groups.map(([key, title, choices]) => (
          <label key={key} className="relative min-w-0">
            <select aria-label={t(title)} value={filters[key]}
              onChange={event => onChange({ ...filters, [key]: event.target.value })}
              className={`h-10 w-full cursor-pointer appearance-none truncate rounded-lg pl-3 pr-8 text-sm hover:bg-brand/5 motion-safe:transition-colors ${filters[key] === "all" ? "bg-transparent" : "bg-brand/10 font-medium text-brand"}`}>
              {choices.map(choice => <option key={choice.value} value={choice.value}>{t(choice.label)}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-brand" />
          </label>
        ))}
      </div>
      <button type="button" disabled={!count} onClick={() => onChange(defaultFilters)}
        className="h-10 px-3 text-sm font-medium text-brand disabled:text-muted-foreground lg:ml-4">
        {t("重置")}
      </button>
    </aside>
  );
}
