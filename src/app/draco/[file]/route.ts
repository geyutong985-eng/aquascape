import { readFile } from "node:fs/promises"
import { join } from "node:path"

// Serve the matching Three.js decoders at build time. The editor must work without a CDN.
const decoders = ["draco_wasm_wrapper.js", "draco_decoder.wasm", "draco_decoder.js"]
export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return decoders.map(file => ({ file }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  if (!decoders.includes(file)) return new Response(null, { status: 404 })
  const asset = await readFile(join(process.cwd(), "node_modules/three/examples/jsm/libs/draco/gltf", file))
  return new Response(new Uint8Array(asset), {
    headers: { "Content-Type": file.endsWith(".wasm") ? "application/wasm" : "text/javascript" },
  })
}
