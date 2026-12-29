"use client"

import styles from "@/components/layouts/interior.module.css"
import { customTank, readDraft, type AddedModel, type TankSize, type Scene } from "@/lib/editor-draft"
import { addDepth, designIntent } from "@/lib/design-assistant"
import { envelope, findAddPosition } from "@/lib/model-placement"
import { layoutChoices, proposeLayout, type Suggestion } from "@/lib/layout-suggestions"
import { LayoutPreview, SuggestionOptions, type Preview } from "./suggestions"
import { ChatLog, conversationContext } from "./layout-chat"
import type { Turn } from "@/server/layout-ai"
import { DraftSave } from "./draft-save"
import { canUseModel, plans, useMembershipPlan } from "@/lib/membership"
import { ModelCatalog, ModelThumbnail, styleGroups, type CatalogModel } from "./model-catalog"
import { MaterialPicker } from "./material-picker"
import { LanguageSwitcher } from "@/components/layouts/language-switcher";
import { useTranslation } from "@/lib/i18n/provider";

import { Suspense, useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { getEditorTemplate } from "@/lib/designs"
import Link from "next/link"
import dynamic from "next/dynamic"
import {
  ArrowLeft,
  CircleDollarSign,
  Download,
  Maximize2,
  Minimize2,
  Move3D,
  Rotate3D,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  SquareDashedMousePointer,
  StretchHorizontal,
  Trash2,
  Undo2,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { createCheckoutDraftId, saveCheckoutDraft } from "@/lib/checkout"

const ThreeCanvas = dynamic(() => import("@/components/3d/editor-canvas"), {
  ssr: false,
  loading: EditorLoading,
})

function EditorLoading() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-brand border-t-transparent" />
        <p className="text-sm text-muted-foreground">{t("正在加载 3D 鱼缸预览...")}</p>
      </div>
    </div>
  );
}

const colorGroups = [
  { name: "莫兰迪灰", colors: ["灰豆绿", "灰蓝", "灰紫", "灰粉", "灰棕", "灰黄"], swatches: ["#9baa95", "#8d9fac", "#aaa0b8", "#c5a4a9", "#a4958d", "#beb48d"] },
  { name: "浅色系", colors: ["象牙白", "奶油白", "浅暖灰", "浅粉", "浅蓝", "浅绿"], swatches: ["#f4efe4", "#f5ead2", "#d8d4ca", "#e7c6cc", "#c9dceb", "#cce2d3"] },
  { name: "中灰系", colors: ["青灰", "暖泥灰", "冷杉灰", "中灰绿", "中灰蓝"], swatches: ["#7f9294", "#9a8f82", "#697774", "#718579", "#6f8190"] },
  { name: "深灰系", colors: ["深炭灰", "磨砂黑", "深空灰", "深咖啡", "深墨绿"], swatches: ["#343434", "#111111", "#444a50", "#3a2d27", "#213a32"] },
  { name: "自然色", colors: ["抹茶绿", "雾霾蓝", "脏橘色", "松石绿", "苔藓绿"], swatches: ["#8da568", "#88a6b5", "#c7774d", "#3d9d9a", "#5e7446"] },
  { name: "马卡龙色", colors: ["薄荷绿", "樱花粉", "奶油黄", "蜜桃橙", "薰衣草紫"], swatches: ["#b9ead7", "#f5bccb", "#f8dfa0", "#f4b28f", "#c9b7e8"] },
  { name: "高级色", colors: ["镏金色", "玫瑰金", "星空银", "电镀蓝"], swatches: ["#c99a3d", "#b97868", "#c6ccd2", "#3b6fb6"] },
]

const viewPresets = [
  { id: "front", label: "正面", face: "front" },
  { id: "back", label: "背面", face: "back" },
  { id: "left", label: "左侧", face: "left" },
  { id: "right", label: "右侧", face: "right" },
  { id: "top", label: "顶视", face: "top" },
  { id: "perspective", label: "透视", face: "corner" },
] as const

type ViewPresetId = (typeof viewPresets)[number]["id"]
type ViewCubeRotation = { x: number; y: number }

function ViewCube({
  value,
  rotation,
  onChange,
}: {
  value: ViewPresetId
  rotation: ViewCubeRotation
  onChange: (value: ViewPresetId) => void
}) {
  const { t } = useTranslation();
  const cubeTransform = `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`
  const oppositePreset: Partial<Record<ViewPresetId, ViewPresetId>> = {
    front: "back",
    back: "front",
    left: "right",
    right: "left",
  }
  const choosePreset = (target: ViewPresetId) => {
    onChange(value === target ? oppositePreset[target] ?? target : target)
  }
  const faceClass = "absolute flex h-12 w-12 items-center justify-center border border-white/80 bg-white/82 shadow-sm backdrop-blur-sm cursor-pointer transition-colors hover:bg-white"

  return (
    <div
      className="relative h-24 w-24 rounded-2xl border border-white/70 bg-white/60 shadow-lg backdrop-blur-sm"
      style={{ perspective: "520px" }}
      aria-label={t("视角立方体")}
    >
      <div
        className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 "
        style={{ transformStyle: "preserve-3d" }}
      >
        <div
          className="relative h-12 w-12 transition-transform duration-300"
          style={{ transformStyle: "preserve-3d", transform: cubeTransform }}
        >
          <button type="button" onPointerDown={(event) => event.stopPropagation()} title={t("正面 / 再点切背面")} aria-label={t("切换到正面，再次点击切换到背面")} onClick={() => choosePreset("front")} className={`${faceClass} ${value === "front" ? "bg-neutral-950 text-white" : "text-neutral-700"}`} style={{ transform: "translateZ(24px)" }} />
          <button type="button" onPointerDown={(event) => event.stopPropagation()} title={t("背面 / 再点切正面")} aria-label={t("切换到背面，再次点击切换到正面")} onClick={() => choosePreset("back")} className={`${faceClass} ${value === "back" ? "bg-neutral-950 text-white" : "text-neutral-700"}`} style={{ transform: "rotateY(180deg) translateZ(24px)" }} />
          <button type="button" onPointerDown={(event) => event.stopPropagation()} title={t("右侧 / 再点切左侧")} aria-label={t("切换到右侧，再次点击切换到左侧")} onClick={() => choosePreset("right")} className={`${faceClass} ${value === "right" ? "bg-neutral-950 text-white" : "text-neutral-700"}`} style={{ transform: "rotateY(90deg) translateZ(24px)" }} />
          <button type="button" onPointerDown={(event) => event.stopPropagation()} title={t("左侧 / 再点切右侧")} aria-label={t("切换到左侧，再次点击切换到右侧")} onClick={() => choosePreset("left")} className={`${faceClass} ${value === "left" ? "bg-neutral-950 text-white" : "text-neutral-700"}`} style={{ transform: "rotateY(-90deg) translateZ(24px)" }} />
          <button type="button" onPointerDown={(event) => event.stopPropagation()} title={t("顶视")} aria-label={t("切换到顶视")} onClick={() => choosePreset("top")} className={`${faceClass} ${value === "top" ? "bg-neutral-950 text-white" : "text-neutral-700"}`} style={{ transform: "rotateX(90deg) translateZ(24px)" }} />
          <button type="button" onPointerDown={(event) => event.stopPropagation()} title={t("透视")} aria-label={t("切换到透视")} onClick={() => choosePreset("perspective")} className={`${faceClass} ${value === "perspective" ? "bg-neutral-950 text-white" : "text-neutral-700"}`} style={{ transform: "rotateX(-90deg) translateZ(24px)" }} />
        </div>
      </div>
    </div>
  )
}

const transformModes = [
  { id: "select", label: "框选", icon: SquareDashedMousePointer },
  { id: "translate", label: "移动", icon: Move3D },
  { id: "scale", label: "缩放", icon: StretchHorizontal },
  { id: "rotate", label: "旋转", icon: Rotate3D },
] as const

function isEditableShortcutTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return Boolean(target.closest("input, textarea, select, [contenteditable='true']"))
}

function cloneModelSnapshot(model: AddedModel): AddedModel {
  return {
    ...model,
    bounds: model.bounds ? { ...model.bounds } : undefined,
  }
}

function getModelFootprint(model: AddedModel) {
  const scale = model.scale
  const halfX = (model.bounds?.halfX ?? 1.6) * scale * model.scaleX * 0.95
  const halfZ = (model.bounds?.halfZ ?? 1.6) * scale * model.scaleZ * 0.95
  const height = (model.bounds?.height ?? 7) * scale * model.scaleY * 0.98
  return { halfX, halfZ, height }
}

function getProjectedFootprint(model: AddedModel) {
  const bounds = getModelFootprint(model)
  const cos = Math.abs(Math.cos(model.rotationY))
  const sin = Math.abs(Math.sin(model.rotationY))
  return {
    halfX: bounds.halfX * cos + bounds.halfZ * sin,
    halfZ: bounds.halfX * sin + bounds.halfZ * cos,
  }
}

function getCollisionAxes(model: AddedModel) {
  const cos = Math.cos(model.rotationY)
  const sin = Math.sin(model.rotationY)
  return [
    { x: cos, z: sin },
    { x: -sin, z: cos },
  ]
}

function collisionRadius(model: AddedModel, axis: { x: number; z: number }) {
  const bounds = getModelFootprint(model)
  const [axisX, axisZ] = getCollisionAxes(model)
  return bounds.halfX * Math.abs(axis.x * axisX.x + axis.z * axisX.z)
    + bounds.halfZ * Math.abs(axis.x * axisZ.x + axis.z * axisZ.z)
}

function modelsWouldOverlap(a: AddedModel, b: AddedModel, padding = 0.02) {
  const aBox = getModelFootprint(a)
  const bBox = getModelFootprint(b)
  const overlapY = a.y < b.y + bBox.height + padding && b.y < a.y + aBox.height + padding
  if (!overlapY) return false

  const delta = { x: b.x - a.x, z: b.z - a.z }
  return [...getCollisionAxes(a), ...getCollisionAxes(b)].every((axis) => {
    const distance = Math.abs(delta.x * axis.x + delta.z * axis.z)
    return distance < collisionRadius(a, axis) + collisionRadius(b, axis) + padding
  })
}

function fitsInsideTank(model: AddedModel, tankSize: TankSize) {
  const bounds = getProjectedFootprint(model)
  const halfLength = tankSize.length * 0.8 * 0.5 - bounds.halfX - 0.4
  const halfWidth = tankSize.width * 0.8 * 0.5 - bounds.halfZ - 0.4
  const maxY = tankSize.height * 0.8 - getModelFootprint(model).height - 0.4
  return Math.abs(model.x) <= halfLength && Math.abs(model.z) <= halfWidth && model.y <= maxY
}

function findPastePosition(model: AddedModel, placedModels: AddedModel[], tankSize: TankSize) {
  const maxSearchDistance = Math.max(tankSize.length, tankSize.width) * 0.8
  const radialStep = 0.8
  const directionCount = 24

  for (let distance = radialStep; distance <= maxSearchDistance; distance += radialStep) {
    for (let index = 0; index < directionCount; index += 1) {
      const angle = (Math.PI * 2 * index) / directionCount
      const candidate = {
        ...model,
        x: model.x + Math.cos(angle) * distance,
        z: model.z + Math.sin(angle) * distance,
      }
      if (fitsInsideTank(candidate, tankSize) && !placedModels.some((item) => modelsWouldOverlap(candidate, item))) {
        return candidate
      }
    }
  }

  return null
}

type LayoutStatus = { source?: "mock" | "minimax"; reason?: string; retry?: number; remaining?: number; total?: number }
const layoutMessages: Record<string, string> = {
  off: "AI 暂不可用，请稍后再试。",
  ledger: "暂时无法查看剩余次数，请稍后再试。",
  changed: "请重新打开建议面板。",
  session: "请重新打开编辑器后再试。",
  duplicate: "已收到，请勿重复提交。",
  personal: "你今天的次数已用完，北京时间 08:00 恢复。",
  device: "今日次数已用完，北京时间 08:00 恢复。",
  site: "今日 AI 服务已达上限，北京时间 08:00 恢复。",
  budget: "AI 暂不可用，请稍后再试。",
  scope: "请描述想调整的造景。",
  unsupported: "AI 无法应用此要求，请尝试调整现有模型的位置。",
  provider_limit: "AI 服务繁忙，请稍后再试。",
  provider_auth: "暂时无法连接 AI 服务，请稍后再试。",
  provider: "未能生成建议，作品未改动。",
  mock_limit: "请稍后再试。",
}
function layoutMessage(code?: string) {
  return code && Object.hasOwn(layoutMessages, code) ? layoutMessages[code] : ""
}

export default function EditorPage() {
  return <Suspense fallback={<EditorLoading />}><EditorRoute /></Suspense>
}

function EditorRoute() {
  const params = useSearchParams()
  if (!params) return <EditorLoading />
  return <EditorEntry key={params.toString()} query={params.toString()} />
}

type Session = {
  scene: Scene
  raw: string | null | undefined
  previous: Scene | null
}

function EditorEntry({ query }: { query: string }) {
  const { t } = useTranslation()
  const router = useRouter()
  const [session, setSession] = useState<Session | null>(null)
  const templateId = new URLSearchParams(query).get("template")
  const [template] = useState(() => templateId ? getEditorTemplate(templateId) : null)

  useEffect(() => {
    if (templateId !== null && !template) return
    const params = new URLSearchParams(query)
    const { raw, scene: saved } = readDraft()
    const hasSize = ["length", "width", "height"].some(key => params.has(key))
    const resume = !hasSize && templateId === null
    const tankSize = template?.tankSize ?? (resume && saved ? saved.tankSize : customTank(params))
    if (!tankSize) {
      router.replace(params.has("chat") ? "/customize?chat=1" : "/customize")
      return
    }
    const matches = saved?.templateId === templateId && saved.tankSize.length === tankSize.length
      && saved.tankSize.width === tankSize.width && saved.tankSize.height === tankSize.height
    const restore = saved && (resume || (matches && location.hash !== "#new"))
    const scene = restore ? saved : { templateId, tankSize, models: template?.models ?? [] }
    const previous = restore ? null : saved
    if (!previous && location.hash === "#new") history.replaceState(history.state, "", location.pathname + location.search)
    queueMicrotask(() => setSession({ scene, raw, previous }))
  }, [query, router, templateId, template])

  if (templateId !== null && !template) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <LanguageSwitcher />
        <h1 className="text-2xl font-semibold">{t("暂时无法打开这个模板")}</h1>
        <Button asChild variant="brand"><Link href="/gallery">{t("灵感图库")}</Link></Button>
        <Link href="/customize" className="text-sm text-brand">{t("从空缸开始设计")}</Link>
      </main>
    )
  }

  if (!session) return <EditorLoading />
  if (session.previous) {
    const { length, width, height } = session.previous.tankSize
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5">
        <section className="max-w-md rounded-2xl border bg-card p-7 shadow-sm">
          <LanguageSwitcher />
          <h1 className="mt-5 text-2xl font-semibold">{t("本机已有草稿")}</h1>
          <p className="mt-3 text-sm">{length} × {width} × {height} cm · {t("{count} 个模型", { count: session.previous.models.length })}</p>
          <p className="my-5 text-sm text-muted-foreground">{t("本机只保留一份草稿。新建后首次保存会替换原草稿。")}</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="brand" onClick={() => location.replace("/editor")}>{t("继续编辑草稿")}</Button>
            <Button variant="outline" onClick={() => {
              history.replaceState(history.state, "", location.pathname + location.search)
              setSession({ ...session, previous: null })
            }}>{t("新建并替换")}</Button>
          </div>
        </section>
      </main>
    )
  }
  return <Editor initial={session.scene} raw={session.raw} />
}

function Editor({ initial, raw }: { initial: Scene; raw: Session["raw"] }) {
  const plan = useMembershipPlan()
  const { tankSize, templateId } = initial
  const [template] = useState(() => templateId ? getEditorTemplate(templateId) : null)
  const { t, locale } = useTranslation()
  const router = useRouter()
  const [activeStyle, setActiveStyle] = useState("极简现代")
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null)
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([])
  const propertiesPanel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (selectedModelId && propertiesPanel.current) propertiesPanel.current.scrollTop = 0
  }, [selectedModelId])
  const params = useSearchParams()
  const startChat = params?.has("chat")
  const [open, setOpen] = useState(!!startChat)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [transformMode, setTransformMode] = useState<(typeof transformModes)[number]["id"]>("translate")
  const [viewPreset, setViewPreset] = useState<ViewPresetId>(template ? "front" : "perspective")
  const [viewCubeRotation, setViewCubeRotation] = useState<ViewCubeRotation>({ x: -28, y: -38 })
  const [isEditorExpanded, setIsEditorExpanded] = useState(false)
  const [editorNotice, setEditorNotice] = useState<string | null>(null)
  const [history, setHistory] = useState<AddedModel[][]>([])
  const transformHistoryLocked = useRef(false)
  const transformHistoryTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const editorNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copiedModels = useRef<AddedModel[]>([])
  const [models, setModels] = useState<AddedModel[]>(initial.models)

  const [capture, setCapture] = useState<((image: Blob | null) => void) | null>(null)
  const [intent, setIntent] = useState(() => {
    if (!startChat) return ""
    try { return sessionStorage.getItem("finscape:design-request")?.slice(0, 300) ?? "" } catch { return "" }
  })
  useEffect(() => {
    if (startChat) {
      try { sessionStorage.removeItem("finscape:design-request") } catch { /* Storage may be blocked. */ }
    }
  }, [startChat])
  const [turns, setTurns] = useState<Turn[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const inFlight = useRef(false)
  const [previous, setPrevious] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [access, setAccess] = useState<LayoutStatus>({})
  const [layoutError, setLayoutError] = useState("")
  const localAction = designIntent(intent, !models.length)
  const local = !models.length || !access.source || (access.source === "minimax" && access.reason !== "ready" && localAction === "enrich")
  const live = !local && access.source === "minimax"
  const cooldown = access.retry ?? 0
  const blocked = live && (!!cooldown || access.reason !== "ready")
  useEffect(() => {
    if (!open || !models.length) return
    let active = true
    const refresh = async () => {
      try {
        const response = await fetch("/api/layout", {
          method: "POST", mode: "same-origin", redirect: "error", signal: AbortSignal.timeout(8000),
          headers: { "Content-Type": "application/json", "X-Finscape": "layout", "X-Layout-Consent": "status" },
          body: "{}",
        })
        const data = await response.json()
        if (active) {
          setAccess(data)
          setLayoutError("")
        }
      } catch {
        if (active) setAccess({ reason: "off" })
      }
    }
    void refresh()
    window.addEventListener("focus", refresh)
    return () => { active = false; window.removeEventListener("focus", refresh) }
  }, [open, models.length])
  useEffect(() => {
    if (!cooldown) return
    const timer = setTimeout(() => setAccess(current => current.reason === "cooldown"
      ? { ...current, retry: cooldown - 1, reason: cooldown === 1 ? "ready" : "cooldown" }
      : current), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])
  const busy = !!preview || !!capture || pending
  const chatDock = open && (!preview || !!preview.answer)
  const loadingModels = models.some(item => item.modelPath && !item.bounds)
  const selectedModel = models.find((model) => model.id === selectedModelId) ?? null
  const displayedModels = preview && !preview.original ? preview.items : models
  const total = displayedModels.reduce((sum, model) => sum + model.price, 0)

  const previewOnly = models.some(model => !canUseModel(plan, model))
  const requiredPlan = models.every(model => canUseModel("studio", model)) ? plans.studio : plans.collectors
  const startCheckout = () => {
    if (previewOnly) return
    if (models.length === 0) {
      showEditorNotice("请先添加模型再下单")
      return
    }
    saveCheckoutDraft({
      id: createCheckoutDraftId(),
      source: "editor",
      createdAt: new Date().toISOString(),
      tankSize,
      items: models.map((model) => ({
        id: model.id,
        name: model.name,
        material: model.material,
        color: model.color,
        price: model.price,
        scale: model.scale,
        scaleX: model.scaleX,
        scaleY: model.scaleY,
        scaleZ: model.scaleZ,
        modelPath: model.modelPath,
        membersOnly: model.membersOnly,
      })),
    })
    window.location.assign("/checkout?source=editor")
  }

  const pushHistory = (snapshot: AddedModel[] = models) => {
    setHistory((current) => [...current.slice(-24), snapshot.map((model) => ({ ...model }))])
  }

  const undo = () => {
    const previous = history.at(-1)
    if (!previous) return
    setModels(previous)
    setHistory(history.slice(0, -1))
    const nextId = previous.some(model => model.id === selectedModelId) ? selectedModelId : null
    setSelectedModelId(nextId)
    setSelectedModelIds(nextId ? [nextId] : [])
  }

  const commitModels = (updater: (current: AddedModel[]) => AddedModel[]) => {
    const next = updater(models)
    pushHistory()
    setModels(next)
  }

  const recordTransformHistory = (snapshot: AddedModel[]) => {
    if (!transformHistoryLocked.current) {
      transformHistoryLocked.current = true
      setHistory((current) => [...current.slice(-24), snapshot.map((model) => ({ ...model }))])
    }
    if (transformHistoryTimer.current) clearTimeout(transformHistoryTimer.current)
    transformHistoryTimer.current = setTimeout(() => {
      transformHistoryLocked.current = false
      transformHistoryTimer.current = null
    }, 350)
  }

  const addModel = (model: CatalogModel) => {
    if (!canUseModel(plan, model)) {
      router.push("/membership")
      return
    }
    const nextModel: AddedModel = {
      id: crypto.randomUUID(),
      name: model.name,
      material: "丝光PLA",
      color: "暖泥灰",
      price: model.price,
      x: (models.length % 3 - 1) * 10,
      y: 1.25,
      z: Math.floor(models.length / 3) * 7 - 4,
      scale: 1,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      rotationY: 0,
      modelPath: model.modelPath,
      membersOnly: model.membersOnly,
    }
    const placed = findAddPosition(nextModel, models, tankSize)
    if (!placed) {
      showEditorNotice("缸底没有足够的空位，请先移动或缩小已有模型。")
      return
    }
    setEditorNotice(null)
    pushHistory()
    setModels([...models, placed])
    setSelectedModelId(nextModel.id)
    setSelectedModelIds([nextModel.id])
  }

  const updateSelected = (patch: Partial<AddedModel>) => {
    if (!selectedModel) return
    commitModels((current) => current.map((model) => model.id === selectedModel.id ? { ...model, ...patch } : model))
  }

  const copySelection = () => {
    const selectedIds = selectedModelIds.length ? selectedModelIds : selectedModelId ? [selectedModelId] : []
    if (!selectedIds.length) return
    const selectedSet = new Set(selectedIds)
    const selection = models.filter(model => selectedSet.has(model.id))
    if (selection.some(model => !canUseModel(plan, model))) {
      copiedModels.current = []
      showEditorNotice("模板中的会员模型仅供试编，无法复制。")
      return
    }
    copiedModels.current = selection.map(cloneModelSnapshot)
  }

  const showEditorNotice = (message: string) => {
    setEditorNotice(message)
    if (editorNoticeTimer.current) clearTimeout(editorNoticeTimer.current)
    editorNoticeTimer.current = setTimeout(() => {
      setEditorNotice(null)
      editorNoticeTimer.current = null
    }, 1800)
  }

  const previewSuggestion = (choice: Suggestion, text = "", answer?: string, source = "站内建议") => {
    if (choice === "丰富层次") {
      if (!answer) setIntent(text === "自然有机" || text === "几何艺术" || text === "轻盈典雅" ? t(text) : text)
      if (models.length >= 12) return showEditorNotice("仅支持最多 12 件模型库中的造景。")
      const items = addDepth(models, tankSize, styleGroups, text, activeStyle)
      if (!items) return showEditorNotice("缸底没有足够的空位，请先移动或缩小已有模型。")
      setLayoutError("")
      setEditorNotice(null)
      setPreview({ choice, items, source, answer: answer ?? t(models.length
        ? "保留原有模型，用小景补充空位。"
        : "把主景放在后方，前面搭配较小的装饰，形成前后层次。") })
      return
    }
    if (!models.length) return showEditorNotice("请先添加模型")
    if (choice === "精简模型" && models.length < 2) return showEditorNotice("至少需要两个模型")
    const items = proposeLayout(models, tankSize, choice)
    if (!items) return showEditorNotice("当前布局无需变动或空间不足")
    setEditorNotice(null)
    setPreview({ choice, items, answer, source })
  }

  const askLayout = async () => {
    if (busy || inFlight.current || blocked || !intent.trim() || loadingModels) return
    const question = intent.trim()
    if (local) {
      if (!localAction) return setLayoutError("试试「自然风格」「丰富层次」或「右侧留白」。")
      setLayoutError("")
      previewSuggestion(layoutChoices[localAction], question)
      return
    }
    if (models.length > 12 || !models.every(item => styleGroups.some(group =>
      group.models.some(m => m.name === item.name && m.modelPath === item.modelPath
        && !!(m.membersOnly ?? group.membersOnly) === !!item.membersOnly)))) {
      return showEditorNotice("仅支持最多 12 件模型库中的造景。")
    }
    inFlight.current = true
    setLayoutError("")
    setPending(true)
    try {
      const scene = models.map(m => {
        const b = envelope(m)
        return [m.x, m.y, m.z, b.x, b.height, b.z].map(n => Number(n.toFixed(3)))
      })
      const payload = { ticket: crypto.randomUUID(), intent: question, previous, scene,
        tank: [tankSize.length, tankSize.width, tankSize.height] }
      const response = await fetch("/api/layout", {
        method: "POST", mode: "same-origin", redirect: "error", signal: AbortSignal.timeout(15000),
        headers: { "Content-Type": "application/json", "X-Finscape": "layout", "X-Layout-Consent": live ? "paid-test" : "mock" },
        body: JSON.stringify(live ? conversationContext(payload, locale, models, turns) : payload),
      })
      const result = await response.json()
      if (live && result.quota) setAccess({ ...result.quota, source: "minimax" })
      if (!response.ok) {
        if (localAction === "enrich") return previewSuggestion("丰富层次", question)
        const reason = layoutMessage(result.reason)
        if (reason && reason !== layoutMessage(result.quota?.reason)) setLayoutError(reason)
        else if (!reason && result.reason !== "cooldown") setLayoutError("暂时无法生成建议，请重试。")
        return
      }
      if (result.source !== (live ? "minimax" : "mock")) throw Error()
      if (result.action !== "clarify" && (typeof result.action !== "string" || !Object.hasOwn(layoutChoices, result.action))) throw Error()
      if (live) {
        if (typeof result.answer !== "string" || !result.answer.trim() || result.answer.length > 560) throw Error()
        setTurns(current => [...current.slice(-5), { question, answer: result.answer }])
      }
      setIntent("")
      if (result.action === "clarify") {
        if (!live) showEditorNotice("你想把主景靠左、右侧留白还是精简模型？")
        return
      }
      const choice = layoutChoices[result.action as keyof typeof layoutChoices]
      setPrevious(result.action)
      previewSuggestion(choice, question, live ? result.answer : undefined, live ? "AI 布局建议" : "站内建议")
    } catch (error) {
      if (localAction === "enrich") return previewSuggestion("丰富层次", question)
      setLayoutError(error instanceof DOMException && error.name === "TimeoutError" ? "请求超时，请重试。" : "暂时无法生成建议，请重试。")
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  const exportImage = () => {
    if (!models.length) return showEditorNotice("请先添加模型")
    if (loadingModels) return showEditorNotice("模型加载中")
    setCapture(() => (image: Blob | null) => {
      setCapture(null)
      if (!image) return showEditorNotice("导出失败，请重试")
      const link = document.createElement("a")
      const url = URL.createObjectURL(image)
      link.href = url
      link.download = "Finscape.png"
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    })
  }

  useEffect(() => {
    if (!capture) return
    const timer = setTimeout(() => capture(null), 10000)
    return () => clearTimeout(timer)
  }, [capture])

  const pasteSelection = () => {
    if (!copiedModels.current.length) return
    if (copiedModels.current.some(model => !canUseModel(plan, model))) {
      showEditorNotice("模板中的会员模型仅供试编，无法复制。")
      return
    }
    const pastedIds: string[] = []

    commitModels((current) => {
      const nextModels = [...current]
      copiedModels.current.forEach((model) => {
        const positioned = findPastePosition(cloneModelSnapshot(model), nextModels, tankSize)
        if (!positioned) return

        const id = crypto.randomUUID()
        pastedIds.push(id)
        nextModels.push({ ...positioned, id })
      })
      return nextModels
    })

    if (!pastedIds.length) {
      showEditorNotice("哎呀，模型放不下了")
      return
    }
    setSelectedModelIds(pastedIds)
    setSelectedModelId(pastedIds.at(-1) ?? null)
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (busy) {
        if (event.key === "Escape") setPreview(null)
        return
      }
      const isShortcut = event.metaKey || event.ctrlKey
      if (!isShortcut || event.altKey || isEditableShortcutTarget(event.target)) return
      const key = event.key.toLowerCase()

      if (key === "z") {
        event.preventDefault()
        undo()
        return
      }

      if (key === "c") {
        event.preventDefault()
        copySelection()
        return
      }

      if (key === "v") {
        event.preventDefault()
        pasteSelection()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [models, selectedModelId, selectedModelIds, history, busy, plan])

  useEffect(() => {
    return () => {
      if (editorNoticeTimer.current) clearTimeout(editorNoticeTimer.current)
    }
  }, [])

  const canUseColor = (material: string, groupName: string, colorName: string) => {
    if (material === "仿木PLA") return false
    if (material === "半透明树脂") return false
    if (material === "PA12尼龙") return groupName === "深灰系" || colorName === "磨砂黑"
    return true
  }

  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <header inert={busy} className="fixed left-0 right-0 top-0 z-50 border-b border-border/70 bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1680px] items-center gap-3 px-4 md:gap-4 md:px-8">
          <a href={template ? `/gallery/${templateId}` : "/"} className="inline-flex items-center gap-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            {template ? t("返回案例") : t("返回首页")}
          </a>
          <div className="hidden h-5 w-px bg-border sm:block" />
          <div className="hidden sm:block">
            <p className="text-sm font-semibold tracking-widest text-brand">FINSCAPE EDITOR</p>
            {template && <p className="text-xs text-muted-foreground">{t(template.title)}</p>}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <DraftSave initial={initial} models={models} raw={raw} />
            <LanguageSwitcher />
            <div className="hidden items-center gap-2 md:flex">
              <Button variant="outline" size="sm" disabled={history.length === 0} onClick={undo}><Undo2 className="h-4 w-4" />{t("撤销")}</Button>
              <Button variant="outline" size="sm" disabled><RotateCcw className="h-4 w-4" />{t("重做")}</Button>
              <Button size="sm" onClick={exportImage} disabled={loadingModels}><Download className="h-4 w-4" />{t("导出")}</Button>
            </div>
          </div>
        </div>
      </header>

      <div className="grid min-h-screen grid-cols-1 pt-16 lg:grid-cols-[320px_minmax(0,1fr)_300px]">
        <aside inert={busy} className="border-r border-border/70 bg-background p-4 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto">
          <ModelCatalog plan={plan} models={models} activeStyle={activeStyle} onStyleChange={setActiveStyle} onSelect={addModel} />
        </aside>

        <section className={`relative ${chatDock ? "order-first grid grid-cols-1 grid-rows-[minmax(360px,1fr)_auto] overflow-y-auto lg:order-none" : "order-first h-[clamp(480px,70svh,720px)] overflow-hidden lg:order-none"} bg-[#c4d7d4] ${isEditorExpanded ? "fixed inset-0 z-[90] h-screen" : "lg:h-[calc(100vh-4rem)]"}`}>
          <div className={chatDock ? "relative min-w-0 h-[clamp(360px,50svh,530px)] lg:h-full" : "h-full"} inert={busy}>
          <div className="pointer-events-none absolute left-3 top-4 z-10 sm:left-6 sm:top-6">
            <h2 className="text-lg font-semibold text-neutral-950 sm:text-2xl">{template ? t(template.title) : t("3D 鱼缸编辑器")}</h2>
            {template && <p className="text-xs font-medium text-neutral-700">{tankSize.length} × {tankSize.width} × {tankSize.height} cm</p>}
          </div>
          <div className="absolute left-3 sm:left-6 top-20 z-10 flex rounded-lg border border-white/70 bg-white/85 p-1 shadow-lg backdrop-blur-sm">
            {transformModes.map((mode) => {
              const Icon = mode.icon
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-label={t(mode.label)}
                  onClick={() => setTransformMode(mode.id)}
                  className={`flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${transformMode === mode.id ? "bg-neutral-950 text-white" : "text-neutral-700 hover:bg-white"}`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline lg:hidden xl:inline">{t(mode.label)}</span>
                </button>
              )
            })}
          </div>
          <div className="absolute right-3 top-4 z-10 flex gap-1 sm:right-6 sm:top-6 sm:gap-2">
<ViewCube value={viewPreset} rotation={viewCubeRotation} onChange={setViewPreset} />
            <Button variant="outline" size="icon" aria-label={isEditorExpanded ? t("退出全屏预览") : t("全屏预览")} onClick={() => setIsEditorExpanded((value) => !value)}>
              {isEditorExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("删除当前模型")}
              disabled={!selectedModel}
              onClick={() => {
                if (!selectedModel) return
                commitModels((current) => current.filter((model) => model.id !== selectedModel.id))
                setSelectedModelId(null)
                setSelectedModelIds([])
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          {editorNotice && (
            <div
              className="pointer-events-none fixed top-20 left-1/2 z-[100] w-max max-w-[90vw] -translate-x-1/2 rounded-lg border border-white/70 bg-neutral-950/88 px-4 py-2 text-sm font-medium text-white shadow-xl backdrop-blur-sm"
              aria-live="polite"
            >
              {t(editorNotice)}
            </div>
          )}
          <ThreeCanvas
            tankSize={tankSize}
            materials={displayedModels}
            capture={capture ?? undefined}
            selectedMaterialId={busy ? null : selectedModel?.id ?? null}
            selectedMaterialIds={busy ? [] : selectedModelIds}
            onMaterialSelect={(id) => {
              setSelectedModelId(id)
              setSelectedModelIds(id ? [id] : [])
            }}
            onMaterialSelectionChange={(ids) => {
              setSelectedModelIds(ids)
              setSelectedModelId(ids.at(-1) ?? null)
            }}
            onMaterialUpdate={(id, patch) => {
              setModels((current) => {
                recordTransformHistory(current)
                return current.map((model) => model.id === id ? { ...model, ...patch } : model)
              })
            }}
            onMaterialsUpdate={(updates) => {
              setModels((current) => {
                recordTransformHistory(current)
                return current.map((model) => updates[model.id] ? { ...model, ...updates[model.id] } : model)
              })
            }}
            onMaterialBounds={(id, bounds) => {
              setModels((current) => {
                const target = current.find(model => model.id === id)
                if (!target) return current
                const previous = target.bounds
                if (previous && Math.abs(previous.halfX - bounds.halfX) < 0.01
                  && Math.abs(previous.halfZ - bounds.halfZ) < 0.01
                  && Math.abs(previous.height - bounds.height) < 0.01) return current
                return current.map(model => model.id === id ? { ...model, bounds } : model)
              })
            }}
            transformMode={transformMode}
            viewPreset={viewPreset}
            onCameraRotationChange={setViewCubeRotation}
          />
          </div>
          {!preview && !pending && (
            <div className="absolute left-3 top-32 z-20 flex gap-1 md:hidden">
              <Button variant="outline" size="sm" disabled={!!capture || !history.length} onClick={undo}><Undo2 />{t("撤销")}</Button>
              <Button size="sm" onClick={exportImage} disabled={!!capture || loadingModels}><Download />{t("导出")}</Button>
            </div>
          )}
          <div inert={!!capture || pending} className={`${chatDock ? "px-2 pb-3" : "absolute bottom-3 inset-x-2"} z-30 flex flex-col items-center gap-2 text-sm`}>
            {preview ? (
              <LayoutPreview
                preview={preview}
                models={models}
                tank={tankSize}
                onCompare={() => setPreview({ ...preview, original: !preview.original })}
                onCancel={() => setPreview(null)}
                onFollowUp={() => {
                  setPreview(null)
                  requestAnimationFrame(() => inputRef.current?.select())
                }}
                onApply={() => {
                  pushHistory()
                  setModels(preview.items)
                  setIntent("")
                  setSelectedModelId(null)
                  setSelectedModelIds([])
                  setPreview(null)
                  setOpen(false)
                }}
              />
            ) : open ? (
              <div className={`${styles.panel} w-full max-w-[460px] rounded-2xl border border-white/80 bg-background/95 p-4 shadow-lg backdrop-blur-md`}>
                <SuggestionOptions
                  empty={!models.length}
                  loading={loadingModels}
                  onSelect={previewSuggestion}
                  onClose={() => setOpen(false)}
                />
                <form className="mt-3" onSubmit={event => { event.preventDefault(); void askLayout() }}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label className={live ? "font-medium text-brand" : "sr-only"} htmlFor="layout-intent">
                      {live ? t("AI 布局建议") : t("站内建议")}
                    </label>
                    {live && !cooldown && access.reason === "ready" && access.remaining !== undefined && <span className="ml-auto text-muted-foreground">{t("今日剩余 {n} 次", { n: access.remaining ?? 0 })}</span>}
                    {turns.length > 0 && (
                      <button type="button" className="text-muted-foreground underline-offset-2 hover:underline" onClick={() => {
                        setTurns([])
                        setPrevious(null)
                        setIntent("")
                        setLayoutError("")
                      }}>{t("清空对话")}</button>
                    )}
                  </div>
                  {live && <ChatLog turns={turns} pending={pending} question={intent} />}
                  <div className="mt-2 flex gap-2">
                    <input ref={inputRef} className="min-w-0 flex-1 rounded-lg border bg-white px-3 text-sm focus-visible:outline-brand" id="layout-intent"
                      value={intent} autoComplete="off" placeholder={t(!models.length ? "想要自然风格，有点层次" : turns.length ? "继续问我怎么调整布局" : "感觉不够丰富")}
                      onChange={e => { setLayoutError(""); setIntent([...e.target.value].slice(0, 300).join("")) }} />
                    <Button variant="brand" disabled={blocked || loadingModels || pending || !intent.trim()}>
                      {t(pending ? "分析中…" : live ? "AI 预览" : "预览布局")}
                    </Button>
                  </div>
                  <div className="flow-root text-xs leading-5 text-muted-foreground [&:not(:empty)]:mt-2">
                    {intent.length >= 240 && <span className="float-right">{[...intent].length}/300</span>}
                    {live && !cooldown && !layoutError && !blocked && <p>{t("每条消息消耗 1 次额度。")}</p>}
                    {!local && cooldown > 0 && <p>{t("请在 {n} 秒后重试。", { n: cooldown })}</p>}
                    {!local && layoutMessage(access.reason) && <p role="status">{t(layoutMessage(access.reason))}</p>}
                    {layoutError && <p role="alert">{t(layoutError)}</p>}
                  </div>
                </form>
              </div>
            ) : (
              <Button variant="brand" size="sm" onClick={() => setOpen(true)}>
                <Sparkles />{t("设计助手")}
              </Button>
            )}
          </div>
        </section>

        <aside ref={propertiesPanel} inert={busy} className="[overflow-anchor:none] border-l border-border/70 bg-background p-4 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto">
          {selectedModel && (
            <section id="model-properties" key={selectedModel.id} className={styles.panel}>
              <h2 className="mb-4 heading-2">{t("属性编辑")}</h2>
              <div className="flex items-center gap-3">
                <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand/[.045]">
                  <ModelThumbnail model={selectedModel} small />
                </div>
                <div className="min-w-0">
                  <h3 className="font-medium">{t(selectedModel.name)}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{t(selectedModel.material)} · {t(selectedModel.color)}</p>
                </div>
              </div>
              <MaterialPicker value={selectedModel.material} onChange={material => {
                const color = material === "仿木PLA" ? "木纹色" : material === "半透明树脂" ? "半透明白" : selectedModel.color
                updateSelected({ material, color })
              }} />

              <section className="mt-5 border-t border-brand/10 py-5">
                <h3 className="mb-3 text-sm font-semibold">{t("颜色选择")}</h3>
                <div className="space-y-3">
                  {colorGroups.map((group) => (
                    <div key={group.name}>
                      <p className="mb-2 text-xs text-muted-foreground">{t(group.name)}</p>
                      <div className="flex flex-wrap gap-2">
                        {group.colors.map((color, index) => {
                          const enabled = canUseColor(selectedModel.material, group.name, color)
                          return (
                            <button
                              key={color}
                              disabled={!enabled}
                              title={enabled ? t(color) : t("{material} 不支持该颜色", { material: t(selectedModel.material) })}
                              onClick={() => {
                                updateSelected({ color })
                              }}
                              className={`h-8 w-8 rounded-full border transition-all ${selectedModel.color === color ? "ring-2 ring-brand ring-offset-2" : "border-border"} ${enabled ? "" : "cursor-not-allowed opacity-25"}`}
                              style={{ backgroundColor: group.swatches[index] }}
                            />
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      updateSelected({ material: "丝光PLA", color: "暖泥灰", x: 0, y: 3, z: 0, scale: 1, scaleX: 1, scaleY: 1, scaleZ: 1 })
                    }}
                  >
                    {t("重置")}
                  </Button>
                  <Button className="flex-1">{t("完成")}</Button>
                </div>
              </section>
            </section>
          )}

          <section className="mt-4 rounded-lg border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShoppingCart className="h-4 w-4 text-brand" />
                {t("购物清单")}
              </div>
              <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{displayedModels.length}</span>
            </div>
            <div className="space-y-2">
              {displayedModels.map((model) => (
                <button key={model.id} onClick={() => { setSelectedModelId(model.id); setSelectedModelIds([model.id]) }} className="flex w-full items-center justify-between rounded-md bg-muted/60 px-3 py-2 text-left text-sm">
                  <span className="truncate">{t(model.name)}</span>
                  <span className="font-medium">¥{model.price}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><CircleDollarSign className="h-4 w-4" />{t("合计")}</div>
              <p className="text-xl font-semibold">¥{total}</p>
            </div>
            {previewOnly && (
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                {t("需解锁 {plan} 才能下单。", { plan: requiredPlan.name })}
                <Link href="/membership" className="ml-1 text-brand underline">{t("查看会员方案")}</Link>
              </p>
            )}
            <Button disabled={previewOnly} className="mt-3 w-full" onClick={startCheckout}>{t("一键下单")}</Button>
          </section>

        </aside>
      </div>

    </main>
  )
}
