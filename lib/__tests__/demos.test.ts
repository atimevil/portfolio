import { readFileSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { answer, standalone } from '@/public/insight/engine.js'
import { FIRST, suggest } from '@/public/insight/suggestions.js'
import { decodeRgb565, parseDatabase, sliceEvenly, typeOf } from '@/public/ipod/decode.js'

describe('ChosunInsight 공개판', () => {
  const text = (q: string) => (answer(q) as { text?: string }).text ?? ''
  const route = (q: string) => answer(q).route

  it('학번에 맞는 졸업 규정을 고른다', () => {
    expect(text('2018학번 컴공 졸업학점')).toContain('교양 이수학점: 39학점')
    expect(text('2023학번 컴공 졸업학점')).toContain('교양 이수학점: 30학점')
    expect(text('2009학번 컴퓨터공학과 졸업학점')).toContain('130학점')
    expect(text('25학번 정보통신공학과 졸업요건')).toContain('전공 이수학점: 70학점')
    expect(text('25학번 인공지능공학과 졸업요건')).toContain('인공지능공학전공')
  })

  it('모르는 학과의 주소를 지어내지 않는다', () => {
    expect(text('컴퓨터공학과 사이트 알려줘')).toContain('https://ce.chosun.ac.kr')
    expect(text('마케팅마법학과 사이트 알려줘')).toContain('임의로 URL을 만들지 않겠습니다')
  })

  it('이어지는 질문은 앞 질문의 학과와 주제를 이어받는다', () => {
    const next = (q: string, before: string) => text(standalone(q, before))
    expect(next('2018학번은?', '2023학번 컴공 졸업학점')).toContain('39학점')
    expect(next('1학기는?', '2학기 중간고사 언제야?')).toContain('4월 20일')
    expect(next('글로벌인문대는?', '컴퓨터공학과 사이트 알려줘')).not.toContain('ce.chosun')
    expect(standalone('2009학번은?', '2023학번 컴퓨터공학과 졸업요건')).toBe('2009학번 컴퓨터공학과 졸업요건')
    expect(standalone('고마워', '컴퓨터공학과 사이트 알려줘')).toBe('고마워')
    expect(standalone('성적은?', '수강신청 어디서 해?')).toBe('성적은?')
    expect(standalone('도서관 이용 방법', '2018학번 컴공 졸업학점')).toBe('도서관 이용 방법')
  })

  it('추천 질문은 이어서 눌러도 모두 답이 나온다', () => {
    const walk = (list: string[], previous: string | null, path: string[]) => {
      for (const q of list) {
        const full = standalone(q, previous)
        const a = answer(full) as { route: string; text?: string }
        expect(a.text, [...path, q].join(' → ')).toBeTruthy()
        if (path.length < 3) walk(suggest(a, q), full, [...path, q])
      }
    }
    walk(FIRST, null, [])
  })

  it('자료에 없는 학번과 연도에는 다른 해의 답을 내지 않는다', () => {
    for (const q of ['99학번 컴공 졸업학점', '2030학번 컴공 졸업학점', '2018학번 전자공학과 졸업학점', '15학번 교양 이수 체계', '1학기 개강 언제야?']) expect(text(q), q).toContain('자료에 없습니다')
    expect(text('2027년 개강 언제야?')).toContain('답할 수 없습니다')
  })

  it('AI가 필요한 질문과 뺀 정보에는 답하지 않는다', () => {
    expect(route('도서관 이용 방법 알려줘')).toBe('none')
    expect(route('컴퓨터공학과 교수님 연락처 알려줘')).toBe('left-out')
    expect(route('오늘 학식 메뉴')).toBe('left-out')
    expect(readFileSync(path.join(process.cwd(), 'public/insight/data.js'), 'utf8')).not.toMatch(/062-|faculty/)
  })
})

describe('iPod 사진 변환기', () => {
  const read = (f: string) => new Uint8Array(readFileSync(path.join(process.cwd(), 'public/ipod/sample', f)))

  it('목차에서 사진 위치를 읽고, 목차가 없어도 같은 자리에서 자른다', () => {
    const found = parseDatabase(read('photo-database.bin')) as Record<number, object[]>
    expect(Object.keys(found)).toEqual(['1015', '1024', '1036'])
    expect(sliceEvenly(1024, read('F1024_1.ithmb').length)).toEqual(found[1024])
  })

  it('RGB565를 풀고, 빈 사진은 건너뛴다', () => {
    expect([...decodeRgb565(new Uint8Array([0x00, 0xf8, 0xe0, 0x07]), 2, 1)!]).toEqual([255, 0, 0, 255, 0, 255, 0, 255])
    expect(decodeRgb565(new Uint8Array(4), 2, 1)).toBeNull()
    expect([typeOf('F1024_1.ithmb'), typeOf('메모.txt')]).toEqual([1024, null])
  })
})
