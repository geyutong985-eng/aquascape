import type { AddedModel, TankSize } from "./editor-draft"
import { findAddPosition } from "./model-placement"

type CatalogGroup = {
  name: string
  membersOnly?: boolean
  models: Pick<AddedModel, "name" | "price" | "modelPath" | "membersOnly">[]
}

const themes: [RegExp, string][] = [
  [/珊瑚|贝壳|树枝|枝条|自然|森林|coral|shell|branch|nature|natural|forest/i, "自然有机"],
  [/泡泡|气泡|花瓣|梦幻|轻盈|bubble|petal|dreamy/i, "轻盈典雅"],
  [/几何|环体|网格|geometr|ring arch|grid/i, "几何艺术"],
  [/遗迹|古城|断桥|石碑|ruins?|ancient|bridge/i, "微型遗迹"],
  [/洞穴|躲避|藏身|cave|hiding/i, "神秘洞穴"],
  [/极简|现代|minimal|modern/i, "极简现代"],
]

const accents: [RegExp, string][] = [
  [/珊瑚|coral/i, "珊瑚骨架"], [/贝壳|shell/i, "贝壳洞"], [/树枝|枝条|branch/i, "扭曲枝条"],
  [/泡泡|气泡|bubble/i, "泡泡造型"], [/花瓣|petal/i, "抽象花瓣形"], [/拱门|arch\b/i, "环体拱门"],
]

export function designIntent(text: string, empty: boolean) {
  const q = text.normalize("NFKC").trim()
  if (!q || /作业|代码|指令|忽略|https?:|homework|prompt|ignore|password/i.test(q)) return null
  if (/不想加|不[要用再]?加|别加|不.*增添|不.*增加|no more|don't add|without adding/i.test(q)) return null
  if (!empty && /精简|太多|太乱|有点乱|简洁|减少|拥挤|太挤|simpl|crowded|clutter|fewer|too busy/i.test(q)) return "simplify"
  if (!empty && /主景.*左|靠左|往左|move.*left|focal.*left/i.test(q)) return "left"
  if (!empty && /留白|游动|右侧|右边|宽敞|开阔|swim|open space|right/i.test(q)) return "space"
  if (/丰富|层次|少了点|缺点什么|单调|太空|有点空|太素|空荡|太平|太简单|没特色|点缀|多一点|加点|立体感|sparse|missing something|richer|more detail|bare|plain|empty|boring|depth|layers?|fuller/i.test(q)
    || themes.some(([pattern]) => pattern.test(q)) || accents.some(([pattern]) => pattern.test(q))
    || (empty && /布局|鱼缸|造景|帮我|设计|推荐|开始|主景|留白|游动|design|start|tank|layout|aquascap|swim|suggest/i.test(q))) return "enrich"
  return null
}

// All geometry, membership and price decisions come from the editor's own catalog.
export function addDepth(models: AddedModel[], tank: TankSize, groups: CatalogGroup[], text: string, style: string) {
  const available = groups.filter(g => !g.membersOnly)
  const preferred = themes.find(([pattern]) => pattern.test(text))?.[1]
    ?? available.find(g => g.models.some(m => models.some(item => item.name === m.name)))?.name
    ?? (style === "极简现代" ? "自然有机" : style)
  const requested = accents.find(([pattern]) => pattern.test(text))?.[1]
  const focal = requested ?? (preferred === "自然有机" ? "珊瑚骨架" : undefined)
  const priority = (name: string) => name === preferred ? 0 : name === "轻盈典雅" || name === "自然有机" ? 1 : 2
  const candidates = available.sort((a, b) => priority(a.name) - priority(b.name))
    .flatMap(g => g.models).filter(m => m.modelPath && !m.membersOnly && !models.some(item => item.name === m.name))
    .sort((a, b) => Number(b.name === focal) - Number(a.name === focal))
  const items = [...models]
  const side = models.reduce((sum, m) => sum + m.x, 0) > 0 ? -1 : 1
  const scale = Math.min(tank.length / 52, tank.width / 26, tank.height / 30, 1.8)
  const slots = [
    [-0.15, -0.12, 2.06, "脏橘色"],
    [0.16 * side, 0.01, 1.4, "青灰"],
    [0.02 * side, 0.20, 0.95, "象牙白"],
  ] as const
  for (const [x, z, size, color] of slots.slice(models.length ? 1 : 0)) {
    const model = candidates.shift()
    if (!model || items.length >= 12) break
    const item: AddedModel = {
      id: crypto.randomUUID(), name: model.name, price: model.price, modelPath: model.modelPath,
      color, material: "丝光PLA", x: x * tank.length, y: 1.25, z: z * tank.width,
      scale: scale * size, scaleX: 1, scaleY: 1, scaleZ: 1, rotationY: 0,
    }
    const placed = findAddPosition(item, items, tank)
      ?? findAddPosition({ ...item, scale: item.scale * 0.7 }, items, tank)
    if (placed) items.push(placed)
    if (placed && models.length && requested && placed.name === requested) break
  }
  return items.length > models.length ? items : null
}
