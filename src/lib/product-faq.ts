// Bilingual guide when no model is connected. Never label these answers as AI.
const productFacts = [
  { id: "intro", zh: ["Finscape 是什么？", "Finscape 是一个 3D 鱼缸造景工具。你可以用自己的缸体尺寸搭建场景，也可以从「气泡游乐园」开始，试摆模型、调整颜色，再导出作品图。"],
    en: ["What is Finscape?", "Finscape is a 3D aquascaping tool. Start with your tank dimensions or try Bubble Wonderland, arrange decorations, change colors and export a picture."] },
  { id: "difference", zh: ["和普通鱼缸有什么不同？", "普通鱼缸是养鱼的容器，Finscape 帮你先在 3D 里试摆缸内的造景。你可以照着家里的鱼缸设置尺寸，看看洞石会不会挡住后景、鱼还有多少游动空间。\n\n比如把同一块主石从中间移到左边，就能比较两种布局，不用反复搬动实物。"],
    en: ["How is this different from a regular aquarium?", "A regular aquarium holds your fish. Finscape is a 3D workspace for planning what goes inside it. Match the dimensions of your own tank, then see how much swimming room a rock leaves.\n\nTry moving the rock from the center to one side. You can compare the views before moving anything in the real tank."] },
  { id: "color", zh: ["颜色怎么搭？", "先把主景和底砂控制在同一色系，靠明暗拉开层次。比如浅色底砂配暖灰洞石，再用少量深绿色点在石头背后，轮廓就更清楚。"],
    en: ["What colors work together?", "Try pale sand and a warm gray rock. A small amount of deep green behind the rock will define its silhouette without competing with it."] },
  { id: "gallery", zh: ["哪里可以看造景案例？", "在「灵感图库」里按风格挑一个喜欢的造景。想自己试摆，可以打开「气泡游乐园」，点「以此为基础」进入 3D 编辑器。"],
    en: ["Where can I find inspiration?", "Browse the Gallery by style. To try a layout in the 3D editor, open Bubble Wonderland and choose the option to start with that design."] },
  { id: "purpose", zh: ["新手怎么开始造景？", "先量好鱼缸的长、宽、高，在「开始设计」里选好尺寸。试着把一块洞石放在左后方，前面配一块小石，右侧留给鱼游动。\n\n从正面看主景是否突出，再切到顶视图，看看鱼能不能绕过它。"],
    en: ["How do I start aquascaping?", "Measure your tank and set its dimensions in Start designing. Try one large rock at the back left with a smaller one in front. Leave the right side open for swimming.\n\nCheck the focal point from the front, then look down from above to see whether there’s room around it."] },
  { id: "design", zh: ["为什么要给鱼留白？", "试试把主景移到一侧，比较另一侧还剩多少连续的游动空间。预览帮助判断比例，不能验证鱼类适养性。"],
    en: ["Why leave open space?", "Move the focal point to one side and compare the uninterrupted swimming space on the other. The preview shows proportions, not animal suitability."] },
  { id: "models", zh: ["新手怎么选模型？", "先按缸体尺寸选一件主景，再加一件小装饰。切到顶视图检查空隙，再从正面看有没有遮挡。"],
    en: ["How do I choose models?", "Start with one focal piece sized for the tank and one smaller accent. Check gaps from above and overlap from the front."] },
  { id: "preview", zh: ["如何预览和撤销？", "在编辑器打开「设计助手」，选择一种布局预览。点「取消」保留原样，点「确认应用」才会修改作品。想回到上一步，在当前编辑会话点「撤销」。"],
    en: ["How do I preview and undo?", "Open Design assistant in the editor and choose a layout to preview. Cancel keeps your design intact. Apply changes it. Use Undo in the same editing session to step back."] },
  { id: "membership", zh: ["游客要开会员吗？", "Basic 免费，能用 26 款基础模型。Studio 增加 4 款互动模型（月付 ¥9，年付 ¥69），Collectors 再增加 4 款发光模型（月付 ¥15，年付 ¥99）。目前不实际扣款。"],
    en: ["Do I need a membership?", "Basic includes 26 free models. Studio adds 4 interactive models (¥9 monthly or ¥69 yearly). Collectors adds 4 more glow models (¥15 monthly or ¥99 yearly). There are no real charges at present."] },
  { id: "export", zh: ["怎样导出作品？", "先确认要保留的改动，调好视角，再点编辑器的「导出」。下载的是当前视角的 PNG 图片，不含编辑工具。暂不提供可打印的 3D 文件。"],
    en: ["What can I export?", "Apply your changes, adjust the camera and click Export. You get a PNG of the current view without editing controls. Printable 3D files are not available."] },
  { id: "draft", zh: ["草稿存在哪里？", "编辑器会尝试把一份草稿保存在当前浏览器。看到「已保存到本机」后再离开。换设备或清除浏览器数据可能找不到它，重要效果请另存图片。"],
    en: ["Where is my draft?", "The editor keeps one draft in this browser when storage is available. Wait for Saved locally. Switching devices or clearing browser data can make it unavailable. Export a picture of important work."] },
  { id: "orders", zh: ["可以下单打印吗？", "打印和配送暂未开放。页面金额仅供参考，不会扣款。"],
    en: ["Can I order a print?", "Printing and shipping aren't available. Prices are for reference only and you won't be charged."] },
  { id: "assistant", zh: ["AI 能帮我怎么摆放装饰？", "在编辑器里试试「丰富层次」「主景靠左」「右侧留白」或「精简模型」。先预览效果，满意后再点「确认应用」。"],
    en: ["How can AI help with my layout?", "In the editor, try adding depth, moving the focal point left, opening up the right or simplifying the layout. Preview the result and choose Apply if you like it."] },
] as const

const faqTopics: [string, RegExp][] = [
  ["gallery", /图库|找灵感|看造景案例|看看案例|gallery|inspiration|browse templates/i],
  ["membership", /会员|套餐|月付|年付|收费|游客|付费|价格|多少钱|member|guest|pay|cost|price|studio|collectors/i],
  ["orders", /下单|打印|发货|配送|order|print|deliver/i],
  ["export", /导出|下载|图片|export|png|download/i],
  ["draft", /草稿|保存|恢复|draft|save|resume/i],
  ["preview", /预览|取消|撤销|preview|undo|cancel/i],
  ["design", /留白|游动|open space|swim/i],
  ["color", /颜色|配色|色彩|colou?r/i],
  ["models", /模型|装饰|model|decor/i],
  ["purpose", /新手|开始|入门|start|begin/i],
  ["assistant", /助手|布局|摆放|assistant|layout|\bai\b/i],
  ["intro", /finscape|介绍|什么功能|造景|鱼缸|aquascap|aquarium|fish tank/i],
]

export function lookupFaq(text: string, lang: "zh" | "en", history: { question: string }[] = []) {
  const last = history.at(-1)?.question ?? ""
  const comparison = /普通|一般|区别|差别|不同|不一样|different|difference|regular|ordinary/i.test(text)
    && /缸|水族|finscape|造景|aquarium|tank|aquascap/i.test(last + " " + text)
  const length = /(\d{2,3})\s*(?:cm|厘米|公分)/i.exec(text.normalize("NFKC"))?.[1]
  if (length && !comparison) {
    const offset = Math.round(Number(length) / 3)
    return lang === "zh"
      ? "如果缸长是 " + length + " cm，可以把主景放在离左侧约 " + offset + " cm 的位置，稍微靠后。前面放一两块矮石，向右逐渐降低，让前景和右侧连成一片开阔水域。"
      : "For a " + length + " cm tank, try placing the focal piece about " + offset + " cm from the left, slightly toward the back. Set a couple of lower stones in front, stepping down to the right. Leave the front and right side open."
  }
  const id = comparison ? "difference" : faqTopics.find(([, pattern]) => pattern.test(text))?.[0]
  return productFacts.find(f => f.id === id)?.[lang][1] ?? (lang === "zh"
    ? "站内指南可以帮你选模型、搭配颜色或规划布局。想先试试怎么摆放主景吗？告诉我缸长，比如 60 cm。"
    : "The built-in guide covers models, colors and layout. To try a layout, tell me the length of your tank, such as 60 cm.")
}
