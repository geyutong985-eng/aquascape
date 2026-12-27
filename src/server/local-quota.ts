// The app targets Node 24 but still uses Node 20 type definitions.
type DatabaseSync = {
  exec(sql: string): void
  prepare(sql: string): {
    get(...args: (string | number | null)[]): Record<string, unknown> | undefined
    run(...args: (string | number | null)[]): { changes: number }
  }
  isTransaction: boolean
  close(): void
}
import { homedir } from "node:os"
import { join } from "node:path"
import { lstatSync } from "node:fs"
import type { Region } from "./minimax"
import type { Reservation } from "./layout-ai"

// One durable ledger for all local workers. Never create or reset it during a request.
export const ledgerPath = join(homedir(), ".config", "finscape", "layout.sqlite")
export function openLedger() {
  for (const dir of [join(homedir(), ".config"), join(homedir(), ".config", "finscape")]) {
    const info = lstatSync(dir)
    if (!info.isDirectory() || info.uid !== process.getuid?.() || (info.mode & 0o022)) throw Error()
  }
  const stat = lstatSync(ledgerPath)
  if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== process.getuid?.() || (stat.mode & 0o077)) throw Error()
  const sqlite = process.getBuiltinModule("node:sqlite") as { DatabaseSync: new (file: string, opts: { allowExtension: boolean }) => DatabaseSync }
  return new sqlite.DatabaseSync(ledgerPath, { allowExtension: false })
}

// Read-only view of the same rules used inside BEGIN IMMEDIATE. With no
// visitor supplied, report the device-wide ceiling shared by local browsers.
export function quotaStatus(db: DatabaseSync, region: Region, network: string, r?: Reservation) {
  const config = db.prepare("SELECT region, budget, enabled FROM control WHERE id=1").get()
  if (!config || config.region !== region || config.enabled !== 1 ||
    typeof config.budget !== "number" || !Number.isInteger(config.budget) ||
    config.budget < 1 || config.budget > 10) return { reason: "off", remaining: 0, total: 0, retry: 0 }
  const row = db.prepare(`
    SELECT count(*) AS used, count(*) FILTER(WHERE ticket=?) AS duplicate,
      count(*) FILTER(WHERE today) AS daily,
      count(*) FILTER(WHERE today AND visitor=?) AS visits,
      count(*) FILTER(WHERE today AND network=?) AS devices,
      count(*) FILTER(WHERE today AND account=?) AS accounts,
      max(0,coalesce(max(ts)+30-unixepoch(),0),
        coalesce(max(ts) FILTER(WHERE visitor=? OR network=? OR account=?)+60-unixepoch(),0)) AS retry
    FROM (SELECT *, ts >= unixepoch('now','start of day') AS today FROM calls)
  `).get(r?.p_ticket ?? null, r?.p_visitor ?? null, network, r?.p_account ?? null,
    r?.p_visitor ?? null, network, r?.p_account ?? null)
  if (!row || !Object.values(row).every(Number.isSafeInteger)) throw Error()
  const total = Math.max(0, config.budget - Number(row.used))
  const daily = 10 - Number(row.daily)
  const personal = 5 - Math.max(Number(row.visits), Number(row.accounts))
  const device = 5 - Number(row.devices)
  const remaining = Math.max(0, Math.min(total, daily, personal, device))
  const reason = !total ? "budget" : daily <= 0 ? "site" : personal <= 0 ? "personal"
    : device <= 0 ? "device" : row.duplicate ? "duplicate" : row.retry ? "cooldown" : "ready"
  return { reason, remaining, total, retry: reason === "cooldown" ? Number(row.retry) : 0 }
}

export function reserve(db: DatabaseSync, region: Region, r: Reservation) {
  db.exec("BEGIN IMMEDIATE")
  try {
    if (quotaStatus(db, region, r.p_network, r).reason !== "ready") return false
    const result = db.prepare("INSERT INTO calls (ticket,ts,visitor,network,account) VALUES (?,unixepoch(),?,?,?)")
      .run(r.p_ticket, r.p_visitor, r.p_network, r.p_account)
    if (result.changes !== 1) return false
    db.exec("COMMIT")
    return true
  } finally {
    if (db.isTransaction) db.exec("ROLLBACK")
  }
}
