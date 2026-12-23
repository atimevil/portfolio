import { existsSync, readdirSync, readFileSync } from 'fs'
import path from 'path'
import { createHash } from 'crypto'
import { gunzipSync } from 'zlib'
import { ROOM_VERSION } from '@/components/home/Room'
import { describe, expect, it } from 'vitest'
import nextConfig from '@/next.config.mjs'
import { appCard } from '@/lib/apps'
import { getItems, getProjectBySlug, getProjects, projectSlug } from '@/lib/items'
import { byYear, JOURNEY, monthLabel, SIDE } from '@/lib/journey'
import { MORE, PROPS, SCENES } from '@/lib/scenes'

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

describe('홈의 3D 방', () => {
  const script = readFileSync(path.join(process.cwd(), 'public/room/room.js'), 'utf8')

  it('작품 자리가 겹치지 않고, 카메라와 누를 자리가 모두 있다', () => {
    const slots = SCENES.map((x) => x.slot)
    expect(new Set(slots).size).toBe(slots.length)
    for (const id of [...slots, 'fox', 'hero']) expect(script, id).toMatch(new RegExp(`\\b${id}: \\{ eye:`))
    for (const id of [...slots, 'fox', 'list', ...PROPS.map((p) => p.id)]) expect(script, id).toContain(`['${id}', [`)
  })

  it('작품마다 연표의 기록과 걸어 둘 그림이 있고, 카드로 또 나오지 않는다', () => {
    for (const x of SCENES) expect(x.entry?.image && x.entry.team && x.title.en && x.result.en, x.slot).toBeTruthy()
    for (const x of SCENES) if (x.image) expect(inPublic(x.image), x.image).toBe(true)
    for (const name of MORE) {
      const e = JOURNEY.find((x) => x.name.ko === name)
      expect(e ?? SIDE.find((x) => x.name.ko === name), name).toBeTruthy()
      if (e) expect(e.slug ?? e.live ?? e.href, name).toBeTruthy()
    }
    expect(SCENES.filter((x) => MORE.includes(x.entry.name.ko))).toEqual([])
  })

  it('3D 파일을 바꾸면 주소의 판 번호도 바꾼다', () => {
    const dir = path.join(process.cwd(), 'public/room')
    const hash = createHash('sha256')
    for (const f of readdirSync(dir).filter((x) => !x.startsWith('.')).sort()) hash.update(f).update(readFileSync(path.join(dir, f)))
    expect(ROOM_VERSION).toBe(hash.digest('hex').slice(0, 8))
  })

  it('영상은 휴대폰용 작은 판도 있다', () => {
    const video = SCENES.find((x) => x.slot === 'left')?.entry.video
    if (video) expect(inPublic(video.replace('.mp4', '-s.mp4')), video).toBe(true)
  })

  it('3D 파일이 모두 있고 모형 파일이 온전하다', () => {
    for (const f of ['three.module.min.js', 'room.webp', 'room-s.webp', 'body.webp', 'head.webp', 'car.webp', 's-fox.webp', 's-books.webp', 's-car.webp']) expect(inPublic(`room/${f}`), f).toBe(true)
    const buf = gunzipSync(readFileSync(path.join(process.cwd(), 'public/room/room.bin.gz')))
    const size = buf.readUInt32LE(0)
    const meshes: { name: string; n: number; i: number; idx: number; wide: boolean }[] = JSON.parse(buf.subarray(4, 4 + size).toString())
    expect(meshes.map((m) => m.name).sort()).toEqual(['board', 'body', 'car', 'head', 'room', 'screen_contalk', 'screen_six'])
    for (const m of meshes) expect(4 + size + m.idx + m.i * (m.wide ? 4 : 2), m.name).toBeLessThanOrEqual(buf.length)
  })
})
