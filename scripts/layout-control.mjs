// Node 24. This tool never sends requests, receives a key or resets counters.
import { closeSync, lstatSync, openSync, readFileSync } from "node:fs"
import { dirname } from "node:path"
import { ledgerPath, openLedger } from "../src/server/local-quota.ts"

const command = process.argv[2]
if (!["init-cn","enable-cn","disable","status"].includes(command)) throw Error("Invalid command")
if (command === "init-cn") {
  const dir = dirname(ledgerPath)
  for (const path of [dirname(dir),dir]) {
    const info = lstatSync(path)
    if (!info.isDirectory() || info.uid !== process.getuid() || (info.mode & 0o022)) throw Error("Unsafe directory")
  }
  if ((lstatSync(dir).mode & 0o777) !== 0o700) throw Error("Need private directory")
  // Exclusive creation protects prior usage, including disabled ledgers.
  closeSync(openSync(ledgerPath, "wx", 0o600))
}
const db = openLedger()
try {
  if (command === "init-cn") {
    db.exec(readFileSync(new URL("./layout-ledger.sql", import.meta.url),"utf8"))
    db.exec("UPDATE control SET region='cn', budget=10 WHERE id=1")
  }
  if (command === "enable-cn") {
    const key = lstatSync(dirname(ledgerPath) + "/minimax.key")
    if (!key.isFile() || key.nlink !== 1 || key.uid !== process.getuid() ||
      (key.mode & 0o777) !== 0o600 || key.size < 16 || key.size > 2049) throw Error("Check key file permissions")
    db.exec("UPDATE control SET enabled=1 WHERE id=1 AND region='cn' AND budget BETWEEN 1 AND 10")
  }
  if (command === "disable") db.exec("UPDATE control SET enabled=0 WHERE id=1")
  console.log(db.prepare("SELECT region,enabled,budget AS daily_limit,(SELECT count(*) FROM calls WHERE ts>=unixepoch('now','start of day')) AS attempts_today FROM control WHERE id=1").get())
} finally { db.close() }
