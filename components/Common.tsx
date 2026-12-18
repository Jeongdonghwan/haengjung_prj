// 공통 UI — 원 사이트 seulgi24.co.kr 의 톤(남색·파랑·청록, Pretendard). 이모지 없이 선 아이콘.
import Link from 'next/link';
import { BRAND, CONTACT, OFFICE, UPDATED, tel } from '../lib/site';
import { SVC, SVC_ORDER } from '../lib/svc';
import { SIDO, openCities } from '../lib/data';
import { Case, CASE_NOTE } from '../lib/photos';

export const JsonLd = ({ data }: { data: object | object[] }) => (
  <>{(Array.isArray(data) ? data : [data]).map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, '<') }} />)}</>
);

export const Svg = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
export const IconPhone = () => <Svg d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />;
export const IconChat = () => <Svg d="M21 11.5a8.4 8.4 0 0 1-9 8.3 9 9 0 0 1-3.6-.8L3 20.5l1.6-4.6A8.3 8.3 0 1 1 21 11.5z" />;
export const IconArrow = () => <Svg d="M5 12h14M13 6l6 6-6 6" size={16} />;

// 주 행동: 전화(번호를 버튼 글자로) + 카카오톡 상담 + 상담 신청(문의창으로)
export const Call = ({ label = '전화 상담' }: { label?: string }) => (
  <a className="btn-call" href={tel}><IconPhone /><span><small>{label}</small><b>{CONTACT.phone}</b></span></a>
);
export const Kakao = () => <a className="btn-kakao" href={CONTACT.kakao} target="_blank" rel="noopener noreferrer"><IconChat />카톡 상담</a>;
export const Actions = ({ children }: { children?: React.ReactNode }) => (
  <div className="actions"><Call /><Kakao />{children}</div>
);

// 구제 결과 문서 카드 — 원 사이트와 같은 구성(분류 · 도장 · 결과)
export const CaseCard = ({ c, kw, lazy = true }: { c: Case; kw?: string; lazy?: boolean }) => (
  <figure className="case">
    <img src={`/img/${c.file}`} alt={`${kw ? `${kw} ` : ''}구제 결과 문서 - ${c.situation}, ${c.outcome}`} width={c.w} height={c.h} loading={lazy ? 'lazy' : undefined} />
    <span className="case-cat">{c.category}</span>
    <b className="case-stamp" aria-hidden="true">{c.stamp}</b>
    <figcaption><small>{c.strategy}</small><b>{c.outcome}</b></figcaption>
  </figure>
);
// 시안 전환 버튼 — 시안을 정하면 지운다
const SIAN = [['A', '/', '어두운 남색'], ['B', '/sian-b/', '밝은'], ['C', '/sian-c/', '검정·빨강']] as const;
export const Sian = ({ now }: { now: 'A' | 'B' | 'C' }) => (
  <nav className="sian" aria-label="시안 전환">{SIAN.filter(([k]) => k !== now).map(([k, href, tone]) => <a key={k} href={href}>시안 {k} 보기 ({tone})</a>)}</nav>
);
export const CaseNote = () => <p className="note">※ {CASE_NOTE}</p>;

// 하위 페이지 머리 — 짙은 남색 면(도시 야경 사진 위)
export const PhotoTop = ({ children, className = '', alt = '' }: { children: React.ReactNode; className?: string; alt?: string }) => (
  <section className={`ptop ${className}`}>
    <div className="ptop-bg"><img src="/img/city.webp" alt={alt || `${BRAND} 음주운전 면허취소 구제 상담`} width={1672} height={941} /></div>
    <div className="wrap ptop-in">{children}</div>
  </section>
);

// 섹션 머리: 작은 영문 라벨(금색) + 제목 + 설명, 가운데 정렬 — 원 사이트와 같은 머리
export const SectionHead = ({ eye, title, sub }: { eye: string; title: React.ReactNode; sub?: string }) => (
  <header className="sh" data-reveal>
    <span className="sh-eye">{eye}</span>
    <h2>{title}</h2>
    {sub && <p>{sub}</p>}
  </header>
);

// 상담 신청 — 글자만 있는 폼. 전송은 app/layout.tsx 의 짧은 스크립트가 /api/inquiry(server/inquiry.py — 저장만, 어드민 /api/inquiry/admin)로 보낸다
export const Inquiry = ({ id = 'consult' }: { id?: string }) => (
  <form className="inq" id={id} data-inquiry noValidate>
    <div className="inq-row">
      <label>이름<input name="name" autoComplete="name" placeholder="성함" required /></label>
      <label>연락처<input name="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="휴대폰 번호" required /></label>
    </div>
    <label>처분유형 (선택)
      <select name="kind" defaultValue=""><option value="">선택</option><option>면허취소</option><option>면허정지</option><option>측정거부</option><option>음주사고</option><option>아직 모름</option></select>
    </label>
    <label>상세내용 (선택)<textarea name="message" rows={3} placeholder="통지서를 받은 날짜, 측정 수치 등" /></label>
    <input name="website" tabIndex={-1} autoComplete="off" className="inq-hp" aria-hidden="true" />
    <label className="inq-agree"><input type="checkbox" name="agree" required /><span>[필수] 개인정보 수집·이용에 동의합니다. <Link href="/about/#privacy" prefetch={false}>안내 보기</Link></span></label>
    <button type="submit" className="inq-send">무료 상담 신청하기</button>
    <p className="inq-msg" role="status" aria-live="polite" />
    <p className="inq-note">상담 무료 · 비밀 보장 · 선임 의무 없음 · 연중무휴</p>
  </form>
);

const NAV = [['/service/', '구제 안내'], ['/area/', '지역별'], ['/qna/', 'Q&A'], ['/about/', '사무소 소개']] as const;

export const Header = () => (
  <header className="site-header">
    <div className="wrap header-inner">
      <Link href="/" className="logo" aria-label={`${BRAND} 홈`} prefetch={false}>
        <img className="logo-img" src="/img/logo-white.png" alt={`${BRAND} 로고`} width={424} height={336} />
        <span className="logo-text"><b><span>행정사사무소</span> 슬기</b><small>ADMINISTRATIVE ATTORNEYS OFFICE</small></span>
      </Link>
      <nav className="nav" aria-label="주 메뉴">
        {NAV.map(([h, t]) => h !== '/service/' ? <Link key={h} href={h} className="hide-m" prefetch={false}>{t}</Link> : (
          <div key={h} className="nav-dd hide-m">
            <Link href={h} prefetch={false}>{t}</Link>
            <div className="nav-sub">
              {SVC_ORDER.map((k) => <Link key={k} href={`/service/${k}/`} prefetch={false}>{SVC[k].name}</Link>)}
            </div>
          </div>
        ))}
        <a href={tel} className="nav-tel" aria-label={`전화 ${CONTACT.phone}`}><IconPhone /><span>{CONTACT.phone}</span></a>
        <a href="/#consult" className="nav-call hide-m">무료 상담</a>
      </nav>
    </div>
    <nav className="wrap nav-m" aria-label="모바일 메뉴">
      {NAV.map(([h, t]) => <Link key={h} href={h} prefetch={false}>{t}</Link>)}
    </nav>
  </header>
);

// 바닥글 지역 줄 — 시·도만, 시·군은 /area/ 허브에
const openSido = SIDO.filter((x) => openCities(x).length > 0);

export const Footer = () => (
  <footer className="site-footer">
    <div className="wrap foot-grid">
      <div>
        <strong className="foot-brand">{BRAND}</strong>
        <p>음주운전 면허취소·정지 행정구제(이의신청·행정심판·집행정지)를 전문으로 하는 행정사사무소입니다.</p>
        <p className="foot-ad">※ 본 페이지는 광고이며, 상담 결과는 사건별 사실관계에 따라 다를 수 있습니다. 행정사는 형사 사건의 변론을 하지 않습니다.</p>
      </div>
      <dl className="foot-info">
        <div><dt>전화</dt><dd><a href={tel}>{CONTACT.phone}</a> · {CONTACT.hours}</dd></div>
        <div><dt>이메일</dt><dd>{CONTACT.email}</dd></div>
        <div><dt>사무소</dt><dd>대표 행정사 {OFFICE.ceo}{OFFICE.regNo && ` · 행정사 등록번호 ${OFFICE.regNo}`} · 사업자등록번호 {OFFICE.bizNo}<br />{OFFICE.address}</dd></div>
        <div><dt>메뉴</dt><dd><Link href="/about/" prefetch={false}>사무소 소개</Link> · <Link href="/service/" prefetch={false}>구제 안내</Link> · <Link href="/area/" prefetch={false}>지역별</Link> · <Link href="/qna/" prefetch={false}>자주 묻는 질문</Link> · <Link href="/blog/" prefetch={false}>글</Link> · <a href="/rss.xml">RSS</a></dd></div>
      </dl>
    </div>
    {openSido.length > 0 && <p className="wrap foot-area">지역별 안내: {openSido.map((x, i) => <span key={x}>{i > 0 && ' · '}<Link href={`/area/#${x}`} prefetch={false}>{x}</Link></span>)}</p>}
    <div className="wrap foot-bottom">© {new Date().getFullYear()} {BRAND} · 최종 수정 <time dateTime={UPDATED}>{UPDATED}</time></div>
  </footer>
);

// 하단 고정 바 — 전화·카톡
export const StickyBar = () => (
  <div className="sticky-bar"><Call label="무료 전화 상담" /><Kakao /></div>
);
