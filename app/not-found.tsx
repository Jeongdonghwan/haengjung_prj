import Link from 'next/link';
import { Actions, PhotoTop } from '../components/Common';
import { BRAND } from '../lib/site';

// 404 title 은 메인과 다르게(2026-12-15) — 메인 title 이 404 에 찍히면 검색엔진이 같은 문서로 본다
export const metadata = { title: `페이지를 찾을 수 없습니다 | ${BRAND}`, robots: { index: false } };

export default function NotFound() {
  return (
    <main>
      <PhotoTop className="page-hero">
        <h1 className="page-title">페이지를 찾을 수 없습니다</h1>
        <h2 className="page-sub">주소가 바뀌었거나 아직 열리지 않은 페이지입니다</h2>
        <p className="page-lead"><Link prefetch={false} href="/service/">구제 안내</Link>나 <Link prefetch={false} href="/area/">지역별 페이지</Link>에서 찾아보실 수 있습니다.</p>
        <Actions />
      </PhotoTop>
    </main>
  );
}
