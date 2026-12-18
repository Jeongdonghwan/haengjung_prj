// 메인 시안 C — 검정 + 빨강(참고: thr-law.co.kr/drive, accident-tf.com). 내용·사실은 시안 A(Home.tsx)와 같고 구성만 다르다:
// 사진 히어로(굵은 제목 + 상담 신청 카드) → 결과 줄 목록 + 문서 레일 → 유형 카드 여섯 → 절차 세 칸 → 수치 구간 → 후기 → 질문 + 준비할 것
// 참고 사이트의 "실시간 상담 현황"·누적 건수·성공률 숫자는 행정사 광고 규정 때문에 싣지 않는다.
import Link from 'next/link';
import { SVC, SVC_ORDER, WAYS, PREP, BANDS } from '../lib/svc';
import { BRAND, CONTACT } from '../lib/site';
import { ADMIN_CASES, REVIEWS } from '../lib/photos';
import { Actions, CaseCard, CaseNote, IconArrow, Inquiry, Sian } from './Common';
import { FAQ } from './Home';

const no2 = (i: number) => String(i + 1).padStart(2, '0');
const Head = ({ a, b, sub }: { a: string; b: string; sub?: string }) => (
  <header className="hc-h" data-reveal><h2>{a} <em>{b}</em></h2>{sub && <p>{sub}</p>}</header>
);

export function HomeC() {
  return (
    <main className="hc">
      <Sian now="C" />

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
