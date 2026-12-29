import { useEffect, useId, useRef, useState } from "react"
import type { TankSize } from "@/lib/editor-draft"

function project({ length, width, height }: TankSize) {
  // Parallel projection. Reserve a margin for dimension lines even at extreme ratios.
  const scale = Math.min(5.45, 477 / (length + width * .64), 344 / (height + length * .18 + width * .36))
  return { l: length * scale, w: width * scale, h: height * scale }
}

function useProjection(size: TankSize) {
  const [box, setBox] = useState(() => project(size))
  const current = useRef(box)
  const { length, width, height } = size
  useEffect(() => {
    const from = current.current
    const to = project({ length, width, height })
    if (to.l === from.l && to.h === from.h && to.w === from.w) return
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
    const start = performance.now()
    let frame: number
    const tick = (now: number) => {
      const progress = reduce ? 1 : Math.min(1, Math.max(0, now - start) / 440)
      const mix = (a: number, b: number) => b + (a - b) * (1 - progress) ** 3
      current.current = { l: mix(from.l, to.l), w: mix(from.w, to.w), h: mix(from.h, to.h) }
      setBox(current.current)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [length, width, height])
  return box
}

function Measure({ x, y, dx, dy, value }: { x: number; y: number; dx: number; dy: number; value: number }) {
  const distance = Math.hypot(dx, dy)
  const angle = Math.atan2(dy, dx) * 180 / Math.PI
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} fill="currentColor">
      <path d={`M0 -4v8 M0 0H${distance} M${distance} -4v8`} stroke="currentColor" strokeWidth=".8" opacity=".55" />
      <text textAnchor="middle" x={distance / 2} y={-9} fontSize="16" fontWeight="500">{value} cm</text>
    </g>
  )
}

export function TankPreview({ size }: { size: TankSize }) {
  const id = useId()
  const { l, w, h } = useProjection(size)
  const dx = w * .64, dy = w * .36, slope = l * .18
  const fill = (name: string) => `url(#${id}-${name})`
  const plane = `M0 0l${l} ${slope} ${dx} ${-dy} ${-l} ${-slope}Z`
  const edge = Math.min(14, h * .09)
  const front = `M0 ${edge}l${l} ${slope}V${h+slope}L0 ${h}Z`
  return (
    <svg aria-hidden="true" viewBox="0 0 660 500" className="w-full max-h-[52vh] text-brand tabular-nums">
      <defs>
        <linearGradient id={id+"-water"} x2="0" y2="1">
          <stop stopColor="#c2eeea" stopOpacity=".52" />
          <stop offset=".68" stopColor="#85c9c3" stopOpacity=".38" />
          <stop offset="1" stopColor="#3b9996" stopOpacity=".58" />
        </linearGradient>
        <linearGradient id={id+"-surface"} x2="1" y2=".25">
          <stop stopColor="#9fded6" /><stop offset=".45" stopColor="#e7fcf6" /><stop offset="1" stopColor="#9bdad4" />
        </linearGradient>
        <linearGradient id={id+"-side"} x2=".55" y2="1">
          <stop stopColor="#98d8d4" stopOpacity=".7" /><stop offset="1" stopColor="#177577" stopOpacity=".68" />
        </linearGradient>
        <linearGradient id={id+"-light"} x1="0" y1=".3" x2="1" y2=".75">
          <stop stopColor="white" stopOpacity="0" /><stop offset=".15" stopColor="white" stopOpacity=".4" />
          <stop offset=".16" stopColor="white" stopOpacity=".12" /><stop offset=".36" stopColor="white" stopOpacity=".36" />
          <stop offset=".365" stopColor="white" stopOpacity=".03" /><stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <filter id={id+"-blur"} x="-60%" y="-100%" width="230%" height="300%"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      <g transform={`translate(${(660-l-dx)/2+8} ${(500-h-slope+dy)/2-12})`} strokeLinejoin="round">
        <path d={plane} transform={`translate(8 ${h+12})`} fill="#266763" opacity=".21" filter={fill("blur")} />
        <path d={plane} transform={`translate(0 ${h})`} fill="#c7e1d9" stroke="#518b86" strokeWidth="4" />
        <path d={`M0 0L${dx} ${-dy}l${l} ${slope}v${h}l${-l} ${-slope}L0 ${h}Z`} fill="white" fillOpacity=".28" stroke="#82bdb3" />
        <path d={`M${dx} ${-dy}v${h}`} stroke="#8cbdb4" />
        <path d={plane} transform={`translate(0 ${edge})`} fill={fill("surface")} stroke="#6db9b1" />
        <path d={front} fill={fill("water")} />
        <path d={front} fill={fill("light")} />
        <path d={`M${l} ${slope+edge}l${dx} ${-dy}v${h-edge}l${-dx} ${dy}Z`} fill={fill("side")} />
        <path d={`M0 ${edge}l${l} ${slope} ${dx} ${-dy}`} fill="none" stroke="white" strokeWidth="2" />
        <path d={`M0 0v${h}l${l} ${slope} ${dx} ${-dy}v${-h} M${l} ${slope}v${h}`} fill="none" stroke="#397974" strokeWidth="2" />
        <path d={`M2 0v${h-2}l${l-2} ${slope} ${dx-2} ${-dy}v${2-h} M${l-2} ${slope}v${h-2}`} fill="none" stroke="white" strokeWidth="2" opacity=".88" />
        <path d={plane} fill="none" stroke="#5e928c" strokeWidth="3" />
        <path d={plane} fill="none" stroke="white" strokeWidth="1.4" />
        <Measure x={-23} y={h} dx={0} dy={-h} value={size.height} />
        <Measure x={0} y={h+47} dx={l} dy={slope} value={size.length} />
        <Measure x={l+13} y={h+slope+46} dx={dx} dy={-dy} value={size.width} />
      </g>
    </svg>
  )
}
