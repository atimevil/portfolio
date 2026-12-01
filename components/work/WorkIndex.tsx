import { getOrderedProjects } from '@/lib/items'
import ProjectCard from '@/components/work/ProjectCard'
import { t, type Locale } from '@/lib/i18n'

/** 프로젝트 전체 목록(/work · /en/work). 카드 격자 한 장. */
export default function WorkIndex({ locale = 'ko' }: { locale?: Locale }) {
  const projects = getOrderedProjects()
  return (
    <main id="main" tabIndex={-1} className="flex-1 max-w-6xl mx-auto w-full px-4 md:px-8 py-8 outline-none">
      <header className="mb-6">
        <h1 className="page-title">{t(locale, 'projects')}</h1>
        <p className="mt-2 font-mono text-xs text-text-muted">{projects.length}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <li key={p.id}>
            <ProjectCard project={p} locale={locale} />
          </li>
        ))}
      </ul>
    </main>
  )
}
