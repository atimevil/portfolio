'use client'

import { useState } from 'react'

/**
 * 첫 화면: 기술 이름이 타원으로 천천히 도는 가운데에 분필 질감 한 줄.
 * 글자를 꾹 누르면 글자가 흩어졌다가 떼면 돌아온다(움직임 줄이기 설정이면 효과 없음).
 */
export default function V2Hero({ line, hint, skills }: { line: string; hint: [string, string]; skills: string[] }) {
  const [held, setHeld] = useState(false)
  const chars = Array.from(line)
  // 글자마다 고정된 흩어짐 방향(서버·브라우저 렌더가 같도록 난수 대신 사인 값)
  const seed = (i: number) => (Math.sin(i * 12.9898) * 43758.5453) % 1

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

      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <filter id="v2-chalk">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3" />
          <feComponentTransfer>
            <feFuncA type="discrete" tableValues="0 1 1 1 1" />
          </feComponentTransfer>
        </filter>
      </svg>

      <h1
        className="relative z-10 mt-[34vh] max-w-4xl cursor-pointer select-none text-center text-[clamp(2rem,6vw,4.25rem)] font-bold leading-[1.25] tracking-tight text-[#e5e7eb] [filter:url(#v2-chalk)]"
        onPointerDown={() => setHeld(true)}
        onPointerUp={() => setHeld(false)}
        onPointerLeave={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
      >
        {chars.map((c, i) => (
          <span
            key={i}
            className="v2-ch inline-block"
            style={held ? { transform: `translate(${seed(i) * 90}px, ${Math.abs(seed(i)) * -70 - 10}px) rotate(${seed(i) * 70}deg)`, opacity: 0.25 } : undefined}
          >
            {c === ' ' ? ' ' : c}
          </span>
        ))}
      </h1>

      <p className="relative z-10 mt-8 text-center text-sm font-semibold text-[#9ca3af]">{hint[0]}</p>
      <p className="relative z-10 mt-1 text-center text-xs text-[#6b7280]">{hint[1]}</p>
    </section>
  )
}
