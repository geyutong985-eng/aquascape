"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { useState } from "react";
import type { DesignModel } from "@/types";
import { ArrowDown } from "@/components/icons";

interface ModelCardProps {
  model: DesignModel;
}

export function ModelCard({ model }: ModelCardProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <div className="transition-colors has-aria-expanded:bg-brand/5 motion-reduce:transition-none">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 px-2 py-4 text-left"
      >
        <div className="flex size-7 shrink-0 items-center justify-center">
          <span className="h-6 w-6 rounded-full border border-white/70 shadow-sm" style={{ backgroundColor: model.color.value }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground">{t(model.name)}</p>
          <p className="text-sm text-muted-foreground">{t(model.material)} · {t(model.color.name)}</p>
        </div>
        <span className="text-sm font-medium">¥{model.price}</span>
        <ArrowDown className={`h-4 w-4 text-muted-foreground motion-safe:transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div aria-hidden={!open} className={`grid motion-safe:transition-[grid-template-rows] motion-safe:duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <p className="pb-4 pl-12 text-sm text-brand">{model.tags.map(tag => t(tag)).join(" · ")}</p>
        </div>
      </div>
    </div>
  );
}
