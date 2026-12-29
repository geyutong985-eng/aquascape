"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowRight, ArrowUp, SquarePen } from "lucide-react"
import styles from "@/components/layouts/interior.module.css"
import { useTranslation } from "@/lib/i18n/provider"
import { useAiAccess, type Access } from "@/lib/use-ai-access"
import { lookupFaq } from "@/lib/product-faq"

type Exchange = { question: string; answer: string; source: "minimax" | "mock" | "guide" | "notice" }
const suggestions = ["新手怎么开始造景？", "60 cm 的缸怎么布置？", "和普通鱼缸有什么不同？"]

async function post(consent: "mock" | "paid-test", body: string) {
  return fetch("/api/layout", {
    method: "POST", mode: "same-origin", redirect: "error", signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json", "X-Finscape": "layout", "X-Layout-Consent": consent },
    body,
  })
}

function chatPayload(question: string, lang: string, turns: Exchange[], source: Access["source"]) {
  // Do not forward offline messages or errors when the AI becomes available.
  const history = turns.filter(turn => turn.source === source).slice(-2)
    .map(({ question, answer }) => ({ question, answer: answer.replace(/\s+/g, " ") }))
  const ticket = crypto.randomUUID()
  const encode = () => JSON.stringify({ kind: "product", ticket, lang, intent: question, history })
  while (history.length && new TextEncoder().encode(encode()).length > 4096) history.shift()
  return encode()
}

// Only local routes can become links. Model text is rendered as plain text.
const destinations = [
  { label: "开始设计", href: "/customize", match: /开始(?:造景|设计|布置|定制)|造景.{0,6}(?:入门|开始)|(?:新手|入门).{0,8}(?:开始|第一步)|从哪.{0,4}开始|如何入门|(?:start|begin)(?:\s+with)?\s+(?:aqua|design|scap|my |a )|get started|where (?:do|should) i (?:start|begin)/i },
  { label: "灵感图库", href: "/gallery", match: /图库|找灵感|看看案例|gallery|inspiration|browse templates/i },
  { label: "查看会员方案", href: "/membership", match: /会员|套餐|月付|年付|membership|pricing plans?\b|collectors|studio/i },
]

function Answer({ turn }: { turn: Exchange }) {
  const { t } = useTranslation()
  const { question, answer, source } = turn
  const destination = source === "notice" ? undefined
    : destinations.find(item => item.match.test(question))
      ?? destinations.find(item => answer.includes(t(item.label)))
  const label = destination ? t(destination.label) : ""
  const index = label ? answer.toLowerCase().indexOf(label.toLowerCase()) : -1
  return (
    <>
      <p role={source === "notice" ? "alert" : undefined} className="whitespace-pre-line leading-[1.85]">
        {destination && index >= 0 ? <>
          {answer.slice(0, index)}
          <Link href={destination.href} className="whitespace-nowrap font-medium text-brand underline decoration-brand/40 underline-offset-4 hover:decoration-brand">
            {label}
          </Link>
          {answer.slice(index + label.length)}
        </> : answer}
      </p>
      {destination && index < 0 && (
        <Link href={destination.href} className={styles.action + " mt-2 inline-flex items-center gap-1.5 py-1 text-sm font-medium text-brand hover:underline hover:underline-offset-4"}>
          {label}<ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </>
  )
}

function Wave({ small = false }: { small?: boolean }) {
  return (
    <svg viewBox="0 0 48 36" className={small ? "size-6" : "mx-auto h-11 w-16"} fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="3.1" strokeLinecap="round">
        <path d="M3 16Q13 8 24 16T45 16" />
        <path d="M3 27Q13 19 24 27T45 27" opacity=".45" />
      </g>
      <circle cx="32" cy="6" r="3.3" fill="currentColor" opacity=".35" />
      <circle cx="41" cy="2" r="1.8" fill="currentColor" opacity=".6" />
    </svg>
  )
}

export function ProductQuestions() {
  const { locale, t } = useTranslation()
  const lang = locale === "en" ? "en" : "zh"
  return <Conversation key={lang} lang={lang} t={t} />
}

function Conversation({ lang, t }: { lang: "en" | "zh"; t: ReturnType<typeof useTranslation>["t"] }) {
  const [access, setAccess] = useAiAccess()
  const [intent, setIntent] = useState("")
  const [turns, setTurns] = useState<Exchange[]>([])
  const [pending, setPending] = useState("")
  const sending = useRef(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const active = !!pending || turns.length > 0
  const live = access?.source === "minimax"
  const ready = live && access.reason === "ready"
  const idea = intent.trim() || turns.at(-1)?.question || ""
  const canSend = !!access && !!intent.trim() && !pending

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [turns, pending])

  useEffect(() => {
    const input = field.current
    if (input) {
      input.style.height = "auto"
      input.style.height = input.scrollHeight + "px"
    }
  }, [intent])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSend || sending.current) return
    const question = intent.trim().replace(/\s+/g, " ")
    const guide = () => lookupFaq(question, lang, turns)
    setIntent("")
    field.current?.focus()
    if (!ready && access?.source !== "mock") {
      setTurns(previous => [...previous, { question, answer: guide(), source: "guide" }])
      return
    }
    sending.current = true
    setPending(question)
    try {
      const response = await post(ready ? "paid-test" : "mock", chatPayload(question, lang, turns, access.source))
      const result = await response.json()
      if (ready && result.quota) setAccess({ ...result.quota, source: "minimax" })
      if (response.status === 429 && result.reason === "site") {
        setAccess({ source: "minimax", reason: "site" })
        setTurns(previous => [...previous, { question, answer: guide(), source: "guide" }])
      } else if (result.reason === "scope") {
        const answer = t("请只问 Finscape 的设计和使用问题，不要包含链接或个人信息。")
        setTurns(previous => [...previous, { question, answer, source: "notice" }])
      } else {
        if (!response.ok || result.source !== access.source || typeof result.answer !== "string" || !result.answer.trim()) throw Error()
        setTurns(previous => [...previous, { question, answer: result.answer, source: result.source }])
      }
    } catch {
      // Never retry a potentially billable request on behalf of the visitor.
      setTurns(previous => [...previous, { question, answer: guide(), source: "guide" }])
      setAccess({ reason: "off" })
    } finally {
      sending.current = false
      setPending("")
    }
  }

  const status = !access ? t("正在连接…")
    : ready ? "MiniMax"
    : access.reason === "site" ? t("今日 AI 服务已达上限，北京时间 08:00 恢复。")
    : t("站内指南") + " · " + t(live ? "AI 暂不可用" : "AI 未连接")

  return (
    <section id="ask-ai" className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      {active && (
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between border-b border-brand/10 px-5 py-2 sm:py-3">
          <h1 className="flex items-center gap-2.5 text-base font-semibold text-brand"><Wave small />{t("问问 AI")}</h1>
          <button type="button" disabled={!!pending} className="flex items-center gap-2 rounded-full px-3 py-2 text-sm transition-colors hover:bg-brand/5 disabled:opacity-40"
            onClick={() => { setTurns([]); setIntent(""); field.current?.focus() }}>
            <SquarePen size={16} />{t("新对话")}
          </button>
        </div>
      )}
      {active && (
        <div role="log" aria-label={t("造景问答")} ref={log} aria-live="polite"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-3xl space-y-9 px-5 py-6 sm:py-9">
            {turns.map((turn, index) => (
              <div key={index} className="space-y-6 leading-7 [overflow-wrap:anywhere]">
                <p className="ml-auto w-fit max-w-[85%] rounded-[22px] rounded-br-md bg-brand/[.075] px-5 py-3">{turn.question}</p>
                <div className={styles.panel}>
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand">
                    <Wave small />{turn.source === "minimax" ? "Finscape AI" : turn.source === "notice" ? "Finscape" : t("站内指南")}
                  </div>
                  <Answer turn={turn} />
                </div>
              </div>
            ))}
            {pending && (
              <div className="space-y-6">
                <p className="ml-auto w-fit max-w-[85%] rounded-[22px] rounded-br-md bg-brand/[.075] px-5 py-3 leading-7 [overflow-wrap:anywhere]">{pending}</p>
                <div role="status" className="flex items-center gap-1.5 text-brand">
                  <Wave small /><span className="sr-only">{t("正在思考…")}</span>
                  {[0, 1, 2].map(i => <span key={i} style={{ animationDelay: i * 130 + "ms" }}
                    className="size-1.5 rounded-full bg-brand/70 motion-safe:animate-bounce" />)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <div className={active ? "mx-auto w-full max-w-3xl shrink-0 px-4 pt-2 pb-5 sm:px-5 sm:pb-8"
        : "mx-auto my-auto w-full max-w-3xl px-4 py-8 sm:px-5 sm:pb-[13vh]"}>
        {!active && (
          <div className={styles.enter + " mb-8 text-center text-brand"}>
            <Wave />
            <h1 className="heading-1 mt-5 text-balance text-foreground">{t("想设计什么样的鱼缸？")}</h1>
          </div>
        )}
        <form onSubmit={submit} className={styles.follow + " rounded-[26px] border border-brand/15 bg-white px-4 pt-4 pb-3 shadow-[0_8px_28px_rgba(0,69,67,.055)] transition-[box-shadow,border-color] focus-within:border-brand/45 focus-within:shadow-[0_10px_35px_rgba(0,69,67,.085)] sm:px-5"}>
          <textarea id="product-question" aria-label={t("我的问题")} rows={1} ref={field} autoComplete="off"
            placeholder={t(active ? "继续聊聊…" : "说说你的鱼缸，或问我造景问题…")}
            className="block max-h-[22dvh] min-h-9 w-full resize-none bg-transparent px-1 text-base leading-7 outline-none placeholder:text-muted-foreground"
            value={intent} onChange={event => setIntent([...event.target.value].slice(0, 300).join(""))}
            onKeyDown={event => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }} />
          <div className="mt-2 flex items-center gap-3">
            <span role="status" className="mr-auto flex items-center gap-2 pl-1 text-xs text-muted-foreground">
              <span className={ready ? "size-1.5 shrink-0 rounded-full bg-teal-600" : "size-1.5 shrink-0 rounded-full bg-brand/35"} />
              {status}
            </span>
            {intent.length >= 240 && <span className="text-xs text-muted-foreground">{[...intent].length}/300</span>}
            <button type="submit" aria-label={t("发送")} disabled={!canSend}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white transition-[transform,background-color] enabled:hover:bg-brand/85 enabled:active:scale-95 disabled:bg-brand/15 disabled:text-brand/55">
              <ArrowUp size={21} strokeWidth={2.2} />
            </button>
          </div>
        </form>
        {!active ? (
          <div className={styles.follow + " mt-5 flex flex-wrap justify-center gap-2"}>
            {suggestions.map(text => (
              <button key={text} type="button" className="rounded-full border border-brand/10 px-3.5 py-2 text-sm text-brand transition-colors hover:border-brand/25 hover:bg-brand/5"
                onClick={() => { setIntent(t(text)); field.current?.focus() }}>{t(text)}</button>
            ))}
          </div>
        ) : (
          <div className="mt-3 flex justify-end px-2">
            <Link href="/editor?chat=1" className={styles.action + " inline-flex items-center gap-1.5 text-sm text-brand"}
              onClick={() => {
                try { sessionStorage.setItem("finscape:design-request", idea) } catch { /* Storage may be blocked. */ }
              }}>
              {t("继续设计")}<ArrowRight className="size-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
