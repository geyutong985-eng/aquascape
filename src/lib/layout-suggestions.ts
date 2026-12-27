import type { AddedModel, TankSize } from "./editor-draft"
import { envelope } from "./model-placement"

export const layoutChoices = { left: "主景靠左", space: "右侧留白", simplify: "精简模型", enrich: "丰富层次" } as const
export type Suggestion = typeof layoutChoices[keyof typeof layoutChoices]

function safeLayout(items: AddedModel[], tank: TankSize) {
  return items.length > 0 && items.every((item, i) => {
    const bounds = envelope(item)
    return item.y >= 0 && item.y + bounds.height <= tank.height * 0.8 - 0.4
      && Math.abs(item.x) + bounds.x <= tank.length * 0.4 - 0.4
      && Math.abs(item.z) + bounds.z <= tank.width * 0.4 - 0.4
      && items.slice(0, i).every(other => {
        const b = envelope(other)
        return Math.abs(item.x - other.x) >= bounds.x + b.x || Math.abs(item.z - other.z) >= bounds.z + b.z
          || item.y >= other.y + b.height || other.y >= item.y + bounds.height
      })
  })
}

export function rightClearance(models: AddedModel[], tank: TankSize) {
  const rightEdge = Math.max(...models.map(item => item.x + envelope(item).x))
  return (tank.length * 0.4 - rightEdge) / 0.8
}

// Use the depth of the tank to bring a small accent forward without shrinking either model.
function staggerPair(main: AddedModel, accent: AddedModel, tank: TankSize) {
  const a = envelope(main)
  const b = envelope(accent)
  const left = -tank.length * 0.4 + 0.6
  const depth = a.z + b.z + 0.25
  return [
    { ...main, x: Math.max(left + a.x, -tank.length * 0.16), z: a.z - depth },
    { ...accent, x: Math.max(left + b.x, -tank.length * 0.02), z: depth - b.z },
  ]
}

export function proposeLayout(models: AddedModel[], tank: TankSize, choice: Suggestion) {
  if (!models.length || choice === "丰富层次") return null
  const ranked = [...models].sort((a, b) => envelope(b).height - envelope(a).height)
  if (choice === "精简模型") {
    return models.length > 1 ? models.filter(item => item !== ranked.at(-1)) : null
  }

  // Only positions change. Keep the model IDs and the shopping list order stable.
  const candidates: AddedModel[][] = []
  if (choice === "右侧留白" && ranked.length === 2) {
    candidates.push(staggerPair(ranked[0], ranked[1], tank))
  }
  let cursor = -tank.length * 0.4 + 0.6
  candidates.push(ranked.map((item, index) => {
    const half = envelope(item).x
    let x = cursor + half
    if (choice === "主景靠左") {
      x = Math.max(x, tank.length * (index === 0 ? -0.14 : 0.18))
    }
    cursor = x + half + 0.5
    return { ...item, x }
  }))

  for (const candidate of candidates) {
    if (!safeLayout(candidate, tank)) continue
    if (choice === "右侧留白" && rightClearance(candidate, tank) <= rightClearance(models, tank) + 0.01) continue
    if (choice === "主景靠左" && candidate[0].x >= 0) continue
    const moved = candidate.some((item, i) => Math.hypot(item.x - ranked[i].x, item.z - ranked[i].z) > 0.01)
    if (!moved) continue
    const byId = new Map(candidate.map(item => [item.id, item]))
    return models.map(item => byId.get(item.id)!)
  }
  return null
}
