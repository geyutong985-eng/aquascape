"use client";

import { useTranslation } from "@/lib/i18n/provider";

import { useState } from "react";
import Link from "next/link";
import styles from "@/components/layouts/interior.module.css";
import { ArrowRight } from "@/components/icons";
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
      <main className="mx-auto max-w-7xl px-5 pb-20 pt-28 md:pt-32 lg:px-9">
        <h1 className={`heading-1 ${styles.enter}`}>{t("会员方案")}</h1>
        <section className={`${styles.follow} mt-8 grid gap-5 md:mt-12 md:grid-cols-2`}>
          <article className="flex flex-col rounded-2xl border border-brand/10 p-6 md:p-9">
            <h2 className="flex min-h-11 items-center text-2xl font-semibold">{t("免费体验")}</h2>
            <p className="my-6 text-5xl font-semibold">¥0</p>
            <p className="mb-10 text-muted-foreground">{t("基础模型和图库模板试编")}</p>
            <Button asChild variant="outline" className={`${styles.action} mt-auto h-11 rounded-lg shadow-none`}>
              <Link href="/customize">{t("开始设计")}<ArrowRight className="size-4" /></Link>
            </Button>
          </article>
          <article className="flex flex-col rounded-2xl bg-brand/[.065] p-6 md:p-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold">{t("会员")}</h2>
              <div className="relative isolate grid grid-cols-2 rounded-lg bg-white/75 p-1">
                <span aria-hidden className={`absolute inset-y-1 left-1 -z-10 w-[calc(50%-4px)] rounded-md bg-brand motion-safe:transition-transform motion-safe:duration-300 ${billing === "annual" ? "translate-x-full" : ""}`} />
                {billingCycles.map(cycle => (
                  <button key={cycle} aria-pressed={billing === cycle} onClick={() => setBilling(cycle)}
                    className="rounded-md px-4 py-2 text-sm aria-pressed:text-white motion-safe:transition-colors">
                    {t(billingOptions[cycle].billing)}
                  </button>
                ))}
              </div>
            </div>
            <div key={billing} aria-live="polite" className={`${styles.panel} my-6 flex flex-wrap items-baseline gap-2`}>
              <span className="text-5xl font-semibold">¥{billingOptions[billing].price}</span>
              <span>{t(billing === "annual" ? "/年" : "/月")}</span>
              {billing === "annual" && <span className="text-sm text-brand">{t("年付省 ¥{amount}", { amount: savings })}</span>}
            </div>
            <p className="mb-10 text-muted-foreground">{t(memberBenefit)}</p>
            {active ? (
              <Button asChild variant="brand" className={`${styles.action} mt-auto h-11 rounded-lg shadow-none`}><Link href="/customize">{t("全部会员模型已解锁")}</Link></Button>
            ) : (
              <Button asChild variant="brand" className={`${styles.action} mt-auto h-11 rounded-lg shadow-none`}>
                <Link href={`/checkout?plan=member&billing=${billing}`}>{t("开通会员")}<ArrowRight className="size-4" /></Link>
              </Button>
            )}
          </article>
        </section>
        <p className="mt-5 text-sm text-muted-foreground">{t("价格仅供参考，试用不会扣款。")}</p>
      </main>
      <Footer />
    </div>
  );
}
