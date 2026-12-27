import { ArrowLeftRight, ChevronDown, Sparkles, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { AddedModel, TankSize } from "@/lib/editor-draft"
import { useTranslation } from "@/lib/i18n/provider"
import { layoutChoices, rightClearance, type Suggestion } from "@/lib/layout-suggestions"
import { envelope } from "@/lib/model-placement"

type OptionsProps = {
  empty: boolean
  loading: boolean
  onSelect: (choice: Suggestion, style?: string) => void
  onClose: () => void
  assistantOpen: boolean
  onToggleAssistant: () => void
}

export function SuggestionOptions({ empty, loading, onSelect, onClose, assistantOpen, onToggleAssistant }: OptionsProps) {
  const { t } = useTranslation()
  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <Sparkles className="size-4 text-brand" />
        <strong className="mr-auto text-brand">{t("设计助手")}</strong>
        {loading ? <span className="text-xs text-muted-foreground">{t("模型加载中")}</span>
          : (
            <button onClick={onToggleAssistant} aria-expanded={assistantOpen}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-brand">
              {t("布局助手")}<ChevronDown className={assistantOpen ? "size-3 rotate-180" : "size-3"} />
            </button>
          )}
        <button aria-label={t("收起建议")} className="rounded-md p-1 hover:bg-muted" onClick={onClose}><X size={16} /></button>
      </div>
      {empty ? (
        <div className="flex gap-2">
          {["自然有机", "几何艺术", "轻盈典雅"].map(style => (
            <button key={style} disabled={loading} onClick={() => onSelect("丰富层次", style)}
              className="flex-1 rounded-xl border border-brand/15 bg-brand/[.035] py-2 text-xs font-medium text-brand hover:bg-brand/10">
              {t(style)}
            </button>
          ))}
        </div>
      ) : <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.values(layoutChoices).map(choice => (
          <button key={choice} disabled={loading} onClick={() => onSelect(choice)}
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-brand/15 bg-brand/[.035] px-1 py-2 text-xs font-medium text-brand transition-colors hover:border-brand/50 hover:bg-brand/10 disabled:opacity-50">
            {!assistantOpen && <span aria-hidden className="relative block h-6 w-14 border-b border-brand/25">
              <span className={`absolute bottom-0 h-5 w-[18px] rounded-t-full border-[6px] border-b-0 border-brand/85 ${choice === "精简模型" ? "left-[19px]" : "left-1"}`} />
              {choice !== "精简模型" && (
                <span className={`absolute bottom-0 h-3 w-3 rounded-full bg-teal-500/50 ${choice === "主景靠左" ? "right-1" : "left-5"}`} />
              )}
            </span>}
            {t(choice)}
          </button>
        ))}
      </div>}
    </>
  )
}

export type Preview = { choice: Suggestion; items: AddedModel[]; source?: string; answer?: string; original?: boolean }

type PreviewProps = {
  preview: Preview
  models: AddedModel[]
  tank: TankSize
  onCompare: () => void
  onCancel: () => void
  onFollowUp: () => void
  onApply: () => void
}

export function LayoutPreview({ preview, models, tank, onCompare, onCancel, onFollowUp, onApply }: PreviewProps) {
  const { t } = useTranslation()
  const { choice, items, original } = preview
  function describeChange() {
    if (original) return t("正在查看原布局")
    if (choice === "丰富层次") {
      const added = items.slice(models.length)
      const total = (list: AddedModel[]) => list.reduce((sum, item) => sum + item.price, 0)
      return t("新增 {names}", { names: added.map(m => t(m.name)).join(" · ") }) + ` · ¥${total(models)} → ¥${total(items)}`
    }
    if (choice === "右侧留白") {
      return t("右侧留出约 {width} cm 的游动空间。", { width: Math.round(rightClearance(items, tank)) })
    }
    if (choice === "主景靠左") {
      const main = items.reduce((a, b) => envelope(a).height >= envelope(b).height ? a : b)
      return t("将{model}放在左侧，突出主景。", { model: t(main.name) })
    }
    const removed = models.find(m => !items.some(item => item.id === m.id))
    if (!removed) return ""
    const total = models.reduce((sum, item) => sum + item.price, 0)
    return t("移除{model}", { model: t(removed.name) }) + ` · ¥${total} → ¥${total - removed.price}`
  }

  return (
    <div className="w-full max-w-[440px] rounded-2xl border border-white/80 bg-background/95 p-3 shadow-lg backdrop-blur-md">
      <div role="status" className="mb-3">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-brand">
          <Sparkles className="size-4 shrink-0" />
          {t(preview.source ?? "设计助手")} · {t(choice)}
        </div>
        {preview.answer && !original && (
          <p className="my-2 max-h-28 overflow-y-auto break-words text-sm leading-5">{preview.answer}</p>
        )}
        <div className="mt-1 flex items-center justify-between gap-2 text-[13px]">
          <p className="text-neutral-700">
            {preview.answer && !original && choice === "主景靠左" ? t("确认后可撤销") : describeChange()}
          </p>
          {preview.answer && (
            <button className="shrink-0 font-medium text-brand underline underline-offset-4" onClick={onFollowUp}>{t(preview.source === "站内建议" ? "调整想法" : "继续追问")}</button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Button size="sm" variant="ghost" className="mr-auto gap-1 px-1 text-brand" onClick={onCompare}>
          <ArrowLeftRight />{t(original ? "查看建议" : "查看原布局")}
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>{t("取消")}</Button>
        <Button size="sm" variant="brand" disabled={original} onClick={onApply}>{t("确认应用")}</Button>
      </div>
    </div>
  )
}
