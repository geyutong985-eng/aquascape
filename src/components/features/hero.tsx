"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n/provider";

export function Hero() {
  const { t } = useTranslation();
  return (
    <>
    <section className="min-h-svh pt-16 flex items-center justify-center px-6 relative overflow-hidden">
      {/* Wave background - full screen */}
      <div className="absolute inset-0" style={{ zIndex: 2 }}>
        <WaveDecoration />
      </div>

      {/* Bubble particles - subtle overlay */}
      <div className="absolute inset-0" style={{ zIndex: 1 }}>
        <BubbleBackground />
      </div>

      <div className="max-w-3xl mx-auto w-full relative text-center" style={{ zIndex: 3 }}>
        <HeroContent>
          <h1 className="heading-display text-foreground mb-8">
            {t("定制你的理想")}
            <span className="block text-brand">{t("鱼缸造景")}</span>
          </h1>
          <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/customize" className="rounded-full bg-brand px-6 py-3 font-semibold text-white shadow-lg shadow-brand/15">
              {t("开始设计")}
            </Link>
            <Link href="/editor?template=bubble-ferris-park&demo=1#new" className="rounded-full border border-brand/30 bg-background/70 px-6 py-3 font-semibold text-brand">
              {t("两分钟演示")}
            </Link>
            <Link href="/gallery/bubble-ferris-park" className="text-sm text-brand underline underline-offset-4">
              {t("查看案例")}
            </Link>
          </div>
          <a href="#ask-ai" className="mr-5 text-sm font-medium text-brand underline underline-offset-4">{t("常见问题")}</a>
          <a href="#about" className="text-sm text-brand underline underline-offset-4">{t("项目介绍")}</a>
        </HeroContent>
      </div>
    </section>
    <section id="about" className="scroll-mt-16 px-6 py-16 text-center">
      <div className="mx-auto max-w-2xl">
        <h2 className="heading-2 mb-6">{t("鱼缸里，哪里该留给鱼？")}</h2>
        <p className="mb-4 text-lg leading-relaxed">{t("Finscape 让你按鱼缸尺寸在 3D 视图里试摆装饰，看看比例是否合适、鱼还有多少游动空间。")}</p>
        <CTAButton />
      </div>
    </section>
    </>
  );
}

import { HeroContent } from "@/components/sections/hero-content";
import { WaveDecoration } from "@/components/decorations/wave-decoration";
import { BubbleBackground } from "@/components/decorations/bubble-background";
import { CTAButton } from "./cta-button";
