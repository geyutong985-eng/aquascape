import { useEffect, useState } from "react"
import { createOptionalSupabaseClient } from "@/lib/supabase/client"

export const billingOptions = {
  monthly: { billing: "月付", price: 9 },
  annual: { billing: "年付", price: 69 },
} as const
export type Billing = keyof typeof billingOptions
export const billingCycles = Object.keys(billingOptions) as Billing[]
export const memberBenefit = "解锁全部会员模型，自由添加、复制和预览订单。"
export const demoCheckout = process.env.NODE_ENV === "development"
const demoKey = "finscape:demo-membership-until"

export function simulateMembership(cycle: Billing) {
  if (!demoCheckout) return
  const end = new Date(Math.max(Date.now(), Number(sessionStorage.getItem(demoKey)) || 0))
  const day = end.getUTCDate()
  end.setUTCMonth(end.getUTCMonth() + (cycle === "annual" ? 12 : 1), 1)
  const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate()
  end.setUTCDate(Math.min(day, lastDay))
  sessionStorage.setItem(demoKey, String(end.getTime()))
  window.dispatchEvent(new Event("membership-change"))
}

export function useMembership() {
  const [active, setActive] = useState(false)
  useEffect(() => {
    let verifiedUntil = 0
    let timer: ReturnType<typeof setTimeout>
    function refresh() {
      clearTimeout(timer)
      let demoUntil = 0
      try {
        if (demoCheckout) demoUntil = Number(sessionStorage.getItem(demoKey)) || 0
      } catch {
        // The editor can still open in browsers with storage disabled.
      }
      const remaining = Math.max(verifiedUntil, demoUntil) - Date.now()
      setActive(remaining > 0)
      if (remaining > 0) timer = setTimeout(refresh, Math.min(remaining, 86400000))
    }
    const client = createOptionalSupabaseClient()
    const subscription = client?.auth.onAuthStateChange((_, session) => {
      const expiry = session?.user.app_metadata.membership_expires_at
      verifiedUntil = typeof expiry === "string" ? Date.parse(expiry) || 0 : 0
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
