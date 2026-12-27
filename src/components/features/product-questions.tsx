"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Plus } from "lucide-react"
import { useTranslation } from "@/lib/i18n/provider"
import { lookupFaq, productFacts, unknownAnswer } from "@/lib/product-faq"

type Status = { source?: "minimax" | "mock"; reason?: string; retry?: number; remaining?: number }
const headers = { "Content-Type": "application/json", "X-Finscape": "layout" }

export function ProductQuestions() {
  const { locale, t } = useTranslation()
  const lang = locale === "en" ? "en" : "zh"
  const [access, setAccess] = useState<Status>({})
  const [intent, setIntent] = useState("")
  const [reply, setReply] = useState<{ question: string; answer: string; sample: boolean } | null>(null)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const live = access.source === "minimax"
  const canAsk = !live || access.reason === "ready"
  const retry = access.retry ?? 0

  useEffect(() => {
    let active = true
    async function refresh() {
      try {
        const response = await fetch("/api/layout", {
          method: "POST", mode: "same-origin", redirect: "error", signal: AbortSignal.timeout(8000),
          headers: { ...headers, "X-Layout-Consent": "status" }, body: "{}",
        })
        const status = await response.json()
        if (active) setAccess(status)
      } catch {
        if (active) setAccess({ reason: "off" })
      }
    }
    void refresh()
    window.addEventListener("focus", refresh)
    return () => { active = false; window.removeEventListener("focus", refresh) }
  }, [])

  useEffect(() => {
    if (!retry) return
    const timer = setTimeout(() => setAccess(current => current.retry === retry
      ? { ...current, retry: retry - 1, reason: retry === 1 ? "ready" : "cooldown" } : current), 1000)
    return () => clearTimeout(timer)
  }, [retry])

  async function ask() {
    if (!canAsk || pending || !intent.trim()) return
    if (!access.source) {
      setReply({ question: intent, answer: lookupFaq(intent, lang), sample: false })
      setError("")
      return
    }
    setPending(true)
    setReply(null)
    setError("")
    try {
      const response = await fetch("/api/layout", {
        method: "POST", mode: "same-origin", redirect: "error", signal: AbortSignal.timeout(15000),
        headers: { ...headers, "X-Layout-Consent": live ? "paid-test" : "mock" },
        body: JSON.stringify({ kind: "product", ticket: crypto.randomUUID(), lang, intent: intent.trim() }),
      })
      const result = await response.json()
      if (live && result.quota) setAccess({ ...result.quota, source: "minimax" })
      if (result.reason === "scope") return setError("请只问 Finscape 的设计和使用问题，不要包含链接或个人信息。")
      if (!response.ok || result.source !== access.source || typeof result.answer !== "string"
        || !(result.answer === unknownAnswer[lang] || productFacts.some(f => f[lang][1] === result.answer))) throw Error()
      setReply({ question: intent, answer: result.answer, sample: !live })
      setIntent("")
    } catch {
      setError("暂时无法回答，请稍后再试或查看常见问题。")
    } finally { setPending(false) }
  }

  return (
    <section id="ask-ai" className="scroll-mt-20 border-y border-brand/10 bg-brand/[0.035] px-5 py-16 md:py-24">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="mb-4 text-3xl font-semibold">{t("关于造景，你想了解什么？")}</h2>
          <form className="rounded-2xl border border-brand/15 bg-background p-5 shadow-sm"
            onSubmit={event => { event.preventDefault(); void ask() }}>
            <label className="sr-only" htmlFor="product-question">{t("造景问答")}</label>
            <div className="flex justify-between text-sm font-medium text-brand">
              {access.source === "mock" && <span className="mb-3">{t("示例回答（非实时）")}</span>}
              {!access.source && <span className="mb-3">{t("搜索常见问题")}</span>}
              {intent && <span className="mb-3 ml-auto text-xs text-muted-foreground">{[...intent].length}/300</span>}
            </div>
            <input id="product-question" autoComplete="off" disabled={pending || !canAsk}
              className="w-full rounded-lg border bg-background px-3 py-3 text-base focus-visible:outline-brand"
              value={intent} placeholder={t("新手怎么开始造景？")}
              onChange={e => setIntent([...e.target.value].slice(0, 300).join(""))} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="max-w-52 text-xs leading-5 text-muted-foreground">
                {retry ? t("请在 {n} 秒后重试。", { n: retry }) : live && access.reason === "budget"
                  ? t("AI 暂不可用，请稍后再试。") : live && ["device", "personal", "site"].includes(access.reason ?? "")
                  ? t("今日次数已用完，北京时间 08:00 恢复。") : live && canAsk
                  ? access.remaining === undefined ? t("每次提问使用 1 次额度。") : t("今日剩余 {n} 次", { n: access.remaining })
                  : live ? t("AI 问答暂不可用") : null}
              </p>
              <button disabled={!canAsk || pending || !intent.trim()} className="rounded-full bg-brand px-5 py-2 text-sm font-medium text-white disabled:opacity-50">
                {t(pending ? "分析中…" : !access.source ? "搜索" : live ? "向 AI 提问" : "查看示例")}
              </button>
            </div>
            {error && <p role="alert" className="mt-3 text-sm">{t(error)}</p>}
            {reply && <div role="status" className="mt-4 space-y-2 border-t pt-4 text-sm leading-relaxed">
              <p className="break-words font-medium">{reply.question}</p>
              {reply.sample && access.source !== "mock" && <p>{t("示例回答（非实时）")}</p>}
              <p>{reply.answer}</p>
            </div>}
            <Link href="/editor?chat=1" className="mt-4 block text-sm font-medium text-brand underline underline-offset-4"
              onClick={() => {
                try { sessionStorage.setItem("finscape:design-request", intent.trim()) } catch { /* The editor is still available. */ }
              }}>
              {t(intent.trim() ? "带着这个想法去设计" : "打开设计助手")} →
            </Link>
          </form>
        </div>
        <div>
          <h3 className="mb-4 font-semibold text-brand">{t("常见问题")}</h3>
          {productFacts.filter(fact => ["models", "preview", "draft", "export", "membership", "orders"].includes(fact.id)).map(fact => (
            <details className="group border-b border-brand/15" key={fact.id}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium">
                {fact[lang][0]}<Plus size={16} className="shrink-0 text-brand transition-transform group-open:rotate-45" />
              </summary>
              <p className="pb-4 text-sm leading-6 text-muted-foreground">{fact[lang][1]}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
