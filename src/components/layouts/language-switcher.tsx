"use client";

import { Check, ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useTranslation } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { parseLocale, type Locale } from "@/lib/i18n/locale";

const languages: { locale: Locale; name: string }[] = [
  { locale: "zh-CN", name: "简体中文" },
  { locale: "en", name: "English" },
];

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useTranslation();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t("切换语言")}
          className={cn("inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring", className)}
        >
          {locale === "en" ? "EN" : "中文"}
          <ChevronDown className="h-3 w-3" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-[100] min-w-32 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-sm">
          <DropdownMenu.RadioGroup value={locale} onValueChange={(value) => setLocale(parseLocale(value))}>
            {languages.map((language) => (
              <DropdownMenu.RadioItem
                key={language.locale}
                value={language.locale}
                lang={language.locale}
                className="flex cursor-pointer select-none items-center justify-between gap-3 rounded-sm px-2 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[state=checked]:text-brand"
              >
                {language.name}
                <DropdownMenu.ItemIndicator>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
