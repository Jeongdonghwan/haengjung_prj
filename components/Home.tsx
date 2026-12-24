// 메인 — 검정 + 빨강(사용자 확정 2026-12-24, 참고: thr-law.co.kr/drive, accident-tf.com)
// 사진 히어로(굵은 제목 + 상담 신청 카드) → 결과 줄 목록 + 문서 레일 → 유형 카드 여섯 → 절차 세 칸 → 수치 구간 → 후기 → 많이 찾는 페이지·질문 → 질문 + 준비할 것
// 사실 근거: FACTS.md(법제처 원문). 사례·후기는 원 사이트에 실린 것만. 구제율·승소율·실시간 상담 현황·누적 건수 같은 숫자와 결과 보장 표현 없음(행정사 광고 규정).
import type { Metadata } from 'next';
import Link from 'next/link';
import { OPEN_PAGES, pagePath, pageEncodedPath } from '../lib/data';
import { SVC, SVC_ORDER, WAYS, PREP, BANDS } from '../lib/svc';
import { getQnas, qnaPath } from '../lib/qna';
import { BRAND, CONTACT, shareMeta } from '../lib/site';
import { faqJsonLd, itemListJsonLd } from '../lib/jsonld';
import { ADMIN_CASES, REVIEWS } from '../lib/photos';
import { Actions, CaseCard, CaseNote, IconArrow, Inquiry, JsonLd } from './Common';

// title·description: 검색되는 말(seo-meta). 전국 영업이라 지역 대신 절차 이름을 넣는다
const HOME_TITLE = `음주운전 면허취소 구제·행정심판·이의신청 | ${BRAND}`;
const HOME_DESC = `음주운전 면허취소·면허정지 구제, 이의신청·행정심판·집행정지 서류를 행정사가 준비합니다. 365일 24시간 상담 ${CONTACT.phone}`;
export const homeMetadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESC,
  keywords: ['음주운전 면허취소 구제', '음주운전 행정심판', '음주운전 이의신청', '면허취소 구제', '음주운전 행정사', '숙취운전', '음주운전 면허정지', BRAND].join(', '),
  alternates: { canonical: '/', types: { 'application/rss+xml': '/rss.xml' } },
  ...shareMeta('home', `${BRAND} 음주운전 면허취소 구제`, { title: HOME_TITLE, description: HOME_DESC, url: '/' }),
};

export const FAQ = [
  { q: '행정사와 변호사는 무엇이 다른가요?', a: '면허취소와 면허정지 같은 행정처분에 대한 이의신청과 행정심판 서류는 행정사가 맡는 일입니다. 벌금과 징역 같은 형사 사건의 변론은 변호사만 할 수 있어요. 저희는 행정사사무소이므로 면허 구제 절차를 맡고, 형사 재판이 걸린 부분은 변호사 상담을 받으시도록 안내합니다.' },
  { q: '이의신청과 행정심판은 언제까지 해야 하나요?', a: '이의신청은 처분을 받은 날부터 60일 안에 주소지를 관할하는 시·도경찰청에 내야 합니다. 행정심판은 처분이 있음을 안 날부터 90일 안에 중앙행정심판위원회에 청구해요. 기한이 지나면 다툴 수 없으므로 통지서를 받은 날짜부터 확인합니다.' },
  { q: '혼자 이의신청서를 내도 되나요?', a: '이의신청과 행정심판은 본인이 직접 할 수 있는 절차입니다. 다만 생계 사정과 운전이 필요한 이유를 어떤 자료로 보여 주느냐에 따라 받아들여지는 무게가 달라져요. 저희는 그 서류의 작성과 제출을 맡습니다.' },
  { q: '면허취소가 정지로 바뀌면 어떻게 되나요?', a: '취소 처분이 감경되면 처분벌점 110점의 면허정지로 바뀝니다. 정지 기간이 끝나면 면허를 다시 따지 않고 운전할 수 있어요. 감경 여부는 수치와 전력, 사고 유무를 보고 정해지며 결과를 미리 약속할 수는 없습니다.' },
  { q: '비용은 어떻게 되나요?', a: '비용은 사건의 난이도와 진행하는 절차에 따라 달라집니다. 상담할 때 금액을 분명하게 안내해 드리고, 상담 자체는 무료예요.' },
  { q: '상담만 받아도 되나요?', a: '상담은 지금 사건이 어느 단계에 있고 어떤 절차가 남았는지 확인하는 자리입니다. 상담을 받았다고 맡겨야 하는 것은 아니에요. 전화와 카카오톡, 아래 신청 칸 가운데 편한 방법으로 남겨 주세요.' },
];

const no2 = (i: number) => String(i + 1).padStart(2, '0');
const Head = ({ a, b, sub }: { a: string; b: string; sub?: string }) => (
  <header className="hc-h" data-reveal><h2>{a} <em>{b}</em></h2>{sub && <p>{sub}</p>}</header>
);

export function Home() {
  const qnas = getQnas().slice(0, 6);
  const top = OPEN_PAGES.slice(0, 30);

  return (
    <main className="hc">
      <JsonLd data={[faqJsonLd(FAQ), itemListJsonLd(top.length ? top.map((p) => ({ name: p.kw, path: pageEncodedPath(p) })) : SVC_ORDER.map((k) => ({ name: SVC[k].name, path: `/service/${encodeURIComponent(k)}/` })))]} />

      <section className="hc-hero">
        <img className="hc-hero-bg" src="/img/hero.webp" alt={`${BRAND} 음주운전 면허취소 구제 상담`} width={1920} height={1080} />
        <div className="wrap hc-hero-in">
          <div>
            <h1><span>통지서를 받은 날부터 기한이 흐릅니다</span><em>음주운전 면허취소 구제</em><span>이의신청·행정심판을 행정사가 준비합니다</span></h1>
            <p className="hc-lead">수치와 전력, 생계 사정을 듣고 남은 기한 안에 할 수 있는 절차부터 확인해 드립니다.</p>
            <Actions />
            <dl className="hc-specs">
              <div><dt>상담 접수</dt><dd>365일 24시간</dd></div>
              <div><dt>이의신청 기한</dt><dd>60일</dd></div>
              <div><dt>행정심판 기한</dt><dd>90일</dd></div>
            </dl>
          </div>
          <aside className="hc-card">
            <b>음주운전 면허 구제 상담 신청</b>
            <p>통지서를 받은 날짜와 측정 수치를 적어 주시면 남은 기한부터 확인합니다.</p>
            <Inquiry />
          </aside>
        </div>
      </section>

      <section className="hc-sec hc-dark" id="cases">
        <div className="wrap">
          <Head a="재결서로 확인한" b="행정심판 결과" sub="중앙행정심판위원회 재결서입니다. 사건의 구체적인 사정에 따라 결과는 달라집니다." />
          <ul className="hc-rows" data-reveal>
            {ADMIN_CASES.slice(0, 5).map((c) => <li key={c.id}><b>{c.outcome}</b><span>{c.category}</span><p>{c.strategy}</p></li>)}
          </ul>
          <div className="rail" tabIndex={0}>{ADMIN_CASES.map((c) => <CaseCard key={c.id} c={c} />)}</div>
          <CaseNote />
        </div>
      </section>

      <section className="hc-sec hc-pale" id="types">
        <div className="wrap">
          <Head a="음주운전" b="유형별 구제 안내" sub="내 사건에 해당하는 내용부터 확인하세요." />
          <ul className="hc-types">
            {SVC_ORDER.map((k, i) => (
              <li key={k} data-reveal>
                <Link href={`/service/${k}/`} prefetch={false}>
                  <small>유형 {no2(i)}</small><b>{SVC[k].name}</b><span>{SVC[k].one}</span><i>안내 보기<IconArrow /></i>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="hc-sec" id="ways">
        <div className="wrap">
          <Head a="면허 처분을 다투는" b="세 가지 절차" sub="절차마다 기한과 내는 곳이 서로 다릅니다." />
          <ol className="hc-ways">
            {WAYS.map((w, i) => (
              <li key={w.name} data-reveal>
                <small>절차 {no2(i)}</small>
                <h3>{w.name}</h3>
                <p>{w.what}</p>
                <dl><div><dt>기한</dt><dd>{w.term}</dd></div><div><dt>내는 곳</dt><dd>{w.to}</dd></div></dl>
              </li>
            ))}
          </ol>
          <p className="hc-note">행정사는 이의신청서와 행정심판 청구서의 작성·제출을 맡습니다. 형사 재판의 변론은 변호사가 합니다.</p>
        </div>
      </section>

      <section className="hc-sec hc-dark" id="bands">
        <div className="wrap">
          <Head a="혈중알코올농도별" b="처분 기준" sub="초범이고 사고가 없는 경우입니다. 전력이나 사고가 있으면 기준이 달라집니다." />
          <ol className="hc-bands">
            {BANDS.map((b) => (
              <li key={b.range} data-reveal>
                <h3>{b.range}</h3>
                <b>{b.lic}</b>
                <dl><div><dt>형사처벌 범위</dt><dd>{b.crime}</dd></div><div><dt>결격기간</dt><dd>{b.ban}</dd></div></dl>
              </li>
            ))}
          </ol>
          <p className="hc-note">도로교통법 제148조의2, 시행규칙 별표 28, 법 제82조</p>
        </div>
      </section>

      <section className="hc-sec hc-pale" id="reviews">
        <div className="wrap">
          <Head a="의뢰인이 보내 주신" b="이용 후기" sub="의뢰인이 카카오톡으로 보내 주신 메시지입니다." />
          <div className="reviews">
            {REVIEWS.map((r) => (
              <figure key={r.file} data-reveal>
                <img src={`/img/${r.file}`} alt={`의뢰인 카카오톡 후기 - ${r.tag}, ${r.author}`} width={r.w} height={r.h} loading="lazy" />
                <figcaption><b>{r.author}</b><small>{r.tag}</small></figcaption>
              </figure>
            ))}
          </div>
          <p className="hc-note">※ 개인정보 보호를 위해 이름과 일부 내용은 가렸습니다. 결과는 사건마다 다릅니다.</p>
        </div>
      </section>

      {/* 지역 목록은 메인에 두지 않는다 — 바닥글의 시·도 한 줄 → /area/ 허브(사용자 결정 2026-12-15) */}
      {(top.length > 0 || qnas.length > 0) && <section className="sec sec-gray sec-slim hc-more">
        <div className="wrap">
          <div className="more-cols" data-reveal>
            {top.length > 0 && <div>
              <h3>많이 찾는 페이지</h3>
              <ul>{top.slice(0, 12).map((p) => <li key={p.slug}><Link href={pagePath(p)} prefetch={false}>{p.kw}</Link></li>)}</ul>
            </div>}
            {qnas.length > 0 && <div>
              <h3>질문별 자세한 답</h3>
              <ul>{qnas.map((x) => <li key={x.slug}><Link href={qnaPath(x)} prefetch={false}>{x.q}</Link></li>)}</ul>
              <Link className="btn-text" href="/qna/" prefetch={false}>질문 전체<IconArrow /></Link>
            </div>}
          </div>
        </div>
      </section>}

      <section className="hc-sec hc-dark hc-last" id="faq">
        <div className="wrap hc-end">
          <div data-reveal>
            <Head a="자주 묻는" b="질문" />
            <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}<i /></summary><p>{f.a}</p></details>)}</div>
          </div>
          <div data-reveal>
            <Head a="상담 전에" b="준비할 것" sub="아래 여섯 가지를 알면 통화 한 번으로 남은 절차가 정리됩니다." />
            <ol className="hc-prep">{PREP.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
            <Actions />
            <p className="hc-note">상담 무료 · 상담 내용 비밀 보장 · {CONTACT.hours}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
