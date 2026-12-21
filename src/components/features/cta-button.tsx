"use client";

import { useTranslation } from "@/lib/i18n/provider";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function CTAButton() {
  const { t } = useTranslation();
  return (
    <Link href="/customize">
      <Button variant="brand" size="2xl" className="shadow-xl shadow-brand/15 hover:shadow-2xl hover:shadow-brand/25 transition-all">
        {t("开始定制造景")}
      </Button>
    </Link>
  );
}
