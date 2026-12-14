// 메인 — 원 사이트 seulgi24.co.kr 순서: 히어로(24시간 상담) → 구제 방식 → 처분 기준 → 구제 사례 → 이용 후기 → 주제·지역 → FAQ → 상담 신청 → 사무소 정보
// 사실 근거: FACTS.md(법제처 원문). 사례·후기는 원 사이트에 실린 것만. 구제율·승소율 같은 수치와 결과 보장 표현 없음.
import type { Metadata } from 'next';
import Link from 'next/link';
import { OPEN_PAGES, SIDO, cityPath, openCities, pagePath, pageEncodedPath } from '../lib/data';
import { SVC, SVC_ORDER, WAYS, PREP, BANDS } from '../lib/svc';
import { getQnas, qnaPath } from '../lib/qna';
import { BRAND, CONTACT, OFFICE, shareMeta, tel } from '../lib/site';
import { faqJsonLd, itemListJsonLd } from '../lib/jsonld';
import { CASES, REVIEWS } from '../lib/photos';
import { Actions, CaseCard, CaseNote, IconArrow, Inquiry, JsonLd, SectionHead } from './Common';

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

const FAQ = [
  { q: '행정사와 변호사는 무엇이 다른가요?', a: '면허취소와 면허정지 같은 행정처분에 대한 이의신청과 행정심판 서류는 행정사가 맡는 일입니다. 벌금과 징역 같은 형사 사건의 변론은 변호사만 할 수 있어요. 저희는 행정사사무소이므로 면허 구제 절차를 맡고, 형사 재판이 걸린 부분은 변호사 상담을 받으시도록 안내합니다.' },
  { q: '이의신청과 행정심판은 언제까지 해야 하나요?', a: '이의신청은 처분을 받은 날부터 60일 안에 주소지를 관할하는 시·도경찰청에 내야 합니다. 행정심판은 처분이 있음을 안 날부터 90일 안에 중앙행정심판위원회에 청구해요. 기한이 지나면 다툴 수 없으므로 통지서를 받은 날짜부터 확인합니다.' },
  { q: '혼자 이의신청서를 내도 되나요?', a: '이의신청과 행정심판은 본인이 직접 할 수 있는 절차입니다. 다만 생계 사정과 운전이 필요한 이유를 어떤 자료로 보여 주느냐에 따라 받아들여지는 무게가 달라져요. 저희는 그 서류의 작성과 제출을 맡습니다.' },
  { q: '면허취소가 정지로 바뀌면 어떻게 되나요?', a: '취소 처분이 감경되면 처분벌점 110점의 면허정지로 바뀝니다. 정지 기간이 끝나면 면허를 다시 따지 않고 운전할 수 있어요. 감경 여부는 수치와 전력, 사고 유무를 보고 정해지며 결과를 미리 약속할 수는 없습니다.' },
  { q: '비용은 어떻게 되나요?', a: '비용은 사건의 난이도와 진행하는 절차에 따라 달라집니다. 상담할 때 금액을 분명하게 안내해 드리고, 상담 자체는 무료예요.' },
  { q: '상담만 받아도 되나요?', a: '상담은 지금 사건이 어느 단계에 있고 어떤 절차가 남았는지 확인하는 자리입니다. 상담을 받았다고 맡겨야 하는 것은 아니에요. 전화와 카카오톡, 아래 신청 칸 가운데 편한 방법으로 남겨 주세요.' },
];

const no2 = (i: number) => String(i + 1).padStart(2, '0');

export function Home() {
  const qnas = getQnas().slice(0, 6);
  const top = OPEN_PAGES.slice(0, 30);

  return (
    <main className="home">
      <JsonLd data={[faqJsonLd(FAQ), itemListJsonLd(top.length ? top.map((p) => ({ name: p.kw, path: pageEncodedPath(p) })) : SVC_ORDER.map((k) => ({ name: SVC[k].name, path: `/service/${encodeURIComponent(k)}/` })))]} />

      <section className="hm-hero">
        <div className="hm-hero-bg"><img src="/img/city.webp" alt={`${BRAND} 음주운전 면허취소 구제 상담`} width={1672} height={941} /></div>
        <div className="wrap hm-hero-in">
          <div>
            <p className="eye">음주운전 면허취소·정지 구제 전문</p>
            <h1><span>음주운전 면허취소 구제</span>{' '}<span className="hero-sub">이의신청·행정심판을 행정사가 준비합니다</span></h1>
            <p className="hm-lead">처분 통지서를 받은 날부터 기한이 흐릅니다. 수치와 전력, 생계 사정을 듣고 남은 기한 안에 할 수 있는 절차부터 확인해 드립니다.</p>
            <Actions />
            <dl className="hero-specs">
              <div><dt>상담</dt><dd>{CONTACT.hours}</dd></div>
              <div><dt>이의신청</dt><dd>처분일부터 60일</dd></div>
              <div><dt>행정심판</dt><dd>안 날부터 90일</dd></div>
            </dl>
          </div>
          <Inquiry id="consult-top" />
        </div>
      </section>

      <section className="sec" id="ways">
        <div className="wrap">
          <SectionHead no="01" title="음주운전 면허 구제 방식 세 가지" sub="처분을 다투는 절차는 기한과 내는 곳이 서로 다릅니다." />
          <ol className="ways">
            {WAYS.map((w, i) => (
              <li key={w.name} data-reveal>
                <span className="ways-no">{no2(i)}</span>
                <h3>{w.name}</h3>
                <p>{w.what}</p>
                <dl><div><dt>기한</dt><dd>{w.term}</dd></div><div><dt>내는 곳</dt><dd>{w.to}</dd></div></dl>
              </li>
            ))}
          </ol>
          <p className="note">행정사는 이의신청서와 행정심판 청구서의 작성·제출을 맡습니다. 형사 재판의 변론은 변호사가 합니다.</p>
        </div>
      </section>

      <section className="sec sec-gray" id="bands">
        <div className="wrap">
          <SectionHead no="02" title="혈중알코올농도별 처분 기준" sub="초범이고 사고가 없는 경우입니다. 전력이나 사고가 있으면 기준이 달라집니다." />
          <div className="tbl" data-reveal><table>
            <caption>도로교통법 제148조의2, 시행규칙 별표 28, 법 제82조</caption>
            <thead><tr><th scope="col">혈중알코올농도</th><th scope="col">면허 처분</th><th scope="col">형사처벌 범위</th><th scope="col">결격기간</th></tr></thead>
            <tbody>{BANDS.map((b) => <tr key={b.range}><th scope="row">{b.range}</th><td>{b.lic}</td><td>{b.crime}</td><td>{b.ban}</td></tr>)}</tbody>
          </table></div>
          <ol className="jobs">
            {SVC_ORDER.map((k, i) => (
              <li key={k} data-reveal>
                <Link href={`/service/${k}/`} prefetch={false}>
                  <span className="jobs-no">{no2(i)}</span>
                  <span className="jobs-tx"><b>{SVC[k].name}</b><span>{SVC[k].one}</span><small>{SVC[k].gear}</small></span>
                  <IconArrow />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec" id="cases">
        <div className="wrap">
          <SectionHead no="03" title="음주운전 구제 사례" sub="행정심판 재결서와 처분 결과 문서입니다." />
          <div className="cases">{CASES.map((c) => <CaseCard key={c.id} c={c} />)}</div>
          <CaseNote />
        </div>
      </section>

      <section className="prep">
        <div className="wrap prep-in">
          <div data-reveal>
            <h2>상담 전에 준비할 것</h2>
            <p>아래 여섯 가지를 알면 통화 한 번으로 남은 절차가 정리됩니다.</p>
            <a className="prep-tel" href={tel}>{CONTACT.phone}</a>
          </div>
          <ol className="prep-list reveal-group">
            {PREP.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
          </ol>
        </div>
      </section>

      <section className="sec sec-gray" id="reviews">
        <div className="wrap">
          <SectionHead no="04" title="의뢰인 이용 후기" sub="의뢰인이 카카오톡으로 보내 주신 메시지입니다." />
          <div className="reviews">
            {REVIEWS.map((r) => (
              <figure key={r.file} data-reveal>
                <img src={`/img/${r.file}`} alt={`의뢰인 카카오톡 후기 - ${r.tag}, ${r.author}`} width={r.w} height={r.h} loading="lazy" />
                <figcaption><b>{r.author}</b><small>{r.tag}</small></figcaption>
              </figure>
            ))}
          </div>
          <p className="note">※ 개인정보 보호를 위해 이름과 일부 내용은 가렸습니다. 결과는 사건마다 다릅니다.</p>
        </div>
      </section>

      {openCities().length > 0 && <section className="sec sec-navy">
        <div className="wrap">
          <SectionHead no="05" title="지역별 음주운전 면허 구제" sub="주소지에 따라 처분청과 경찰서, 법원이 달라집니다." />
          <div className="regions">
            {SIDO.map((s) => { const cs = openCities(s); return cs.length > 0 && (
              <div key={s} data-reveal>
                <h3>{cs.includes(s) ? <Link href={cityPath(s)} prefetch={false}>{s}</Link> : s}</h3>
                <ul>{cs.filter((c) => c !== s).map((c) => <li key={c}><Link href={cityPath(c)} prefetch={false}>{c}</Link></li>)}</ul>
              </div>
            ); })}
          </div>
          <p><Link className="btn-text" href="/area/" prefetch={false}>지역 전체<IconArrow /></Link></p>
        </div>
      </section>}

      <section className="sec" id="faq">
        <div className="wrap">
          <SectionHead no="06" title="자주 묻는 질문" />
          <div className="faq">
            {FAQ.map((f) => <details key={f.q} data-reveal><summary>{f.q}<i /></summary><p>{f.a}</p></details>)}
          </div>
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
      </section>

      <section className="closing">
        <div className="wrap closing-in" data-reveal>
          <div>
            <h2>음주운전 면허 구제 상담 신청</h2>
            <p>상담은 무료이고 내용은 비밀로 지킵니다. 통지서를 받은 날짜와 측정 수치를 함께 적어 주시면 남은 기한부터 확인합니다.</p>
            <Actions />
            <dl className="office">
              <div><dt>상호</dt><dd>{BRAND}</dd></div>
              <div><dt>대표 행정사</dt><dd>{OFFICE.ceo}</dd></div>
              {OFFICE.regNo && <div><dt>행정사 등록번호</dt><dd>{OFFICE.regNo}</dd></div>}
              <div><dt>사업자등록번호</dt><dd>{OFFICE.bizNo}</dd></div>
              <div><dt>주소</dt><dd>{OFFICE.address}</dd></div>
            </dl>
          </div>
          <Inquiry />
        </div>
      </section>
    </main>
  );
}
