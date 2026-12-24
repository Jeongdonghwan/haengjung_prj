import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Header, Footer, StickyBar, JsonLd } from '../components/Common';
import Motion from '../components/Motion';
import { businessJsonLd, webSiteJsonLd } from '../lib/jsonld';
import { CONTACT, SITE_URL, SITE_NAME, NAVER_VERIFY, GOOGLE_VERIFY } from '../lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s` },
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  verification: { google: GOOGLE_VERIFY || undefined, other: NAVER_VERIFY ? { 'naver-site-verification': NAVER_VERIFY } : undefined },
};

export const viewport: Viewport = { themeColor: '#0d1b36', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <JsonLd data={[businessJsonLd(), webSiteJsonLd()]} />
        <Header />
        {children}
        <Footer />
        <StickyBar />
        {/* 상담 신청이 접수되면 뜨는 확인 창 — 위 submit 스크립트가 연다 */}
        <dialog id="inq-done" className="inq-done">
          <b>상담 신청이 접수되었습니다</b>
          <p>남겨 주신 연락처로 확인 후 빠르게 연락드리겠습니다. 급하시면 전화 주세요.</p>
          <a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a>
          <form method="dialog"><button>확인</button></form>
        </dialog>
        <Motion />
        <script dangerouslySetInnerHTML={{ __html: "document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'',k=h.indexOf('tel:')===0?'tel':/open\.kakao/.test(h)?'kakao':'';if(k&&navigator.sendBeacon)navigator.sendBeacon('/_t?e='+k+'&p='+encodeURIComponent(location.pathname))},true)" }} />
        <script dangerouslySetInnerHTML={{ __html: "document.addEventListener('submit',function(e){var f=e.target;if(!f.matches||!f.matches('[data-inquiry]'))return;e.preventDefault();var m=f.querySelector('.inq-msg'),v=function(n){return(f.elements[n].value||'').trim()},ph=v('phone').replace(/\\D/g,'');if(!v('name')||!/^01[016789]\\d{7,8}$/.test(ph)){m.textContent='이름과 휴대폰 번호를 확인해 주세요.';return}if(!f.elements.agree.checked){m.textContent='개인정보 수집·이용에 동의해 주세요.';return}var b=f.querySelector('button');b.disabled=true;fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:('이름 '+v('name')+' / '+(v('kind')||'유형 미정')+' / '+v('message')).slice(0,160),phone:ph,website:v('website')})}).then(function(r){if(!r.ok)throw 0;f.reset();m.textContent='';var d=document.getElementById('inq-done');d.showModal?d.showModal():(m.textContent='접수되었습니다. 확인 후 빠르게 연락드리겠습니다.')}).catch(function(){m.textContent='전송하지 못했습니다. 전화 " + CONTACT.phone + " 으로 연락해 주세요.'}).then(function(){b.disabled=false})})" }} />
      </body>
    </html>
  );
}
