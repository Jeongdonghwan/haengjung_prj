"""행정사사무소 슬기 상담 신청 받기 + 어드민 목록 (표준 라이브러리만, 문자 알림 없음).

사이트(정적 파일)와 같은 서버에서 돈다. nginx 가 /api/inquiry 로 시작하는 주소를 127.0.0.1:PORT 로 넘긴다(X-Real-IP 붙여서).
  POST /api/inquiry        {message, phone, website(허니팟)} → DATA 파일에 한 줄(JSON)로 쌓는다
  GET  /api/inquiry/admin  로그인 화면 → 로그인하면 어드민 목록 (아이디 admin, 비밀번호 = ADMIN_PW). 로그인은 쿠키(12시간)로 유지
  POST /api/inquiry/admin/login · /logout   로그인 화면의 폼
  POST /api/inquiry/admin/password  어드민 화면의 비밀번호 변경 칸(new, new2) → DATA 옆 admin_pw.json 에 해시로 저장. 이 파일이 있으면 ADMIN_PW 대신 쓴다
     (비밀번호를 잊으면 서버에서 admin_pw.json 을 지운다 → /etc/seulgi-inquiry.env 의 ADMIN_PW 로 돌아간다)
설정은 /etc/seulgi-inquiry.env (systemd EnvironmentFile):
  ADMIN_PW=<비밀번호 — 없으면 어드민이 열리지 않는다>   PORT=8321   DATA=/var/lib/seulgi-inquiry/inquiries.jsonl
자체 점검: python3 inquiry.py --test
"""
import hashlib, hmac, html, json, os, re, secrets, sys, time
from urllib.parse import parse_qs, urlsplit
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAX_BYTES = 600
PER_IP, WINDOW = 3, 600   # IP 하나당 10분에 3건
_hits = {}                # ponytail: 메모리 카운터 — 재시작하면 초기화, 스팸이 심해지면 nginx limit_req 로
DATA = lambda: os.environ.get('DATA', '/var/lib/seulgi-inquiry/inquiries.jsonl')
KEEP_DAYS = 365           # 개인정보 안내: 상담 완료 후 1년 보관 → 목록을 볼 때 1년 지난 줄은 지운다


def check(body):
    """입력 검사. 문제 있으면 오류 문구, 없으면 None."""
    msg = str(body.get('message', '')).strip()
    phone = re.sub(r'\D', '', str(body.get('phone', '')))
    if not msg: return '문의 내용 없음'
    if len(msg.encode('utf-8')) > MAX_BYTES: return '문의 내용이 너무 김'
    if not re.fullmatch(r'01[016789]\d{7,8}', phone): return '휴대폰 번호 형식'
    return None


def limited(ip, now=None, per=PER_IP):
    now = now or time.time()
    recent = [t for t in _hits.get(ip, []) if now - t < WINDOW]
    _hits[ip] = recent if len(recent) >= per else recent + [now]
    return len(recent) >= per


def save(body, ip, now=None):
    p = re.sub(r'\D', '', str(body['phone']))
    row = {'t': time.strftime('%Y-%m-%d %H:%M', time.localtime(now)), 'phone': f'{p[:3]}-{p[3:-4]}-{p[-4:]}', 'message': str(body['message']).strip(), 'ip': ip}
    os.makedirs(os.path.dirname(DATA()) or '.', exist_ok=True)
    with open(DATA(), 'a', encoding='utf-8') as f:
        f.write(json.dumps(row, ensure_ascii=False) + '\n')


def rows(today=None):
    """저장된 문의(최신 먼저). 보관 기간이 지난 줄은 파일에서도 지운다."""
    try: lines = [json.loads(x) for x in open(DATA(), encoding='utf-8') if x.strip()]
    except FileNotFoundError: return []
    cut = time.strftime('%Y-%m-%d', time.localtime((today or time.time()) - KEEP_DAYS * 86400))
    keep = [r for r in lines if r['t'][:10] >= cut]
    if len(keep) != len(lines):
        with open(DATA(), 'w', encoding='utf-8') as f:
            f.writelines(json.dumps(r, ensure_ascii=False) + '\n' for r in keep)
    return keep[::-1]


PW_FILE = lambda: os.path.join(os.path.dirname(DATA()) or '.', 'admin_pw.json')
PW_MIN = 8
_kdf = lambda pw, salt: hashlib.pbkdf2_hmac('sha256', pw.encode(), salt, 200_000).hex()


def set_pw(new):
    """어드민에서 바꾼 비밀번호를 해시로 저장. 문제 있으면 오류 문구, 없으면 None."""
    if len(new) < PW_MIN: return f'비밀번호는 {PW_MIN}자 이상이어야 합니다.'
    salt = os.urandom(16)
    tmp = PW_FILE() + '.tmp'
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f: json.dump({'salt': salt.hex(), 'hash': _kdf(new, salt)}, f)
    os.replace(tmp, PW_FILE())
    return None


def authed(user, got):
    if user != 'admin': return False
    try: saved = json.load(open(PW_FILE()))
    except FileNotFoundError: saved = None
    if saved: return hmac.compare_digest(_kdf(got, bytes.fromhex(saved['salt'])), saved['hash'])
    pw = os.environ.get('ADMIN_PW', '')
    return bool(pw) and hmac.compare_digest(got.encode(), pw.encode())


SESSION_HOURS = 12
_sessions = {}            # ponytail: 메모리 세션 — 서버를 재시작하면 다시 로그인, 관리자가 여럿이 되면 파일로


def login(now=None):
    tok = secrets.token_urlsafe(32)
    _sessions[tok] = (now or time.time()) + SESSION_HOURS * 3600
    return tok


def logged_in(cookie, now=None):
    m = re.search(r'(?:^|;\s*)sid=([\w-]+)', cookie or '')
    return bool(m) and _sessions.get(m.group(1), 0) > (now or time.time())


CSS = """<style>
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;font:15px/1.6 Pretendard,-apple-system,'Segoe UI','Malgun Gothic',sans-serif;color:#111114;background:#f4f4f6}
a{color:inherit}h1,h2,p{margin:0}
input{width:100%;padding:12px 14px;font:inherit;font-size:16px;color:inherit;background:#fff;border:1px solid #d9d9de;border-radius:4px}
input:focus{outline:2px solid #c8161d;outline-offset:0}
button{padding:12px 18px;font:inherit;font-weight:700;color:#fff;background:#c8161d;border:0;border-radius:4px;cursor:pointer}
button:hover{background:#9d0f15}
.note{padding:11px 14px;font-size:14.5px;font-weight:600;color:#9d0f15;background:#fdecec;border-left:3px solid #c8161d}
.dark{min-height:100vh;display:grid;place-items:center;padding:24px;background:#0b0b0c;color:#fff}
.login{width:100%;max-width:380px;display:grid;gap:14px;padding:36px 30px;background:#161616;border:1px solid #2c2c2e;border-radius:4px}
.login small{font-size:12px;font-weight:700;letter-spacing:.14em;color:#c8161d}
.login h1{margin:-8px 0 10px;font-size:25px;letter-spacing:-.03em}
.login label{display:grid;gap:6px;font-size:13.5px;font-weight:600;color:#b9b9be}
.login input{color:#fff;background:#0b0b0c;border-color:#3a3a3d}
.login button{margin-top:6px;padding:14px;font-size:16px}
.login .note{color:#ff8a8e;background:#2a1113}
.bar{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px 28px;background:#0b0b0c;color:#fff}
.bar b{font-size:17px;letter-spacing:-.02em}.bar b span{color:#c8161d}
.bar nav{display:flex;align-items:center;gap:18px;font-size:14px}
.bar a{color:#c9c9ce;text-decoration:none}.bar a:hover{color:#fff}
.bar button{padding:8px 14px;font-size:14px;background:transparent;border:1px solid #3a3a3d}.bar button:hover{background:#1c1c1e}
main{max-width:1180px;margin:0 auto;padding:32px 28px 80px;display:grid;gap:22px}
.sum{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px}.sum h1{white-space:nowrap}.sum h1{font-size:27px;letter-spacing:-.03em}.sum h1 em{font-style:normal;color:#c8161d}.sum span{font-size:14px;color:#77777e}
.box{background:#fff;border:1px solid #e4e4e7;border-radius:4px;overflow:hidden}
table{width:100%;border-collapse:collapse}
th{padding:12px 16px;font-size:13px;font-weight:700;text-align:left;color:#66666c;background:#fafafb;border-bottom:1px solid #e4e4e7;white-space:nowrap}
td{padding:15px 16px;vertical-align:top;border-bottom:1px solid #efeff1}
tr:last-child td{border-bottom:0}tbody tr:hover{background:#fafafb}
.t{white-space:nowrap;font-size:13.5px;color:#77777e;font-variant-numeric:tabular-nums}
.who{white-space:nowrap;font-weight:700}
.tel{white-space:nowrap;font-weight:700;color:#c8161d;text-decoration:none;font-variant-numeric:tabular-nums}.tel:hover{text-decoration:underline}
.kind{display:inline-block;padding:2px 8px;font-size:12.5px;font-weight:700;white-space:nowrap;color:#9d0f15;background:#fdecec;border-radius:3px}
.msg{min-width:220px;white-space:pre-wrap;overflow-wrap:anywhere}
.empty{padding:64px 20px;text-align:center;color:#77777e}
details.box{overflow:visible}summary{padding:15px 18px;font-weight:700;cursor:pointer}
.pw{display:grid;gap:10px;max-width:360px;padding:4px 18px 20px}.pw button{justify-self:start}
@media(max-width:720px){.bar{padding:12px 16px}main{padding:22px 14px 60px}.bar nav a{display:none}
 thead{display:none}table,tbody,tr,td{display:block}tr{padding:14px 16px;border-bottom:1px solid #efeff1}tr:last-child{border-bottom:0}
 td{padding:0;border:0}td.t{float:right}td.who,td.k{display:inline-block;margin-right:8px}td.msg{margin-top:8px;min-width:0}td.p{margin-top:4px}.tel{font-size:17px}}
</style>"""
HEAD = "<!doctype html><html lang=ko><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><meta name=robots content=noindex><title>상담 신청 어드민 | 행정사사무소 슬기</title>" + CSS


def login_page(note=''):
    return (HEAD + "<body class=dark><form class=login method=post action=/api/inquiry/admin/login><small>ADMIN</small><h1>행정사사무소 슬기<br>상담 신청 관리</h1>"
            + (f"<p class=note>{html.escape(note)}</p>" if note else '')
            + "<label>아이디<input name=user value=admin required autocomplete=username></label>"
            "<label>비밀번호<input type=password name=pw required autofocus autocomplete=current-password></label><button>로그인</button></form>")


def split_msg(m):
    """사이트 폼이 보내는 '이름 ○ / 유형 / 내용' 을 (이름, 유형, 내용)으로. 그 꼴이 아니면 내용만."""
    a = m.split(' / ', 2)
    return (a[0][3:], a[1], a[2]) if len(a) == 3 and a[0].startswith('이름 ') else ('', '', m)


def page(rs, note=''):
    e = html.escape
    def tr(r):
        who, kind, msg = split_msg(r['message'])
        return (f"<tr><td class=t>{e(r['t'])}</td><td class=who>{e(who)}</td><td class=p><a class=tel href='tel:{e(r['phone'])}'>{e(r['phone'])}</a></td>"
                f"<td class=k>{f'<span class=kind>{e(kind)}</span>' if kind else ''}</td><td class=msg>{e(msg)}</td></tr>")
    today = sum(r['t'][:10] == time.strftime('%Y-%m-%d') for r in rs)
    table = (f"<table><thead><tr><th>접수</th><th>이름</th><th>연락처</th><th>처분유형</th><th>내용</th></tr></thead><tbody>{''.join(map(tr, rs))}</tbody></table>"
             if rs else "<p class=empty>아직 들어온 상담 신청이 없습니다.</p>")
    return (HEAD + "<body><header class=bar><b>행정사사무소 슬기 <span>상담 신청</span></b><nav><a href=/ target=_blank rel=noopener>사이트 보기</a>"
            "<form method=post action=/api/inquiry/admin/logout><button>로그아웃</button></form></nav></header><main>"
            f"<div class=sum><h1>상담 신청 <em>{len(rs)}</em>건</h1><span>오늘 {today}건 · 최근 접수 순 · 1년 지나면 자동 삭제</span></div>"
            f"{f'<p class=note>{e(note)}</p>' if note else ''}<div class=box>{table}</div>"
            f"<details class=box{' open' if note else ''}><summary>비밀번호 변경</summary><form class=pw method=post action=/api/inquiry/admin/password>"
            f"<input type=password name=new placeholder='새 비밀번호 ({PW_MIN}자 이상)' minlength={PW_MIN} required autocomplete=new-password>"
            "<input type=password name=new2 placeholder='새 비밀번호 다시' required autocomplete=new-password><button>바꾸기</button></form></details></main>")


class H(BaseHTTPRequestHandler):
    def _out(self, code, data, ctype='application/json; charset=utf-8', extra=()):
        data = data if isinstance(data, bytes) else json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        for k, v in (('Content-Type', ctype), ('Content-Length', str(len(data))), ('Cache-Control', 'no-store'), *extra): self.send_header(k, v)
        self.end_headers(); self.wfile.write(data)

    def _ip(self): return self.headers.get('X-Real-IP') or self.client_address[0]

    def _page(self, body, code=200, extra=()): self._out(code, body.encode(), 'text/html; charset=utf-8', extra)

    def _form(self):
        try: f = parse_qs(self.rfile.read(min(int(self.headers.get('Content-Length') or 0), 2000)).decode())
        except Exception: f = {}
        return lambda k: f.get(k, [''])[0]

    def do_GET(self):
        if self.path.split('?')[0].rstrip('/') != '/api/inquiry/admin': return self._out(404, {'ok': False})
        self._page(page(rows()) if logged_in(self.headers.get('Cookie')) else login_page())

    def _admin_post(self, what):
        # 다른 사이트가 몰래 보낸 폼은 막는다(쿠키도 SameSite=Strict)
        if urlsplit(self.headers.get('Origin') or '').netloc != self.headers.get('Host'): return self._out(403, {'ok': False})
        f = self._form()
        cookie = lambda v, age: (('Set-Cookie', f'sid={v}; Path=/api/inquiry; Max-Age={age}; HttpOnly; Secure; SameSite=Strict'),)
        if what == 'login':
            # 틀린 비밀번호는 IP 하나당 10분에 10번까지
            if sum(time.time() - t < WINDOW for t in _hits.get('pw:' + self._ip(), [])) >= 10: return self._page(login_page('잠시 뒤에 다시 시도해 주세요.'), 429)
            if not authed(f('user'), f('pw')):
                limited('pw:' + self._ip(), per=10)
                return self._page(login_page('아이디 또는 비밀번호가 맞지 않습니다.'), 401)
            return self._out(303, b'', extra=(('Location', '/api/inquiry/admin'), *cookie(login(), SESSION_HOURS * 3600)))
        if not logged_in(self.headers.get('Cookie')): return self._page(login_page(), 401)
        if what == 'logout':
            _sessions.clear()
            return self._out(303, b'', extra=(('Location', '/api/inquiry/admin'), *cookie('', 0)))
        err = '두 칸의 비밀번호가 다릅니다.' if f('new') != f('new2') else set_pw(f('new'))
        if err: return self._page(page(rows(), err))
        _sessions.clear()   # 바꾸면 모두 로그아웃 → 새 비밀번호로 다시 로그인
        self._page(login_page('비밀번호를 바꿨습니다. 새 비밀번호로 로그인해 주세요.'), extra=cookie('', 0))

    def do_POST(self):
        m = re.fullmatch(r'/api/inquiry/admin/(login|logout|password)', self.path.split('?')[0])
        if m: return self._admin_post(m.group(1))
        if self.path.split('?')[0] != '/api/inquiry': return self._out(404, {'ok': False})
        try:
            n = int(self.headers.get('Content-Length') or 0)
            body = json.loads(self.rfile.read(n).decode('utf-8')) if 0 < n <= 4000 else None
        except Exception: body = None
        if not isinstance(body, dict): return self._out(400, {'ok': False})
        if body.get('website'): return self._out(200, {'ok': True})   # 허니팟: 받은 척만
        if check(body): return self._out(400, {'ok': False, 'error': check(body)})
        ip = self._ip()
        if limited(ip): return self._out(429, {'ok': False})
        save(body, ip)
        self._out(200, {'ok': True})

    def log_message(self, *a): pass


def test():
    import tempfile
    os.environ['DATA'] = os.path.join(tempfile.mkdtemp(), 'q.jsonl'); os.environ['ADMIN_PW'] = 'pw'
    assert check({'message': '', 'phone': '01012345678'}) and check({'message': 'a', 'phone': '0212345678'}) and check({'message': '가' * 300, 'phone': '01012345678'})
    assert check({'message': '면허취소', 'phone': '010-1234-5678'}) is None
    save({'message': '옛 문의', 'phone': '01011112222'}, '1.1.1.1', now=time.time() - 400 * 86400)
    save({'message': '<b>면허취소</b>', 'phone': '010-1234-5678'}, '1.1.1.1')
    rs = rows(); assert len(rs) == 1 and rs[0]['phone'] == '010-1234-5678', rs          # 1년 지난 줄은 지워진다
    assert '&lt;b&gt;' in page(rs) and '<b>면' not in page(rs)
    assert authed('admin', 'pw') and not authed('admin', 'x') and not authed('root', 'pw')
    os.environ['ADMIN_PW'] = ''; assert not authed('admin', '')   # 비밀번호 미설정이면 닫힘
    assert [limited('9.9.9.9', 100.0) for _ in range(4)] == [False, False, False, True]
    # 비밀번호 변경: 짧으면 거절, 바꾸면 새 것만 통하고 env 의 옛 것은 막힌다, 파일을 지우면 env 로 돌아간다
    os.environ['ADMIN_PW'] = 'pw'
    assert set_pw('short') and not os.path.exists(PW_FILE())
    assert set_pw('newpass123') is None and authed('admin', 'newpass123') and not authed('admin', 'pw') and 'newpass123' not in open(PW_FILE()).read()
    os.remove(PW_FILE()); assert authed('admin', 'pw')
    # 로그인 쿠키: 발급한 것만, 기한 안에만 통한다
    tok = login(1000.0)
    assert logged_in(f'a=1; sid={tok}', 1001.0) and not logged_in(f'sid={tok}', 1000.0 + SESSION_HOURS * 3600 + 1) and not logged_in('sid=nope') and not logged_in(None)
    assert split_msg('이름 김 / 면허취소 / 0.09 / 어제') == ('김', '면허취소', '0.09 / 어제') and split_msg('그냥 글') == ('', '', '그냥 글')
    assert 'admin/login' in login_page() and '&lt;x&gt;' in login_page('<x>')
    assert 'admin/password' in page([]) and '&lt;x&gt;' in page([], '<x>')
    print('ok')


if __name__ == '__main__':
    if '--test' in sys.argv: test(); sys.exit()
    ThreadingHTTPServer((os.environ.get('HOST', '127.0.0.1'), int(os.environ.get('PORT', 8321))), H).serve_forever()
