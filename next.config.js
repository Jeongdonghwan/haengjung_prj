/** @type {import('next').NextConfig} */
module.exports = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // 빌드 ID 고정 — 매일 배포마다 _next/static/<빌드ID>/ 경로가 바뀌어 옛 HTML 이 찾는 파일이 404 나는 것을 줄인다(2026-12-15)
  generateBuildId: async () => 'seulgi',
};
