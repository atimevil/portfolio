import Link from 'next/link'
import type { PortfolioItem } from '@/types'
import { projectSlug } from '@/lib/items'
import { readFigure } from '@/lib/figure'
import { splitTitle, outcome } from '@/lib/projectCard'
import { localized, type Locale } from '@/lib/i18n'

/**
 * 프로젝트 카드: 위에 커버(그림), 아래에 이름·한 줄 설명·결과·기술 스택.
 * 커버가 없는 작업은 지어낸 이미지 대신 기술 스택을 모노 글씨로 적은 빈 칸을 둔다.
 */
export default function ProjectCard({ project, locale }: { project: PortfolioItem; locale: Locale }) {
  const workBase = locale === 'en' ? '/en/work' : '/work'
  const { name, line } = splitTitle(project, locale)
  const { highlight, role } = outcome(project, locale)
  const skills = project.skills ?? []
  const figure = readFigure(project.thumbnail, locale)
  const rawCover = !figure && project.thumbnail?.startsWith('/') ? project.thumbnail : null

  return (
    <Link
      href={`${workBase}/${projectSlug(project)}`}
      className="group flex h-full flex-col tile overflow-hidden transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <div className="aspect-[16/9] w-full border-b border-border bg-surface" aria-hidden="true">
        {figure ? (
          <div className="fig fig-fill h-full w-full p-3" dangerouslySetInnerHTML={{ __html: figure }} />
        ) : rawCover ? (
          <img src={rawCover} alt="" className="h-full w-full object-cover" />
        ) : (
          <p className="flex h-full flex-col justify-end gap-0.5 p-4 font-mono text-xs leading-relaxed text-text-muted">
            {skills.slice(0, 4).map((s) => (
              <span key={s}>{s}</span>
            ))}
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-semibold leading-snug tracking-tight text-text-primary transition-colors group-hover:text-accent-hover">
            {name}
          </h3>
          {project.year && <span className="shrink-0 font-mono text-xs text-text-muted">{project.year}</span>}
        </div>
        {line && <p className="mt-1 text-sm text-text-secondary">{line}</p>}
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-text-muted">
          {localized(project, 'result', locale).trim() || localized(project, 'description', locale)}
        </p>
        {(highlight || role) && (
          <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3">
            {highlight && <span className="text-sm font-semibold text-text-primary">{highlight}</span>}
            {role && <span className="text-xs text-text-secondary">{role}</span>}
          </p>
        )}
        {skills.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
            {skills.slice(0, 5).map((s) => (
              <li key={s} className="rounded-full bg-text-soft px-2.5 py-0.5 text-xs text-text-secondary">
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  )
}
