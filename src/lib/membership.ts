import { useEffect, useState } from "react"
import { createOptionalSupabaseClient } from "@/lib/supabase/client"

export const plans = {
  basic: {
    name: "Basic", title: "基础定制", cta: "开始免费定制",
    monthly: 0, annual: 0,
    features: ["6 个主题，26 款基础模型", "图库模板与 3D 编辑器", "自选尺寸、材质和颜色", "保存本机草稿"],
  },
  studio: {
    name: "Studio", title: "高级个性化", cta: "选择 Studio",
    monthly: 9, annual: 69,
    features: ["包含 Basic 全部功能", "解锁 4 款互动模型", "摩天轮、气泡、海草、海盗船", "自由添加和复制互动模型"],
  },
  collectors: {
    name: "Collectors", title: "旗舰全能档", cta: "选择 Collectors",
    monthly: 15, annual: 99,
    features: ["包含 Studio 全部功能", "再解锁 4 款发光模型", "月球、洞壁、珊瑚、礁石", "自由组合全部 34 款模型"],
  },
} as const
export type MembershipPlan = keyof typeof plans
export type PaidPlan = Exclude<MembershipPlan, "basic">
export const planIds = Object.keys(plans) as MembershipPlan[]
export const billingLabels = { monthly: "月付", annual: "年付" } as const
export type Billing = keyof typeof billingLabels
export const billingCycles = Object.keys(billingLabels) as Billing[]

const studioModels = new Set([
  "/models/interactive-toys/rotating-ferris-wheel/model.glb",
  "/models/interactive-toys/floating-bubbles/model.glb",
  "/models/interactive-toys/swaying-seagrass/model.glb",
  "/models/interactive-toys/pirate-ship-wreck/model.glb",
])

export function includesPlan(active: MembershipPlan, requested: MembershipPlan) {
  return requested === "basic" || requested === active || active === "collectors"
}

export function canUseModel(plan: MembershipPlan, model: { membersOnly?: boolean; modelPath?: string }) {
  const path = model.modelPath ?? ""
  if (studioModels.has(path)) return includesPlan(plan, "studio")
  // Older member-only drafts can lack a model path. Only the four known assets above belong to Studio.
  if (model.membersOnly || /(^|\/)interactive-toys\//.test(path)) return plan === "collectors"
  return true
}

export const demoCheckout = process.env.NODE_ENV === "development"
const demoKey = "finscape:demo-membership-until"

export function simulateMembership(plan: PaidPlan, cycle: Billing) {
  if (!demoCheckout) return
  const key = `${demoKey}:${plan}`
  const end = new Date(Math.max(Date.now(), Number(sessionStorage.getItem(key)) || 0))
  const day = end.getUTCDate()
  end.setUTCMonth(end.getUTCMonth() + (cycle === "annual" ? 12 : 1), 1)
  const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate()
  end.setUTCDate(Math.min(day, lastDay))
  sessionStorage.setItem(key, String(end.getTime()))
  window.dispatchEvent(new Event("membership-change"))
}

export function useMembershipPlan(): MembershipPlan {
  const [active, setActive] = useState<MembershipPlan>("basic")
  useEffect(() => {
    let verifiedPlan: MembershipPlan = "basic"
    let verifiedUntil = 0
    let timer: ReturnType<typeof setTimeout>
    function refresh() {
      clearTimeout(timer)
      let studioUntil = verifiedPlan === "studio" ? verifiedUntil : 0
      let collectorsUntil = verifiedPlan === "collectors" ? verifiedUntil : 0
      if (demoCheckout) {
        try {
          const until = (key: string) => Number(sessionStorage.getItem(key)) || 0
          studioUntil = Math.max(studioUntil, until(`${demoKey}:studio`))
          collectorsUntil = Math.max(collectorsUntil, until(`${demoKey}:collectors`), until(demoKey))
        } catch {
          // The editor can still open in browsers with storage disabled.
        }
      }
      const now = Date.now()
      const remaining = (collectorsUntil > now ? collectorsUntil : studioUntil) - now
      setActive(collectorsUntil > now ? "collectors" : studioUntil > now ? "studio" : "basic")
      if (remaining > 0) timer = setTimeout(refresh, Math.min(remaining, 86400000))
    }
    const client = createOptionalSupabaseClient()
    const subscription = client?.auth.onAuthStateChange((_, session) => {
      const expiry = session?.user.app_metadata.membership_expires_at
      const plan = session?.user.app_metadata.membership_plan
      verifiedUntil = typeof expiry === "string" ? Date.parse(expiry) || 0 : 0
      // Accounts with a valid legacy membership already had access to all models.
      verifiedPlan = plan == null || plan === "member" || plan === "collectors" ? "collectors" : plan === "studio" ? "studio" : "basic"
      refresh()
    }).data.subscription
    refresh()
    window.addEventListener("membership-change", refresh)
    window.addEventListener("pageshow", refresh)
    return () => {
      clearTimeout(timer)
      subscription?.unsubscribe()
      window.removeEventListener("membership-change", refresh)
      window.removeEventListener("pageshow", refresh)
    }
  }, [])
  return active
}

export function useMembership() {
  return useMembershipPlan() !== "basic"
}
