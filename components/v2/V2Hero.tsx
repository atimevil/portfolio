'use client'

import { useEffect, useRef } from 'react'

const FONT = "Pretendard, 'Pretendard Variable', 'Apple SD Gothic Neo', system-ui, sans-serif"

/**
 * 첫 화면: 기술 이름이 원을 따라 도는 가운데, 한 줄 소개를 캔버스 입자로 그린다.
 * 글자를 꾹 누르면 입자가 누른 지점으로 소용돌이치며 모이고, 떼면 제자리로 돌아온다.
 * 움직임 줄이기 설정이면 입자는 가만히 글자 모양만 만든다. 스크린리더는 숨은 h1을 읽는다.
 */
export default function V2Hero({ line, hint, skills }: { line: string; hint: [string, string]; skills: string[] }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: 0, y: 0, down: false }
    let hx: Float32Array, hy: Float32Array, px: Float32Array, py: Float32Array, vx: Float32Array, vy: Float32Array
    let n = 0
    let W = 0
    let H = 0
    let raf = 0
    let visible = true
    let radius = 320

    function wrapLines(measure: CanvasRenderingContext2D, text: string, maxW: number) {
      const words = text.split(/\s+/)
      const lines: string[] = []
      let cur = ''
      for (const w of words) {
        const next = cur ? `${cur} ${w}` : w
        if (cur && measure.measureText(next).width > maxW) {
          lines.push(cur)
          cur = w
        } else cur = next
      }
      if (cur) lines.push(cur)
      return lines
    }

    function build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = Math.floor(wrap!.clientWidth)
      const fs = Math.max(30, Math.min(68, W * 0.062))
      const off = document.createElement('canvas')
      const octx = off.getContext('2d')!
      octx.font = `700 ${fs}px ${FONT}`
      const lines = wrapLines(octx, line, W * 0.9)
      const lh = fs * 1.3
      H = Math.ceil(lines.length * lh + fs)
      off.width = Math.floor(W)
      off.height = H
      octx.font = `700 ${fs}px ${FONT}`
      octx.textAlign = 'center'
      octx.textBaseline = 'middle'
      octx.fillStyle = '#fff'
      lines.forEach((l, i) => octx.fillText(l, W / 2, fs / 2 + lh * i + lh / 2))

      canvas!.width = Math.floor(W * dpr)
      canvas!.height = Math.floor(H * dpr)
      canvas!.style.width = `${W}px`
      canvas!.style.height = `${H}px`
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)

      const data = octx.getImageData(0, 0, off.width, off.height).data
      const step = 2
      const xs: number[] = []
      const ys: number[] = []
      for (let y = 0; y < off.height; y += step)
        for (let x = 0; x < off.width; x += step) if (data[(y * off.width + x) * 4 + 3] > 140) { xs.push(x + (Math.random() - 0.5) * 1.4); ys.push(y + (Math.random() - 0.5) * 1.4) }
      n = xs.length
      hx = Float32Array.from(xs)
      hy = Float32Array.from(ys)
      px = Float32Array.from(xs)
      py = Float32Array.from(ys)
      vx = new Float32Array(n)
      vy = new Float32Array(n)
      radius = Math.min(460, Math.max(220, W * 0.45))
      draw()
    }

    function draw() {
      ctx!.clearRect(0, 0, W, H)
      ctx!.fillStyle = 'rgba(229,231,235,0.92)'
      ctx!.beginPath()
      for (let i = 0; i < n; i++) ctx!.rect(px[i], py[i], 2.3, 2.3)
      ctx!.fill()
    }

    function tick() {
      raf = 0
      if (!visible) return
      const down = pointer.down
      for (let i = 0; i < n; i++) {
        if (down) {
          const dx = pointer.x - px[i]
          const dy = pointer.y - py[i]
          const d = Math.hypot(dx, dy) || 1
          if (d < radius) {
            const f = 1 - d / radius
            vx[i] += (dx / d) * f * 1.5 - (dy / d) * f * 1.25
            vy[i] += (dy / d) * f * 1.5 + (dx / d) * f * 1.25
          }
          vx[i] += (hx[i] - px[i]) * 0.004
          vy[i] += (hy[i] - py[i]) * 0.004
          vx[i] *= 0.93
          vy[i] *= 0.93
        } else {
          vx[i] += (hx[i] - px[i]) * 0.05
          vy[i] += (hy[i] - py[i]) * 0.05
          vx[i] *= 0.84
          vy[i] *= 0.84
        }
        px[i] += vx[i]
        py[i] += vy[i]
      }
      draw()
      // 눌러 둔 동안이거나 아직 움직이는 입자가 있을 때만 다음 프레임을 건다. 다 가라앉으면 멈춘다.
      let moving = down
      if (!moving) {
        for (let i = 0; i < n; i++) {
          if (Math.abs(vx[i]) > 0.02 || Math.abs(vy[i]) > 0.02 || Math.abs(hx[i] - px[i]) > 0.05 || Math.abs(hy[i] - py[i]) > 0.05) {
            moving = true
            break
          }
        }
      }
      if (moving) raf = requestAnimationFrame(tick)
    }
    const kick = () => {
      if (!raf && !reduced) raf = requestAnimationFrame(tick)
    }

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
    }
    const onDown = (e: PointerEvent) => {
      local(e)
      pointer.down = true
      canvas.setPointerCapture?.(e.pointerId)
      kick()
    }
    const onMove = (e: PointerEvent) => {
      if (pointer.down) local(e)
    }
    const onUp = () => {
      pointer.down = false
      kick()
    }

    build()
    const ready = document.fonts?.ready
    ready?.then(build)
    const ro = new ResizeObserver(build)
    ro.observe(wrap)
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible) kick()
    })
    io.observe(wrap)
    if (!reduced) {
      canvas.addEventListener('pointerdown', onDown)
      canvas.addEventListener('pointermove', onMove)
      canvas.addEventListener('pointerup', onUp)
      canvas.addEventListener('pointercancel', onUp)
      canvas.addEventListener('lostpointercapture', onUp)
      return () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        io.disconnect()
        canvas.removeEventListener('pointerdown', onDown)
        canvas.removeEventListener('pointermove', onMove)
        canvas.removeEventListener('pointerup', onUp)
        canvas.removeEventListener('pointercancel', onUp)
        canvas.removeEventListener('lostpointercapture', onUp)
      }
    }
    return () => {
      ro.disconnect()
      io.disconnect()
    }
  }, [line])

  return (
    <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pb-24 pt-20" aria-label="소개">
      <div className="pointer-events-none absolute left-1/2 top-[38%] h-0 w-0" aria-hidden="true">
        {skills.slice(0, 14).map((sk, i, arr) => (
          <span key={sk} className="v2-arm" style={{ ['--i' as string]: i, ['--n' as string]: arr.length }}>
            <span className="v2-chip">
              <span className="v2-chip-in rounded-xl border border-[rgba(55,65,81,0.5)] bg-[rgba(107,114,128,0.15)] px-3 py-1.5 text-xs text-[#d1d5db] backdrop-blur">
                {sk}
              </span>
            </span>
          </span>
        ))}
      </div>

      <h1 className="sr-only">{line}</h1>
      <div ref={wrapRef} className="relative z-10 mt-[28vh] w-full max-w-4xl">
        <canvas ref={canvasRef} aria-hidden="true" className="mx-auto block cursor-pointer select-none [touch-action:pan-y]" />
      </div>

      <p className="relative z-10 mt-8 text-center text-sm font-semibold text-[#9ca3af]">{hint[0]}</p>
      <p className="relative z-10 mt-1 text-center text-xs text-[#6b7280]">{hint[1]}</p>
    </section>
  )
}
