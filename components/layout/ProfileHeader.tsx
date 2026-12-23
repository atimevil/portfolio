import Link from 'next/link'
import type { SiteSettings } from '@/types'
import { cleanEmail } from '@/lib/email'
import { githubHandle } from '@/lib/github'
import type { Locale } from '@/lib/i18n'
import { OWNER } from '@/lib/site'

interface Props {
  profile: SiteSettings['profile']
  locale?: Locale
}

// 영문 소개 줄. 키워드 나열('AI/ML · LLM Agents')은 태그처럼 읽혀, 홈 첫 화면·공유 카드와
// 같은 한 문장을 쓴다. 한국어는 설정의 한 줄 소개(bio)를 쓴다.
const TAGLINE_EN = 'I learn by doing, more than by reading theory.'

// 소개 페이지 머리 (이름 + 설명 + 스킬 + 링크)
export default function ProfileHeader({ profile, locale = 'ko' }: Props) {
  const avatarSrc =
    profile.avatar ||
    (profile.github
      ? `https://avatars.githubusercontent.com/${profile.github.split('/').pop()}`
      : '')
  const description = locale === 'en' ? TAGLINE_EN : profile.aboutText?.trim() || profile.bio
  const mail = cleanEmail(profile.email)
  const affiliation = (locale === 'en' ? profile.affiliation_en : profile.affiliation)?.trim()

  return (
    <section className="sky-head">
      <div className="flex-1">
        <div className="flex items-center gap-4">
          {avatarSrc && <img src={avatarSrc} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full bg-surface object-cover" />}
          <div>
            <h1>{profile.name}</h1>
            <p className="mt-1 text-sm">{[OWNER[locale], affiliation].filter(Boolean).join(', ')}</p>
          </div>
        </div>
        {description && (
          <p className="mt-4 whitespace-pre-line leading-relaxed">{description}</p>
        )}
        {profile.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {profile.skills.map((s) => (
              <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-bg-secondary text-text-primary">{s}</span>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link href={locale === 'en' ? '/en/resume' : '/resume'} className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-medium text-bg transition-colors hover:bg-accent-hover">
            {locale === 'en' ? 'View resume' : '이력서 보기'}
          </Link>
          <Link href={locale === 'en' ? '/en#projects' : '/#projects'} className="inline-flex min-h-11 items-center underline decoration-1 underline-offset-4">
            {locale === 'en' ? 'See projects' : '프로젝트 보기'}
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 md:gap-y-4 mt-2 text-sm text-text-secondary [&>a]:inline-flex [&>a]:min-h-11 md:mt-3 md:[&>a]:min-h-[24px] [&>a]:items-center">
          {profile.github && (
            <a href={profile.github} target="_blank" rel="noopener noreferrer"
              className="hover:text-accent transition-colors">GitHub{profile.github_org?.trim() ? ` · ${githubHandle(profile.github)}` : ''}</a>
          )}
          {profile.github_org?.trim() && (
            <a href={profile.github_org.trim()} target="_blank" rel="noopener noreferrer"
              className="hover:text-accent transition-colors">GitHub · {githubHandle(profile.github_org)}</a>
          )}
          {mail && (
            <a href={`mailto:${mail}`} className="hover:text-accent transition-colors">
              {mail}
            </a>
          )}
          {profile.linkedin && (
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer"
              className="hover:text-accent transition-colors">LinkedIn</a>
          )}
        </div>
      </div>
    </section>
  )
}
