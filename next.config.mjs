/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false, // 응답에 "X-Powered-By: Next.js"를 붙이지 않는다(버전 노출)
  // sanitize-html(CommonJS)가 htmlparser2(ESM)를 require → 서버 전용으로 번들에서 제외
  serverExternalPackages: ['sanitize-html'],
  // next/image를 쓰지 않는다(새 업로드가 standalone에서 404 나서 정적 썸네일 + <img>로 바꿈).
  // 최적화 API(/_next/image)는 쓰지 않으니 꺼둔다 — 쓰지 않는 공격 지점을 열어둘 이유가 없다.
  images: {
    unoptimized: true,
  },
  // 청년주택 지도(public/house/index.html)와 부스트캠프 인사이트 정리(public/boostcamp-insight/index.html)를 폴더 주소로 연다.
  async rewrites() {
    return [
      { source: '/house', destination: '/house/index.html' },
      { source: '/boostcamp-insight', destination: '/boostcamp-insight/index.html' },
      { source: '/joseonjam/privacy', destination: '/joseonjam/privacy.html' },
    ]
  },
  // 프로젝트 상세는 /work/<slug>만 있다. 주소 끝을 지워 /work로 오면 404 대신 홈의 프로젝트 목록으로 보낸다.
  async redirects() {
    return [
      // 홈 창에 띄우는 정적 페이지. 안에서 상대 주소를 쓰므로 rewrite가 아니라 파일 주소로 보낸다.
      { source: '/campus', destination: '/campus/index.html', permanent: false },
      { source: '/farm', destination: '/farm/index.html', permanent: false },
      { source: '/vocab', destination: '/vocab/index.html', permanent: false },
      { source: '/insight', destination: '/insight/index.html', permanent: false },
      { source: '/ipod', destination: '/ipod/index.html', permanent: false },
      { source: '/work', destination: '/#projects', permanent: false },
      { source: '/en/work', destination: '/en#projects', permanent: false },
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // 한 번 HTTPS로 들어온 브라우저는 1년간 http:// 링크도 HTTPS로만 연다(이 주소에만 적용).
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          // 기본 CSP: 다른 사이트의 iframe 삽입·플러그인·<base> 바꿔치기·외부로 폼 전송 금지.
          // 페이지 응답에는 proxy.ts가 같은 내용에 nonce 기반 script-src를 더한 CSP를 붙인다(lib/csp.ts).
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
      // 홈 연표의 줄 안이나 다른 페이지에서 띄우는 정적 페이지. 이 사이트 안에서만 iframe을 허용한다(다른 사이트는 여전히 막힌다).
      // 같은 헤더는 뒤에 적은 값이 이긴다.
      {
        source: '/:app(house|campus|farm|vocab|insight|ipod)/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
      // 3D 방 파일은 주소에 판 번호(?v=)가 붙어서 오래 기억해도 된다. 번호가 없는 three와 그림 몇 장 때문에 1주로 둔다.
      {
        source: '/room/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }],
      },
      {
        source: '/uploads/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ]
  },
}

export default nextConfig
