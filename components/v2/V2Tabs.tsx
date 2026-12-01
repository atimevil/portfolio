'use client'

import { useEffect, useState } from 'react'

export type V2Tab = { id: string; label: string }

/** 화면 위에 떠 있는 알약 탭. 지금 보는 구역을 표시하고, 누르면 그 구역으로 부드럽게 이동한다. */
export default function V2Tabs({ tabs }: { tabs: V2Tab[] }) {
  const [active, setActive] = useState(tabs[0]?.id)

  useEffect(() => {
    const els = tabs.map((t) => document.getElementById(t.id)).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (vis) setActive(vis.target.id)
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.01, 0.5] },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [tabs])

  return (
    <nav
      aria-label="구역 이동"
      className="fixed left-1/2 top-4 z-40 flex -translate-x-1/2 gap-1 rounded-full border border-[rgba(75,85,99,0.5)] bg-[rgba(31,31,35,0.78)] p-1.5 backdrop-blur-md"
    >
      {tabs.map((t) => (
        <a
          key={t.id}
          href={`#${t.id}`}
          aria-current={active === t.id ? 'true' : undefined}
          className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors md:px-4 md:text-base ${
            active === t.id ? 'bg-[#1e2a44] text-white' : 'text-[#d1d5db] hover:text-white'
          }`}
        >
          {t.label}
        </a>
      ))}
    </nav>
  )
}
