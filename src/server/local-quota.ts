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

// The existing budget is now a daily call ceiling, shared by chat and layout.
// Never delete tickets at rollover. A replay must fail even across UTC days.
export function quotaStatus(db: DatabaseSync, region: Region, ticket?: string) {
  const config = db.prepare("SELECT region, budget, enabled FROM control WHERE id=1").get()
  if (!config || config.region !== region || config.enabled !== 1 ||
    typeof config.budget !== "number" || !Number.isInteger(config.budget) ||
    config.budget < 1 || config.budget > 10) return { reason: "off" }
  const row = db.prepare(`
    SELECT count(*) AS daily, EXISTS(SELECT 1 FROM calls WHERE ticket=?) AS duplicate
    FROM calls WHERE ts >= unixepoch('now','start of day')
  `).get(ticket ?? null)
  if (!row || !Number.isSafeInteger(row.daily) || !Number.isSafeInteger(row.duplicate)) throw Error()
  const reason = Number(row.daily) >= config.budget ? "site" : row.duplicate ? "duplicate" : "ready"
  return { reason }
}

export function reserve(db: DatabaseSync, region: Region, r: Reservation) {
  db.exec("BEGIN IMMEDIATE")
  try {
    if (quotaStatus(db, region, r.p_ticket).reason !== "ready") return false
    const result = db.prepare("INSERT INTO calls (ticket,ts,visitor,network,account) VALUES (?,unixepoch(),?,?,?)")
      .run(r.p_ticket, r.p_visitor, r.p_network, r.p_account)
    if (result.changes !== 1) return false
    db.exec("COMMIT")
    return true
  } finally {
    if (db.isTransaction) db.exec("ROLLBACK")
  }
}
