import { existsSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import nextConfig from '@/next.config.mjs'
import { appCard } from '@/lib/apps'
import { getItems, getProjectBySlug, getProjects, projectSlug } from '@/lib/items'
import { byYear, JOURNEY, monthLabel, SIDE } from '@/lib/journey'

const inPublic = (src: string) => existsSync(path.join(process.cwd(), 'public', src))

describe('홈 연표', () => {
  it('등록된 작업만 가리키고 빠지거나 겹친 작업이 없다', () => {
    const slugs = [...JOURNEY, ...SIDE].flatMap((e) => (e.slug ? [e.slug] : []))
    for (const slug of slugs) expect(getProjectBySlug(slug), slug).toBeTruthy()
    expect(getProjects().filter((p) => p.visible).map(projectSlug).filter((x) => !slugs.includes(x))).toEqual([])
    expect(new Set(slugs).size).toBe(slugs.length)
    const ids = getItems().map((i) => i.id)
    for (const e of JOURNEY) if (e.item) expect(ids).toContain(e.item)
  })

  it('그림과 영상, 띄워 볼 페이지가 모두 있다', () => {
    const cards = getProjects().map((p) => appCard(projectSlug(p)))
    const files = [
      ...JOURNEY.flatMap((e) => [e.image, e.image?.endsWith('.svg') ? e.image.replace('.svg', '.en.svg') : undefined, e.video]),
      ...JOURNEY.map((e) => (e.live?.startsWith('/') ? (e.live.endsWith('.html') ? e.live : `${e.live}/index.html`) : undefined)),
      ...cards.flatMap((a) => [a?.image?.src, a?.video?.poster, a?.icon && 'src' in a.icon ? a.icon.src : undefined]),
      '/home/og.jpg',
      '/home/og-en.jpg',
    ].filter((f): f is string => !!f)
    for (const f of files) expect(inPublic(f), f).toBe(true)
  })

  it('대표 작업에는 그림과 한 일이 있다', () => {
    for (const e of JOURNEY.filter((x) => x.story)) expect([e.image, e.line, e.team].every(Boolean), e.name.ko).toBe(true)
  })

  it('끝난 때가 가까운 것부터 해마다 묶는다', () => {
    const years = byYear(JOURNEY)
    expect(years.map((y) => y.year)).toEqual(['2026', '2025', '2024'])
    expect(years.flatMap((y) => y.entries)).toHaveLength(JOURNEY.length)
    const e = { name: { ko: '', en: '' }, from: '2026.04' }
    expect([monthLabel(e, 'ko'), monthLabel({ ...e, to: '2026.11' }, 'ko'), monthLabel({ ...e, to: 'now' }, 'ko')]).toEqual(['4월', '4~11월', '4월~'])
    expect([monthLabel({ ...e, to: '2026.11' }, 'en'), monthLabel({ ...e, to: 'now' }, 'en')]).toEqual(['Apr–Nov', 'Apr – now'])
  })

  it('안에 띄우는 정적 페이지는 이 사이트 안에서만 iframe을 허용한다', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    const value = (source: string, key: string) => rules.find((r: { source: string }) => r.source === source)?.headers.find((h: { key: string }) => h.key === key)?.value
    expect(value('/(.*)', 'X-Frame-Options')).toBe('DENY')
    expect(value('/:app(house|campus|farm|vocab|insight|ipod)/:path*', 'X-Frame-Options')).toBe('SAMEORIGIN')
    expect(value('/:app(house|campus|farm|vocab|insight|ipod)/:path*', 'Content-Security-Policy')).toContain("frame-ancestors 'self'")
  })
})
