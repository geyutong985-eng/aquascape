"use client"

import { useState } from "react"
import Link from "next/link"
import { CircleCheck } from "lucide-react"
import { ArrowRight } from "@/components/icons"
import { Footer, Header } from "@/components/layouts"
import styles from "@/components/layouts/interior.module.css"
import { Button } from "@/components/ui/button"
import { useTranslation } from "@/lib/i18n/provider"
import {
  billingCycles, billingLabels, includesPlan, planIds, plans, useMembershipPlan, type Billing,
} from "@/lib/membership"

export default function MembershipPage() {
  const { t, locale } = useTranslation()
  const [billing, setBilling] = useState<Billing>("annual")
  const active = useMembershipPlan()

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-5 pb-20 pt-28 md:pt-32 lg:px-9">
        <div className={`${styles.enter} flex flex-wrap items-center justify-between gap-5`}>
          <h1 className="heading-1">{t("选择会员方案")}</h1>
          <div role="group" aria-label={t("计费周期")} className="relative isolate grid grid-cols-2 rounded-xl border border-brand/15 bg-white/60 p-1">
            <span aria-hidden className={`absolute inset-y-1 left-1 -z-10 w-[calc(50%-4px)] rounded-lg bg-brand motion-safe:transition-transform motion-safe:duration-300 ${billing === "annual" ? "translate-x-full" : ""}`} />
            {billingCycles.map(cycle => (
              <button key={cycle} aria-pressed={billing === cycle} onClick={() => setBilling(cycle)}
                className="cursor-pointer rounded-lg px-5 py-2 text-sm font-medium text-foreground/65 hover:text-brand aria-pressed:text-white motion-safe:transition-colors">
                {t(locale === "en" && cycle === "annual" ? "年度" : billingLabels[cycle])}
              </button>
            ))}
          </div>
        </div>
        <section className={`${styles.follow} mt-8 grid gap-4 md:mt-10 md:grid-cols-3 xl:gap-6`}>
          {planIds.map(id => {
            const plan = plans[id]
            const isBasic = id === "basic"
            const available = includesPlan(active, id)
            const savings = plan.monthly * 12 - plan.annual
            return (
              <article key={id} className={`@container flex min-w-0 flex-col rounded-3xl border p-6 md:p-5 lg:p-7 xl:p-8 ${id === "studio" ? "border-brand/55 bg-brand/[.045]" : "border-brand/15 bg-white/60"}`}>
                <h2>
                  <span className="flex min-h-6 items-center justify-between gap-1">
                    <span className="text-sm font-semibold tracking-[.15em] text-brand">{plan.name}</span>
                    {id === "studio" && <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">{t("常用选择")}</span>}
                  </span>
                  <span className="mt-3 block font-heading text-[clamp(1.25rem,10cqi,1.875rem)] leading-tight">{t(plan.title)}</span>
                </h2>
                <div aria-live="polite" className="mt-7">
                  <div key={billing} className={`${isBasic ? "" : styles.panel} flex flex-wrap items-baseline gap-x-2 text-xs @min-[230px]:text-sm`}>
                    <span className="text-4xl font-semibold tracking-tight @min-[230px]:text-5xl">¥{plan[billing]}</span>
                    {!isBasic && <span className="text-muted-foreground">{t(billing === "annual" ? "/年" : "/月")}</span>}
                    {!isBasic && billing === "annual" && (
                      <span className="ml-auto text-brand">{t("年付可省 ¥{amount}", { amount: savings })}</span>
                    )}
                  </div>
                </div>
                <ul className="mt-6 space-y-3.5 border-t border-brand/10 pt-6 pb-9 text-sm leading-6 text-foreground/80 lg:text-base">
                  {plan.features.map(feature => (
                    <li key={feature} className="flex items-start gap-2.5 text-balance">
                      <CircleCheck aria-hidden className="mt-1 size-4 shrink-0 text-brand" strokeWidth={1.7} />
                      {t(feature)}
                    </li>
                  ))}
                </ul>
                <Button variant={isBasic ? "outline" : "brand"} asChild className={`${styles.action} mt-auto h-11 rounded-xl shadow-none`}>
                  <Link href={available ? "/customize" : `/checkout?plan=${id}&billing=${billing}`}>
                    {t(!isBasic && available ? "已解锁，去设计" : plan.cta)}<ArrowRight className="size-4" />
                  </Link>
                </Button>
              </article>
            )
          })}
        </section>
        <p className="mt-5 text-sm text-muted-foreground">{t("价格仅供参考，试用不会扣款。")}</p>
      </main>
      <Footer />
    </div>
  )
}
