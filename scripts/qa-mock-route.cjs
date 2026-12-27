// Node 24. Exercise the real Next handler in the QA process, with no live server calls.
/* eslint-disable @typescript-eslint/no-require-imports */
const { registerHooks } = require("node:module")
const { Readable } = require("node:stream")
const { existsSync } = require("node:fs")
const { fileURLToPath } = require("node:url")

let handler
async function mockRoute(route) {
  const request = route.request()
  const consent = request.headers()["x-layout-consent"]
  if (request.method() !== "POST" || !["status","mock"].includes(consent)) return route.abort()
  process.env.NODE_ENV = "development"
  process.env.FINSCAPE_AI_MODE = "mock"
  if (!handler) {
    const hooks = registerHooks({
      resolve(specifier, context, next) {
        if (specifier.startsWith("../") && context.parentURL?.endsWith("/pages/api/layout.ts")) {
          const target = new URL(specifier+".ts",context.parentURL)
          if (existsSync(fileURLToPath(target))) return next(target.href,context)
        }
        return next(specifier,context)
      },
    })
    try { handler = (await import("../src/pages/api/layout.ts")).default }
    finally { hooks.deregister() }
  }
  const raw = request.postDataBuffer()
  const req = Object.assign(Readable.from([raw]), {
    method:"POST", query:{}, cookies:{}, socket:{remoteAddress:"127.0.0.1"},
    headers: { ...request.headers(), host:"127.0.0.1:3124", origin:"http://127.0.0.1:3124",
      "sec-fetch-site":"same-origin", "content-length":String(raw.length) },
  })
  let status = 200
  const res = {
    status(code){status=code;return this},
    setHeader(){},
    json(json){return route.fulfill({status,json})},
    end(){return route.fulfill({status})},
  }
  return handler(req,res)
}
module.exports=mockRoute
