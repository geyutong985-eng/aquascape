"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import styles from "@/components/layouts/interior.module.css"
import { ArrowRight, Plus } from "lucide-react"
import { useTranslation } from "@/lib/i18n/provider"
import { lookupFaq, productFacts, unknownAnswer } from "@/lib/product-faq"

type Status = { source?: "minimax" | "mock"; reason?: string; retry?: number; remaining?: number }
const headers = { "Content-Type": "application/json", "X-Finscape": "layout" }

export function ProductQuestions() {
  const { locale, t } = useTranslation()
  const lang = locale === "en" ? "en" : "zh"
  const [access, setAccess] = useState<Status>({})
  const [intent, setIntent] = useState("")
  const [reply, setReply] = useState<{ question: string; answer: string } | null>(null)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const live = access.source === "minimax"
  const canAsk = !live || access.reason === "ready"
  const retry = access.retry ?? 0
  const idea = intent.trim() || reply?.question.trim() || ""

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
      setReply({ question: intent, answer: lookupFaq(intent, lang) })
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
      setReply({ question: intent, answer: result.answer })
      setIntent("")
    } catch {
      setError("暂时无法回答，请稍后再试或查看常见问题。")
    } finally { setPending(false) }
  }

  return (
    <section id="ask-ai" className="mx-auto max-w-7xl px-5 pb-20 pt-8 md:pt-12 lg:px-9">
      <h1 className={`heading-1 ${styles.enter}`}>{t("关于造景，你想了解什么？")}</h1>
      <div className={`${styles.follow} mt-8 grid items-start gap-12 md:mt-12 lg:grid-cols-2 lg:gap-20`}>
        <div>
          <form className="rounded-2xl bg-brand/[.045] p-5 md:p-7"
            onSubmit={event => { event.preventDefault(); void ask() }}>
            <label htmlFor="product-question" className="mb-4 flex items-center justify-between text-base font-medium text-brand">
              {t(live ? "造景问答" : "搜索常见问题")}
              {intent.length >= 240 && <span className="text-xs text-muted-foreground">{[...intent].length}/300</span>}
            </label>
            <input id="product-question" autoComplete="off" disabled={pending || !canAsk}
              className="w-full rounded-lg border border-brand/10 bg-white px-4 py-3 text-base focus-visible:outline-brand"
              value={intent} placeholder={t("新手怎么开始造景？")}
              onChange={e => setIntent([...e.target.value].slice(0, 300).join(""))} />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <Link href="/editor?chat=1" className={`${styles.action} inline-flex items-center gap-2 text-sm font-medium text-brand`}
                onClick={() => {
                  try { sessionStorage.setItem("finscape:design-request", idea) } catch { /* Storage may be blocked. */ }
                }}>
                {t(idea ? "带着这个想法去设计" : "打开设计助手")}<ArrowRight className="size-4" />
              </Link>
              <button disabled={!canAsk || pending || !intent.trim()} className="rounded-lg bg-brand px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand/90 disabled:opacity-50">
                {t(pending ? "分析中…" : live ? "向 AI 提问" : "搜索")}
              </button>
            </div>
            {live && <p className="mt-3 text-xs leading-5 text-muted-foreground">
                {retry ? t("请在 {n} 秒后重试。", { n: retry }) : access.reason === "budget"
                  ? t("AI 暂不可用，请稍后再试。") : ["device", "personal", "site"].includes(access.reason ?? "")
                  ? t("今日次数已用完，北京时间 08:00 恢复。") : canAsk
                  ? access.remaining === undefined ? t("每次提问使用 1 次额度。") : t("今日剩余 {n} 次", { n: access.remaining })
                  : t("AI 问答暂不可用")}
            </p>}
            {error && <p role="alert" className="mt-3 text-sm">{t(error)}</p>}
            {reply && <div role="status" className="mt-4 space-y-2 border-t pt-4 text-sm leading-relaxed">
              <p className="break-words font-medium">{reply.question}</p>
              <p>{reply.answer}</p>
            </div>}
          </form>
        </div>
        <div className={styles.questions}>
          <h2 className="mb-4 px-4 text-lg font-medium">{t("常见问题")}</h2>
          {productFacts.filter(fact => ["models", "preview", "draft", "export", "membership", "orders"].includes(fact.id)).map(fact => (
            <details name="faq" className="group" key={fact.id}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 font-medium hover:text-brand group-open:text-brand">
                {fact[lang][0]}<Plus size={16} className="shrink-0 text-brand transition-transform group-open:rotate-45" />
              </summary>
              <p className="px-4 pb-5 pr-8 text-sm leading-6 text-muted-foreground">{fact[lang][1]}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
