'use client'

import { useState } from 'react'
import s from './journey.module.css'

/** 펼친 줄 안에서 실제 사이트를 띄운다. 좁은 화면에서는 새 탭으로 연다. */
export default function LiveFrame({ src, title, labels }: { src: string; title: string; labels: { open: string; close: string; tab: string } }) {
  const [shown, setShown] = useState(false)
  return (
    <>
      <button type="button" className={`${s.button} ${s.wide}`} aria-expanded={shown} onClick={() => setShown(!shown)}>
        {shown ? labels.close : labels.open}
      </button>
      <a className={shown ? s.link : `${s.button} ${s.narrow}`} href={src} target="_blank" rel="noopener noreferrer">
        {labels.tab}
      </a>
      {shown && <iframe className={s.frame} src={src} title={title} />}
    </>
  )
}
