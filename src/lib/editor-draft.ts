export type TankSize = {
  length: number
  width: number
  height: number
}

const TANK_SIZE_STORAGE_KEY = "finscape:tank-size"

export type AddedModel = {
  membersOnly?: boolean
  id: string
  name: string
  material: string
  color: string
  price: number
  x: number
  y: number
  z: number
  scale: number
  scaleX: number
  scaleY: number
  scaleZ: number
  rotationY: number
  modelPath?: string
  bounds?: {
    halfX: number
    halfZ: number
    height: number
  }
}

export const draftKey = "finscape:editor-draft"

export type Scene = {
  templateId: string | null
  tankSize: TankSize
  models: AddedModel[]
}

function validSize(size: TankSize) {
  return [size?.length, size?.width, size?.height].every(value => Number.isFinite(value) && value > 0)
}

function validModel(model: AddedModel) {
  return typeof model?.id === "string" && model.id.length > 0
    && [model.name, model.material, model.color].every(value => typeof value === "string")
    && [model.price, model.x, model.y, model.z, model.rotationY].every(Number.isFinite)
    && [model.scale, model.scaleX, model.scaleY, model.scaleZ].every(value => Number.isFinite(value) && value > 0)
    && (model.modelPath === undefined || /^\/models\/[a-zA-Z0-9_/-]+\/model\.glb$/.test(model.modelPath))
}

export function readDraft() {
  try {
    const raw = localStorage.getItem(draftKey)
    if (raw === null) return { raw, scene: null }
    const draft = JSON.parse(raw)
    if (draft?.version === 1 && validSize(draft.tankSize)
      && (draft.templateId === null || typeof draft.templateId === "string")
      && Array.isArray(draft.models) && draft.models.every(validModel)
      && new Set(draft.models.map((model: AddedModel) => model.id)).size === draft.models.length) {
      return { raw, scene: draft as Scene }
    }
  } catch {
    // An unreadable draft must never be replaced by an empty scene.
  }
  return { raw: undefined, scene: null }
}

export function serializeScene({ templateId, tankSize, models }: Scene) {
  // Geometry bounds are computed by the renderer, even before the visitor makes an edit.
  return JSON.stringify({ version: 1, templateId, tankSize, models }, (key, value) =>
    key === "bounds" ? undefined : value)
}

export function customTank(params: URLSearchParams) {
  let stored: Partial<TankSize> = {}
  try {
    stored = JSON.parse(localStorage.getItem(TANK_SIZE_STORAGE_KEY) || "{}") ?? {}
  } catch {
    // Explicit URL dimensions still work when browser storage is blocked.
  }
  const size = {
    length: Number(params.get("length") ?? stored.length),
    width: Number(params.get("width") ?? stored.width),
    height: Number(params.get("height") ?? stored.height),
  }
  if (!validSize(size)) return null
  try {
    localStorage.setItem(TANK_SIZE_STORAGE_KEY, JSON.stringify(size))
  } catch {
    // Saving errors are reported by the editor.
  }
  return size
}
