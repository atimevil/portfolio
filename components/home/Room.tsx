'use client'

import { useEffect, useRef } from 'react'

export interface Spot {
  name: string
  /** 누르면 갈 주소. 없으면 scene(기본값은 같은 이름)의 장면으로 스크롤한다 */
  href?: string
  scene?: string
  /** 모니터나 벽에 걸 화면 사진과, 가까이 가면 틀 영상 */
  image?: string
  video?: string
}

// 번들러가 따라가지 않게 주소를 변수로 둔다. 3D 코드는 public/room에 따로 두고 홈에서만 받는다.
// 뒤의 번호는 public/room 파일들의 지문이다. 파일을 바꾸면 lib/__tests__/journey.test.ts가 새 번호를 알려 준다.
export const ROOM_VERSION = '3d33e150'
const SCRIPT = `/room/room.js?v=${ROOM_VERSION}`
const THREE = '/room/three.module.min.js'

/** 홈 뒤에 깔리는 3D 방. 글과 링크는 모두 서버가 그린 HTML이고, 이 부품은 장면과 카메라만 맡는다. */
export default function Room({ spots, label }: { spots: Record<string, Spot>; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const names = JSON.stringify(spots)

  useEffect(() => {
    const el = canvas.current
    const root = el?.closest<HTMLElement>('main')
    if (!el || !root) return
    let gone = false
    let stop: (() => void) | undefined
    // room.js가 불러 올 것이라 기다리지 않고 함께 받는다
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ THREE).catch(() => {})
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ SCRIPT)
      .then((m) => {
        if (gone) return
        const room = m.mount({ root, canvas: el, tip: tip.current, spots: JSON.parse(names) })
        stop = room.stop
        return room.ready
      })
      // 3D를 못 쓰는 브라우저에서는 글만 이어지는 페이지로 접는다
      .catch(() => {
        if (gone) return
        stop?.()
        root.dataset.room = 'off'
      })
    return () => {
      gone = true
      stop?.()
    }
  }, [names])

  return (
    <>
      {/* 방을 받는 몇 초 동안, 그리고 3D를 못 쓰는 브라우저에서 보일 첫 화면 사진 */}
      <picture data-still>
        <source media="(max-width: 800px) and (orientation: portrait)" srcSet={`/home/room-s.webp?v=${ROOM_VERSION}`} />
        <img src={`/home/room.webp?v=${ROOM_VERSION}`} alt="" fetchPriority="high" />
      </picture>
      <canvas ref={canvas} data-canvas role="img" aria-label={label} />
      <div ref={tip} data-tip-room aria-hidden="true" />
    </>
  )
}
