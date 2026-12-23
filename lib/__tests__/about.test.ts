import { existsSync } from 'fs'
import { describe, expect, it } from 'vitest'
import { STUDY } from '@/components/about/AboutContent'
import { splitPrize } from '@/components/about/RecordList'
import { isStudyNote } from '@/lib/blogCategory'
import { MAIN, OTHER } from '@/components/home/Resume'
import { getItems, getProjectBySlug } from '@/lib/items'

describe('소개', () => {
  it('연구와 교육에 모은 활동이 모두 등록돼 있다', () => {
    const ids = getItems().map((i) => i.id)
    for (const id of STUDY) expect(ids).toContain(id)
  })

  it('수상 이름에서 상 이름을 떼어 낸다', () => {
    expect(splitPrize('2026 SUMTECH 해커톤 우수상', 'ko')).toEqual(['2026 SUMTECH 해커톤', '우수상'])
    expect(splitPrize('AI Pilot Top Gun Challenge 2026 장려상 (KAI 사장상)', 'ko')).toEqual(['AI Pilot Top Gun Challenge 2026', '장려상 (KAI 사장상)'])
    expect(splitPrize('Honam IS Hackathon: Honorable Mention', 'en')).toEqual(['Honam IS Hackathon', 'Honorable Mention'])
    expect(splitPrize('상 이름이 없는 활동', 'ko')).toEqual(['상 이름이 없는 활동'])
    for (const i of getItems().filter((x) => x.type === 'award')) {
      expect(splitPrize(i.title.trim(), 'ko')[1], i.title).toBeTruthy()
      expect(splitPrize((i.title_en ?? '').trim(), 'en')[1], i.title).toBeTruthy()
    }
  })
})

it('2024년까지의 글만 공부 노트로 모은다', () => {
  expect([isStudyNote({ date: '2024-12-31' }), isStudyNote({ date: '2025-01-01' })]).toEqual([true, false])
})

it('이력서의 프로젝트가 모두 등록돼 있고 그림이 있다', () => {
  for (const { slug } of [...MAIN, ...OTHER]) if (slug) expect(getProjectBySlug(slug)?.visible, slug).toBe(true)
  for (const { image } of MAIN) expect(existsSync(`public${image}`), image).toBe(true)
})
