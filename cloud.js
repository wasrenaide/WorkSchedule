/* 월 근무 앱 - 서버 저장/불러오기 (이름+PIN). Supabase RPC만 사용.
   앱 데이터(localStorage)를 통째로 서버에 저장/복원한다. 충돌은 version 비교로 막는다. */
(function () {
  var API = 'https://iqzswnpfxdjsnxlvisxf.supabase.co/rest/v1/rpc/';
  var KEY = 'sb_publishable_xL6Ih_CqeQ0PzfTJvJxMew_BtSMd68T';   // 공개 키(앱에 들어가도 되는 값)
  var SK = 'cloud-v1';
  var DATA_KEYS = { inputs: 'plan-inputs-v4', limit: 'plan-limit-v1', calc: 'calc-state-v1', settings: 'app-settings-v1' };
  var ERR = {
    bad_login: '이름 또는 PIN이 맞지 않아요.',
    locked: '5번 틀려서 10분간 잠겼어요. 잠시 뒤에 다시 해주세요.',
    duplicate: '같은 이름과 PIN이 이미 있어요. PIN(전화번호 뒷자리 등)을 바꿔보세요.',
    bad_name: '이름은 1~20자로 써주세요.',
    bad_pin: 'PIN은 숫자 4~8자리예요.',
    too_big: '데이터가 너무 커요.',
    network: '인터넷 연결을 확인해주세요.'
  };

  var st = readSt();
  window.__cloud = { rpc: function (fn, args) { return rpc(fn, args); }, login: function () { return st.name ? { name: st.name, pin: st.pin } : null; } };   // 설정 창(구독 캘린더)이 서버 호출에 씀
  function readSt() { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch (e) { return {}; } }
  function writeSt() { try { localStorage.setItem(SK, JSON.stringify(st)); } catch (e) {} if (typeof paintName === 'function' && syncEl !== undefined) paintName(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function rpc(fn, args) {
    return fetch(API + fn, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'network' }; });
  }
  function errText(r) { return ERR[r.error] || ('오류: ' + (r.error || r.message || '알 수 없음')); }

  /* ---------- 기기 이름·변경 내용 표시·날짜별 합치기 ---------- */
  function devName() {
    try { var n = localStorage.getItem('device-name-v1'); if (n) return n; } catch (e) {}
    var ua = navigator.userAgent || '';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return '아이패드';
    if (/iPhone/.test(ua)) return '아이폰';
    if (/Android/.test(ua)) return '안드로이드';
    if (/Macintosh/.test(ua)) return '맥';
    return '기기';
  }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function parseJ(s) { try { return typeof s === 'string' ? JSON.parse(s) : (s == null ? null : s); } catch (e) { return null; } }
  function prune(v) {   // 키 순서·빈 칸을 무시한 모양
    if (isObj(v)) {
      var o = {}; Object.keys(v).sort().forEach(function (k) { var p = prune(v[k]); if (p !== undefined) o[k] = p; });
      return Object.keys(o).length ? o : undefined;
    }
    return v === null ? undefined : v;
  }
  function jeq(a, b) { return JSON.stringify(prune(a)) === JSON.stringify(prune(b)); }
  // 3자 비교: 기준(b) / 내 것(m) / 서버(t). 한쪽만 바꾼 건 그쪽 값, 같은 칸을 둘 다 다르게 바꾼 건 충돌(prefer로 정함)
  function merge3(b, m, t, path, conf, prefer) {
    if (jeq(m, t)) return m;
    if (jeq(b, m)) return t;
    if (jeq(b, t)) return m;
    if (isObj(m) && isObj(t) && (b === undefined || b === null || isObj(b))) {
      var o = {}, keys = {};
      [b, m, t].forEach(function (x) { if (isObj(x)) Object.keys(x).forEach(function (k) { keys[k] = 1; }); });
      Object.keys(keys).forEach(function (k) {
        var v = merge3(isObj(b) ? b[k] : undefined, isObj(m) ? m[k] : undefined, isObj(t) ? t[k] : undefined, path.concat(k), conf, prefer);
        if (v !== undefined) o[k] = v;
      });
      return o;
    }
    conf.push({ path: path, base: b, mine: m, theirs: t });
    return prefer === 'theirs' ? t : m;
  }
  function mergeAll(base, mine, theirs, prefer) {
    var conf = [], out = {};
    Object.keys(theirs).forEach(function (k) { out[k] = theirs[k]; });
    ['inputs', 'settings'].forEach(function (k) {
      var b = parseJ(base[k]), m = parseJ(mine[k]), t = parseJ(theirs[k]);
      var r = merge3(b, m, t, [k], conf, prefer);
      if (r !== undefined) out[k] = JSON.stringify(r); else delete out[k];
    });
    if (!jeq(base.limit, mine.limit)) { if (mine.limit != null) out.limit = mine.limit; }   // 52/64 전환은 내가 바꿨으면 내 값
    if (mine.calc != null) out.calc = mine.calc;   // 계산 모드 상태는 기기마다 따로
    return { data: out, conf: conf };
  }
  var FLD = { d: '근무', x: '운동·약속', a: '실제 기록', ax: '실제 운동', sc: '일정', hl: '시간연차', fv: '패데 휴가', fm: '월 설정' };
  function pad2(n) { return ('0' + n).slice(-2); }
  function hmin(m) { m = Math.round(+m || 0); return Math.floor(m / 60) + ':' + pad2(m % 60); }
  function fval(f, v) {
    if (v === undefined) return '없음';
    if (f === 'd') { if (v === 'off') return '휴무'; if (v === 'leave') return '휴가'; if (v === 'edu') return '교육'; var q = String(v).split(':'); return q[1] ? q[0] + '시간 ' + (+q[1]) + '분' : q[0] + '시간'; }
    if (f === 'a') return hmin(v);
    if (f === 'x' || f === 'ax') return v === 'dine' ? '약속' : (v === true ? '운동' : '운동 안 함');
    if (f === 'sc') return typeof v === 'string' ? '"' + v + '"' : '일정';
    if (f === 'hl') return v + '시간';
    if (f === 'fv') return '있음';
    if (f === 'fm') return v === 'min' ? '필수로 시작' : '최대로 채우기';
    return String(v);
  }
  function dateLabel(key, day) { return day ? (+day.slice(5, 7)) + '/' + (+day.slice(8, 10)) : (+key.slice(5, 7)) + '월'; }
  // 두 사본의 차이를 사람이 읽는 줄로 (inputs·settings)
  function diffLines(base, other) {
    var out = [], bi = parseJ(base && base.inputs) || {}, oi = parseJ(other && other.inputs) || {};
    var months = {}; Object.keys(bi).forEach(function (k) { months[k] = 1; }); Object.keys(oi).forEach(function (k) { months[k] = 1; });
    Object.keys(months).sort().forEach(function (mk) {
      var bm = bi[mk] || {}, om = oi[mk] || {}, fs = {};
      Object.keys(bm).forEach(function (f) { fs[f] = 1; }); Object.keys(om).forEach(function (f) { fs[f] = 1; });
      Object.keys(fs).forEach(function (f) {
        if (!FLD[f]) return;   // lk, xf 같은 내부 값은 건너뜀
        var bv = bm[f], ov = om[f];
        if (isObj(bv) || isObj(ov)) {
          var ds = {}; Object.keys(bv || {}).forEach(function (d) { ds[d] = 1; }); Object.keys(ov || {}).forEach(function (d) { ds[d] = 1; });
          Object.keys(ds).sort().forEach(function (d) {
            var x = bv ? bv[d] : undefined, y = ov ? ov[d] : undefined;
            if (jeq(x, y)) return;
            out.push(dateLabel(mk, d) + ' ' + FLD[f] + ': ' + fval(f, x) + ' → ' + fval(f, y));
          });
        } else if (!jeq(bv, ov)) out.push(dateLabel(mk) + ' ' + FLD[f] + ': ' + fval(f, bv) + ' → ' + fval(f, ov));
      });
    });
    var bs = parseJ(base && base.settings) || {}, os = parseJ(other && other.settings) || {}, ks = {};
    Object.keys(bs).forEach(function (k) { ks[k] = 1; }); Object.keys(os).forEach(function (k) { ks[k] = 1; });
    Object.keys(ks).forEach(function (k) { if (!jeq(bs[k], os[k])) out.push('설정 ' + k + ': ' + JSON.stringify(bs[k] === undefined ? null : bs[k]) + ' → ' + JSON.stringify(os[k] === undefined ? null : os[k])); });
    return out;
  }
  function confLabel(cf) {   // 충돌 한 건을 읽기 쉽게
    var p = cf.path;
    if (p[0] === 'inputs' && p.length >= 3) { var f = p[2], d = p[3]; return dateLabel(p[1], d) + ' ' + (FLD[f] || f) + ': 내 폰 ' + fval(f, cf.mine) + ' / 서버 ' + fval(f, cf.theirs); }
    return p.join('.') + ': 내 폰 ' + JSON.stringify(cf.mine) + ' / 서버 ' + JSON.stringify(cf.theirs);
  }
  // 저장할 때 같이 올리는 '누가 언제 무엇을 바꿨는지' 기록(최근 30개)
  function buildMeta(baseSnap, theirsData, mineData) {
    var prev = theirsData || baseSnap || {}, log = (prev.meta && prev.meta.log) ? prev.meta.log.slice() : [];
    var ch = baseSnap ? diffLines(baseSnap, mineData) : [];
    log.push({ d: devName(), t: Date.now(), v: (st.base || 0) + 1, n: ch.length, s: ch.slice(0, 3).join(' · ') });
    return { dev: devName(), at: Date.now(), log: log.slice(-30) };
  }

  function collect() {
    var o = { v: 1 };
    Object.keys(DATA_KEYS).forEach(function (k) {
      var v = null; try { v = localStorage.getItem(DATA_KEYS[k]); } catch (e) {}
      if (v != null) o[k] = v;
    });
    // 구독 캘린더를 켠 사람만: 앱이 지금 달력에 보이는 출근일을 같이 올림(서버가 이걸로 구독 일정 파일을 만듦)
    try {
      var cfg = JSON.parse(o.settings || '{}');
      if (cfg && cfg.cal === true && typeof window.__calDays === 'function') o.calDays = window.__calDays();
    } catch (e) {}
    return o;
  }
  function apply(o) {
    quiet = true;
    try { localStorage.removeItem('undo-stack-v1'); } catch (e) {}   // 불러오기/되돌리기로 데이터가 통째로 바뀌면 단계별 되돌리기 기록은 비움
    Object.keys(DATA_KEYS).forEach(function (k) {
      try { if (o && o[k] != null) localStorage.setItem(DATA_KEYS[k], o[k]); else if (k !== 'settings') localStorage.removeItem(DATA_KEYS[k]); } catch (e) {}   // 설정은 서버에 없으면(예전 저장본) 이 폰 설정을 그대로 둠
    });
    quiet = false;
  }

  /* ---------- 화면 ---------- */
  var css = document.createElement('style');
  css.textContent =
    '#cloudRow{display:flex;justify-content:center;margin:2px 0 8px}' +
    '#cloudOpen{font:inherit;font-size:13px;padding:6px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
    '#cloudBack{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}' +
    '#cloudBox{width:100%;max-width:520px;max-height:88vh;overflow:auto;background:var(--surface);color:var(--fg);border-radius:16px 16px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
    '#cloudBox h2{margin:0 0 4px;font-size:17px}' +
    '#cloudBox p{margin:6px 0;font-size:13px;color:var(--muted);line-height:1.5}' +
    '#cloudBox input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;margin:4px 0;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--fg)}' +
    '#cloudBox .row{display:flex;gap:8px;margin-top:8px}' +
    '#cloudBox button{flex:1;font:inherit;font-size:15px;padding:11px 8px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
    '#cloudBox button.pri{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:700}' +
    '#cloudBox .msg{font-size:14px;margin:8px 0;padding:8px 10px;border-radius:8px;background:var(--bg)}' +
    '#cloudBox .msg.bad{color:#c62828}' +
    '#cloudBox .msg.ok{color:#2e7d32}' +
    '#sync.cdirty{color:#e65100!important;font-weight:700!important}' +
    '#cloudOpen.dirty{background:#fff3e0;border-color:#ef6c00;color:#e65100;font-weight:700}' +
    '@media (prefers-color-scheme:dark){#cloudOpen.dirty{background:#3a2610;color:#ffb74d;border-color:#ef6c00}#sync.cdirty{color:#ffb74d!important}}' +
    '#cloudBar{display:none;position:absolute;z-index:6;box-sizing:border-box;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:3px 4px;background:var(--surface);color:var(--fg);border:1.5px solid #f59e0b;border-radius:12px;box-shadow:0 4px 12px rgba(0,0,0,.18);font-size:12px}' +
    '#cloudBar .t{display:flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#b45309;min-width:0;white-space:nowrap}' +
    '#cloudBar .t i{flex:none;width:8px;height:8px;border-radius:50%;background:#f59e0b}' +
    '#cloudBar .b{display:flex;align-items:center;gap:5px;flex:none}' +
    '#cloudBar button{font:inherit;font-size:12px;border:0;cursor:pointer}' +
    '#cloudBar .u{background:var(--bg);color:var(--fg);border:1px solid var(--line);padding:5px 9px;border-radius:999px}' +
    '#cloudBar .s{background:#f59e0b;color:#fff;font-weight:700;padding:5px 14px;border-radius:999px}' +
    '#cloudBar button:disabled{opacity:.6}' +
    '@media (prefers-color-scheme:dark){#cloudBar{border-color:#b87a14}#cloudBar .t{color:#ffcb7a}#cloudBar .s{background:#d98a0a}}' +
    '#cloudBar.news{border-color:#3b82f6}#cloudBar.news .t{color:#1d4ed8}#cloudBar.news .t i{background:#3b82f6}#cloudBar.news .s{background:#3b82f6}' +
    '@media (prefers-color-scheme:dark){#cloudBar.news{border-color:#3b6fc4}#cloudBar.news .t{color:#8fb4ff}#cloudBar.news .s{background:#2f6fe0}}' +
    '#cloudToast{position:fixed;left:12px;right:12px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:70;padding:10px 14px;border-radius:12px;background:#1f2937;color:#fff;font-size:13px;line-height:1.5;box-shadow:0 6px 18px rgba(0,0,0,.3);text-align:center}' +
    'body.cbar #cloudBar{display:flex}';
  document.head.appendChild(css);

  var row = document.createElement('div');
  row.id = 'cloudRow';
  row.innerHTML = '<button id="cloudOpen" type="button"></button>';
  var foot = document.querySelector('.foot');
  if (foot && foot.parentNode) foot.parentNode.insertBefore(row, foot.nextSibling); else document.body.appendChild(row);
  var bar = document.createElement('div');
  bar.id = 'cloudBar';
  bar.innerHTML = '<span class="t"><i></i>저장 안 된 변경</span><span class="b"><button type="button" class="u" id="cloudBarUndo">되돌리기</button><button type="button" class="s" id="cloudBarBtn">저장</button></span>';
  var hd = document.querySelector('header');
  var calCard = document.querySelector('.card.calc');   // 달력 카드 안, 항상 비어 있는 마지막 줄 칸 위에 띄움(화면 크기가 안 바뀌게). 자리는 앱이 계산해서 정함
  if (calCard) calCard.appendChild(bar);
  else if (hd && hd.parentNode) hd.parentNode.insertBefore(bar, hd.nextSibling);
  else { bar.style.cssText = 'position:fixed;top:8px;left:12px;right:12px;z-index:40'; document.body.appendChild(bar); }
  bar.addEventListener('click', function (e) {   // 카드 안 버튼(저장 안 된 변경 / 서버 새 내용)은 모양이 바뀌므로 한 곳에서 처리
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'cloudBarBtn') quickSave();
    else if (b.id === 'cloudBarUndo') askUndo();
    else if (b.id === 'cloudNewsBtn') showNews();
  });
  var barMode = '';
  function renderBar(mode) {   // 'save'(저장 안 된 변경) / 'news'(서버 새 내용) / ''(없음)
    if (mode === barMode) return;
    barMode = mode;
    bar.className = mode === 'news' ? 'news' : '';
    if (mode === 'news') bar.innerHTML = '<span class="t"><i></i>서버에 새 내용</span><span class="b"><button type="button" class="s" id="cloudNewsBtn">내용 보기</button></span>';
    else bar.innerHTML = '<span class="t"><i></i>저장 안 된 변경</span><span class="b"><button type="button" class="u" id="cloudBarUndo">되돌리기</button><button type="button" class="s" id="cloudBarBtn">저장</button></span>';
  }
  function quickSave() { var b = document.getElementById('cloudBarBtn'); if (b) { b.disabled = true; b.textContent = '저장 중…'; } saveFlow('bar'); }
  /* ---------- 변경 되돌리기: 마지막 저장(또는 불러오기) 때의 사본으로 복원 ---------- */
  var SNAP = 'cloud-snap-v1';
  function writeSnap(o) { try { localStorage.setItem(SNAP, JSON.stringify(o)); } catch (e) {} }
  function readSnap() { try { return JSON.parse(localStorage.getItem(SNAP)); } catch (e) { return null; } }
  function clearSnap() { try { localStorage.removeItem(SNAP); } catch (e) {} }
  function canUndo() { return !!(st.name && isDirty() && (st.atMs || st.at)); }   // 한 번도 저장 안 했으면 되돌릴 곳이 없음
  function askUndo() {
    show('');
    var t = st.atMs ? stamp(st.atMs) : (st.at || '');
    back.firstChild.innerHTML = '<h2>변경을 되돌릴까요?</h2>' +
      '<p>저장하지 않은 변경을 버리고 마지막으로 저장한 상태' + (t ? '(' + esc(t) + ')' : '') + '로 돌아가요. 되돌린 뒤에는 다시 살릴 수 없어요.</p>' +
      '<div class="row"><button id="uYes" class="pri" type="button">되돌리기</button><button id="uNo" type="button">취소</button></div>';
    bind('uYes', doUndo);
    bind('uNo', close);
  }
  // 화면을 새로 불러오기 전에, 보던 달을 유지하라고 표시(plan.html 이 시작할 때 읽음)
  function keepView() { try { sessionStorage.setItem('restore-view-v1', '1'); } catch (e) {} }
  function doUndo() {
    var snap = readSnap();
    if (snap) { apply(snap); st.edited = 0; writeSt(); keepView(); location.reload(); return; }
    busy(true);   // 사본이 없으면(예전에 저장한 경우) 서버 저장본으로
    rpc('app_load', { p_name: st.name, p_pin: st.pin }).then(function (r) {
      if (!r.ok) { show(errText(r), true); return; }
      if (!r.data) { show('되돌릴 저장본이 서버에 없어요.', true); return; }
      apply(r.data); writeSnap(r.data); st.base = r.version; st.edited = 0; st.atMs = Date.now(); writeSt(); keepView(); location.reload();
    });
  }
  // 서버에 저장하면 단계별 되돌리기 기록을 비움(앱에 알림)
  function savedReset() { try { localStorage.removeItem('undo-stack-v1'); } catch (e) {} try { window.dispatchEvent(new Event('cloudsaved')); } catch (e) {} }
  // 비교용: 키 순서·빈 칸을 무시한 모양으로 바꿈
  function canon(s) {
    function prune(v) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        var o = {}; Object.keys(v).sort().forEach(function (k) { var p = prune(v[k]); if (p !== undefined) o[k] = p; });
        return Object.keys(o).length ? o : undefined;
      }
      return v;
    }
    try { return JSON.stringify(prune(JSON.parse(s))) || ''; } catch (e) { return s || ''; }
  }
  function sameAsSnap() {   // 되돌리기 등으로 마지막 저장 상태와 똑같아졌는지
    var snap = readSnap(); if (!snap) return false;
    var cur = collect();
    return canon(cur.inputs) === canon(snap.inputs) && canon(cur.settings) === canon(snap.settings);
  }
  function isDirty() {
    if (!st.name) return false;
    if ((st.edited || 0) > (st.atMs || 0)) return !sameAsSnap();
    if (!st.atMs && !st.at) { try { return localStorage.getItem(DATA_KEYS.inputs) !== null; } catch (e) { return false; } }
    return false;
  }
  function label() { var d = isDirty(), o = document.getElementById('cloudOpen');
    o.textContent = st.name ? (d ? '● 저장 필요 · ☁ ' + st.name : '☁ ' + st.name + ' · 저장/불러오기') : '☁ 서버 저장/불러오기';   // 저장 필요일 때는 짧게(줄이 바뀌어 화면이 흔들리지 않게)
    o.className = d ? 'dirty' : '';
    paintName(); }

  /* 제목 아래 작은 줄(#sync)에 '이름 · 서버 저장 시각'을 보여준다. 앱이 그 줄을 바꿔도 다시 덮어씀 */
  var syncEl = document.getElementById('sync'), mine = '', painting = false;
  function stamp(ms) { var d = new Date(ms); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function statusText() {
    if (!st.name) return '서버 저장 안 함';
    var t = st.atMs ? stamp(st.atMs) : st.at, d = isDirty();
    if (!t) return st.name + ' · ' + (d ? '● ' : '') + '서버에 저장 전';
    return d ? st.name + ' · ● 저장 필요 (마지막 ' + t + ')' : st.name + ' · 서버 저장 ' + t;
  }
  function paintName() {
    if (!syncEl) return;
    painting = true;
    mine = statusText();
    var d = isDirty();
    syncEl.textContent = mine; syncEl.hidden = false; syncEl.className = d ? 'cdirty' : '';
    var o = document.getElementById('cloudOpen');
    if (o && st.name) { o.className = d ? 'dirty' : ''; o.textContent = d ? '● 저장 필요 · ☁ ' + st.name : '☁ ' + st.name + ' · 저장/불러오기'; }
    var mode = d ? 'save' : (news ? 'news' : '');
    renderBar(mode || 'save');
    document.body.classList.toggle('cbar', !!mode);
    var u = document.getElementById('cloudBarUndo'); if (u) u.style.display = canUndo() ? '' : 'none';
    setTimeout(function () { painting = false; }, 0);
  }
  if (syncEl) {
    new MutationObserver(function () {
      if (painting || (syncEl.textContent === mine && !syncEl.hidden)) return;
      paintName();
    }).observe(syncEl, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  }
  // 근무 데이터가 바뀐 시각을 기억해서 '저장 필요'를 판단 (불러오기로 바뀐 건 제외)
  var quiet = false, origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) {
    origSet.apply(this, arguments);
    if (!quiet && this === window.localStorage && (k === DATA_KEYS.inputs || k === DATA_KEYS.settings) && st.name) { st.edited = Date.now(); writeSt(); setTimeout(function () { try { label(); } catch (e) {} }, 0); }
  };
  label();
  document.getElementById('cloudOpen').addEventListener('click', function () { show(''); });

  var back = null;
  function close() { if (back) { back.remove(); back = null; } }
  function show(msg, bad) {
    if (!back) {
      back = document.createElement('div'); back.id = 'cloudBack';
      back.innerHTML = '<div id="cloudBox"></div>';
      back.addEventListener('click', function (e) { if (e.target === back) close(); });
      document.body.appendChild(back);
    }
    var box = back.firstChild;
    var m = msg ? '<div class="msg ' + (bad ? 'bad' : 'ok') + '">' + esc(msg) + '</div>' : '';
    var note = '<p>※ 관리자가 문제 해결을 위해 저장된 데이터를 볼 수 있어요.</p>';
    if (!st.name) {
      box.innerHTML = '<h2>서버 저장/불러오기</h2>' +
        '<p>이름과 PIN(숫자 4~8자리, 전화번호 뒷자리 추천)으로 내 데이터를 서버에 저장하고, 다른 기기에서 불러올 수 있어요.</p>' + m +
        '<input id="cn" placeholder="이름" maxlength="20" autocomplete="off"><input id="cp" placeholder="PIN (숫자)" inputmode="numeric" maxlength="8" type="password" autocomplete="off">' +
        '<div class="row"><button id="cLogin" class="pri" type="button">로그인</button><button id="cReg" type="button">새로 가입</button></div>' +
        '<div class="row"><button id="cClose" type="button">닫기</button></div>' + note;
      bind('cLogin', function () { login(false); });
      bind('cReg', function () { login(true); });
    } else {
      box.innerHTML = '<h2>☁ ' + esc(st.name) + '</h2>' +
        '<p>' + (st.at ? '서버 저장 ' + esc(st.at) : '서버에 저장 전') + '</p>' + m +
        '<div class="row"><button id="cSave" class="pri" type="button">서버에 저장</button><button id="cLoad" type="button">서버에서 불러오기</button></div>' +
        (canUndo() ? '<div class="row"><button id="cUndo" type="button">저장 안 된 변경 되돌리기</button></div>' : '') +
        '<div class="row"><button id="cPin" type="button">PIN 바꾸기</button><button id="cOut" type="button">로그아웃</button></div>' +
        '<div class="row"><button id="cClose" type="button">닫기</button></div>' +
        '<p>저장은 이 폰 데이터를 서버로 올려요. 불러오기는 서버 데이터로 이 폰을 바꿔요. 서버에 더 새 데이터가 있으면 저장이 막혀요.</p>' + note;
      bind('cSave', function () { doSave(false); });
      bind('cLoad', doLoad);
      bind('cUndo', askUndo);
      bind('cPin', changePin);
      bind('cOut', function () { if (confirm('로그아웃할까요? 이 폰의 근무 데이터는 그대로 남아요.')) { st = {}; clearSnap(); writeSt(); label(); show('로그아웃했어요.'); } });
    }
    bind('cClose', close);
  }
  function bind(id, fn) { var e = document.getElementById(id); if (e) e.addEventListener('click', fn); }
  function busy(on) { var b = document.querySelectorAll('#cloudBox button'); for (var i = 0; i < b.length; i++) b[i].disabled = on; }
  function fmtAt(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }   // 서버 저장 시각(버전 번호 대신 표시)
  function now() { var d = new Date(); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  /* ---------- 월별 최소 근무시간(관리자 입력): 로그인 없이 읽고 폰에 보관, 안 되면 보관본/기본값 사용 ---------- */
  function fetchMins() {
    rpc('app_get_mins', {}).then(function (r) {
      if (!r || typeof r !== 'object' || r.code || r.message || r.ok === false) return;   // 서버 설정(SQL) 전이거나 오류면 무시
      try { localStorage.setItem('min-hours-v1', JSON.stringify(r)); } catch (e) {}
      window.dispatchEvent(new Event('minsupdated'));
    });
  }
  fetchMins();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') fetchMins(); });

  /* ---------- 서버 새 내용 확인: 내 폰에 변경이 없는데 서버가 더 새로우면 알림 카드 ---------- */
  var news = null, lastCheck = 0, checking = false;
  function checkServer(force) {
    if (!st.name || checking || (!force && Date.now() - lastCheck < 30000)) return;
    checking = true; lastCheck = Date.now();
    rpc('app_load', { p_name: st.name, p_pin: st.pin }).then(function (r) {
      checking = false;
      if (!r || !r.ok || !r.data || !(r.version > (st.base || 0))) { if (news && r && r.ok && r.version <= (st.base || 0)) { news = null; paintName(); } return; }
      if (isDirty()) { return; }   // 내 폰에도 변경이 있으면 저장할 때 날짜별로 합침
      var cur = collect();
      if (canon(cur.inputs) === canon(r.data.inputs) && canon(cur.settings) === canon(r.data.settings)) {   // 내용이 같으면(버전 번호만 어긋남) 조용히 맞춤
        writeSnap(r.data); st.base = r.version; writeSt(); news = null; paintName(); return;
      }
      news = { ver: r.version, data: r.data, at: r.updated_at || null };
      paintName();
    }).catch(function () { checking = false; });
  }
  function ago(ms) {
    var m = Math.round((Date.now() - ms) / 60000);
    if (m < 1) return '방금'; if (m < 60) return m + '분 전'; if (m < 1440) return Math.round(m / 60) + '시간 전';
    return stamp(ms);
  }
  function showNews() {
    if (!news) return;
    show('');
    var base = readSnap() || {}, d = news.data, lines = diffLines(base, d), who = [];
    var log = (d.meta && d.meta.log) ? d.meta.log.filter(function (e) { return e.v > (st.base || 0); }).reverse() : [];
    log.forEach(function (e) { who.push('<li><b>' + esc(e.d || '기기') + '</b> · ' + esc(stamp(e.t)) + ' 저장' + (e.n ? ' · ' + e.n + '건 변경' : '') + '</li>'); });
    if (!who.length) { var t = d.meta && d.meta.at ? d.meta.at : (news.at ? new Date(news.at).getTime() : 0); who.push('<li><b>' + esc(d.meta && d.meta.dev ? d.meta.dev : '기기 모름') + '</b>' + (t ? ' · ' + esc(stamp(t)) + ' 저장' : '') + '</li>'); }
    var items = lines.slice(0, 40).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + (lines.length > 40 ? '<li>…외 ' + (lines.length - 40) + '건</li>' : '');
    var box = back.firstChild;
    box.innerHTML = '<h2>서버에 새 내용이 있어요</h2><p>다른 기기에서 저장한 내용이에요' + (fmtAt(news.at) ? '(' + fmtAt(news.at) + ' 저장)' : '') + '.</p>' +
      '<ul style="margin:4px 0;padding-left:18px;font-size:13px;line-height:1.6">' + who.join('') + '</ul>' +
      '<p style="margin-bottom:2px"><b>바뀐 내용</b></p>' +
      (items ? '<ul style="margin:2px 0;padding-left:18px;font-size:13px;line-height:1.6;max-height:34vh;overflow:auto">' + items + '</ul>' : '<p>달력 값은 같고 그 밖의 설정이 달라요.</p>') +
      '<div class="row"><button id="nLoad" class="pri" type="button">이 내용으로 불러오기</button><button id="nLater" type="button">나중에</button></div>' +
      '<p>이 폰에는 저장 안 한 변경이 없어서, 불러와도 사라지는 내 변경은 없어요.</p>';
    bind('nLoad', doLoad);
    bind('nLater', close);
  }
  // 앱을 열 때·다시 돌아올 때·열어 둔 동안 몇 분마다 확인
  setTimeout(function () { checkServer(true); }, 2500);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') checkServer(false); });
  setInterval(function () { if (document.visibilityState === 'visible') checkServer(false); }, 5 * 60 * 1000);
  // 합친 직후 안내(새로 불러온 화면에서 한 번만)
  (function () {
    var m = null; try { m = sessionStorage.getItem('cloud-toast-v1'); sessionStorage.removeItem('cloud-toast-v1'); } catch (e) {}
    if (!m) return;
    var t = document.createElement('div'); t.id = 'cloudToast'; t.textContent = m; document.body.appendChild(t);
    t.addEventListener('click', function () { t.remove(); });
    setTimeout(function () { t.remove(); }, 8000);
  })();

  /* ---------- 동작 ---------- */
  function login(isReg) {
    var name = document.getElementById('cn').value.trim(), pin = document.getElementById('cp').value.trim();
    if (!name || !pin) { show('이름과 PIN을 입력해주세요.', true); return; }
    busy(true);
    var p = isReg ? rpc('app_register', { p_name: name, p_pin: pin }) : Promise.resolve({ ok: true });
    p.then(function (r) {
      if (!r.ok) { show(errText(r), true); return; }
      return rpc('app_load', { p_name: name, p_pin: pin }).then(function (l) {
        if (!l.ok) { show(errText(l), true); return; }
        clearSnap(); st = { name: name, pin: pin, base: 0 };   // 처음엔 0: 서버에 데이터가 있으면 첫 저장 때 충돌 안내가 뜸
        writeSt(); label();
        show(isReg ? '가입했어요! 이제 저장할 수 있어요.' : (l.version > 0 ? '로그인했어요. 서버에 저장된 데이터가 있어요' + (fmtAt(l.updated_at) ? '(' + fmtAt(l.updated_at) + ' 저장)' : '') + '. 불러오거나 덮어쓸 수 있어요.' : '로그인했어요.'));
      });
    });
  }

  function makePayload(theirsData) { var p = collect(); p.meta = buildMeta(readSnap(), theirsData, p); return p; }
  function doSave(force) { busy(true); saveFlow('box', force); }
  // 저장: 서버가 그대로면 바로 저장, 다른 기기가 먼저 저장했으면 날짜별로 합쳐서 보여줌(합친 뒤 저장을 한 번 더 누름)
  function saveFlow(ui, force) {
    var payload = makePayload(null);
    rpc('app_save', { p_name: st.name, p_pin: st.pin, p_data: payload, p_base: st.base || 0, p_force: !!force }).then(function (r) {
      var bb = document.getElementById('cloudBarBtn'); if (bb) { bb.disabled = false; bb.textContent = '저장'; }
      if (r.ok) { writeSnap(payload); st.base = r.version; st.at = now(); st.atMs = Date.now(); writeSt(); news = null; savedReset(); if (ui !== 'bar') show('서버에 저장했어요. (' + now() + ')'); return; }
      if (r.error === 'conflict') { if (!back) show(''); busy(true); mergeFlow(r.version); return; }
      show(errText(r), true);
    });
  }
  function mergeFlow(ver) {
    rpc('app_load', { p_name: st.name, p_pin: st.pin }).then(function (r) {
      var base = readSnap();
      if (!r.ok || !r.data || !base) { conflict(ver); return; }   // 합칠 기준 사본이 없으면(예전 로그인) 서버 것/내 것 중에 고름
      var mine = collect(), res = mergeAll(base, mine, r.data, 'mine');
      if (!res.conf.length) { applyMerged(res.data, r, false); return; }
      var box = back.firstChild, list = res.conf.slice(0, 12).map(function (cf) { return '<li>' + esc(confLabel(cf)) + '</li>'; }).join('');
      box.innerHTML = '<h2>같은 칸을 서로 다르게 바꿨어요</h2>' +
        '<p>다른 기기에서 먼저 저장한 내용' + (fmtAt(r.updated_at) ? '(' + fmtAt(r.updated_at) + ' 저장)' : '') + '과 합쳤어요. 아래 ' + res.conf.length + '곳은 이 폰과 서버 값이 달라서 골라야 해요. 나머지 바뀐 날짜는 둘 다 그대로 합쳤어요.</p>' +
        '<ul style="margin:6px 0;padding-left:18px;font-size:13px;line-height:1.6">' + list + (res.conf.length > 12 ? '<li>…외 ' + (res.conf.length - 12) + '곳</li>' : '') + '</ul>' +
        '<div class="row"><button id="mMine" class="pri" type="button">충돌은 내 폰 값으로</button></div>' +
        '<div class="row"><button id="mTheirs" type="button">충돌은 서버 값으로</button><button id="mCancel" type="button">취소</button></div>';
      bind('mMine', function () { applyMerged(mergeAll(base, mine, r.data, 'mine').data, r, true); });
      bind('mTheirs', function () { applyMerged(mergeAll(base, mine, r.data, 'theirs').data, r, true); });
      bind('mCancel', function () { close(); });
    });
  }
  // 합친 결과를 이 폰에 적용(서버 사본을 새 기준으로): 저장 안 된 변경으로 남기고, 확인한 뒤 저장을 누르게 함
  function applyMerged(data, r, hadConflict) {
    apply(data); writeSnap(r.data); st.base = r.version; st.atMs = Date.now(); st.edited = st.atMs + 1; st.at = now(); writeSt();
    try { sessionStorage.setItem('cloud-toast-v1', hadConflict ? '골라서 합쳤어요. 달력을 확인하고 저장을 눌러 주세요.' : '서버 내용과 합쳤어요. 달력을 확인하고 저장을 눌러 주세요.'); } catch (e) {}
    keepView(); location.reload();
  }
  function conflict(ver) {
    var box = back.firstChild;
    box.innerHTML = '<h2>충돌: 서버가 더 새로워요</h2>' +
      '<p>다른 기기에서 먼저 저장한 데이터가 서버에 있어요. 이 상태로 저장하면 그 데이터가 사라져요.</p>' +
      '<div class="row"><button id="k1" class="pri" type="button">서버 것 불러오기</button></div>' +
      '<div class="row"><button id="k2" type="button">내 것으로 덮어쓰기</button><button id="k3" type="button">취소</button></div>';
    bind('k1', doLoad);
    bind('k2', function () { if (confirm('서버 데이터가 사라져요. 정말 덮어쓸까요?')) doSave(true); });
    bind('k3', function () { show(''); });
  }
  function doLoad() {
    busy(true);
    rpc('app_load', { p_name: st.name, p_pin: st.pin }).then(function (r) {
      if (!r.ok) { show(errText(r), true); return; }
      if (!r.data) { show('서버에 저장된 데이터가 아직 없어요.', true); return; }
      if (!confirm('이 폰의 데이터가 서버 데이터' + (fmtAt(r.updated_at) ? '(' + fmtAt(r.updated_at) + ' 저장)' : '') + '로 바뀌어요. 계속할까요?')) { show(''); return; }
      apply(r.data); writeSnap(r.data); st.base = r.version; st.at = now(); st.atMs = Date.now(); st.edited = 0; writeSt(); news = null;
      keepView(); location.reload();
    });
  }
  function changePin() {
    var np = prompt('새 PIN (숫자 4~8자리)');
    if (!np) return;
    busy(true);
    rpc('app_change_pin', { p_name: st.name, p_old: st.pin, p_new: np.trim() }).then(function (r) {
      if (!r.ok) { show(errText(r), true); return; }
      st.pin = np.trim(); writeSt(); show('PIN을 바꿨어요.');
    });
  }
})();
