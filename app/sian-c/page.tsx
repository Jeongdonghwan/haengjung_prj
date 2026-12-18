// 메인 시안 C(검정·빨강) 미리보기 — 검색에 내지 않는다(noindex, 사이트맵 제외). 시안을 정하면 안 쓰는 쪽을 지운다
import type { Metadata } from 'next';
import { HomeC } from '../../components/HomeC';

export const metadata: Metadata = { title: '메인 시안 C', robots: { index: false, follow: false }, alternates: { canonical: '/' } };

export default function Page() {
  return <HomeC />;
}
