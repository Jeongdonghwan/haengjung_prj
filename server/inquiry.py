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


CSS = ("<style>body{font:15px/1.6 system-ui,sans-serif;margin:24px;color:#111114}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #e5e9f0;padding:10px;text-align:left;vertical-align:top}"
       "th{background:#111114;color:#fff}td:first-child,td:nth-child(2){white-space:nowrap}form{display:grid;gap:8px;max-width:320px}input,button{font:inherit;padding:10px}button{background:#111114;color:#fff;border:0;cursor:pointer}"
       ".note{font-weight:700;color:#c8161d}.top{display:flex;justify-content:space-between;align-items:center;gap:16px}.top form{display:block}.login{margin:12vh auto 0}.pw{margin-top:40px}</style>")
HEAD = "<!doctype html><html lang=ko><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><meta name=robots content=noindex><title>상담 신청 어드민</title>" + CSS


def login_page(note=''):
    return (HEAD + "<form class=login method=post action=/api/inquiry/admin/login><h1>상담 신청 어드민</h1>"
            + (f"<p class=note>{html.escape(note)}</p>" if note else '')
            + "<input name=user placeholder=아이디 value=admin required autocomplete=username><input type=password name=pw placeholder=비밀번호 required autofocus autocomplete=current-password><button>로그인</button></form>")


def page(rs, note=''):
    e = html.escape
    body = ''.join(f"<tr><td>{e(r['t'])}</td><td><a href='tel:{e(r['phone'])}'>{e(r['phone'])}</a></td><td>{e(r['message'])}</td></tr>" for r in rs)
    return (HEAD + f"<div class=top><h1>상담 신청 {len(rs)}건</h1><form method=post action=/api/inquiry/admin/logout><button>로그아웃</button></form></div>"
            f"{f'<p class=note>{e(note)}</p>' if note else ''}<table><tr><th>접수</th><th>연락처</th><th>내용</th></tr>{body}</table>"
            f"<form class=pw method=post action=/api/inquiry/admin/password><b>비밀번호 변경</b><input type=password name=new placeholder='새 비밀번호 ({PW_MIN}자 이상)' minlength={PW_MIN} required autocomplete=new-password>"
            "<input type=password name=new2 placeholder='새 비밀번호 다시' required autocomplete=new-password><button>바꾸기</button></form>")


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
    assert 'admin/login' in login_page() and '&lt;x&gt;' in login_page('<x>')
    assert 'admin/password' in page([]) and '&lt;x&gt;' in page([], '<x>')
    print('ok')


if __name__ == '__main__':
    if '--test' in sys.argv: test(); sys.exit()
    ThreadingHTTPServer((os.environ.get('HOST', '127.0.0.1'), int(os.environ.get('PORT', 8321))), H).serve_forever()
