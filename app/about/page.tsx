import type { Metadata } from 'next';
import Link from 'next/link';
import { breadcrumbJsonLd } from '../../lib/jsonld';
import { BRAND, CONTACT, OFFICE, UPDATED, shareMeta, tel } from '../../lib/site';
import { SVC, SVC_ORDER, WAYS } from '../../lib/svc';
import { Actions, JsonLd, PhotoTop } from '../../components/Common';

const TITLE = `${BRAND} 소개 | 음주운전 면허취소 구제 행정사`;
const DESC = `${BRAND}는 음주운전 면허취소·정지 이의신청과 행정심판 서류를 맡는 행정사사무소입니다. 대표 행정사 ${OFFICE.ceo}. 24시간 상담 ${CONTACT.phone}`;
export const metadata: Metadata = {
  title: TITLE, description: DESC, alternates: { canonical: '/about/' },
  ...shareMeta('home', `${BRAND} 소개`, { title: TITLE, description: DESC, url: '/about/' }),
};

// 근거: 원 사이트 seulgi24.co.kr 의 사무소 표기와 개인정보 안내, FACTS.md
export default function About() {
  return (
    <main>
      <JsonLd data={breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '사무소 소개', path: '/about/' }])} />
      <PhotoTop className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link href="/" prefetch={false}>홈</Link><span>/</span><span>사무소 소개</span></nav>
        <h1 className="page-title">{BRAND} 소개</h1>
        <p className="page-lead">음주운전으로 받은 면허취소·면허정지 처분의 이의신청과 행정심판 서류를 맡는 행정사사무소입니다.</p>
      </PhotoTop>
      <section className="sec">
        <div className="wrap prose">
          <h2>하는 일</h2>
          <p className="prose-p">운전면허 처분은 형사처벌과 따로 진행되는 행정처분입니다. 저희는 이 처분을 다투는 이의신청서와 행정심판 청구서, 집행정지 신청서를 작성하고 제출하는 일을 합니다. 벌금과 징역이 걸린 형사 재판의 변론은 변호사가 하는 일이라 저희가 맡지 않습니다.</p>
          <dl className="info">
            {WAYS.map((w) => <div key={w.name}><dt>{w.name}</dt><dd>{w.what} 기한은 {w.term}, 내는 곳은 {w.to}입니다.</dd></div>)}
          </dl>
          <h2>다루는 주제</h2>
          <ul className="about-list">
            {SVC_ORDER.map((k) => <li key={k}><Link href={`/service/${k}/`} prefetch={false}>{SVC[k].name}</Link> — {SVC[k].one}</li>)}
          </ul>
          <h2>사무소 정보</h2>
          <dl className="info">
            <div><dt>상호</dt><dd>{BRAND}</dd></div>
            <div><dt>대표 행정사</dt><dd>{OFFICE.ceo}</dd></div>
            {OFFICE.regNo && <div><dt>행정사 등록번호</dt><dd>{OFFICE.regNo}</dd></div>}
            <div><dt>사업자등록번호</dt><dd>{OFFICE.bizNo}</dd></div>
            <div><dt>주소</dt><dd>{OFFICE.address}</dd></div>
            <div><dt>전화</dt><dd><a href={tel}>{CONTACT.phone}</a> · {CONTACT.hours}</dd></div>
            <div><dt>이메일</dt><dd>{CONTACT.email}</dd></div>
            <div><dt>상담 지역</dt><dd>전국 · <Link href="/area/" prefetch={false}>지역별 보기</Link></dd></div>
          </dl>
          <h2>이 사이트의 글</h2>
          <p className="prose-p">처분 기준과 기한은 도로교통법과 같은 법 시행규칙 별표 28, 행정심판법의 법제처 원문을 확인해 적었습니다. 지역별 관할 기관은 경찰청과 법원, 한국도로교통공단의 공개 자료를 따랐습니다. 법령은 바뀔 수 있고 결과는 사건마다 다르므로, 실제 사건은 통지서를 놓고 상담으로 확인해야 합니다. 이 사이트는 광고이며 결과를 보장하지 않습니다.</p>
          <h2 id="privacy">개인정보 수집·이용 안내</h2>
          <dl className="info">
            <div><dt>수집 항목</dt><dd>이름, 연락처(휴대폰 번호), 처분유형과 상세내용(선택 입력)</dd></div>
            <div><dt>수집·이용 목적</dt><dd>상담 신청 접수 및 상담 진행, 상담 결과 안내</dd></div>
            <div><dt>보유·이용 기간</dt><dd>상담 완료 후 1년간 보관 후 지체 없이 파기합니다. 동의 철회를 요청하시면 즉시 파기합니다.</dd></div>
            <div><dt>동의 거부 권리</dt><dd>개인정보 수집·이용 동의를 거부할 권리가 있습니다. 다만 동의하지 않으시면 상담 신청이 제한될 수 있습니다.</dd></div>
          </dl>
          <p className="x-updated">최종 수정 <time dateTime={UPDATED}>{UPDATED}</time></p>
          <Actions />
        </div>
      </section>
    </main>
  );
}
