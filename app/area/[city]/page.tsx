import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SIDO, openCities, cityOf, cityPages, cityPath, cityEncodedPath, citySlug, pagePath, pageEncodedPath } from '../../../lib/data';
import { regionOf } from '../../../lib/region';
import { breadcrumbJsonLd, itemListJsonLd } from '../../../lib/jsonld';
import { BRAND, CONTACT, UPDATED, shareMeta } from '../../../lib/site';
import { Actions, IconArrow, JsonLd, PhotoTop } from '../../../components/Common';

export const dynamicParams = false;
export const generateStaticParams = () => { const cs = openCities(); return cs.length ? cs.map((c) => ({ city: citySlug(c) })) : [{ city: '_none' }]; };

const meta = (c: string) => ({
  title: `${c} 음주운전 면허취소 구제·행정심판·행정사 | ${BRAND}`,
  description: `${c} 음주운전 면허취소 구제·행정심판·이의신청·숙취운전·처벌·벌금 기준. ${c} 관할 처분청과 기한을 확인합니다. 상담 ${CONTACT.phone}`,
});

export function generateMetadata({ params }: { params: { city: string } }): Metadata {
  const c = cityOf(params.city);
  if (!c) return {};
  const url = cityEncodedPath(c);
  return { ...meta(c), alternates: { canonical: url }, ...shareMeta(`area-${citySlug(c)}`, `${c} 음주운전 면허 구제 - ${BRAND}`, { ...meta(c), url }) };
}

// 지역 허브 — 그 지역의 열린 페이지 전부로 가는 링크 + 관할 기관(data/regions.json). 시·도 허브는 그 아래 시 허브도 잇는다
export default function CityPage({ params }: { params: { city: string } }) {
  const c = cityOf(params.city);
  if (!c) notFound();
  const pages = cityPages(c);
  const sido = pages[0].sido;
  const below = SIDO.includes(c) ? openCities(c).filter((x) => x !== c) : [];
  const url = cityEncodedPath(c);
  const r = regionOf(c);
  const up = sido && sido !== c && openCities().includes(sido) ? sido : '';   // 경로 §5-8: 홈 › 시·도 › 시 ('지역별' 칸 없음)

  return (
    <main>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: '홈', path: '/' }, ...(up ? [{ name: `${up} 음주운전`, path: cityEncodedPath(up) }] : []), { name: `${c} 음주운전`, path: url }]),
        itemListJsonLd(pages.map((p) => ({ name: p.kw, path: pageEncodedPath(p) }))),
      ]} />
      <PhotoTop className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link href="/" prefetch={false}>홈</Link>{up && <><span>/</span><Link href={cityPath(up)} prefetch={false}>{up}</Link></>}</nav>
        <h1 className="page-title">{c} 음주운전 면허취소 구제</h1>
        <p className="page-lead">{c}에 주소를 둔 운전자의 면허 처분과 구제 절차를 주제별로 나눠 적었습니다.</p>
        <Actions />
      </PhotoTop>

      <section className="sec">
        <div className="wrap">
          {r && <div className="area-block">
            <h2 className="area-h">{c} 관할 기관</h2>
            <dl className="info">
              <div><dt>면허 처분·이의신청</dt><dd>{r.agency_full || r.agency}</dd></div>
              {r.stations?.length > 0 && <div><dt>경찰서</dt><dd>{r.stations.join(', ')}</dd></div>}
              {r.court && <div><dt>법원</dt><dd>{r.court}</dd></div>}
              {r.license?.length > 0 && <div><dt>운전면허시험장</dt><dd>{r.license.join(', ')}</dd></div>}
              <div><dt>행정심판</dt><dd>중앙행정심판위원회 (전국 공통)</dd></div>
            </dl>
          </div>}
          <div className="area-block">
            <h2 className="area-h">{c} 주제별 페이지</h2>
            <ul className="area-list">{pages.map((p) => <li key={p.slug}><Link href={pagePath(p)} prefetch={false}>{p.kw}</Link></li>)}</ul>
          </div>
          {below.length > 0 && <div className="area-block">
            <h2 className="area-h">{c} 시별 페이지</h2>
            <ul className="area-list">{below.map((x) => <li key={x}><Link href={cityPath(x)} prefetch={false}>{x}</Link></li>)}</ul>
          </div>}
          <p className="x-updated">최종 수정 <time dateTime={UPDATED}>{UPDATED}</time></p>
          <p><Link className="btn-text" href="/service/" prefetch={false}>구제 안내 보기<IconArrow /></Link></p>
        </div>
      </section>
    </main>
  );
}
