"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "@/components/icons";
import { Footer, Header } from "@/components/layouts";
import { Button } from "@/components/ui/button";

import { billingOptions, billingCycles, memberBenefit, type Billing, useMembership } from "@/lib/membership";

export default function MembershipPage() {
  const { t } = useTranslation();
  const [billing, setBilling] = useState<Billing>("annual");
  const active = useMembership();
  const savings = billingOptions.monthly.price * 12 - billingOptions.annual.price;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 md:px-8">
        <section className="border-b border-border pb-6">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-sm font-medium text-brand">
              <Sparkles className="h-4 w-4" />
              {t("会员")}
            </p>
            <h1 className="mt-4 text-3xl font-heading font-medium leading-[1.16] tracking-[0.02em] text-foreground md:text-5xl">
              {t("让你的鱼缸造景走得更远")}
            </h1>
            <p className="mt-3 text-muted-foreground">{t("价格仅供参考，试用不会扣款。")}</p>
          </div>
        </section>

        <section className="grid gap-6 py-10 md:grid-cols-2">
          <article className="flex flex-col rounded-2xl border bg-card p-7">
            <h2 className="text-2xl font-semibold">{t("免费体验")}</h2>
            <p className="my-6 text-5xl font-semibold">¥0</p>
            <p className="mb-8 flex items-start gap-2"><Check className="size-5 shrink-0 text-brand" />{t("使用基础模型，也可以试着编辑图库中的会员模板。")}</p>
            <Button asChild variant="outline" className="mt-auto">
              <Link href="/customize">{t("开始设计")}<ArrowRight className="size-4" /></Link>
            </Button>
          </article>
          <article className="flex flex-col rounded-2xl border border-brand bg-card p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold">{t("会员方案")}</h2>
              <div className="flex rounded-lg border p-1">
                {billingCycles.map(cycle => (
                  <button key={cycle} aria-pressed={billing === cycle} onClick={() => setBilling(cycle)}
                    className="rounded-md px-4 py-2 text-sm aria-pressed:bg-brand aria-pressed:text-white">
                    {t(billingOptions[cycle].billing)}
                  </button>
                ))}
              </div>
            </div>
            <div className="my-6 flex flex-wrap items-baseline gap-2">
              <span className="text-5xl font-semibold">¥{billingOptions[billing].price}</span>
              <span>{t(billing === "annual" ? "/年" : "/月")}</span>
              {billing === "annual" && <span className="text-sm text-brand">{t("年付省 ¥{amount}", { amount: savings })}</span>}
            </div>
            <p className="mb-8 flex items-start gap-2"><Check className="size-5 shrink-0 text-brand" />{t(memberBenefit)}</p>
            {active ? (
              <Button asChild variant="brand" className="mt-auto"><Link href="/customize">{t("全部会员模型已解锁")}</Link></Button>
            ) : (
              <Button asChild variant="brand" className="mt-auto">
                <Link href={`/checkout?plan=member&billing=${billing}`}>{t("开通会员")}<ArrowRight className="size-4" /></Link>
              </Button>
            )}
          </article>
        </section>
      </main>
      <Footer />
    </div>
  );
}
