import Image from "next/image"
import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import { ChevronDown, Lock, PackagePlus } from "lucide-react"
import { parkAssets } from "@/lib/designs"
import type { AddedModel } from "@/lib/editor-draft"
import { useTranslation } from "@/lib/i18n/provider"
import { canUseModel, plans, type MembershipPlan } from "@/lib/membership"
import styles from "@/components/layouts/interior.module.css"

const ModelCardPreview = dynamic(() => import("@/components/3d/model-card-preview"), {
  ssr: false,
  loading: () => <PackagePlus className="size-8 text-brand/70" />,
})

export type CatalogModel = {
  name: string
  price: number
  modelPath: string
  membersOnly?: boolean
}

type StyleGroup = {
  name: string
  models: CatalogModel[]
  membersOnly?: boolean
  plan?: string
}

export const styleGroups: StyleGroup[] = [
  {
    name: "神秘洞穴",
    models: [
      { name: "幽灵脸洞", price: 89, modelPath: "/models/mysterious-caves/ghost-face-cave/model.glb" },
      { name: "怪兽洞穴", price: 99, modelPath: "/models/mysterious-caves/monster-cave/model.glb" },
      { name: "表情凹陷块", price: 79, modelPath: "/models/mysterious-caves/expression-recess-block/model.glb" },
      { name: "多孔洞洞穴 1", price: 109, modelPath: "/models/mysterious-caves/multi-hole-cave-1/model.glb" },
      { name: "多孔洞洞穴 2", price: 109, modelPath: "/models/mysterious-caves/multi-hole-cave-2/model.glb" },
      { name: "悬空桥洞", price: 119, modelPath: "/models/mysterious-caves/suspended-bridge-cave/model.glb" },
    ],
  },
  {
    name: "轻盈典雅",
    models: [
      { name: "圆润曲块", price: 69, modelPath: "/models/light-elegance/rounded-curve-block/model.glb" },
      { name: "抽象花瓣形", price: 88, modelPath: "/models/light-elegance/abstract-petal/model.glb" },
      { name: "泡泡造型", price: 76, modelPath: "/models/light-elegance/bubble-form/model.glb" },
      { name: "小巧雕塑体块", price: 66, modelPath: "/models/light-elegance/small-sculptural-block/model.glb" },
    ],
  },
  {
    name: "几何艺术",
    models: [
      { name: "环体拱门", price: 98, modelPath: "/models/geometric-art/ring-arch/model.glb" },
      { name: "波纹墙", price: 95, modelPath: "/models/geometric-art/ripple-wall/model.glb" },
      { name: "网格塔", price: 105, modelPath: "/models/geometric-art/grid-tower/model.glb" },
      { name: "柱阵块", price: 86, modelPath: "/models/geometric-art/column-array-block/model.glb" },
    ],
  },
  {
    name: "自然有机",
    models: [
      { name: "扭曲枝条", price: 92, modelPath: "/models/organic-nature/twisted-branch/model.glb" },
      { name: "贝壳洞", price: 89, modelPath: "/models/organic-nature/shell-cave/model.glb" },
      { name: "珊瑚骨架", price: 118, modelPath: "/models/organic-nature/coral-skeleton/model.glb" },
      { name: "菌菇洞", price: 96, modelPath: "/models/organic-nature/mushroom-cave/model.glb" },
    ],
  },
  {
    name: "微型遗迹",
    models: [
      { name: "小型拱门", price: 82, modelPath: "/models/miniature-ruins/small-arch/model.glb" },
      { name: "塔尖模块", price: 78, modelPath: "/models/miniature-ruins/spire-module/model.glb" },
      { name: "断桥残柱", price: 104, modelPath: "/models/miniature-ruins/broken-bridge-column/model.glb" },
      { name: "石碑遗迹块", price: 86, modelPath: "/models/miniature-ruins/stone-tablet-ruin/model.glb" },
    ],
  },
  {
    name: "极简现代",
    models: [
      { name: "单体大块", price: 88, modelPath: "/models/minimal-modern/single-large-block/model.glb" },
      { name: "留洞雕塑", price: 108, modelPath: "/models/minimal-modern/hollow-sculpture/model.glb" },
      { name: "曲面体块", price: 94, modelPath: "/models/minimal-modern/curved-surface-block/model.glb" },
      { name: "悬浮体块", price: 112, modelPath: "/models/minimal-modern/floating-block/model.glb" },
    ],
  },
  {
    name: "互动玩具系列",
    plan: plans.studio.name,
    membersOnly: true,
    models: [
      { name: "旋转摩天轮", price: 269, ...parkAssets.wheel },
      { name: "浮动气泡群", price: 229, ...parkAssets.bubbles },
      { name: "摇曳海草", price: 189, membersOnly: true, modelPath: "/models/interactive-toys/swaying-seagrass/model.glb" },
      { name: "海盗船残骸", price: 289, membersOnly: true, modelPath: "/models/interactive-toys/pirate-ship-wreck/model.glb" },
    ],
  },
  {
    name: "发光系列",
    plan: plans.collectors.name,
    membersOnly: true,
    models: [
      { name: "月球", price: 239, membersOnly: true, modelPath: "/models/interactive-toys/glowing-moon/model.glb" },
      { name: "洞壁", price: 249, membersOnly: true, modelPath: "/models/interactive-toys/glowing-cave-wall/model.glb" },
      { name: "珊瑚", price: 259, membersOnly: true, modelPath: "/models/interactive-toys/glowing-coral/model.glb" },
      { name: "礁石", price: 259, membersOnly: true, modelPath: "/models/interactive-toys/glowing-reef/model.glb" },
    ],
  },
]

const products = new Map(styleGroups.flatMap(group => group.models.map(model => [model.modelPath, model] as const)))

export function ModelThumbnail({ model, small = false }: {
  model: Pick<AddedModel, "name" | "modelPath">
  small?: boolean
}) {
  const { t } = useTranslation()
  const item = model.modelPath && products.get(model.modelPath)
  // Older browser drafts can contain procedural models with no image asset.
  if (!item) return <PackagePlus className="size-6 text-brand" />
  return (
    <Image src={item.modelPath.replace(/model\.glb$/, "preview.png")}
      alt={t(item.name)} width={240} height={240} draggable={false}
      sizes={small ? "64px" : "(min-width: 1024px) 138px, (min-width: 640px) 24vw, 46vw"}
      className="size-full object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
  )
}

type CatalogProps = {
  plan: MembershipPlan
  models: AddedModel[]
  activeStyle: string
  onStyleChange: (name: string) => void
  onSelect: (model: CatalogModel) => void
}

export function ModelCatalog({ plan, models, activeStyle, onStyleChange, onSelect }: CatalogProps) {
  const { t } = useTranslation()
  const group = styleGroups.find(g => g.name === activeStyle) ?? styleGroups[0]
  const [hover, setHover] = useState<{ item: CatalogModel; x: number; y: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hidePreview = () => {
    if (timer.current) clearTimeout(timer.current)
    setHover(null)
  }

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  return (
    <section id="model-catalog" onScrollCapture={hidePreview}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-1.5">
        <h1 className="heading-2">{t("选择模型")}</h1>
        {plan !== "basic" && (
          <span className="text-xs text-brand">{t("{plan} 已解锁", { plan: plans[plan].name })}</span>
        )}
      </div>
      <div className="relative mb-4">
        <select id="model-series" aria-label={t("模型系列")} value={activeStyle}
          onChange={event => { hidePreview(); onStyleChange(event.target.value) }}
          className="h-11 w-full cursor-pointer appearance-none truncate rounded-lg border border-brand/20 bg-card pl-3 pr-9 text-sm font-medium text-brand outline-brand transition-colors hover:border-brand/50">
          {styleGroups.map(option => (
            <option key={option.name} value={option.name}>
              {option.plan ? option.plan + " · " : ""}{t(option.name)}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-brand" />
      </div>
      <div key={activeStyle} className={`${styles.panel} grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-2`}>
        {group.models.map(item => {
          const count = models.filter(model => model.modelPath === item.modelPath).length
          const locked = !canUseModel(plan, item)
          return (
            <article key={item.modelPath} className="flex min-w-0 flex-col">
              <button type="button" onClick={() => { hidePreview(); onSelect(item) }}
                aria-label={t(item.name) + " · " + t(locked ? "升级解锁" : "+ 添加模型")}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-xl bg-brand/[.045]"
                onPointerEnter={event => {
                  if (event.pointerType !== "mouse" || !window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)").matches) return
                  const bounds = event.currentTarget.getBoundingClientRect()
                  timer.current = setTimeout(() => setHover({
                    item, x: bounds.right + 14, y: Math.min(bounds.top, window.innerHeight - 280),
                  }), 300)
                }}
                onPointerLeave={hidePreview}>
                <ModelThumbnail model={item} />
                {count > 0 && <span className="absolute right-2 top-2 rounded-md bg-white/90 px-1.5 py-0.5 text-xs text-brand">×{count}</span>}
              </button>
              <h3 className="my-2 flex-1 text-sm font-medium leading-snug [overflow-wrap:anywhere]">{t(item.name)}</h3>
              <button type="button" onClick={() => onSelect(item)}
                className="flex min-h-9 w-full items-center justify-center gap-1 rounded-lg border border-brand/15 px-1 text-xs font-medium text-brand transition-colors hover:border-brand/40 hover:bg-brand/5">
                {locked ? <><Lock className="size-3 shrink-0" />{t("升级解锁")}</> : t("+ 添加模型")}
              </button>
            </article>
          )
        })}
      </div>
      {hover && (
        <div className="pointer-events-none fixed z-[80] hidden size-64 overflow-hidden rounded-xl border border-brand/10 bg-card shadow-xl lg:block"
          style={{ left: hover.x, top: hover.y }}>
          <div className="h-52 bg-brand/[.045]"><ModelCardPreview path={hover.item.modelPath} live /></div>
          <p className="px-3 py-2 text-sm font-medium">{t(hover.item.name)}</p>
        </div>
      )}
    </section>
  )
}
