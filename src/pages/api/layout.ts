import type { NextApiRequest, NextApiResponse } from "next"
import { createServerClient } from "@supabase/ssr"
import { createClient } from "@supabase/supabase-js"
import { isIP } from "node:net"
import { createHmac, randomBytes } from "node:crypto"
import { localRequest, parseInput, parseQuestion, productScope, withReservation, suggest, type Gate, type Question } from "../../server/layout-ai"
import { openLedger, reserve, quotaStatus } from "../../server/local-quota"
import { productFacts, unknownAnswer } from "../../lib/product-faq"
import { classify, matchQuestion } from "../../server/minimax"

export const config = { api: { bodyParser: false } }

const mockRequests = new Map<string, number>()
const mockGate: Gate = {
  salt: randomBytes(32).toString("hex"),
  verifiedAccount: async () => null,
  reserve: async ({ p_ticket }) => {
    const now = Date.now()
    for (const [id, time] of mockRequests) if (now - time > 60000) mockRequests.delete(id)
    if (mockRequests.size >= 30 || mockRequests.has(p_ticket)) return false
    mockRequests.set(p_ticket, now)
    return true
  },
}

const topics = productFacts.map(fact => fact.id + ": " + fact.en[0] + " / " + fact.zh[0])
function answerQuestion(question: Question, gate: Gate, cookie?: string, match?: () => Promise<string | null>) {
  return withReservation(question.ticket, cookie, gate, async () => {
    const topic = match ? await match() : productFacts.find(f => f[question.lang][0] === question.intent)?.id ?? "unknown"
    const fact = productFacts.find(f => f.id === topic)
    if (!fact && topic !== "unknown") return { status: 503 }
    // The model can select a reviewed paragraph, never supply text, URLs or editor actions.
    return { status: 200, answer: fact?.[question.lang][1] ?? unknownAnswer[question.lang] }
  })
}

async function verifiedAccount(req: NextApiRequest) {
  const cookies = Object.entries(req.cookies).filter(([name]) => /^sb-.*-auth-token(?:\.\d+)?$/.test(name))
  if (!cookies.length) return null
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key || !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)) throw Error()
  const client = createServerClient(url, key, {
    cookies: { getAll: () => cookies.map(([name, value]) => ({ name, value: value ?? "" })), setAll: () => {} },
    global: { fetch: (url, init) => fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(2000) }) },
  })
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) throw Error()
  return data.user.id
}

// A Vercel deployment must explicitly opt in with its own server secrets and
// shared Postgres quota. Never fall back to the developer's key or local ledger.
function deploymentGate(req: NextApiRequest): Gate | null {
  const salt = process.env.FINSCAPE_AI_SALT
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.FINSCAPE_QUOTA_SERVICE_KEY
  const ip = req.headers["x-vercel-forwarded-for"]
  if (!process.env.VERCEL || process.env.FINSCAPE_AI_MODE !== "minimax"
    || !process.env.FINSCAPE_MINIMAX_KEY || !salt || salt.length < 32 || !key
    || !url || !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)
    || typeof ip !== "string" || !isIP(ip)) return null
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (url, init) => fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(3000) }) },
  })
  return {
    salt, network: ip, verifiedAccount: () => verifiedAccount(req),
    reserve: async args => {
      const { data, error } = await db.rpc("reserve_finscape", args)
      if (error || typeof data !== "boolean") throw Error()
      return data
    },
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  res.setHeader("X-Content-Type-Options", "nosniff")
  if (req.method !== "POST") return res.status(405).end()
  const local = process.env.NODE_ENV === "development" && !process.env.VERCEL
  const headers = req.headers
  const sameSite = !!headers.host && headers.origin === "https://" + headers.host
    && headers["sec-fetch-site"] === "same-origin" && headers["x-finscape"] === "layout"
    && headers["content-type"] === "application/json" && !headers["content-encoding"]
  if (!(local ? localRequest(req) : sameSite) || Object.keys(req.query).length) {
    if (!local && !process.env.VERCEL && headers["x-layout-consent"] === "status") return res.json({ reason: "off" })
    return res.status(403).end()
  }
  const length = Number(req.headers["content-length"])
  if (!Number.isInteger(length) || length <= 0 || length > 4096 || req.headers["transfer-encoding"])
    return res.status(413).end()
  try {
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > length) return res.status(413).end()
      chunks.push(chunk)
    }
    if (size !== length) return res.status(400).end()
    const raw = new TextDecoder("utf8", { fatal: true }).decode(Buffer.concat(chunks))
    const consent = req.headers["x-layout-consent"]
    const statusOnly = consent === "status" && raw === "{}"
    const mode = process.env.FINSCAPE_AI_MODE ?? "mock"
    const deployed = local ? null : deploymentGate(req)
    if (!local && !deployed) return statusOnly ? res.json({ reason: "off" }) : res.status(503).json({ reason: "off" })
    const live = !!deployed || mode === "minimax-test"
    const unavailable = (reason: string) => res.status(503).json({ reason })
    if (!live && mode !== "mock") return unavailable("off")
    if (!live && statusOnly) return res.json({ source: "mock" })
    if (!statusOnly && consent !== (live ? "paid-test" : "mock"))
      return res.status(409).json({ reason: "changed" })
    const input = statusOnly ? null : parseInput(raw)
    const question = statusOnly || input ? null : parseQuestion(raw)
    if (!statusOnly && !input && !question) return res.status(400).end()
    if (question && !productScope(question.intent)) return res.status(422).json({ reason: "scope" })
    if (!live && question) {
      const mock = await answerQuestion(question, mockGate)
      return res.status(mock.status).json(mock.answer ? { answer: mock.answer, source: "mock" } : { reason: "mock_limit" })
    }
    if (!live && input) {
      const mock = await suggest(input, undefined, mockGate)
      return res.status(mock.status).json(mock.action ? { action: mock.action, source: "mock" }
        : { reason: mock.status === 429 ? "mock_limit" : "scope" })
    }
    const region = process.env.FINSCAPE_MINIMAX_REGION
    if (region !== "cn" && region !== "international") return unavailable("off")
    const db = deployed ? null : openLedger()
    try {
      const salt = deployed?.salt ?? db?.prepare("SELECT salt FROM control WHERE id=1 AND enabled=1").get()?.salt
      if (typeof salt !== "string") return unavailable("off")
      const network = createHmac("sha256", salt).update("ip:loopback").digest("hex")
      let reason = "ledger"
      let charged = false
      const status = () => db ? quotaStatus(db, region, network)
        : reason === "site" ? { reason: "site", retry: 0 }
        : charged ? { reason: "cooldown", retry: 60 } : { reason: "ready", retry: 0 }
      if (!input && !question) return res.json({ source: "minimax", ...status() })
      const gate: Gate = {
        salt, network: deployed?.network, verifiedAccount: () => verifiedAccount(req),
        reserve: async r => {
          if (db) {
            charged = reserve(db, region, r)
            if (!charged) reason = quotaStatus(db, region, network, r).reason
          } else if (deployed) {
            charged = await deployed.reserve(r) === true
            if (!charged) reason = "site"
          }
          return charged
        },
      }
      const readKey = deployed ? () => process.env.FINSCAPE_MINIMAX_KEY ?? "" : undefined
      const cookie = req.cookies.finscape_ai
      const report = (code: string) => { reason = code }
      const result = question
        ? await answerQuestion(question, gate, cookie, () => {
            reason = "provider"
            return matchQuestion(question.intent, topics, region, report, fetch, readKey)
          })
        : await suggest(input!, cookie, gate, v => {
            reason = "provider"
            return classify(v, region, fetch, readKey, report)
          })
      const quota = status()
      if (result.cookie) res.setHeader("Set-Cookie", result.cookie)
      if (question && result.answer) return res.json({ answer: result.answer, source: "minimax", quota })
      if (!result.action) {
        if (result.status === 422) reason = charged ? "unsupported" : "scope"
        if (result.status === 403) reason = "session"
        if (quota.retry > 0) res.setHeader("Retry-After", quota.retry)
        return res.status(result.status).json({ reason, quota, charged })
      }
      return res.json({ action: result.action, answer: result.answer, source: "minimax", quota })
    } finally { db?.close() }
  } catch { return res.status(503).json({ reason: "ledger" }) }
}
