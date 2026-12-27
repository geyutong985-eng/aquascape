"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Save } from "lucide-react"
import { draftKey, serializeScene, type AddedModel, type Scene } from "@/lib/editor-draft"
import { useTranslation } from "@/lib/i18n/provider"

type Props = { initial: Scene; models: AddedModel[]; raw: string | null | undefined }

export function DraftSave({ initial, models, raw }: Props) {
  const { t } = useTranslation()
  const [baseline] = useState(() => serializeScene(initial))
  const [saved, setSaved] = useState(raw)
  const [error, setError] = useState(raw === undefined ? "无法读取本机草稿" : "")
  const snapshot = useMemo(() => serializeScene({ ...initial, models }), [initial, models])
  const pending = useRef<(() => void) | null>(null)
  const [hasWritten, setHasWritten] = useState(false)
  const dirty = snapshot !== (hasWritten ? saved : baseline)

  const save = useCallback(() => {
    pending.current = null
    if (saved === undefined) return
    try {
      if (localStorage.getItem(draftKey) !== saved) {
        setError("草稿已在其他页面更新，请重新打开")
        return
      }
      localStorage.setItem(draftKey, snapshot)
      setSaved(snapshot)
      setHasWritten(true)
      setError("")
    } catch {
      setError("保存失败，点击重试")
    }
  }, [saved, snapshot])

  useEffect(() => {
    pending.current = null
    if (!dirty || saved === undefined) return
    pending.current = save
    const timer = setTimeout(() => pending.current?.(), 300)
    return () => {
      clearTimeout(timer)
    }
  }, [save, saved, dirty])

  useEffect(() => {
    const flush = () => pending.current?.()
    const onHide = () => {
      if (document.hidden) flush()
    }
    const onChange = (event: StorageEvent) => {
      if (event.key === draftKey || event.key === null) setError("草稿已在其他页面更新，请重新打开")
    }
    window.addEventListener("storage", onChange)
    window.addEventListener("pagehide", flush)
    document.addEventListener("visibilitychange", onHide)
    return () => {
      flush()
      window.removeEventListener("storage", onChange)
      window.removeEventListener("pagehide", flush)
      document.removeEventListener("visibilitychange", onHide)
    }
  }, [])

  const status = error || (dirty ? "保存中..." : saved === snapshot ? "已保存到本机" : "保存到本机")
  return (
    <button type="button" onClick={save} aria-live="polite"
      disabled={saved === undefined || error === "草稿已在其他页面更新，请重新打开"}
      className={`flex max-w-32 items-center gap-1.5 rounded-md px-1.5 py-2 text-xs leading-tight sm:max-w-44 ${error ? "text-red-700" : "text-muted-foreground hover:text-brand"}`}>
      <Save className="hidden size-4 shrink-0 sm:block" />
      {t(status)}
    </button>
  )
}
