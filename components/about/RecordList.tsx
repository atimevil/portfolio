import type { ReactNode } from 'react'
import Link from 'next/link'
import type { PortfolioItem } from '@/types'
import { localized, type Locale } from '@/lib/i18n'

// 설명 안의 링크를 클릭 가능하게 렌더:
//  - [텍스트](URL 또는 /내부경로)  → 텍스트가 링크
//  - 맨 URL(http/https)             → URL 자체가 링크
// 내부 경로(/로 시작)는 같은 탭 Next Link, 외부는 새 탭. 나머지는 텍스트 그대로.
const LINK_CLASS = 'text-accent underline underline-offset-2 [overflow-wrap:anywhere] hover:opacity-80'
function renderWithLinks(text: string) {
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)|(https?:\/\/[^\s]+)/g
  const out: ReactNode[] = []
  let last = 0
  let key = 0
  let m: RegExpExecArray | null
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const href = m[2] ?? m[3]
    const label = m[1] ?? m[3] // [텍스트](URL)이면 텍스트, 맨 URL이면 URL 그대로
    out.push(
      href.startsWith('/') ? (
        <Link key={key++} href={href} className={LINK_CLASS}>
          {label}
        </Link>
      ) : (
        <a key={key++} href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          {label}
        </a>
      ),
    )
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** 제목 끝의 상 이름을 떼어 낸다. '○○ 해커톤 우수상' → ['○○ 해커톤', '우수상'], 영어는 '○○: Gold Award' */
export function splitPrize(title: string, locale: Locale): [string, string?] {
  const m = title.match(locale === 'en' ? /^(.+): ([^:]+)$/ : /^(.+?)\s+(\S*상(?:\s*\(.+\))?)$/)
  return m ? [m[1], m[2]] : [title]
}

interface Props {
  items: PortfolioItem[]
  /** 등록된 활동이 아닌 첫 줄(학력) */
  first?: { when: string; title: string }
  locale: Locale
}

/** 소개의 이력 목록. 날짜, 이름, 한두 문장 설명을 펼치지 않고 바로 보여 준다. */
export default function RecordList({ items, first, locale }: Props) {
  const row = 'target-flash -mx-2 grid scroll-mt-24 gap-x-6 gap-y-1 px-2 py-4 sm:grid-cols-[8.5rem_1fr]'
  const date = 'text-sm tabular-nums text-text-secondary sm:pt-0.5'
  return (
    <ul className="divide-y divide-border">
      {first && (
        <li className={row}>
          <span className={date}>{first.when}</span>
          <h3 className="font-semibold text-text-primary">{first.title}</h3>
        </li>
      )}
      {items.map((it) => {
        const title = localized(it, 'title', locale).trim()
        const [name, prize] = it.type === 'award' ? splitPrize(title, locale) : [title]
        const desc = localized(it, 'description', locale).trim()
        return (
          // 예전 링크(/about#r-<id>)로 바로 들어올 수 있다. 고정 머리글에 가리지 않게 scroll-mt.
          <li key={it.id} id={`r-${it.id}`} className={row}>
            <span className={date}>{it.year.trim()}</span>
            <div className="min-w-0">
              <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-semibold text-text-primary">
                {name}
                {prize && <span className="prize-tag">{prize}</span>}
              </h3>
              {desc && <p className="mt-1 max-w-[44rem] whitespace-pre-line leading-relaxed text-text-secondary">{renderWithLinks(desc)}</p>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
