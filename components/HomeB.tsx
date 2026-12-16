// 메인 시안 B — 밝은 버전. 시안 A(Home.tsx)와 내용·사실은 같고 구성만 다르다:
// 흰 히어로(글 + 액자 사진·기한 카드) → 절차 세 단계(선으로 이음) → 수치 구간 세 칸 → 사례(제목 왼쪽 고정 + 격자) → 파란 띠(준비할 것) → 후기(단 흘림) → 질문 + 상담 신청
import Link from 'next/link';
import { SVC, SVC_ORDER, WAYS, PREP, BANDS } from '../lib/svc';
import { BRAND, CONTACT, tel } from '../lib/site';
import { ADMIN_CASES, REVIEWS } from '../lib/photos';
import { Actions, CaseCard, CaseNote, IconArrow, Inquiry } from './Common';
import { FAQ } from './Home';

const Head = ({ eye, title, sub }: { eye: string; title: string; sub?: string }) => (
  <header className="hb-h" data-reveal><span>{eye}</span><h2>{title}</h2>{sub && <p>{sub}</p>}</header>
);

export function HomeB() {
  return (
    <main className="hb">
      <Link className="sian" href="/" prefetch={false}>시안 A 보기 (어두운 버전)</Link>

      <section className="hb-hero">
        <div className="wrap hb-hero-in">
          <div>
            <p className="hb-eye">음주운전 면허취소·정지 구제 전문</p>
            <h1>음주운전 <em>면허취소 구제</em><span>이의신청·행정심판을 행정사가 준비합니다</span></h1>
            <p className="hb-lead">처분 통지서를 받은 날부터 기한이 흐릅니다. 수치와 전력, 생계 사정을 듣고 남은 기한 안에 할 수 있는 절차부터 확인해 드립니다.</p>
            <Actions />
            <p className="hb-fine">상담 무료 · 상담 내용 비밀 보장 · {CONTACT.hours}</p>
          </div>
          <figure className="hb-photo">
            <img src="/img/hero.webp" alt={`${BRAND} 음주운전 면허취소 구제 상담`} width={1920} height={1080} />
            <figcaption>
              <b>처분을 다툴 수 있는 기한</b>
              <dl>
                <div><dt>이의신청</dt><dd>처분일부터 <strong>60일</strong></dd></div>
                <div><dt>행정심판</dt><dd>안 날부터 <strong>90일</strong></dd></div>
              </dl>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="hb-sec hb-pale" id="ways">
        <div className="wrap">
          <Head eye="절차" title="음주운전 면허 구제 방식 세 가지" sub="처분을 다투는 절차는 기한과 내는 곳이 서로 다릅니다." />
          <ol className="hb-steps">
            {WAYS.map((w, i) => (
              <li key={w.name} data-reveal>
                <span className="hb-step-no">{i + 1}</span>
                <h3>{w.name}</h3>
                <p>{w.what}</p>
                <dl><div><dt>기한</dt><dd>{w.term}</dd></div><div><dt>내는 곳</dt><dd>{w.to}</dd></div></dl>
              </li>
            ))}
          </ol>
          <p className="hb-note">행정사는 이의신청서와 행정심판 청구서의 작성·제출을 맡습니다. 형사 재판의 변론은 변호사가 합니다.</p>
        </div>
      </section>

      <section className="hb-sec" id="bands">
        <div className="wrap">
          <Head eye="기준" title="혈중알코올농도별 처분 기준" sub="초범이고 사고가 없는 경우입니다. 전력이나 사고가 있으면 기준이 달라집니다." />
          <ol className="hb-bands">
            {BANDS.map((b) => (
              <li key={b.range} data-reveal>
                <h3>{b.range}</h3>
                <b>{b.lic}</b>
                <dl><div><dt>형사처벌 범위</dt><dd>{b.crime}</dd></div><div><dt>결격기간</dt><dd>{b.ban}</dd></div></dl>
              </li>
            ))}
          </ol>
          <p className="hb-note">도로교통법 제148조의2, 시행규칙 별표 28, 법 제82조</p>
          <ul className="hb-links" data-reveal>
            {SVC_ORDER.map((k) => <li key={k}><Link href={`/service/${k}/`} prefetch={false}><b>{SVC[k].name}</b><span>{SVC[k].one}</span><IconArrow /></Link></li>)}
          </ul>
        </div>
      </section>

      <section className="hb-sec hb-pale" id="cases">
        <div className="wrap hb-split">
          <div className="hb-side">
            <Head eye="사례" title="행정심판 결과 문서" sub="중앙행정심판위원회 재결서입니다. 면허취소 처분이 정지 110일로 바뀐 사건들입니다." />
            <CaseNote />
          </div>
          <div className="cases cases-3">{ADMIN_CASES.slice(0, 6).map((c) => <CaseCard key={c.id} c={c} />)}</div>
        </div>
      </section>

      <section className="hb-band">
        <div className="wrap">
          <div className="hb-band-top" data-reveal>
            <h2>상담 전에 준비할 것</h2>
            <a href={tel}>{CONTACT.phone}</a>
          </div>
          <ol className="hb-prep reveal-group">{PREP.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
        </div>
      </section>

      <section className="hb-sec" id="reviews">
        <div className="wrap">
          <Head eye="후기" title="의뢰인 이용 후기" sub="의뢰인이 카카오톡으로 보내 주신 메시지입니다." />
          <div className="reviews">
            {REVIEWS.map((r) => (
              <figure key={r.file} data-reveal>
                <img src={`/img/${r.file}`} alt={`의뢰인 카카오톡 후기 - ${r.tag}, ${r.author}`} width={r.w} height={r.h} loading="lazy" />
                <figcaption><b>{r.author}</b><small>{r.tag}</small></figcaption>
              </figure>
            ))}
          </div>
          <p className="hb-note">※ 개인정보 보호를 위해 이름과 일부 내용은 가렸습니다. 결과는 사건마다 다릅니다.</p>
        </div>
      </section>

      <section className="hb-sec hb-pale" id="faq">
        <div className="wrap hb-end">
          <div data-reveal>
            <Head eye="질문" title="자주 묻는 질문" />
            <div className="faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}<i /></summary><p>{f.a}</p></details>)}</div>
          </div>
          <div data-reveal>
            <Head eye="상담" title="음주운전 면허 구제 상담 신청" sub="통지서를 받은 날짜와 측정 수치를 적어 주시면 남은 기한부터 확인합니다." />
            <Inquiry />
          </div>
        </div>
      </section>
    </main>
  );
}
