export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { getSettings } from '@/lib/settings'
import { getOrderedProjects, getTimeline } from '@/lib/items'
import V2Hero from '@/components/v2/V2Hero'
import V2Tabs from '@/components/v2/V2Tabs'
import V2Card from '@/components/v2/V2Card'

export const metadata = { title: 'foxibu', robots: { index: false, follow: false } }

const font = { fontFamily: "Pretendard, 'Pretendard Variable', 'Apple SD Gothic Neo', system-ui, sans-serif" }

// 설명에 섞인 마크다운 링크 [글](주소)는 링크로, 나머지는 글자로 보여 준다
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g)
  return (
    <>
      {parts.map((part, i) => {
        const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
        return m && /^https?:\/\//.test(m[2]) ? (
          <a key={i} href={m[2]} target="_blank" rel="noopener noreferrer" className="underline decoration-[#6b7280] underline-offset-2 hover:text-[#e5e7eb]">
            {m[1]}
          </a>
        ) : (
          <span key={i}>{m ? m[1] : part}</span>
        )
      })}
    </>
  )
}

function Heading({ children, sub }: { children: React.ReactNode; sub: string }) {
  return (
    <header className="mb-10 text-center">
      <h2 className="text-4xl font-bold tracking-tight text-[#f8fafc]">{children}</h2>
      <p className="mt-3 text-sm text-[#9ca3af] md:text-base">{sub}</p>
    </header>
  )
}

export default function V2Page() {
  const { profile } = getSettings()
  const projects = getOrderedProjects()
  const events = getTimeline().filter((i) => i.type !== 'project')
  const line = (profile.bio ?? '').split('·')[0].trim()

  return (
    <div className="min-h-screen bg-[#1a1a1d] text-[#f8fafc]" style={font}>
      <V2Tabs
        tabs={[
          { id: 'profile', label: '프로필' },
          { id: 'activity', label: '수상·활동' },
          { id: 'projects', label: '프로젝트' },
          { id: 'blog', label: '블로그' },
        ]}
      />

      <V2Hero line={line} hint={['텍스트를 꾹 눌러보세요', '텍스트와 상호작용할 수 있습니다']} skills={profile.skills ?? []} />

      <main className="mx-auto w-full max-w-3xl px-4 md:px-6">
        <section id="profile" className="scroll-mt-24 border-t border-[rgba(255,255,255,0.06)] py-20 md:py-28">
          <Heading sub="학습 배경과 다양한 활동 내역을 확인해보세요">프로필</Heading>
          <div className="mb-10 flex flex-col items-center gap-4 text-center">
            {profile.avatar && (
              <img src={profile.avatar} alt="" width={96} height={96} className="h-24 w-24 rounded-full border border-[rgba(55,65,81,0.5)] object-cover" />
            )}
            <p className="max-w-xl text-sm leading-relaxed text-[#d1d5db] md:text-base">{profile.bio}</p>
            {(profile.skills ?? []).length > 0 && (
              <ul className="flex flex-wrap justify-center gap-1.5">
                {(profile.skills ?? []).map((sk) => (
                  <li key={sk} className="rounded-md bg-[rgba(55,65,81,0.5)] px-2.5 py-1 text-xs text-[#d1d5db]">
                    {sk}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mb-12 flex flex-wrap items-center justify-center gap-2">
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="rounded-lg bg-[rgba(107,114,128,0.2)] px-4 py-2 text-sm text-[#e5e7eb] hover:bg-[rgba(107,114,128,0.35)]">
                메일
              </a>
            )}
            {profile.github && (
              <a href={profile.github} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[rgba(107,114,128,0.2)] px-4 py-2 text-sm text-[#e5e7eb] hover:bg-[rgba(107,114,128,0.35)]">
                GitHub ↗
              </a>
            )}
            {profile.github_org && (
              <a href={profile.github_org} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[rgba(107,114,128,0.2)] px-4 py-2 text-sm text-[#e5e7eb] hover:bg-[rgba(107,114,128,0.35)]">
                조직 ↗
              </a>
            )}
          </div>

          {profile.affiliation && (
            <>
              <h3 className="mb-3 text-lg font-bold">소속</h3>
              <div className="mb-10 rounded-xl border border-[rgba(55,65,81,0.25)] bg-[rgba(107,114,128,0.15)] p-5">
                <p className="font-semibold">{profile.affiliation}</p>
              </div>
            </>
          )}

        </section>

        <section id="activity" className="scroll-mt-24 border-t border-[rgba(255,255,255,0.06)] py-20 md:py-28">
          <Heading sub="수상과 연수, 논문, 대회 참여 내역입니다 (★ 수상)">수상 · 활동</Heading>
          <ol className="space-y-8">
            {events.map((a) => (
              <li key={a.id} className="grid grid-cols-[auto_1fr] gap-x-5">
                <span className={`mt-1.5 h-2 w-2 rounded-full ${a.type === 'award' ? 'bg-[#f8fafc]' : 'bg-[#6b7280]'}`} aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {a.type === 'award' && <span aria-label="수상">★ </span>}
                    {a.title}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#9ca3af]">{a.year}</p>
                  {a.description && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#9ca3af]"><Rich text={a.description} /></p>}
                </div>
              </li>
            ))}
          </ol>
        </section>

      </main>

      <section id="projects" className="mx-auto w-full max-w-6xl scroll-mt-24 border-t border-[rgba(255,255,255,0.06)] px-4 py-20 md:px-6 md:py-28">
        <Heading sub="직접 만든 주요 프로젝트를 소개합니다">프로젝트</Heading>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <li key={p.id}>
              <V2Card project={p} />
            </li>
          ))}
        </ul>
      </section>

      <section id="blog" className="mx-auto w-full max-w-3xl scroll-mt-24 border-t border-[rgba(255,255,255,0.06)] px-4 py-20 text-center md:py-28">
        <Heading sub="문제 해결 과정을 블로그를 통해 공유합니다">블로그</Heading>
        <Link href="/blog" className="inline-block rounded-lg bg-[rgba(107,114,128,0.2)] px-5 py-2.5 text-sm text-[#e5e7eb] hover:bg-[rgba(107,114,128,0.35)]">
          글 보러 가기 →
        </Link>
      </section>
    </div>
  )
}
