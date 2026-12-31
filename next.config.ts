import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // API가 늦게 답해도 title·description·og:image 를 <body> 뒤로 미루지 않고 항상 첫 HTML의 <head> 에 넣는다
  htmlLimitedBots: /.*/,
  // /api/og 와 /api/card 가 읽는 한글 폰트(부분집합 TTF)를 서버 함수 번들에 포함한다
  outputFileTracingIncludes: {
    '/api/og': ['./assets/fonts/**/*'],
    '/api/card': ['./assets/fonts/**/*'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
        ],
      },
    ]
  },
}

export default nextConfig
