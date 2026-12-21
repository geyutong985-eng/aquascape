"use client";

import { useTranslation } from "@/lib/i18n/provider";

import type { DesignColor } from "@/types";

interface MaterialSwatchProps {
  name: string;
  desc?: string;
  fit?: string;
  colors?: DesignColor[];
}

export function MaterialSwatch({ name, desc, fit, colors = [] }: MaterialSwatchProps) {
  const { t } = useTranslation();
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-medium text-foreground">{t(name)}</h3>
          {desc && <p className="mt-1 text-sm text-muted-foreground">{t(desc)}</p>}
        </div>
        <div className="flex shrink-0 gap-1">
          {colors.slice(0, 3).map((color) => (
            <span key={`${t(name)}-${color.name}`} className="h-5 w-5 rounded-full border border-border" style={{ backgroundColor: color.value }} title={t(color.name)} />
          ))}
        </div>
      </div>
      {fit && <p className="mt-3 text-xs text-muted-foreground">{t("适合：")}{t(fit)}</p>}
    </div>
  );
}
