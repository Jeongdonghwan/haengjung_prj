import type { Metadata } from 'next';
import Link from 'next/link';
import { getQnas, qnaPath, qnaEncodedPath } from '../../lib/qna';
import { SVC, SVC_ORDER } from '../../lib/svc';
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from '../../lib/jsonld';
import { Actions, IconArrow, JsonLd, PhotoTop } from '../../components/Common';
import { BRAND, CONTACT, shareMeta } from '../../lib/site';

const T = `음주운전 면허취소·행정심판·처벌 자주 묻는 질문 | ${BRAND}`;
const D = `음주운전 면허취소 구제, 이의신청·행정심판 기한, 처벌·벌금, 혈중알코올농도 수치, 결격기간을 질문별로 답합니다. 상담 ${CONTACT.phone}`;
export const metadata: Metadata = {
  title: T, description: D, alternates: { canonical: '/qna/' },
  ...shareMeta('qna', `${BRAND} 자주 묻는 질문`, { title: T, description: D, url: '/qna/' }),
};

export default function QnaHub() {
  const xs = getQnas();
  const groups = SVC_ORDER.map((k) => ({ k, items: xs.filter((x) => x.service === k) })).filter((g) => g.items.length);
  return (
    <main>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '자주 묻는 질문', path: '/qna/' }]),
        itemListJsonLd(xs.map((x) => ({ name: x.q, path: qnaEncodedPath(x) }))),
        faqJsonLd(xs.slice(0, 10).map((x) => ({ q: x.q, a: x.answer.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') }))),
      ]} />
      <PhotoTop className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link prefetch={false} href="/">홈</Link><span>/</span><span>자주 묻는 질문</span></nav>
        <h1 className="page-title">자주 묻는 질문</h1>
        <p className="page-lead">면허 구제 절차와 기한, 처벌 기준, 수치와 결격기간을 주제별로 모았습니다. 질문을 누르면 답부터 나옵니다.</p>
      </PhotoTop>
      <div className="wrap content qna-groups">
        {groups.map((g) => (
          <section key={g.k} id={g.k}>
            <h2>{SVC[g.k].name}</h2>
            <ul className="qna-list">{g.items.map((x) => <li key={x.slug}><Link prefetch={false} href={qnaPath(x)}><span>{x.q}<small>{x.description}</small></span><IconArrow /></Link></li>)}</ul>
          </section>
        ))}
        <section className="sec">
          <h2 className="area-h">더 궁금한 것은 전화로</h2>
          <p className="prose-p">통지서를 받은 날짜와 측정 수치를 알려 주시면 그 사건에 맞춰 답합니다.</p>
          <Actions />
        </section>
      </div>
    </main>
  );
}
