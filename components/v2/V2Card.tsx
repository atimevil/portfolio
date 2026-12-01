import fs from 'fs'
import path from 'path'
import Link from 'next/link'
import type { PortfolioItem } from '@/types'
import { projectSlug } from '@/lib/items'
import { readFigure } from '@/lib/figure'
import { splitTitle } from '@/lib/projectCard'

/** 레퍼런스식 프로젝트 카드: 위가 커버, 아래에 이름·한 줄·기술 칩, 맨 아래 "자세히 보기". */
export default function V2Card({ project }: { project: PortfolioItem }) {
  const { name, line } = splitTitle(project, 'ko')
  const figure = readFigure(project.thumbnail, 'ko')
  const skills = project.skills ?? []
  // 실제 서비스를 띄워 찍은 화면: public/projects/<slug>.jpg 가 있으면 커버로 쓴다
  const shot = `/projects/${projectSlug(project)}.jpg`
  const hasShot = fs.existsSync(path.join(process.cwd(), 'public', shot))
  return (
    <Link
      href={`/work/${projectSlug(project)}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[rgba(55,65,81,0.25)] bg-[rgba(107,114,128,0.15)] transition-colors hover:border-[rgba(156,163,175,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-[rgba(17,17,20,0.6)]" aria-hidden="true">
        {hasShot ? (
          <img src={shot} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
        ) : figure ? (
          <div className="fig fig-fill h-full w-full p-3 [--color-bg-secondary:transparent]" dangerouslySetInnerHTML={{ __html: figure }} />
        ) : (
          <div className="flex h-full flex-col justify-end gap-0.5 p-4 font-mono text-xs leading-relaxed text-[#6b7280]">
            {skills.slice(0, 4).map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="font-semibold leading-snug text-[#f8fafc]">{name}</h3>
        {line && <p className="text-xs leading-relaxed text-[#9ca3af]">{line}</p>}
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-3">
          {skills.slice(0, 4).map((s) => (
            <li key={s} className="rounded-md bg-[rgba(55,65,81,0.5)] px-2 py-0.5 text-[11px] text-[#d1d5db]">
              {s}
            </li>
          ))}
        </ul>
        <span className="pt-2 text-[11px] text-[#6b7280] transition-colors group-hover:text-[#d1d5db]">클릭하여 자세히 보기</span>
      </div>
    </Link>
  )
}
