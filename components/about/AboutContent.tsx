import { getSettings } from '@/lib/settings'
import { getTimeline } from '@/lib/items'
import ProfileHeader from '@/components/layout/ProfileHeader'
import RecordList from '@/components/about/RecordList'
import OpenTargetDetails from '@/components/about/OpenTargetDetails'
import type { Locale } from '@/lib/i18n'

/** 연구와 교육에 따로 모으는 활동(items.json의 id), 보여 줄 순서대로. 나머지 활동은 참가 기록으로 간다. */
export const STUDY = ['a3', 'a4', 'a5', 'a11']

const UI = {
  ko: { study: '학력, 연구, 교육', awards: '수상', records: '그 밖의 대회', open: '대회 참가 기록 보기', count: '건' },
  en: { study: 'Education and research', awards: 'Awards', records: 'Other competitions', open: 'Show all', count: '' },
}

/** 이력서도 같은 줄을 쓴다 */
export const DEGREE = {
  ko: { when: '2027.02', title: '조선대학교 컴퓨터공학 학사 졸업 예정' },
  en: { when: '2027.02', title: 'BSc in Computer Engineering, Chosun University (expected)' },
}

const H2 = 'mb-2 text-xl font-bold tracking-tight text-text-primary'

/**
 * 소개(/about · /en/about). 만든 것은 홈이 보여 주고, 여기는 사람(학력·연구·교육·수상)을 보여 준다.
 * 이력서에 적힌 주소라 URL은 바꾸지 않는다.
 */
export default function AboutContent({ locale = 'ko' }: { locale?: Locale }) {
  const { profile } = getSettings()
  const ui = UI[locale]
  const events = getTimeline().filter((i) => i.type !== 'project')
  const study = STUDY.flatMap((id) => events.filter((i) => i.id === id))
  const awards = events.filter((i) => i.type === 'award')
  const records = events.filter((i) => i.type !== 'award' && !STUDY.includes(i.id))

  return (
    <main id="main" tabIndex={-1} className="flex-1 max-w-6xl mx-auto w-full px-4 md:px-8 py-8 outline-none">
      <ProfileHeader profile={profile} locale={locale} />

      <section>
        <h2 className={H2}>{ui.study}</h2>
        <RecordList items={study} first={DEGREE[locale]} locale={locale} />
      </section>

      {awards.length > 0 && (
        <section id="awards" className="mt-14 scroll-mt-24">
          <h2 className={H2}>{ui.awards}</h2>
          <RecordList items={awards} locale={locale} />
        </section>
      )}

      {records.length > 0 && (
        <section className="mt-14">
          <h2 className={H2}>{ui.records}</h2>
          <details className="group">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg border border-text-muted px-4 font-medium text-text-primary transition-colors hover:bg-surface [&::-webkit-details-marker]:hidden">
              {ui.open} {records.length}
              {ui.count}
              <svg className="transition-transform group-open:rotate-180" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M3 6l5 5 5-5" />
              </svg>
            </summary>
            <div className="mt-3">
              <RecordList items={records} locale={locale} />
            </div>
          </details>
        </section>
      )}
      <OpenTargetDetails />
    </main>
  )
}
