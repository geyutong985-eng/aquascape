import { useEffect, useRef } from "react"
import type { Turn } from "@/server/layout-ai"
import type { AddedModel } from "@/lib/editor-draft"
import { useTranslation } from "@/lib/i18n/provider"

export function conversationContext(payload: object, locale: string, models: AddedModel[], turns: Turn[]) {
  const history = turns.slice(-2)
  const body = { ...payload, names: models.map(item => item.name), lang: locale === "en" ? "en" : "zh", history }
  // Leave room for the system message on a full tank or long bilingual conversation.
  while (history.length && new TextEncoder().encode(JSON.stringify(body)).length > 3500) history.shift()
  return body
}

export function ChatLog({ turns, pending, question }: { turns: Turn[]; pending: boolean; question: string }) {
  const { t } = useTranslation()
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [turns, pending])

  return (
    <div ref={log} role="log" aria-label={t("AI 对话")}
      className="my-2 max-h-32 space-y-2 overflow-y-auto overscroll-contain break-words pr-1 text-[13px] leading-5">
      {turns.length === 0 && !pending && (
        <p className="text-muted-foreground">{t("试试「感觉不够丰富」或「右边多留点游动空间」。")}</p>
      )}
      {turns.map(({ question, answer }, index) => (
        <div key={index} className="space-y-2">
          <p className="ml-auto w-fit max-w-[88%] rounded-xl rounded-br-sm bg-brand px-3 py-1.5 text-white">{question}</p>
          <p className="mr-4 text-foreground">{answer}</p>
        </div>
      ))}
      {pending && <p className="text-right text-muted-foreground">{question}</p>}
    </div>
  )
}
