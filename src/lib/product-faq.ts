// Public copy only. These are also the complete set of answers the API can return.
export const productFacts = [
  { id: "intro", zh: ["Finscape 是什么？", "Finscape 是一个 3D 鱼缸造景工具。你可以用自己的缸体尺寸搭建场景，也可以从「气泡游乐园」开始，试摆模型、调整颜色，再导出作品图。"],
    en: ["What is Finscape?", "Finscape is a 3D aquascaping tool. Start with your tank dimensions or try Bubble Wonderland, arrange decorations, change colors and export a picture."] },
  { id: "purpose", zh: ["新手怎么开始造景？", "点「开始设计」选择缸体尺寸，再打开「设计助手」选一种风格，或描述想要的效果。"],
    en: ["How do I start aquascaping?", "Choose Start designing, set your tank size, then open Design assistant to pick a style or describe the look you want."] },
  { id: "design", zh: ["为什么要给鱼留白？", "试试把主景移到一侧，比较另一侧还剩多少连续的游动空间。预览帮助判断比例，不能验证鱼类适养性。"],
    en: ["Why leave open space?", "Move the focal point to one side and compare the uninterrupted swimming space on the other. The preview shows proportions, not animal suitability."] },
  { id: "models", zh: ["新手怎么选模型？", "先按缸体尺寸选一件主景，再加一件小装饰。切到顶视图检查空隙，再从正面看有没有遮挡。"],
    en: ["How do I choose models?", "Start with one focal piece sized for the tank and one smaller accent. Check gaps from above and overlap from the front."] },
  { id: "preview", zh: ["如何预览和撤销？", "在编辑器打开「设计助手」，选择一种布局预览。点「取消」保留原样，点「确认应用」才会修改作品。想回到上一步，在当前编辑会话点「撤销」。"],
    en: ["How do I preview and undo?", "Open Design assistant in the editor and choose a layout to preview. Cancel keeps your design intact. Apply changes it. Use Undo in the same editing session to step back."] },
  { id: "membership", zh: ["游客要开会员吗？", "基础模型无需会员。添加或复制会员专属模型需要会员权益。"],
    en: ["Do I need a membership?", "You can use basic models, edit templates and export pictures as a guest. Adding or copying members-only models requires membership."] },
  { id: "export", zh: ["怎样导出作品？", "先确认要保留的改动，调好视角，再点编辑器的「导出」。下载的是当前视角的 PNG 图片，不含编辑工具。暂不提供可打印的 3D 文件。"],
    en: ["What can I export?", "Apply your changes, adjust the camera and click Export. You get a PNG of the current view without editing controls. Printable 3D files are not available."] },
  { id: "draft", zh: ["草稿存在哪里？", "编辑器会尝试把一份草稿保存在当前浏览器。看到「已保存到本机」后再离开。换设备或清除浏览器数据可能找不到它，重要效果请另存图片。"],
    en: ["Where is my draft?", "The editor keeps one draft in this browser when storage is available. Wait for Saved locally. Switching devices or clearing browser data can make it unavailable. Export a picture of important work."] },
  { id: "orders", zh: ["可以下单打印吗？", "打印和配送暂未开放。页面金额仅供参考，不会扣款。"],
    en: ["Can I order a print?", "Printing and shipping aren't available. Prices are for reference only and you won't be charged."] },
  { id: "assistant", zh: ["AI 能帮我怎么摆放装饰？", "在编辑器里试试「丰富层次」「主景靠左」「右侧留白」或「精简模型」。先预览效果，满意后再点「确认应用」。"],
    en: ["How can AI help with my layout?", "In the editor, try adding depth, moving the focal point left, opening up the right or simplifying the layout. Preview the result and choose Apply if you like it."] },
] as const

export const unknownAnswer = {
  zh: "这个问题我还答不上来。",
  en: "I'm not sure about that.",
}

const faqTopics: [string, RegExp][] = [
  ["membership", /会员|收费|游客|付费|价格|member|guest|pay|cost|price/i],
  ["orders", /下单|打印|发货|配送|order|print|deliver/i],
  ["export", /导出|下载|图片|export|png|download/i],
  ["draft", /草稿|保存|恢复|draft|save|resume/i],
  ["preview", /预览|取消|撤销|preview|undo|cancel/i],
  ["design", /留白|游动|open space|swim/i],
  ["models", /模型|装饰|model|decor/i],
  ["assistant", /助手|布局|摆放|assistant|layout|ai/i],
  ["purpose", /新手|开始|入门|造景|start|begin|aquascap/i],
  ["intro", /finscape|介绍|什么功能/i],
]

export function lookupFaq(text: string, lang: "zh" | "en") {
  const id = faqTopics.find(([, pattern]) => pattern.test(text))?.[0]
  return productFacts.find(f => f.id === id)?.[lang][1] ?? unknownAnswer[lang]
}
