import type { AddedModel, TankSize } from "./editor-draft"

export function proceduralBounds(name: string) {
  if (name.includes("洞") || name.includes("拱门") || name.includes("环体")) {
    return { halfX: 5.4, halfZ: 5.4, height: 5.2 }
  }
  if (name.includes("墙") || name.includes("桥")) {
    return { halfX: 5.8, halfZ: 2.4, height: 4.5 }
  }
  if (name.includes("塔") || name.includes("柱")) {
    return { halfX: 3.1, halfZ: 3.1, height: 7 }
  }
  if (name.includes("枝条") || name.includes("珊瑚")) {
    return { halfX: 2.8, halfZ: 2.8, height: 7.5 }
  }
  return { halfX: 4.2, halfZ: 4.2, height: 5.2 }
}

// ImportedModel normalizes the longest dimension to 7. Reserve that envelope
// during loading, including rapid consecutive additions before onBounds fires.
export function envelope(item: AddedModel) {
  const bounds = item.bounds ?? (item.modelPath
    ? { halfX: 3.5, halfZ: 3.5, height: 7 }
    : proceduralBounds(item.name))
  const x = bounds.halfX * item.scale * item.scaleX
  const z = bounds.halfZ * item.scale * item.scaleZ
  const c = Math.abs(Math.cos(item.rotationY))
  const s = Math.abs(Math.sin(item.rotationY))
  return {
    x: c * x + s * z,
    z: s * x + c * z,
    height: bounds.height * item.scale * item.scaleY,
  }
}

export function findAddPosition(item: AddedModel, models: AddedModel[], tank: TankSize) {
  const measured = item.modelPath && models.find(m => m.modelPath === item.modelPath && m.bounds)
  const size = envelope(measured ? { ...item, bounds: measured.bounds } : item)
  const limitX = tank.length * 0.4 - 0.4 - size.x
  const limitZ = tank.width * 0.4 - 0.4 - size.z
  if (limitX < 0 || limitZ < 0 || item.y + size.height > tank.height * 0.8 - 0.4) return null

  const x0 = Math.max(-limitX, Math.min(item.x, limitX))
  const z0 = Math.max(-limitZ, Math.min(item.z, limitZ))
  const gap = 0.1
  const obstacles = models.flatMap(other => {
    const box = envelope(other)
    if (other.y >= item.y + size.height + gap || item.y >= other.y + box.height + gap) return []
    const dx = box.x + size.x + gap
    const dz = box.z + size.z + gap
    return [{ left: other.x - dx, right: other.x + dx, near: other.z - dz, far: other.z + dz }]
  })

  // The closest free center lies at the target or on a forbidden rectangle edge.
  // At each candidate x, merge blocked z intervals around the preferred depth.
  let best: AddedModel | null = null
  let distance = Infinity
  const xs = new Set([x0, ...obstacles.flatMap(o => [o.left, o.right])])
  obstacles.sort((a, b) => a.near - b.near)
  for (const x of xs) {
    if (Math.abs(x) > limitX || Math.abs(x - item.x) >= distance) continue
    let front = z0
    let back = z0
    for (const o of obstacles) {
      if (x > o.left && x < o.right && front > o.near && front < o.far) front = o.far
    }
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i]
      if (x > o.left && x < o.right && back > o.near && back < o.far) back = o.near
    }
    for (const z of [front, back]) {
      const d = Math.hypot(x - item.x, z - item.z)
      if (Math.abs(z) > limitZ || d >= distance) continue
      best = { ...item, x, z }
      distance = d
    }
  }
  return best
}
