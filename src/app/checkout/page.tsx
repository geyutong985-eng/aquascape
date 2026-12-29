"use client"

import {
  billingCycles, billingLabels, canUseModel, demoCheckout, plans, simulateMembership,
  useMembershipPlan, type Billing, type PaidPlan,
} from "@/lib/membership"
import { useTranslation } from "@/lib/i18n/provider";

import { FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, CreditCard, PackageCheck, ShieldCheck, Sparkles } from "lucide-react"

import { Header, Footer } from "@/components/layouts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  CheckoutDraft,
  clearCheckoutDraft,
  createOrderId,
  getCheckoutSubtotal,
  readCheckoutDraft,
  saveCheckoutOrder,
} from "@/lib/checkout"

const paymentOptions = [
  { id: "wechat", name: "微信支付" },
  { id: "alipay", name: "支付宝" },
  { id: "card", name: "银行卡" },
]

const defaultCustomer = {
  name: "",
  phone: "",
  address: "",
  note: "",
}

export default function CheckoutPage() {
  const { t } = useTranslation();
  const router = useRouter()
  const [draft, setDraft] = useState<CheckoutDraft | null>(null)
  const [ready, setReady] = useState(false)
  const [checkoutKind, setCheckoutKind] = useState<"editor" | "membership" | "empty">("empty")
  const [paymentMethod, setPaymentMethod] = useState(paymentOptions[0].id)
  const [planId, setPlanId] = useState<PaidPlan>("studio")
  const [cycle, setCycle] = useState<Billing>("annual")
  const [storageError, setStorageError] = useState(false)
  const [customer, setCustomer] = useState(defaultCustomer)

  useEffect(() => {
    queueMicrotask(() => {
      const params = new URLSearchParams(window.location.search)
      const requested = params.get("plan")
      if (requested === "member" || requested === "studio" || requested === "collectors") {
        // The original single-plan checkout used Studio pricing.
        setPlanId(requested === "member" ? "studio" : requested)
        const monthly = params.get("billing") === "monthly"
        setCycle(monthly ? "monthly" : "annual")
        setDraft({
          id: `membership-${Date.now()}`,
          source: "membership",
          createdAt: new Date().toISOString(),
          items: [],
        })
        setCheckoutKind("membership")
      } else {
        const storedDraft = requested === null ? readCheckoutDraft() : null
        if (storedDraft?.items.length) {
          setDraft(storedDraft)
          setCheckoutKind("editor")
        } else {
          setCheckoutKind("empty")
        }
      }

      setReady(true)
    })
  }, [])

  const selectedPayment = paymentOptions.find((option) => option.id === paymentMethod) ?? paymentOptions[0]
  const plan = plans[planId]
  const selectedMembership = { id: planId, name: plan.name, billing: billingLabels[cycle], price: plan[cycle] }
  const activePlan = useMembershipPlan()
  const needsMembership = checkoutKind === "editor" && draft?.items.some(item => !canUseModel(activePlan, item))
  const simulate = checkoutKind === "membership" && demoCheckout
  const subtotal = useMemo(() => getCheckoutSubtotal(draft?.items ?? []), [draft])
  const productionFee = checkoutKind === "editor" && draft?.items.length ? Math.max(28, draft.items.length * 12) : 0
  const deliveryFee = 0
  const membershipFee = checkoutKind === "membership" ? selectedMembership.price : 0
  const total = subtotal + productionFee + deliveryFee + membershipFee
  const requiresAddress = checkoutKind === "editor"

  const submitOrder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft || needsMembership) return
    if (simulate) {
      try {
        simulateMembership(planId, cycle)
      } catch {
        setStorageError(true)
        return
      }
    }
    const orderId = createOrderId()
    saveCheckoutOrder({
      ...draft,
      source: checkoutKind === "membership" ? "membership" : "editor",
      membershipPlan: requiresAddress ? undefined : selectedMembership,
      orderId,
      status: requiresAddress ? "已提交" : simulate ? "模拟支付" : "待支付",
      paymentMethod: simulate ? "模拟支付" : selectedPayment.name,
      deliveryMethod: requiresAddress ? "打印完成后联系确认" : "无需配送",
      customer: requiresAddress ? customer : { ...defaultCustomer, name: customer.name, phone: customer.phone },
      subtotal,
      productionFee,
      deliveryFee,
      total,
    })
    if (requiresAddress) clearCheckoutDraft()
    router.push(`/profile/orders?created=${orderId}`)
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-24 md:px-8">
          <div className="h-40 rounded-lg border bg-card" />
        </main>
      </div>
    )
  }

  if (!draft || checkoutKind === "empty") {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="mx-auto max-w-3xl px-4 py-24 md:px-8">
          <Link href="/editor" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            {t("返回编辑器")}
          </Link>
          <section className="mt-8 rounded-lg border bg-card p-8">
            <h1 className="text-2xl font-heading font-medium text-foreground">{t("还没有可结算的内容")}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("购买会员可以从会员方案页进入；模型打印订单需要先在 3D 编辑器里添加模型。")}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/editor">{t("去编辑器")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/membership">{t("查看会员方案")}</Link>
              </Button>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 md:px-8">
        <Link href={checkoutKind === "membership" ? "/membership" : "/editor"} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          {checkoutKind === "membership" ? t("返回会员方案") : t("返回编辑器")}
        </Link>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <form id="checkout-form" onSubmit={submitOrder} className="space-y-6">
            <section className="rounded-lg border bg-card p-6">
              <div className="mb-5 flex items-center gap-3">
                <PackageCheck className="h-5 w-5 text-brand" />
                <div>
                  <h1 className="text-2xl font-heading font-medium text-foreground">
                    {checkoutKind === "membership" ? t("确认会员付款") : t("确认打印订单")}
                  </h1>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-medium text-foreground">{t("联系人")}</span>
                  <Input required value={customer.name} onChange={(event) => setCustomer((current) => ({ ...current, name: event.target.value }))} placeholder={t("姓名")} />
                </label>
                <label className="space-y-2">
                  <span className="text-sm font-medium text-foreground">{t("手机号")}</span>
                  <Input required value={customer.phone} onChange={(event) => setCustomer((current) => ({ ...current, phone: event.target.value }))} placeholder={t("用于订单确认")} />
                </label>
              </div>

              {requiresAddress && (
                <>
                  <label className="mt-4 block space-y-2">
                    <span className="text-sm font-medium text-foreground">{t("收货地址")}</span>
                    <Input required value={customer.address} onChange={(event) => setCustomer((current) => ({ ...current, address: event.target.value }))} placeholder={t("省市区、详细地址")} />
                  </label>

                  <label className="mt-4 block space-y-2">
                    <span className="text-sm font-medium text-foreground">{t("备注")}</span>
                    <textarea
                      value={customer.note}
                      onChange={(event) => setCustomer((current) => ({ ...current, note: event.target.value }))}
                      placeholder={t("对尺寸、颜色或打印效果的补充说明")}
                      className="min-h-24 w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition-all focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>
                </>
              )}
            </section>

            {checkoutKind === "membership" && (
              <section className="rounded-lg border bg-card p-6">
                <h2 className="flex items-center gap-3 text-xl font-medium"><Sparkles className="size-5 text-brand" />{plan.name} · {t(plan.title)}</h2>
                <p className="my-4 text-sm text-muted-foreground">{t(plan.features[0])} · {t(plan.features[1])}</p>
                <div className="grid grid-cols-2 gap-3">
                  {billingCycles.map((option) => (
                    <label key={option} className="flex cursor-pointer flex-wrap items-center gap-2 rounded-lg border p-4 has-checked:border-brand has-checked:bg-brand/5">
                      <input type="radio" name="billing" className="accent-brand" checked={cycle === option} onChange={() => {
                        setCycle(option)
                        const url = new URL(window.location.href)
                        url.searchParams.set("billing", option)
                        window.history.replaceState(null, "", url)
                      }} />
                      {t(billingLabels[option])}
                      <strong className="ml-auto">¥{plan[option]}</strong>
                    </label>
                  ))}
                </div>
              </section>
            )}

            {!simulate && <section className="rounded-lg border bg-card p-6">
              <div className="mb-4 flex items-center gap-3">
                <CreditCard className="h-5 w-5 text-brand" />
                <h2 className="text-xl font-heading font-medium text-foreground">{t("支付方式")}</h2>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {paymentOptions.map((option) => (
                  <label key={option.id} className={`cursor-pointer rounded-lg border p-4 text-sm font-medium transition-colors ${paymentMethod === option.id ? "border-brand bg-brand/5 text-brand" : "border-border text-foreground hover:border-brand/50"}`}>
                    <input className="sr-only" type="radio" name="payment" checked={paymentMethod === option.id} onChange={() => setPaymentMethod(option.id)} />
                    {t(option.name)}
                  </label>
                ))}
              </div>
            </section>}
          </form>

          <aside className="h-fit rounded-lg border bg-card p-6 lg:sticky lg:top-24">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-heading font-medium text-foreground">{t("订单清单")}</h2>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                {checkoutKind === "membership" ? t("会员服务") : (draft.items.length === 1 ? t("1 个模型") : t("{count} 个模型", { count: draft.items.length }))}
              </span>
            </div>

            {draft.tankSize && (
              <div className="mb-4 rounded-lg bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
                {t("鱼缸尺寸：")}{draft.tankSize.length} × {draft.tankSize.width} × {draft.tankSize.height} cm
              </div>
            )}

            {checkoutKind === "membership" ? (
              <div className="rounded-lg border border-border/70 p-3">
                <p className="font-medium text-foreground">{t(selectedMembership.name)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t(selectedMembership.billing || "免费方案")}</p>
              </div>
            ) : (
              <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                {draft.items.map((item) => (
                  <div key={item.id} className="rounded-lg border border-border/70 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-foreground">{t(item.name)}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{t(item.material)} · {t(item.color)}</p>
                      </div>
                      <p className="font-semibold text-foreground">¥{item.price}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
              {checkoutKind === "editor" && (
                <>
                  <div className="flex justify-between text-muted-foreground"><span>{t("模型小计")}</span><span>¥{subtotal}</span></div>
                  <div className="flex justify-between text-muted-foreground"><span>{t("打印处理")}</span><span>¥{productionFee}</span></div>
                </>
              )}
              {membershipFee > 0 && <div className="flex justify-between text-muted-foreground"><span>{t(selectedMembership.billing)}</span><span>¥{membershipFee}</span></div>}
              <div className="flex justify-between border-t border-border pt-3 text-lg font-semibold text-foreground"><span>{t("合计")}</span><span>¥{total}</span></div>
            </div>

            {needsMembership && (
              <Link className="mt-4 block text-brand underline" href="/membership">
                {t(draft.items.some(item => !canUseModel("studio", item))
                  ? "此模型需要 Collectors 方案"
                  : "此模型需要 Studio 或 Collectors 方案")}
              </Link>
            )}
            {storageError && <p role="alert" className="mt-4 text-sm text-destructive">{t("当前浏览器无法保存会员状态")}</p>}
            <Button disabled={needsMembership} type="submit" form="checkout-form" className="mt-5 w-full">
              {simulate ? t("模拟支付") : t("提交订单")} ¥{total}
            </Button>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" />
              {simulate ? t("可在当前标签页试用会员权益，不会扣款。") : t("目前只能预览订单，不会扣款或发货。")}
            </p>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  )
}
