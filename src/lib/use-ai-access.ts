"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export type Access = { source?: "minimax" | "mock"; reason?: string }

// Both chat surfaces use the same daily allowance. Ignore obsolete retry
// fields while older deployments are still returning them.
export function useAiAccess(enabled = true) {
  const [access, setAccess] = useState<Access | null>(null)
  const generation = useRef(0)
  const updateAccess = useCallback(({ source, reason }: Access) => {
    generation.current++
    setAccess({ source, reason: reason === "cooldown" ? "ready" : reason })
  }, [])

  const exhausted = access?.reason === "site"
  useEffect(() => {
    if (!enabled && !exhausted) return
    let active = true
    async function refresh() {
      const version = ++generation.current
      let result: Access
      try {
        const response = await fetch("/api/layout", {
          method: "POST", mode: "same-origin", redirect: "error", signal: AbortSignal.timeout(8000),
          headers: { "Content-Type": "application/json", "X-Finscape": "layout", "X-Layout-Consent": "status" },
          body: "{}",
        })
        result = await response.json()
      } catch {
        result = { reason: "off" }
      }
      if (active && version === generation.current) updateAccess(result)
    }
    // Refresh an open tab at the same UTC boundary used by the two ledgers.
    const nextDay = new Date()
    nextDay.setUTCHours(24, 0, 0, 0)
    const timer = exhausted ? window.setTimeout(refresh, nextDay.getTime() - Date.now() + 1000) : undefined
    if (!exhausted) {
      void refresh()
      window.addEventListener("focus", refresh)
    }
    return () => {
      active = false
      window.clearTimeout(timer)
      window.removeEventListener("focus", refresh)
    }
  }, [enabled, exhausted, updateAccess])

  return [access, updateAccess] as const
}
