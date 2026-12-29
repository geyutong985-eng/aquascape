import { useEffect, useId, useRef, useState } from "react"
import { Info } from "lucide-react"
import { useTranslation } from "@/lib/i18n/provider"

const printMaterials = [
  { name: "丝光PLA", desc: "丝缎光泽、低层纹" },
  { name: "渐变PLA", desc: "色彩渐变、梦幻层次" },
  { name: "哑光PLA", desc: "沉稳厚重、低反光" },
  { name: "光滑PLA", desc: "高光泽、镜面感" },
  { name: "哑光树脂", desc: "高端精细、薄壁友好" },
  { name: "PA12尼龙", desc: "工业强度、耐用" },
  { name: "仿木PLA", desc: "自然纹理、温润木质" },
  { name: "半透明树脂", desc: "透光柔和、玻璃感" },
]

type MaterialPickerProps = {
  value: string
  onChange: (name: string) => void
}

export function MaterialPicker({ value, onChange }: MaterialPickerProps) {
  const { t } = useTranslation()
  const [tip, setTip] = useState<{ name: string; pinned: boolean; below: boolean } | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const tipId = useId()
  const showTip = (name: string, button: HTMLButtonElement, pinned = false) => {
    // Leave space for both the fixed editor header and a wrapped translation.
    setTip({ name, pinned, below: button.getBoundingClientRect().top < 150 })
  }

  useEffect(() => {
    if (!tip) return
    const dismiss = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node)) setTip(null)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTip(null)
    }
    document.addEventListener("pointerdown", dismiss)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("pointerdown", dismiss)
      document.removeEventListener("keydown", escape)
    }
  }, [tip])

  return (
    <section className="mt-5 border-t border-brand/10 pt-5">
      <h3 className="mb-3 text-sm font-semibold">{t("3D打印材质")}</h3>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-2">
        {printMaterials.map(({ name, desc }, index) => {
          const open = tip?.name === name
          const selected = value === name
          return (
            <div key={name} className={`relative flex items-stretch rounded-lg border transition-colors ${selected ? "border-brand/55 bg-brand/[.06] text-brand" : "border-brand/15 hover:border-brand/35"}`}>
              <button type="button" aria-pressed={selected} onClick={() => onChange(name)}
                className="min-h-11 min-w-0 flex-1 rounded-l-lg py-2 pl-2.5 text-left text-[13px] font-medium leading-snug [overflow-wrap:anywhere]">
                {t(name)}
              </button>
              <button type="button" ref={open ? trigger : undefined}
                aria-label={`${t(name)} · ${t("材质说明")}`}
                aria-expanded={open} aria-describedby={open ? tipId : undefined}
                onPointerEnter={event => {
                  if (event.pointerType === "mouse" && !open) showTip(name, event.currentTarget)
                }}
                onPointerLeave={() => { if (open && !tip.pinned) setTip(null) }}
                onFocus={event => {
                  if (event.currentTarget.matches(":focus-visible") && !open) showTip(name, event.currentTarget)
                }}
                onBlur={() => { if (open) setTip(null) }}
                onClick={event => open && tip.pinned ? setTip(null) : showTip(name, event.currentTarget, true)}
                className="grid w-8 shrink-0 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-brand aria-expanded:text-brand">
                <Info className="size-3.5" />
              </button>
              {open && (
                <div id={tipId} role="tooltip"
                  className={`pointer-events-none absolute z-20 w-max max-w-52 rounded-lg bg-brand px-3 py-2 text-xs leading-5 text-white shadow-md motion-safe:animate-in motion-safe:fade-in ${tip.below ? "top-full mt-1.5" : "bottom-full mb-1.5"} ${index % 2 ? "right-0" : "left-0"}`}>
                  {t(desc)}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
