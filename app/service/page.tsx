import type { Metadata } from 'next';
import Link from 'next/link';
import { SVC, SVC_ORDER, WAYS, BANDS, BAN_ROWS } from '../../lib/svc';
import { breadcrumbJsonLd, itemListJsonLd } from '../../lib/jsonld';
import { BRAND, CONTACT, UPDATED, shareMeta } from '../../lib/site';
import { Actions, IconArrow, JsonLd, PhotoTop } from '../../components/Common';

const TITLE = `음주운전 면허취소 구제 방법·처벌·수치 기준 | ${BRAND}`;
const DESC = `음주운전 면허취소 구제 방법(이의신청·행정심판·집행정지)과 처벌·벌금, 혈중알코올농도 수치별 처분 기준, 결격기간. 상담 ${CONTACT.phone}`;
export const metadata: Metadata = {
  title: TITLE, description: DESC, alternates: { canonical: '/service/' },
  ...shareMeta('service', `${BRAND} 음주운전 구제 안내`, { title: TITLE, description: DESC, url: '/service/' }),
};

export default function ServiceIndex() {
  return (
    <main>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '구제 안내', path: '/service/' }]),
        itemListJsonLd(SVC_ORDER.map((k) => ({ name: SVC[k].name, path: `/service/${encodeURIComponent(k)}/` }))),
      ]} />
      <PhotoTop className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link href="/" prefetch={false}>홈</Link><span>/</span><span>구제 안내</span></nav>
        <h1 className="page-title">음주운전 면허취소 구제 방법과 처분 기준</h1>
        <p className="page-lead">면허 처분을 다투는 절차와 형사처벌, 수치 기준을 여섯 갈래로 나눴습니다. 갈래마다 근거 법령과 결과를 가르는 것을 적었습니다.</p>
      </PhotoTop>
      <section className="sec">
        <div className="wrap">
          <h2 className="area-h">주제 여섯 가지</h2>
          <ol className="jobs">
            {SVC_ORDER.map((k, i) => (
              <li key={k}><Link href={`/service/${k}/`} prefetch={false}>
                <span className="jobs-no">{String(i + 1).padStart(2, '0')}</span>
                <span className="jobs-tx"><b>{SVC[k].name}</b><span>{SVC[k].one}</span><small>{SVC[k].gear}</small></span>
                <IconArrow />
              </Link></li>
            ))}
          </ol>
          <h2 className="area-h">구제 절차 세 가지</h2>
          <dl className="info">
            {WAYS.map((w) => <div key={w.name}><dt>{w.name}</dt><dd>{w.what} 기한은 {w.term}, 내는 곳은 {w.to}입니다.</dd></div>)}
          </dl>
          <h2 className="area-h">혈중알코올농도별 처분 기준</h2>
          <div className="tbl"><table>
            <caption>초범이고 사고가 없는 경우 (도로교통법 제148조의2, 시행규칙 별표 28)</caption>
            <thead><tr><th scope="col">혈중알코올농도</th><th scope="col">면허 처분</th><th scope="col">형사처벌 범위</th><th scope="col">결격기간</th></tr></thead>
            <tbody>{BANDS.map((b) => <tr key={b.range}><th scope="row">{b.range}</th><td>{b.lic}</td><td>{b.crime}</td><td>{b.ban}</td></tr>)}</tbody>
          </table></div>
          <div className="tbl"><table>
            <caption>면허를 다시 딸 수 없는 결격기간 (도로교통법 제82조)</caption>
            <thead><tr><th scope="col">취소 사유</th><th scope="col">결격기간</th></tr></thead>
            <tbody>{BAN_ROWS.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
          </table></div>
          <p className="x-updated">최종 수정 <time dateTime={UPDATED}>{UPDATED}</time></p>
          <Actions />
        </div>
      </section>
    </main>
  );
}
