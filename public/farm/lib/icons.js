// 작물 아이콘 — 정적 SVG 문자열 (이모지 금지 규칙, 24x24 스트로크 스타일)
"use strict";

const wrap = (inner) => `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${inner}</svg>`;

export const CROP_ICONS = {
  "상추": wrap(`
    <path d="M12 20c-4.4 0-7-2.6-7-6 0-1.2.9-2.2 1.6-2.9C6 10.4 6 9 7 8c1-1 2.4-.9 3.1-.4C10.4 6 11.2 5 12 5s1.6 1 1.9 2.6c.7-.5 2.1-.6 3.1.4 1 1 1 2.4.4 3.1.7.7 1.6 1.7 1.6 2.9 0 3.4-2.6 6-7 6Z" fill="#bbf7d0" stroke="#15803d" stroke-width="1.5"/>
    <path d="M12 20v-8M12 14l-2.6-2M12 15.5l2.6-2" stroke="#15803d" stroke-width="1.5" stroke-linecap="round"/>`),
  "토마토": wrap(`
    <circle cx="12" cy="13.5" r="6.5" fill="#fecaca" stroke="#b91c1c" stroke-width="1.5"/>
    <path d="M12 7V4.5M12 7c-1.5-1.2-3.4-1-4.3-.4C8.6 7.7 10.4 8 12 7Zm0 0c1.5-1.2 3.4-1 4.3-.4C15.4 7.7 13.6 8 12 7Z" fill="#bbf7d0" stroke="#15803d" stroke-width="1.4" stroke-linejoin="round"/>`),
  "방울토마토": wrap(`
    <circle cx="8.5" cy="14.5" r="4.2" fill="#fecaca" stroke="#b91c1c" stroke-width="1.5"/>
    <circle cx="16" cy="15.5" r="3.4" fill="#fecaca" stroke="#b91c1c" stroke-width="1.5"/>
    <path d="M9 10.3 7.5 5.5M15.7 12.2l1-4.2M7.5 5.5c1.6-.6 3 .1 3.4 1M16.7 8c1.3-.4 2.5.2 2.9 1" stroke="#15803d" stroke-width="1.4" stroke-linecap="round"/>`),
  "딸기": wrap(`
    <path d="M12 20.5c-3.8-1.6-6.2-4.4-6.2-7.6 0-2.3 1.8-3.9 3.7-3.9 1 0 1.9.4 2.5 1 .6-.6 1.5-1 2.5-1 1.9 0 3.7 1.6 3.7 3.9 0 3.2-2.4 6-6.2 7.6Z" fill="#fecaca" stroke="#b91c1c" stroke-width="1.5"/>
    <path d="M12 9.9V7M12 7c-1.4-1-3-.8-3.9-.3C9 7.8 10.6 8 12 7Zm0 0c1.4-1 3-.8 3.9-.3C15 7.8 13.4 8 12 7Z" fill="#bbf7d0" stroke="#15803d" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M10 13.2h.01M14 13.2h.01M12 16h.01" stroke="#b91c1c" stroke-width="1.8" stroke-linecap="round"/>`),
  "오이": wrap(`
    <path d="M7.2 19.4c-2.4-2.4-2-6.8 1.2-10L11 6.8c1.8-1.8 4.3-2 5.8-.5s1.3 4-.5 5.8l-2.6 2.6c-3.2 3.2-7.6 3.6-10-1.2" fill="#bbf7d0" stroke="#15803d" stroke-width="1.5" transform="rotate(3 12 12)"/>
    <path d="M16.5 6.3 18.5 4.3M9.5 12.5h.01M12 10h.01M12.7 14h.01" stroke="#15803d" stroke-width="1.6" stroke-linecap="round"/>`),
  "파프리카": wrap(`
    <path d="M8.2 9.2C6.6 10 5.5 11.7 5.5 14c0 3.6 2.7 6.5 6.5 6.5s6.5-2.9 6.5-6.5c0-2.3-1.1-4-2.7-4.8-.9-.5-1.9-.4-2.6.1-.7.4-1.7.4-2.4 0-.7-.5-1.7-.6-2.6-.1Z" fill="#fed7aa" stroke="#c2410c" stroke-width="1.5"/>
    <path d="M12 9.5V6.8M12 6.8c-1.3-.9-2.8-.7-3.6-.2 1 .9 2.4 1.1 3.6.2Z" fill="#bbf7d0" stroke="#15803d" stroke-width="1.3" stroke-linejoin="round"/>`),
};

// 재배방식 아이콘
export const METHOD_ICONS = {
  "수경": wrap(`
    <path d="M12 4.5c3 3.6 5 6.6 5 9a5 5 0 0 1-10 0c0-2.4 2-5.4 5-9Z" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.5"/>
    <path d="M9.8 14.2a2.6 2.6 0 0 0 2 2.6" stroke="#1d4ed8" stroke-width="1.4" stroke-linecap="round"/>`),
  "토경": wrap(`
    <path d="M4 16.5h16M4 19h16" stroke="#92400e" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M12 13.5V8M12 9.5c-1.5-1.2-3.2-1-4.1-.4.9 1.1 2.6 1.4 4.1.4Zm0-1.5c1.5-1.2 3.2-1 4.1-.4-.9 1.1-2.6 1.4-4.1.4Z" fill="#bbf7d0" stroke="#15803d" stroke-width="1.4" stroke-linejoin="round"/>`),
};

// 온실 구조 아이콘
export const GREENHOUSE_ICONS = {
  "파이프비닐온실": wrap(`
    <path d="M4 19v-6c0-4.4 3.6-8 8-8s8 3.6 8 8v6" fill="#dbeafe" fill-opacity="0.6" stroke="#15803d" stroke-width="1.5"/>
    <path d="M8 19v-8M12 19V5.2M16 19v-8M3 19h18" stroke="#15803d" stroke-width="1.3" stroke-linecap="round"/>`),
  "철골유리온실": wrap(`
    <path d="M4 19v-8l4-4 4 4 4-4 4 4v8" fill="#dbeafe" fill-opacity="0.7" stroke="#334155" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M8 7.2V19M12 11v8M16 7.2V19M4 15h16M3 19h18" stroke="#334155" stroke-width="1.2" stroke-linecap="round"/>`),
};

// 자동화 등급 아이콘 — 단계별 게이지
export const GRADE_ICONS = {
  "기본형": wrap(`
    <rect x="4" y="13" width="4" height="7" rx="1.2" fill="#22c55e" stroke="#15803d" stroke-width="1.2"/>
    <rect x="10" y="9" width="4" height="11" rx="1.2" fill="none" stroke="#9ca3af" stroke-width="1.2"/>
    <rect x="16" y="5" width="4" height="15" rx="1.2" fill="none" stroke="#9ca3af" stroke-width="1.2"/>`),
  "표준형": wrap(`
    <rect x="4" y="13" width="4" height="7" rx="1.2" fill="#22c55e" stroke="#15803d" stroke-width="1.2"/>
    <rect x="10" y="9" width="4" height="11" rx="1.2" fill="#22c55e" stroke="#15803d" stroke-width="1.2"/>
    <rect x="16" y="5" width="4" height="15" rx="1.2" fill="none" stroke="#9ca3af" stroke-width="1.2"/>`),
  "고급형": wrap(`
    <rect x="4" y="13" width="4" height="7" rx="1.2" fill="#22c55e" stroke="#15803d" stroke-width="1.2"/>
    <rect x="10" y="9" width="4" height="11" rx="1.2" fill="#22c55e" stroke="#15803d" stroke-width="1.2"/>
    <rect x="16" y="5" width="4" height="15" rx="1.2" fill="#22c55e" stroke="#15803d" stroke-width="1.2"/>`),
};

// 부가 시설 아이콘 — 시설 추가 팔레트용
export const FACILITY_ICONS = {
  shadeCurtain: wrap(`
    <path d="M4 5h16" stroke="#7c3aed" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M5 5c0 6-1 9-2 11M9.7 5c0 6-.6 9-1.4 11M14.3 5c0 6 .6 9 1.4 11M19 5c0 6 1 9 2 11" stroke="#a78bfa" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M3 19.5h18" stroke="#7c3aed" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="2.5 3"/>`),
  circulationFans: wrap(`
    <circle cx="12" cy="12" r="8.2" fill="none" stroke="#475569" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="1.6" fill="#475569"/>
    <path d="M12 10.4c0-3 1.4-4.6 3.4-4.6.4 1.9-.8 3.8-3.4 4.6ZM13.6 12c3 0 4.6 1.4 4.6 3.4-1.9.4-3.8-.8-4.6-3.4ZM12 13.6c0 3-1.4 4.6-3.4 4.6-.4-1.9.8-3.8 3.4-4.6ZM10.4 12c-3 0-4.6-1.4-4.6-3.4 1.9-.4 3.8.8 4.6 3.4Z" fill="#94b8d8" stroke="#475569" stroke-width="1.1"/>`),
  climateUnit: wrap(`
    <rect x="5" y="4" width="14" height="16" rx="2.5" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.5"/>
    <path d="M8.5 8h7M8.5 11h7" stroke="#1d4ed8" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="9.5" cy="16" r="1.7" fill="#1d4ed8"/>
    <circle cx="14.5" cy="16" r="1.7" fill="none" stroke="#1d4ed8" stroke-width="1.4"/>`),
  weatherStation: wrap(`
    <path d="M12 21V7" stroke="#41403d" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12 7l6-2-6-2v4Z" fill="#fde68a" stroke="#a16207" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="12" cy="11.5" r="2" fill="#e68a14" stroke="#7f4d0f" stroke-width="1.2"/>
    <path d="M7 21h10" stroke="#41403d" stroke-width="1.6" stroke-linecap="round"/>`),
  trellis: wrap(`
    <path d="M4 6h16M4 10h16" stroke="#62584e" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M7 6v14M12 6v14M17 6v14" stroke="#8b7d6f" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M12 13c-1.8.4-2.6 1.6-2.6 3M12 16c1.4.3 2 1.1 2 2.4" stroke="#15803d" stroke-width="1.4" stroke-linecap="round"/>`),
  returnPipe: wrap(`
    <path d="M6 4v10a4 4 0 0 0 4 4h8" fill="none" stroke="#132933" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M18 14.5 21.2 18 18 21.5" fill="none" stroke="#132933" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6 4c1.4 2.5 2.6 4.4 0 6.6C3.4 8.4 4.6 6.5 6 4Z" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.3"/>`),
};

// AI 추천 배지
export const SPARK_ICON = wrap(`
  <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" fill="#fde68a" stroke="#a16207" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" fill="#fde68a" stroke="#a16207" stroke-width="1.2" stroke-linejoin="round"/>`);
