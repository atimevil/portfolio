'use client'

/** 브라우저의 인쇄 창을 연다. 거기서 "PDF로 저장"을 고르면 된다. */
export default function PrintButton({ label, className }: { label: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {label}
    </button>
  )
}
