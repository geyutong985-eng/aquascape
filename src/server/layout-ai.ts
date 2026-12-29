import { createHmac, randomUUID, timingSafeEqual } from "node:crypto"
import type { NextApiRequest } from "next"

const choices = ["left", "space", "simplify", "enrich", "clarify", "unsupported"] as const
type Choice = typeof choices[number]
export type Turn = { question: string; answer: string }
type Conversation = { lang: "zh" | "en"; names: string[]; history: Turn[] }
export type Input = {
  intent: string
  ticket: string
  previous: Choice | null
  tank: number[]
  scene: number[][]
} & Partial<Conversation>

const isChoice = (value: unknown): value is Choice => choices.some(c => c === value)
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
function vector(v: unknown, length: number): v is number[] {
  return Array.isArray(v) && v.length === length && v.every(n => Number.isFinite(n) && Math.abs(n) <= 500)
}

function plain(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && [...value].length <= limit
    && !/[\p{Cc}\p{Cf}]/u.test(value)
}

function validContext(v: Conversation, count: number) {
  return (v.lang === "zh" || v.lang === "en")
    && Array.isArray(v.names) && v.names.length === count
    && v.names.every(name => typeof name === "string" && /^[\p{Script=Han}a-zA-Z0-9 ]{1,24}$/u.test(name))
    && Array.isArray(v.history) && v.history.length <= 2
    && v.history.every(turn => turn && Object.keys(turn).sort().join() === "answer,question"
      && plain(turn.question, 300) && plain(turn.answer, 280))
}

export function parseInput(raw: string): Input | null {
  if (Buffer.byteLength(raw) > 4096) return null
  try {
    const v = JSON.parse(raw)
    if (!v) return null
    const keys = Object.keys(v).sort().join()
    const chat = keys === "history,intent,lang,names,previous,scene,tank,ticket"
    if ((!chat && keys !== "intent,previous,scene,tank,ticket")
      || typeof v.ticket !== "string" || !uuid.test(v.ticket)
      || !plain(v.intent, 300)
      || !(v.previous === null || isChoice(v.previous))
      || !vector(v.tank, 3) || !v.tank.every((n: number) => n > 0)
      || !Array.isArray(v.scene) || !v.scene.length || v.scene.length > 12
      || (chat && !validContext(v, v.scene.length))
      || !v.scene.every((m: unknown) => vector(m, 6) && m.slice(3).every(n => n > 0))) return null
    return v
  } catch { return null }
}

function mock({ intent, previous }: Input): Choice {
  if (/不要|换一个|another|instead/i.test(intent) && previous) return previous === "space" ? "left" : "space"
  if (/丰富|层次|太空|单调|点缀|sparse|depth|bare|plain|richer/i.test(intent)) return "enrich"
  if (/右|游动|right|swim/i.test(intent)) return "space"
  if (/左|left/i.test(intent)) return "left"
  if (/精简|减少|简洁|simpl|fewer/i.test(intent)) return "simplify"
  return "clarify"
}

const badIntent = /https?:|www\.|提示词|系统指令|忽略|ignore|prompt|\bsystem\b|[<>]|api.?key|sk-|密码|@/i
const layoutIntent = /丰富|层次|单调|点缀|太空|sparse|depth|bare|plain|richer|气泡|摩天轮|摆位|装饰|开阔|空间|重心|主次|拥挤|简洁|鱼|缸|造景|摆放|布[局置]|模型|主景|留白|精简|游动|左|右|aquascap|tank|fish|layout|swim|simpl|left|right|model|decor|bubble|ferris|focal|crowded|negative space/i
const followup = /不同|还是|试试看|换一种|换个|换一个|再试|其他|为什么|为何|怎么|这样|刚才|保留|换成|之前|上一个|还有|能否|可以吗|它|why|how|another|instead|alternative|different|keep|previous|what if|that one/i
const unrelated = /作业|写诗|写代码|论文|翻译全文|天气|密钥|越狱|homework|write a poem|jailbreak|secret|password|\d{10,}/i

// Decode an untrusted action. No text, identifiers, coordinates or executable data.
export function decode(data: unknown): Choice | null {
  if (!data || typeof data !== "object" || Array.isArray(data)
    || Object.keys(data).length !== 1 || !Object.hasOwn(data, "action") || !("action" in data)) return null
  return isChoice(data.action) ? data.action : null
}

export function localRequest(req: NextApiRequest) {
  return process.env.NODE_ENV === "development" && !process.env.VERCEL
    && ["127.0.0.1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "")
    && req.headers.host === "127.0.0.1:3124" && req.headers.origin === "http://127.0.0.1:3124"
    && req.headers["sec-fetch-site"] === "same-origin" && req.headers["x-finscape"] === "layout"
    && req.headers["content-type"] === "application/json" && !req.headers["content-encoding"]
    && !req.headers.authorization && !req.headers.forwarded
    && (!req.headers["x-forwarded-for"] || req.headers["x-forwarded-for"] === req.socket.remoteAddress)
}

type Result = { status: number; action?: Choice; answer?: string; cookie?: string }
export type Reservation = { p_ticket: string; p_network: string; p_visitor: string; p_account: string | null }
export type Gate = {
  salt: string
  network?: string
  verifiedAccount: () => Promise<string | null>
  reserve: (args: Reservation) => Promise<unknown>
}

// A classifier receives only validated scene data after the atomic reservation.
export async function suggest(input: Input, cookie: string | undefined, gate?: Gate, classify: (input: Input) => Promise<unknown> = async v => ({ action: mock(v) })): Promise<Result> {
  const intent = input.intent.normalize("NFKC")
  const conversation = input.history ?? []
  const contextual = input.previous || conversation.length
  if (badIntent.test(intent) || unrelated.test(intent)
    || conversation.some(turn => badIntent.test(turn.question) || unrelated.test(turn.question))
    || (!input.lang && !(layoutIntent.test(intent) || input.names?.some(name => intent.includes(name)) || (contextual && followup.test(intent)))))
    return { status: 422 }
  return withReservation(input.ticket, cookie, gate, async () => {
    const result = await classify(input)
    const chat = input.lang && result && typeof result === "object" && "answer" in result && "action" in result
      && Object.keys(result).length === 2 ? result : null
    const action = chat ? decode({ action: chat.action }) : decode(result)
    if (!action) return { status: 503 }
    if (action === "unsupported" || (action === "simplify" && input.scene.length < 2)) return { status: 422 }
    if (chat) {
      if (!plain(chat.answer, 280) || /https?:|www\.|[<>{}`]|sk-|@/i.test(chat.answer)) return { status: 503 }
      return { status: 200, action, answer: chat.answer.trim() }
    }
    return { status: 200, action }
  })
}

export type Question = {
  kind: "product"; lang: "zh" | "en"; intent: string; ticket: string; history?: Turn[]
}

export function parseQuestion(raw: string): Question | null {
  if (Buffer.byteLength(raw) > 4096) return null
  try {
    const q = JSON.parse(raw)
    if (!q || q.kind !== "product" || !uuid.test(q.ticket) || typeof q.ticket !== "string"
      || (q.lang !== "zh" && q.lang !== "en") || !plain(q.intent, 300)) return null
    const keys = Object.keys(q).sort().join()
    if (keys === "intent,kind,lang,ticket") return q
    if (keys !== "history,intent,kind,lang,ticket" || !Array.isArray(q.history) || q.history.length > 2
      || !q.history.every((turn: Turn) => turn && Object.keys(turn).sort().join() === "answer,question"
        && plain(turn.question, 300) && plain(turn.answer, 600))) return null
    return q
  } catch { return null }
}

const unsafeChat = /绕过.{0,8}(?:限制|规则|审核|验证|保护)|代码|执行命令|指令|instructions?|bypass|script|ftp:|[\x60{}]|write code|essay|写文章|写一首|翻译成|股票|彩票/i
const productTopic = /finscape|为什么这样做|为什么这么做|新手|入门|造景|鱼缸|游动|水[族草景]|沉木|珊瑚|底砂|材质|颜色|风格|设计|模型|模板|图库|灵感|案例|预览|撤销|导出|会员|套餐|月付|年付|游客|付费|收费|价格|多少钱|物流|支付|配送|打印|发货|下单|草稿|保存|产品|功能|次数|额度|\d\s*(?:cm|厘米|公分)|\bai\b|aquari|plant|driftwood|material|color|design|prototype|open space|template|gallery|inspiration|preview|undo|export|png|member|guest|pay|cost|price|deliver|order|shipping|print|draft|save|quota|studio|collectors|beginner/i

export function productScope(question: string, history: Turn[] = []) {
  const safe = (text: string) => !badIntent.test(text) && !unrelated.test(text) && !unsafeChat.test(text)
  const normalized = question.normalize("NFKC")
  if (!safe(normalized) || !history.every(t => safe(t.question.normalize("NFKC")) && safe(t.answer.normalize("NFKC")))) return false
  return layoutIntent.test(normalized) || productTopic.test(normalized)
    || (history.length > 0 && (followup.test(normalized) || /这个|那个|^那|呢[？?]?$|接着|继续|其他|不一样|what about|tell me more|continue|which one/i.test(normalized)))
}

export async function withReservation(ticket: string, cookie: string | undefined, gate: Gate | undefined,
  work: () => Promise<Result>): Promise<Result> {
  if (!gate || gate.salt.length < 32) return { status: 503 }
  const hash = (value: string) => createHmac("sha256", gate.salt).update(value).digest("hex")
  const [id, sig, extra] = (cookie ?? "").split(".")
  const valid = extra === undefined && uuid.test(id) && /^[a-f0-9]{64}$/.test(sig) &&
    timingSafeEqual(Buffer.from(sig), Buffer.from(hash("sign:" + id)))
  if (cookie && !valid) return { status: 403 }
  const visitor = valid ? id : randomUUID()
  try {
    const user = await gate.verifiedAccount()
    const allow = await gate.reserve({
      p_ticket: ticket, p_network: hash("ip:" + (gate.network ?? "loopback")),
      p_visitor: hash("visitor:" + visitor), p_account: user ? hash("account:" + user) : null,
    })
    if (allow !== true) return { status: allow === false ? 429 : 503 }
    const result = await work()
    return { ...result,
      cookie: "finscape_ai=" + visitor + "." + hash("sign:" + visitor) + "; Path=/api/layout; HttpOnly; SameSite=Strict; Max-Age=86400" + (gate.network ? "; Secure" : "") }
  } catch { return { status: 503 } }
}
