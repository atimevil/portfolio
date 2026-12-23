import { existsSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import nextConfig from '@/next.config.mjs'
import { CERTIFICATES, DESKTOP_ICONS, DESKTOP_WINDOWS, WALLPAPERS } from '@/lib/desktop'
import { getProjectBySlug, getProjects, projectSlug } from '@/lib/items'

const apps = [...DESKTOP_WINDOWS, ...DESKTOP_ICONS]
const inPublic = (src: string) => existsSync(path.join(process.cwd(), 'public', src))

describe('홈 바탕화면', () => {
  it('등록된 작업만 가리키고 빠진 작업이 없다', () => {
    for (const a of apps) if (a.slug) expect(getProjectBySlug(a.slug), a.slug).toBeTruthy()
    const slugs = new Set(apps.map((a) => a.slug))
    expect(getProjects().filter((p) => p.visible).map(projectSlug).filter((s) => !slugs.has(s))).toEqual([])
    expect(new Set(apps.map((a) => a.id)).size).toBe(apps.length)
  })

  it('그림과 영상 파일이 모두 있다', () => {
    const files = [
      ...apps.flatMap((a) => [a.image?.src, a.image?.en, a.video?.src, a.video?.poster, a.icon && 'src' in a.icon ? a.icon.src : undefined]),
      ...apps.map((a) => (a.live?.startsWith('/') ? (a.live.endsWith('.html') ? a.live : `${a.live}/index.html`) : undefined)),
      ...CERTIFICATES.map((c) => c.src),
      ...WALLPAPERS.map((w) => w.src),
    ].filter((f): f is string => !!f)
    for (const f of files) expect(inPublic(f), f).toBe(true)
  })

  it('창 안에 띄우는 정적 페이지는 이 사이트 안에서만 iframe을 허용한다', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    const value = (source: string, key: string) => rules.find((r: { source: string }) => r.source === source)?.headers.find((h: { key: string }) => h.key === key)?.value
    expect(value('/(.*)', 'X-Frame-Options')).toBe('DENY')
    expect(value('/:app(house|campus|farm|vocab|insight|ipod)/:path*', 'X-Frame-Options')).toBe('SAMEORIGIN')
    expect(value('/:app(house|campus|farm|vocab|insight|ipod)/:path*', 'Content-Security-Policy')).toContain("frame-ancestors 'self'")
  })
})
