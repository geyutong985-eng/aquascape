"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { Header } from "@/components/layouts"
import styles from "@/components/layouts/interior.module.css"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { readDraft, type TankSize } from "@/lib/editor-draft"
import { useTranslation } from "@/lib/i18n/provider"
import { TankPreview } from "./tank-preview"

const presets = [
  { name: "桌面小缸", size: { length: 45, width: 25, height: 30 } },
  { name: "标准景观缸", size: { length: 60, width: 30, height: 35 } },
  { name: "宽景展示缸", size: { length: 90, width: 40, height: 45 } },
]
const dimensions = [
  ["length", "长度", 30, 180],
  ["width", "宽度", 20, 80],
  ["height", "高度", 25, 80],
] as const

export default function CustomizePage() {
  const { t } = useTranslation()
  const router = useRouter()
  const [tankSize, setTankSize] = useState<TankSize>(presets[1].size)
  const [hasDraft, setHasDraft] = useState(false)
  useEffect(() => {
    queueMicrotask(() => setHasDraft(Boolean(readDraft().scene)))
  }, [])
  const valid = dimensions.every(([key, , min, max]) => tankSize[key] >= min && tankSize[key] <= max)

  const startDesigning = () => {
    if (!valid) return
    const params = new URLSearchParams(dimensions.map(([key]) => [key, String(tankSize[key])]))
    if (new URLSearchParams(location.search).has("chat")) params.set("chat", "1")
    router.push(`/editor?${params}#new`)
  }

  return (
    <div className="min-h-svh bg-background">
      <Header />
      <main className="mx-auto max-w-7xl px-5 pb-12 pt-24 md:pt-32 lg:px-9">
        <div className={`${styles.enter} flex flex-wrap items-center justify-between gap-x-8 gap-y-3`}>
          <h1 className="heading-1">{t("选择你的鱼缸尺寸")}</h1>
          {hasDraft && (
            <Link href="/editor" className={`${styles.action} inline-flex items-center gap-2 text-sm font-medium text-brand`}>
              {t("继续编辑草稿")}<ArrowRight className="size-4" />
            </Link>
          )}
        </div>
        <div className={`${styles.follow} mt-6 grid items-center gap-6 md:mt-10 md:grid-cols-[minmax(320px,0.85fr)_1.25fr] md:gap-10 lg:gap-20`}>
          <div className="order-first flex items-center justify-center rounded-2xl bg-[radial-gradient(ellipse_at_45%_30%,#fcfefd,#e2efea)] md:order-last md:self-stretch">
            {valid ? <TankPreview size={tankSize} /> :
              <div className="flex aspect-[66/50] max-h-[52vh] w-full items-center justify-center px-6 text-center text-sm text-brand">
                {t("请输入范围内的鱼缸尺寸。")}
              </div>}
          </div>
          <form onSubmit={e => { e.preventDefault(); startDesigning() }}>
            <fieldset>
              <legend className="sr-only">{t("常用尺寸")}</legend>
              {presets.map(({ name, size }) => {
                const selected = dimensions.every(([key]) => tankSize[key] === size[key])
                return (
                  <button key={name} type="button" aria-pressed={selected} onClick={() => setTankSize(size)}
                    className="group flex w-full items-center gap-4 border-b border-brand/10 px-3 py-3.5 text-left transition-colors duration-300 hover:bg-brand/[.03] aria-pressed:rounded-xl aria-pressed:border-transparent aria-pressed:bg-brand/[.075] aria-pressed:text-brand motion-reduce:transition-none md:px-4 lg:py-5">
                    <span className="flex-1 text-base font-medium">{t(name)}</span>
                    <span className="text-sm text-muted-foreground tabular-nums group-aria-pressed:text-brand">{size.length} × {size.width} × {size.height} cm</span>
                    <span className="grid size-5 shrink-0 place-items-center rounded-full border border-brand/25 transition-colors group-aria-pressed:bg-brand">
                      <Check className="size-3 text-white opacity-0 transition-opacity group-aria-pressed:opacity-100" />
                    </span>
                  </button>
                )
              })}
            </fieldset>
            <fieldset className="mt-6 grid grid-cols-3 gap-3 lg:mt-10">
              <legend className="sr-only">{t("自定义尺寸")}</legend>
              {dimensions.map(([key, label, min, max]) => {
                const invalid = tankSize[key] < min || tankSize[key] > max
                return (
                  <label key={key} className="min-w-0 text-sm font-medium">
                    {t(label)}
                    <span className="relative mt-2 block">
                      <Input type="number" min={min} max={max} step="any" required aria-invalid={invalid}
                        value={tankSize[key] || ""} onChange={event => setTankSize({ ...tankSize, [key]: Number(event.target.value) })}
                        className="bg-white pl-3 pr-8 text-base tabular-nums focus-visible:ring-brand aria-invalid:border-destructive" />
                      <span className="pointer-events-none absolute right-2.5 top-3 text-xs text-muted-foreground">cm</span>
                    </span>
                    {invalid && <span role="alert" className="text-xs text-destructive">{min}–{max} cm</span>}
                  </label>
                )
              })}
            </fieldset>
            <Button type="submit" variant="brand" className={`${styles.action} mt-7 h-12 w-full rounded-lg text-base shadow-none`} disabled={!valid}>
              {t("进入编辑器")} <ArrowRight />
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
