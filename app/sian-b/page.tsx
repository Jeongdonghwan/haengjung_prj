// 메인 시안 B(밝은 버전) 미리보기 — 검색에 내지 않는다(noindex, 사이트맵 제외). 시안을 정하면 이 폴더나 Home.tsx 중 하나를 지운다
import type { Metadata } from 'next';
import { HomeB } from '../../components/HomeB';

export const metadata: Metadata = { title: '메인 시안 B', robots: { index: false, follow: false }, alternates: { canonical: '/' } };

export default function Page() {
  return <HomeB />;
}
