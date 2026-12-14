import type { Metadata } from 'next';
import Link from 'next/link';
import { OPEN_PAGES, SIDO, openCities, cityPath, cityEncodedPath } from '../../lib/data';
import { SVC, SVC_ORDER } from '../../lib/svc';
import { breadcrumbJsonLd, itemListJsonLd } from '../../lib/jsonld';
import { BRAND, CONTACT, UPDATED, shareMeta } from '../../lib/site';
import { Actions, IconArrow, JsonLd, PhotoTop } from '../../components/Common';

const TITLE = `지역별 음주운전 면허취소 구제·행정심판 | ${BRAND}`;
const DESC = `서울·경기·부산 등 전국 시·도와 시별 음주운전 면허취소 구제·행정심판·이의신청. 주소지 관할 처분청과 기한을 확인합니다. 상담 ${CONTACT.phone}`;
export const metadata: Metadata = {
  title: TITLE, description: DESC, alternates: { canonical: '/area/' },
  ...shareMeta('area', `${BRAND} 지역별 음주운전 면허 구제`, { title: TITLE, description: DESC, url: '/area/' }),
};

export default function AreaIndex() {
  const cities = openCities();
  const list = cities.map((c) => ({ name: `${c} 음주운전 면허취소 구제`, path: cityEncodedPath(c) }));
  return (
    <main>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '지역별', path: '/area/' }]),
        itemListJsonLd(list.length ? list : SVC_ORDER.map((k) => ({ name: SVC[k].name, path: `/service/${encodeURIComponent(k)}/` }))),
      ]} />
      <PhotoTop className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link href="/" prefetch={false}>홈</Link><span>/</span><span>지역별</span></nav>
        <h1 className="page-title">지역별 음주운전 면허취소 구제</h1>
        <p className="page-lead">면허 처분은 주소지를 관할하는 시·도경찰청이 합니다. 지역을 고르면 그 지역의 처분청과 경찰서, 법원을 적은 페이지가 나옵니다.</p>
      </PhotoTop>
      <section className="sec">
        <div className="wrap">
          {SIDO.map((s) => {
            const cs = openCities(s);
            return cs.length > 0 && (
              <div className="area-block" id={s} key={s}>
                <h2 className="area-h">{cs.includes(s) ? <Link href={cityPath(s)} prefetch={false}>{s}<IconArrow /></Link> : s}</h2>
                <ul className="area-list">
                  {cs.filter((c) => c !== s).map((c) => <li key={c}><Link href={cityPath(c)} prefetch={false}>{c} <small>{OPEN_PAGES.filter((p) => p.city === c).length}쪽</small></Link></li>)}
                </ul>
              </div>
            );
          })}
          <p className="x-updated">최종 수정 <time dateTime={UPDATED}>{UPDATED}</time></p>
          <Actions><Link className="btn-text" href="/service/" prefetch={false}>구제 안내 보기<IconArrow /></Link></Actions>
        </div>
      </section>
    </main>
  );
}
