/* 월 근무 앱 - 설정 화면 (운동 / 회식·약속 켜고 끄기).
   저장 위치: localStorage 'app-settings-v1'  ({ex:false, dine:false} 중 끈 것만 false)
   plan.html 이 시작할 때 읽으므로, 바꾸면 화면을 다시 불러온다. 서버 저장/불러오기(cloud.js)에도 같이 담긴다. */
(function () {
  var KEY = 'app-settings-v1';
  var ITEMS = [
    { k: 'ex', name: '운동', desc: '끄면 운동 칸과 "운동 n/7" 표시가 모두 사라지고, 운동 횟수 조건 없이 근무시간만 배분해요.' },
    { k: 'dine', name: '약속', desc: '운동과 따로 켜고 끌 수 있어요. 끄면 약속 단계가 빠지고, 켜면 평일 칸에서 눌러 표시해요(그날 8시간 고정).' }
  ];

  function read() { try { var o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function on(o, k) { return (k === 'ex' || k === 'cal' || k === 'sms') ? o[k] === true : o[k] !== false; }   // 운동·캘린더 연동·근무 문자는 기본 꺼짐(켜야 true), 나머지는 기본 켜짐

  var css = document.createElement('style');
  css.textContent =
    '#setBack{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;overscroll-behavior:none}' +
    '#setBox{width:100%;max-width:520px;max-height:88vh;max-height:88dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;background:var(--surface);color:var(--fg);border-radius:16px 16px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
    '#setBox h2{margin:0;font-size:17px}' +
    '#setBox .top{position:sticky;top:-16px;z-index:3;display:flex;align-items:center;justify-content:space-between;margin:-16px -16px 8px;padding:12px 16px;background:var(--surface);border-bottom:1px solid var(--line)}' +
    '#setBox .top button{font:inherit;font-size:14px;font-weight:700;padding:6px 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
    '#setBox .it{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line)}' +
    '#setBox .it .t{flex:1}#setBox .it b{font-size:16px}#setBox .it small{display:block;color:var(--muted);font-size:12px;line-height:1.4;margin-top:2px}' +
    '#setBox .it.dis{opacity:.4}' +
    '#setBox .it input.tel{flex:none;width:150px;font:inherit;font-size:15px;padding:8px 6px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}' +
    '#setBox .it select.exn{flex:none;width:92px;font:inherit;font-size:15px;padding:8px 6px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}' +
    '#setBox .sw{position:relative;width:50px;height:30px;flex:none;border-radius:15px;border:0;background:var(--line);padding:0}' +
    '#setBox .sw::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .15s}' +
    '#setBox .sw.on{background:var(--accent)}#setBox .sw.on::after{left:23px}' +
    '#setBox .close{width:100%;margin-top:12px;font:inherit;font-size:15px;padding:11px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
    '#setBox p{margin:8px 0 0;font-size:12px;color:var(--muted);line-height:1.5}' +
    '#setOpen{font:inherit;font-size:13px;padding:6px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
    '#setBox .upd{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}' +
    '#setBox .upd b{font-size:16px}' +
    '#setBox .upd .m{display:block;margin:4px 0 8px;font-size:13px;color:var(--muted);line-height:1.5}' +
    '#setBox .upd .m.ok{color:#2e7d32}#setBox .upd .m.bad{color:#c62828}#setBox .upd .m.new{color:var(--accent);font-weight:700}' +
    '#setBox .upd button{width:100%;font:inherit;font-size:15px;padding:11px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
    '#setBox .upd button.pri{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:700}' +
    '#setBox .upd button:disabled{opacity:.5}' +
    '#setBox .pref{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}' +
    '#setBox .pref b{font-size:16px}#setBox .pref small{display:block;color:var(--muted);font-size:12px;line-height:1.45;margin:2px 0 8px}' +
    '#setBox .pref .pr{display:flex;align-items:center;gap:6px;margin:6px 0}#setBox .pref .pr span{flex:none;width:92px;font-size:13px}' +
    '#setBox .pref .hd{margin:8px 0 2px}#setBox .pref .hd em{flex:1 1 0;min-width:0;box-sizing:border-box;height:34px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:700;text-align:center;line-height:1.2;border-radius:6px}' +
    '#setBox .pref .hd em i{display:block;font-style:normal;font-weight:400;font-size:10px;line-height:1.2;color:var(--muted)}' +
    '#setBox .pref .hd .r1{background:var(--accent);color:var(--on-accent)}#setBox .pref .hd .r1 i{color:var(--on-accent);opacity:.85}' +
    '#setBox .pref .hd .r2{background:rgba(31,94,255,.18);color:var(--fg)}' +
    '#setBox .pref .hd .r3{background:rgba(120,130,145,.18);color:var(--muted)}' +
    '#setBox .pref select.r1{border:2px solid var(--accent);font-weight:700}#setBox .pref select.r2{border-color:rgba(31,94,255,.45)}#setBox .pref select.r3{opacity:.85}' +
    '#setBox .pref select{flex:1;min-width:0;font:inherit;font-size:15px;padding:8px 6px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}' +
    '#updPill{font:inherit;font-size:13px;padding:6px 12px;border-radius:999px;border:1px solid var(--accent);background:var(--accent);color:var(--on-accent);font-weight:700}' +
    '#setBox .it{padding:8px 0}' +
    '#setBox .top .tb{display:flex;gap:6px;align-items:center}' +
    '#setBox .top .q{width:34px;height:34px;padding:0;border-radius:50%}#setBox .top .q[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}' +
    '#setBox .hq{margin-left:6px;width:20px;height:20px;padding:0;border-radius:50%;border:1px solid var(--muted);background:var(--surface);color:var(--muted);font:700 12px/1 var(--font-ui,inherit);vertical-align:middle}' +
    '#calPop{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px}' +
    '#calPop .cbox{width:100%;max-width:360px;max-height:86vh;overflow:auto;background:var(--surface);color:var(--fg);border-radius:16px;padding:18px;box-shadow:0 10px 30px rgba(0,0,0,.3)}' +
    '#calPop h3{margin:0 0 8px;font-size:17px}#calPop p{margin:6px 0;font-size:14px;line-height:1.55}#calPop ul{margin:6px 0 6px 18px;padding:0;font-size:14px;line-height:1.55}' +
    '#calPop .cbtn{display:flex;gap:8px;margin-top:14px}#calPop .cbtn button{flex:1;font:inherit;font-size:15px;padding:11px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}#calPop .cbtn .pri{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:700}' +
    '#calUrl{padding:8px 0 4px;border-top:1px solid var(--line)}#calUrl small{display:block;color:var(--muted);font-size:12px;line-height:1.45;margin:2px 0 8px}#calUrl .cbs{display:flex;gap:6px;flex-wrap:wrap}#calUrl code{display:block;word-break:break-all;font-size:11px;background:var(--bg);border-radius:8px;padding:6px 8px;margin:4px 0 8px;color:var(--muted)}' +
    '#hpop{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:24px}' +
    '#hpop .hbox{max-width:340px;background:var(--surface);color:var(--fg);border-radius:16px;padding:16px 18px;box-shadow:0 10px 30px rgba(0,0,0,.3)}' +
    '#hpop .hbox b{font-size:16px}#hpop .hbox p b{font-size:inherit}#hpop .hbox p{margin:8px 0;font-size:14px;line-height:1.55;color:var(--fg)}#hpop .hbox small{display:block;margin-top:6px;font-size:11px;color:var(--muted)}' +
    '#setBox .it .t{min-width:0}#setBox .it small.m{margin-top:1px;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#setBox .it small.m.ok{color:#2e7d32}#setBox .it small.m.bad{color:#c62828}#setBox .it small.m.new{color:var(--accent);font-weight:700}' +
    '#setBox .mini{flex:none;font:inherit;font-size:14px;padding:7px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
    '#setBox .mini.pri{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:700}#setBox .mini:disabled{opacity:.45}' +
    '#purgeBack{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}' +
    '#purgeBack .pgbox{width:100%;max-width:520px;max-height:80vh;overflow:auto;background:var(--surface);color:var(--fg);border-radius:16px 16px 0 0;padding:14px 16px calc(16px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
    '#purgeBack .pgtop{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}#purgeBack h2{margin:0;font-size:17px}' +
    '#purgeBack .pgtop button{font:inherit;font-size:14px;font-weight:700;padding:6px 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
    '#purgeBack .pglist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}' +
    '#purgeBack .pg{display:flex;align-items:center;gap:8px;padding:9px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);font-size:15px}#purgeBack .pg input{width:18px;height:18px}' +
    '#purgeBack .mini{font:inherit;font-size:15px;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}#purgeBack .mini:disabled{opacity:.45}' +
    '#purgeBack .mini.dng.arm{background:#c62828;border-color:#c62828;color:#fff;font-weight:700}' +
    '#cloudRow{gap:8px;flex-wrap:nowrap;align-items:center}#cloudOpen{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#setOpen,#updPill{flex:none;white-space:nowrap}';   // 한 줄 고정(글자가 길어져도 줄이 늘지 않게)
  document.head.appendChild(css);

  // 톱니(설정) 그림: 글자 ⚙ 는 아이폰에서 컬러 이모지로 나와 혼자 튐 → ? 버튼처럼 글자색 선 그림으로. 앱 안의 모든 톱니가 이것을 씀
  var GEAR_SVG = '<svg class="gi" width="1em" height="1em" style="vertical-align:-.14em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M19.1 9.3L21.8 10.0L21.8 14.0L19.1 14.7L18.9 15.1L20.3 17.5L17.5 20.3L15.1 18.9L14.7 19.1L14.0 21.8L10.0 21.8L9.3 19.1L8.9 18.9L6.5 20.3L3.7 17.5L5.1 15.1L4.9 14.7L2.2 14.0L2.2 10.0L4.9 9.3L5.1 8.9L3.7 6.5L6.5 3.7L8.9 5.1L9.3 4.9L10.0 2.2L14.0 2.2L14.7 4.9L15.1 5.1L17.5 3.7L20.3 6.5L18.9 8.9Z"/><circle cx="12" cy="12" r="3"/></svg>';
  var row = document.getElementById('cloudRow');
  if (!row) { row = document.createElement('div'); row.id = 'cloudRow'; row.style.cssText = 'display:flex;justify-content:center;margin:2px 0 8px'; document.body.appendChild(row); }
  var btn = document.createElement('button');
  btn.id = 'setOpen'; btn.type = 'button'; btn.innerHTML = GEAR_SVG + ' 설정';
  row.appendChild(btn);
  btn.addEventListener('click', open);

  /* ---------- 앱 업데이트: 서버의 최신 버전 확인 → 오래된 저장 파일을 비우고 새로 불러오기(근무 기록·설정은 그대로) ---------- */
  function curVer() {
    var e = document.getElementById('appVer'), m = e && e.textContent.match(/(\d+\.\d+\.\d+)/);
    return m ? m[1] : '알 수 없음';
  }
  function newer(a, b) {   // a 가 b 보다 새로우면 true
    var x = a.split('.').map(Number), y = b.split('.').map(Number);
    for (var i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
    return false;
  }
  function say(t, cls) { var m = document.getElementById('updMsg'); if (m) { m.textContent = t; m.className = 'm ' + (cls || ''); } }
  var latest = null;
  function checkUpdate() {
    var b = document.getElementById('updBtn'); b.disabled = true; say('확인 중…');
    fetch('./?c=' + Date.now(), { cache: 'reload' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/id="appVer"[^>]*>[^<]*?(\d+\.\d+\.\d+)/);
      if (!m) throw new Error('no version');
      latest = m[1]; b.disabled = false;
      if (newer(latest, curVer())) {
        say('새 버전 ' + latest + ' 나왔어요', 'new');
        b.textContent = '갱신'; b.className = 'mini pri';
        b.onclick = function () { doUpdate(); };
      } else {
        say('최신이에요 ✓ ' + curVer(), 'ok');
        b.textContent = '다시 받기'; b.className = 'mini';
        b.onclick = function () { doRefresh(); };
      }
    }).catch(function () {
      b.disabled = false; say('확인 실패 · 연결 확인', 'bad');
    });
  }
  // 같은 버전: 화면은 그대로 두고(설정 창 유지) 폰에 저장된 파일만 서버 최신본으로 다시 받아 둠. 다음에 앱을 열 때 적용돼요.
  function doRefresh() {
    var b = document.getElementById('updBtn'); if (b) b.disabled = true; say('받는 중…');
    Promise.all(['./', 'cloud.js', 'settings.js', 'sw.js'].map(function (f) { return fetch(f + '?c=' + Date.now(), { cache: 'reload' }).catch(function () {}); }))
      .then(function () { return navigator.serviceWorker ? navigator.serviceWorker.getRegistrations() : []; })
      .then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })
      .then(function () { return window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : null; })
      .then(function () { if (b) b.disabled = false; say('받아 뒀어요 ✓ 다음 실행 때 적용', 'ok'); })
      .catch(function () { if (b) b.disabled = false; say('받지 못했어요 · 연결 확인', 'bad'); });
  }
  function doUpdate() {
    var b = document.getElementById('updBtn'); if (b) b.disabled = true; say('갱신 중… 곧 다시 열려요');
    if (b) { try { sessionStorage.setItem('reopen-set-v1', '1'); } catch (e) {} }   // 설정에서 눌렀으면 새로 불러온 뒤 설정 창을 다시 엶
    var files = ['./', 'cloud.js', 'settings.js', 'sw.js'];
    Promise.all(files.map(function (f) { return fetch(f + (f === './' ? '?c=' : '?c=') + Date.now(), { cache: 'reload' }).catch(function () {}); }))   // 브라우저 임시 저장분(10분)을 건너뛰고 새로 받음
      .then(function () { return navigator.serviceWorker ? navigator.serviceWorker.getRegistrations() : []; })
      .then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })
      .then(function () { return window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : null; })
      .then(function () { location.replace(location.pathname + '?v=' + Date.now()); })   // 근무 기록(localStorage)은 건드리지 않음
      .catch(function () { if (b) b.disabled = false; say('갱신 실패 · 앱을 다시 열어 주세요', 'bad'); });
  }

  // 새 버전이 있으면 달력 아래 줄에 알림 버튼을 띄움 (30분에 한 번만 확인, 실패하면 조용히 무시)
  function autoCheck() {
    try { var last = +localStorage.getItem('upd-check-v1') || 0; if (Date.now() - last < 30 * 60 * 1000) return; localStorage.setItem('upd-check-v1', String(Date.now())); } catch (e) {}
    fetch('./?c=' + Date.now(), { cache: 'reload' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/id="appVer"[^>]*>[^<]*?(\d+\.\d+\.\d+)/);
      if (!m || !newer(m[1], curVer()) || document.getElementById('updPill')) return;
      var row = document.getElementById('cloudRow'), b = document.createElement('button');
      b.id = 'updPill'; b.type = 'button'; b.textContent = '⬆ 새 버전 ' + m[1] + ' 갱신';
      b.addEventListener('click', function () { b.disabled = true; b.textContent = '갱신하는 중…'; doUpdate(); });
      if (row) row.appendChild(b);
    }).catch(function () {});
  }
  setTimeout(autoCheck, 3000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') autoCheck(); });

  // 설정에서 '갱신/다시 불러오기'를 눌러 화면이 새로 불러와졌으면 설정 창을 닫힌 채로 두지 않고 다시 연다
  (function () {
    var f = null; try { f = sessionStorage.getItem('reopen-set-v1'); sessionStorage.removeItem('reopen-set-v1'); } catch (e) {}
    if (!f) return;
    setTimeout(function () {
      if (!back) open();
      say('갱신 완료 ✓ ' + curVer(), 'ok');
      var m = document.getElementById('updMsg'); if (m && m.scrollIntoView) m.scrollIntoView({ block: 'center' });
    }, 30);
  })();

  var back = null;
  // 아이폰: 설정 창이 열린 동안 뒤 화면을 고정해야 창 안 스크롤이 끊기지 않음
  var lockY = 0;
  function lockPage() { lockY = window.scrollY; document.body.style.cssText += ';position:fixed;top:' + (-lockY) + 'px;left:0;right:0;overflow:hidden'; }
  function unlockPage() { ['position', 'top', 'left', 'right', 'overflow'].forEach(function (k) { document.body.style[k] = ''; }); window.scrollTo(0, lockY); }
  function close() { if (back) { back.remove(); back = null; unlockPage(); refreshSmsBtn(); } }
  function open() {
    back = document.createElement('div'); back.id = 'setBack'; lockPage();
    // 설정 창은 바깥을 눌러도 닫히지 않고, '닫기' 버튼으로만 닫음(실수로 닫히는 것 방지)
    document.body.appendChild(back);
    build();
  }
  // 설정을 바꾸면 화면을 새로 불러오지 않고 바로 적용 + 창 내용만 다시 그림(창은 닫히지 않음)
  function applyNow() { window.dispatchEvent(new Event('settingschanged')); build(); }
  // 지난 달 기록 정리: 이 폰의 데이터에서 고른 달 이전(포함)을 지움. 서버에는 '서버 저장'을 눌러야 반영돼요.
  // ----- 지난 기록: 기록이 있는 지난 달 목록 -----
  function pastMonths() {
    var all = {}; try { all = JSON.parse(localStorage.getItem('plan-inputs-v4')) || {}; } catch (e) {}
    var n = new Date(), cur = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2);
    return Object.keys(all).filter(function (k) {
      if (!/^\d{4}-\d{2}$/.test(k) || k >= cur) return false;
      var m = all[k] || {};
      return !!m.fm || ['d', 'x', 'a', 'ax'].some(function (f) { return m[f] && Object.keys(m[f]).length; });   // 기록이 하나라도 있는 달만
    }).sort();
  }
  function openPurge() {
    var pm = pastMonths();
    var old = document.getElementById('purgeBack'); if (old) old.remove();
    var e = document.createElement('div'); e.id = 'purgeBack';
    var rows = pm.map(function (k) { return '<label class="pg"><input type="checkbox" value="' + k + '"><span>' + k.slice(0, 4) + '년 ' + (+k.slice(5)) + '월</span></label>'; }).join('');
    e.innerHTML = '<div class="pgbox"><div class="pgtop"><h2>지울 달 고르기</h2><button type="button" id="pgX">닫기</button></div>' +
      (pm.length ? '<div class="pglist">' + rows + '</div><button type="button" id="pgAll" class="mini" style="width:100%;margin:6px 0">전체 선택/해제</button>' +
        '<button type="button" id="pgGo" class="mini dng" style="width:100%" disabled>지우기</button>' : '<p>지울 지난 달 기록이 없어요.</p>') + '</div>';
    document.body.appendChild(e);
    function close2() { e.remove(); }
    e.addEventListener('click', function (ev) { if (ev.target === e) close2(); });
    document.getElementById('pgX').addEventListener('click', close2);
    if (!pm.length) return;
    var boxes = [].slice.call(e.querySelectorAll('input[type=checkbox]')), go = document.getElementById('pgGo'), armT = null;
    function sel() { return boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; }); }
    function refresh() { var n = sel().length; go.disabled = !n; go.textContent = n ? n + '개월 지우기' : '지우기'; go.classList.remove('arm'); go.removeAttribute('data-arm'); }
    boxes.forEach(function (b) { b.addEventListener('change', refresh); });
    document.getElementById('pgAll').addEventListener('click', function () { var all = boxes.every(function (b) { return b.checked; }); boxes.forEach(function (b) { b.checked = !all; }); refresh(); });
    go.addEventListener('click', function () {
      var ks = sel(); if (!ks.length) return;
      if (go.getAttribute('data-arm') !== '1') {   // 첫 번째 누름: 한 번 더 확인
        go.setAttribute('data-arm', '1'); go.classList.add('arm'); go.textContent = '한 번 더 누르면 ' + ks.length + '개월이 지워져요';
        clearTimeout(armT); armT = setTimeout(refresh, 6000); return;
      }
      var all = {}; try { all = JSON.parse(localStorage.getItem('plan-inputs-v4')) || {}; } catch (e2) {}
      ks.forEach(function (k) { delete all[k]; });
      try { localStorage.setItem('plan-inputs-v4', JSON.stringify(all)); localStorage.removeItem('undo-stack-v1'); sessionStorage.setItem('restore-view-v1', '1'); } catch (e3) {}
      location.reload();
    });
  }

  var HELP = [
    ['약속', '평일 칸에서 눌러 표시해요. 그날은 8시간으로 고정돼요. 끄면 약속 단계가 빠져요.'],
    ['선호 근무시간', '"최대로 채우기"로 시작한 달에서, 월 최대 시간에 딱 맞는 조합 중 1순위를 가장 많이 써요. 시간이 많은 날은 월초로 모아요. 맞는 조합이 없으면 기존 방식으로 맞춰요. 필수로 시작한 달은 쓰이지 않고, 이미 정해진 날은 안 바뀌어요. 스위치를 꺼도 정한 값은 그대로 적용돼요.'],
    ['운동', '끄면 운동 칸과 "운동 n/7" 표시가 사라지고, 운동 횟수 조건 없이 근무시간만 배분해요.'],
    ['운동 목표 횟수', '지금 보고 있는 달의 운동 목표 횟수예요(달마다 따로, 기본 7번). 연속 2개월 합쳐서 13번 이상이어야 해서 "2개월 운동" 칸에 직전 달과의 합계를 보여줘요. 모자라면 빨갛게 알려줘요.'],
    ['지난 기록 지우기', '누르면 지울 달을 고르는 창이 떠요. 이번 달과 앞으로의 달은 지우지 않고, 이 폰에 기록이 남아 있는 지난 달만 목록에 떠요(없으면 ‘지울 달 없음’). 이 폰에서 지워지고, 서버에도 지우려면 지운 뒤 ☁ 서버 저장을 눌러요. 저장 전에는 "저장 안 한 변경 되돌리기"로 복구할 수 있고, 저장하면 되돌릴 수 없어요. 기록이 없는 지난 달은 빈 달로 보여요.'],
    ['기기 이름', '이 기기를 부르는 이름이에요. 서버에 저장할 때 같이 올라가서, 다른 기기에서 "아이패드에서 5분 전에 저장했어요"처럼 누가 바꿨는지 보여줘요. 정하지 않으면 아이폰·아이패드·맥 등으로 자동으로 붙어요.'],
    ['캘린더 출근 연동', '내 출근일을 폰 캘린더에 "출근" 구독 캘린더로 보여줘요. 기본은 꺼져 있어요.<br>· 서버에 로그인한 상태에서 켜요.<br>· 켜면 구독 주소가 만들어져요. <b>구독 추가</b>를 누르면 폰 캘린더에 "출근" 캘린더가 새로 생겨요(읽기 전용).<br>· ☁ 서버 저장을 누를 때마다 출근 일정이 추가·삭제돼요. 폰이 가져오는 데 몇 분~몇 시간 걸릴 수 있어요.<br>· <b>주소 복사</b>는 다른 기기에서 구독할 때 써요. 주소를 아는 사람은 내 출근일을 볼 수 있으니 남에게 알리지 마세요. 새어 나갔다면 <b>새 주소</b>를 누르면 이전 주소는 못 써요(새 주소로 다시 구독).<br>· 알람 단축어 설정은 관리자에게 문의해 주세요.'],
    ['근무 문자 받기', '켜면 메인 화면 맨 아래 왼쪽에 <b>✉</b>(문자 보내기) 버튼이 생겨요. 기본은 꺼져 있어요.<br>· 스위치를 켠 뒤 이름 옆 <b>' + GEAR_SVG + '</b> 를 누르면 받는 사람을 여러 명 넣고 뺄 수 있어요(이름 + 아이폰 번호).<br>· 아이폰(iMessage)으로만 보내요.<br>· 받는 사람 목록은 ☁ 서버 저장 때 같이 올라가요.'],
    ['문자 보내기', '오늘부터 4주(일요일 시작)의 집 도착 시간을 달력 이미지로 만들어요. <b>공유</b>를 누르면 메시지·카톡 등으로 보낼 수 있어요.<br>· 7:35 출근 + 근무 + 점심 1시간(4시간 이하 근무는 없음) + 운동 1시간으로 퇴근 시각을 잡고, 퇴근차 기준으로 집 도착 시간을 적어요.<br>· 약속 날은 ?시, 토·일·공휴일 근무는 출근으로 적어요.<br>· 이 폰에 있는 근무표로 그려요(☁ 서버 불러오기 뒤에 누르면 최신).'],
    ['앱 업데이트', '새 버전이 있는지 확인해요. 갱신해도 근무 기록과 설정은 그대로 남아요.'],
    ['관리자', '사용자 관리와 월별 필수 근무시간을 입력하는 페이지예요. 관리자 비밀번호가 있어야 들어갈 수 있어요.']
  ];
  function hq(name) { return '<button type="button" class="hq" data-hq="' + name + '" aria-label="' + name + ' 설명">?</button>'; }
  function showHelp(name) {   // 항목별 도움말 팝업: 아무 데나 누르면 닫힘
    var old = document.getElementById('hpop'); if (old) old.remove();
    var t = ''; HELP.forEach(function (x) { if (x[0] === name) t = x[1]; });
    var e = document.createElement('div'); e.id = 'hpop';
    e.innerHTML = '<div class="hbox"><b>' + name + '</b><p>' + t + '</p><small>아무 데나 누르면 닫혀요</small></div>';
    e.addEventListener('click', function () { e.remove(); });
    document.body.appendChild(e);
  }
  function devNameS() {
    try { var n = localStorage.getItem('device-name-v1'); if (n) return n; } catch (e) {}
    var ua = navigator.userAgent || '';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return '아이패드';
    if (/iPhone/.test(ua)) return '아이폰';
    if (/Android/.test(ua)) return '안드로이드';
    if (/Macintosh/.test(ua)) return '맥';
    return '기기';
  }
  // 캘린더 출근 연동(구독 캘린더): 켜기 전에 기능·준비물을 알려주고 확인을 받음(기본 꺼짐)
  var FN = 'iqzswnpfxdjsnxlvisxf.supabase.co/functions/v1/cal?t=';
  var calTok = null, calAsked = false;
  function cloudLogin() { try { return window.__cloud && window.__cloud.login(); } catch (e) { return null; } }
  function calRpc(fn, args) { return window.__cloud ? window.__cloud.rpc(fn, args) : Promise.resolve({ ok: false, error: 'network' }); }
  function confirmCal() {
    var old = document.getElementById('calPop'); if (old) old.remove();
    var e = document.createElement('div'); e.id = 'calPop';
    e.innerHTML = '<div class="cbox"><h3>캘린더 출근 연동</h3>' +
      '<p>켜면 내 출근일을 폰 캘린더에 <b>"출근" 구독 캘린더</b>로 보여줘요. ☁ 서버 저장을 누를 때마다 <b>출근 일정이 추가·삭제</b>돼요. 근무 시간이 있는 날은 추가되고, 휴가·쉼으로 바꾸면 지워져요.</p>' +
      '<p><b>미리 알아 둘 것</b></p><ul>' +
      '<li>서버에 <b>로그인</b>한 상태여야 해요(☁ 서버 저장/불러오기).</li>' +
      '<li>구독하면 캘린더 앱에 이름이 <b>"출근"</b>인 <b>새 캘린더</b>가 생겨요. 기존 캘린더와 따로 보이고, 읽기 전용이에요.</li>' +
      '<li>폰이 구독 일정을 가져오는 데 몇 분~몇 시간 걸릴 수 있어요.</li>' +
      '<li>출근 여부로 알람을 켜고 끄려면 <b>단축어(Shortcuts)</b> 설정이 필요해요. 이 부분은 <b>관리자에게 문의</b>해 주세요.</li></ul>' +
      '<p id="calErr" style="color:#c62828;font-size:13px"></p>' +
      '<p style="color:var(--muted);font-size:12px">언제든 설정에서 끌 수 있어요.</p>' +
      '<div class="cbtn"><button type="button" id="calNo">취소</button><button type="button" id="calYes" class="pri">켜기</button></div></div>';
    document.body.appendChild(e);
    document.getElementById('calNo').addEventListener('click', function () { e.remove(); });
    document.getElementById('calYes').addEventListener('click', function () {
      var err = document.getElementById('calErr'), lg = cloudLogin();
      if (!lg) { err.textContent = '먼저 ☁ 서버 저장/불러오기에서 로그인해 주세요.'; return; }
      var yb = document.getElementById('calYes'); yb.disabled = true; err.textContent = '';
      calRpc('app_cal_enable', { p_name: lg.name, p_pin: lg.pin, p_rotate: false }).then(function (r) {
        if (!r || !r.ok) { yb.disabled = false; err.textContent = '켜지 못했어요. ' + (r && r.error === 'bad_login' ? '이름·PIN을 확인해 주세요.' : '서버에 구독 기능이 아직 준비되지 않았을 수 있어요. 관리자에게 문의해 주세요.'); return; }
        calTok = r.token; var cur = read(); cur.cal = true; write(cur); e.remove(); applyNow();
      });
    });
  }
  function calOff() {
    var lg = cloudLogin(), cur = read(); delete cur.cal; write(cur); calTok = null; calAsked = false;
    if (lg) calRpc('app_cal_disable', { p_name: lg.name, p_pin: lg.pin });   // 구독 주소를 못 쓰게 토큰을 지움(서버 준비 전이면 조용히 무시)
    applyNow();
  }
  function calUrlHtml() {
    if (!calTok) return '<div id="calUrl"><small>' + (cloudLogin() ? '구독 주소를 불러오는 중…' : '서버에 로그인하면 구독할 수 있어요.') + '</small></div>';
    return '<div id="calUrl"><div class="cbs"><button type="button" class="mini pri" id="calAdd">구독 추가</button><button type="button" class="mini" id="calCopy">주소 복사</button><button type="button" class="mini" id="calNew">새 주소</button></div></div>';
  }
  function calLoadTok() {
    var lg = cloudLogin(); if (calAsked || calTok || !lg) return; calAsked = true;
    calRpc('app_cal_enable', { p_name: lg.name, p_pin: lg.pin, p_rotate: false }).then(function (r) { if (r && r.ok) { calTok = r.token; if (back) build(); } });
  }
  // 근무 문자: 지금은 이 이름으로 로그인한 계정에만 보임(다른 계정은 기능 없음)
  var SMS_USERS = ['김동주'];
  function smsAllowed() { var lg = cloudLogin(); return !!lg && SMS_USERS.indexOf(String(lg.name).trim()) >= 0; }
  function telFmt(v) { var d = String(v || '').replace(/\D/g, ''); return d.length === 11 ? d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7) : d; }
  // ===== 집 도착 시간 이미지 (김동주 전용) =====
  // 맥미니의 scripts/worklog_image.py 와 같은 규칙·모양. 규칙을 바꾸면 두 곳 모두 고친다.
  var ARR = {
    start: 7 * 60 + 35,   // 출근 7:35
    lunch: 60,            // 점심 1시간
    noLunchMax: 4 * 60,   // 4시간 이하 근무는 점심 없음
    ex: 60,               // 운동 있는 날 +1시간
    weeks: 4,             // 이번 주(일요일 시작) 포함 4주
    // 퇴근 시각 부터, 까지(포함) -> 집 도착
    table: [['10:26', '11:55', '2시'], ['11:56', '12:55', '3시'], ['12:56', '14:25', '5시'], ['14:26', '15:55', '6시'],
            ['16:15', '17:15', '8시'], ['17:16', '18:15', '9시'], ['18:16', '19:15', '9시'], ['19:16', '20:15', '10시'],
            ['20:16', '21:15', '11시'], ['21:16', '23:59', '12시']],
    unknown: '?시',       // 약속 있는 날
    holiday: '출근'       // 토·일·공휴일 근무
  };
  function arrMin(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  function workMin(code) { var m = /^(\d+)(?::(\d{2}))?$/.exec(String(code)); return m ? +m[1] * 60 + +(m[2] || 0) : null; }
  function clock12(min) { min %= 1440; var h = Math.floor(min / 60); return (h % 12 || 12) + ':' + ('0' + (min % 60)).slice(-2); }
  // 근무값 -> {k: 종류, t: 큰 글자}. 입력 없음이면 null
  function arrCell(code, ex, dine, hol) {
    if (code === 'edu') return { k: 'edu', t: '교육' };
    if (code === 'leave') return { k: 'leave', t: '휴가' };
    if (code === 'off') return { k: 'off', t: '휴무' };
    var w = workMin(code); if (w === null) return null;
    if (hol) return { k: 'work', t: ARR.holiday };
    if (dine) return { k: 'work', t: ARR.unknown };
    var end = ARR.start + w + (w > ARR.noLunchMax ? ARR.lunch : 0) + (ex ? ARR.ex : 0);
    for (var i = 0; i < ARR.table.length; i++) { var r = ARR.table[i]; if (arrMin(r[0]) <= end && end <= arrMin(r[1])) return { k: 'work', t: r[2] }; }
    return { k: 'early', t: clock12(end) };   // 규칙 없는 시각: 퇴근 시각을 회색으로
  }
  var ARR_KIND = { work: ['#e8efff', '#1f5eff'], edu: ['#e6f6ec', '#1a8a4a'], leave: ['#fff1e0', '#d9730d'], off: ['#f2f2f7', '#8a8a8e'], early: ['#f2f2f7', '#8a8a8e'] };
  function hsl(h, s, l, a) {   // 흰 바탕에 a 만큼 겹친 색
    var f = function (n) { var k = (n + h / 30) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round((v * a + (1 - a)) * 255); };
    return 'rgb(' + f(0) + ',' + f(8) + ',' + f(4) + ')';
  }
  // 앱 달력처럼 집 도착이 이를수록 초록, 늦을수록 빨강. 약속(?시)·휴일 출근은 12시와 같은 색
  function arrColors(t) {
    var m = /^(\d+)시$/.exec(t === ARR.unknown || t === ARR.holiday ? '12시' : t); if (!m) return null;
    var x = Math.min(Math.max((+m[1] + 12 - 14) / 10, 0), 1), h = 150 - 150 * x;
    return [hsl(h, .65, .5, .3), hsl(h, .65, .32, 1)];
  }
  function drawArrival() {
    var months = {}; try { months = JSON.parse(localStorage.getItem('plan-inputs-v4')) || {}; } catch (e) {}
    var hol = window.__HOL || {};
    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function get(f, d) { var k = iso(d), mo = months[k.slice(0, 7)] || {}; return (mo[f] || {})[k]; }
    function add(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
    var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), first = add(today, -today.getDay());
    // 줄: 한 주 안에서 달이 바뀌면 두 줄로 나누고 새 달 줄 위에 구분선
    var rows = [];
    for (var w = 0; w < ARR.weeks; w++) {
      var wk = []; for (var c = 0; c < 7; c++) { var d = add(first, 7 * w + c); wk.push(d >= today ? d : null); }
      var nw = -1; wk.forEach(function (d, c) { if (nw < 0 && d && d.getDate() === 1 && d > today) nw = c; });
      if (nw < 0) { rows.push([wk, false]); continue; }
      var before = wk.map(function (d, c) { return c < nw ? d : null; }), after = wk.map(function (d, c) { return c >= nw ? d : null; });
      if (before.some(Boolean)) rows.push([before, false]);
      rows.push([after, true]);
    }
    var W = 1080, PAD = 30, TOP = 140, HEAD = 64, CH = 172, CW = (W - PAD * 2) / 7, H = TOP + HEAD + CH * rows.length + 30;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d'), FF = '-apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    function font(px, b) { x.font = (b ? '700 ' : '400 ') + px + 'px ' + FF; }
    function text(t, px, b, color, tx, ty, align, base) { font(px, b); x.fillStyle = color; x.textAlign = align || 'left'; x.textBaseline = base || 'top'; x.fillText(t, tx, ty); }
    function rrect(x0, y0, x1, y1, r, fill, stroke, lw) {
      x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x1, y0, x1, y1, r); x.arcTo(x1, y1, x0, y1, r); x.arcTo(x0, y1, x0, y0, r); x.arcTo(x0, y0, x1, y0, r); x.closePath();
      if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); }
    }
    function line(x0, y0, x1, y1, color, lw) { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.strokeStyle = color; x.lineWidth = lw; x.stroke(); }
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    text('아빠 도착 시간', 60, true, '#1d1d1f', PAD + 6, 44);
    '일월화수목금토'.split('').forEach(function (n, i) { text(n, 32, true, i === 0 ? '#e5484d' : i === 6 ? '#1f5eff' : '#8a8a8e', PAD + CW * (i + .5), TOP + 14, 'center'); });
    line(PAD, TOP + HEAD, W - PAD, TOP + HEAD, '#e5e5ea', 2);
    rows.forEach(function (row, r) {
      var week = row[0], divider = row[1], y0 = TOP + HEAD + CH * r, fc = week.findIndex(Boolean);
      var monthLeft = (r === 0 || divider) && fc > 0;   // 월 표시: 비어 있는 일요일 칸에 크게
      if (monthLeft) text((week[fc].getMonth() + 1) + '월', 48, true, '#1d1d1f', PAD + CW * .5, y0 + CH / 2, 'center', 'middle');
      week.forEach(function (d, c) {
        if (!d) return;
        var x0 = PAD + CW * c, k = iso(d), dow = d.getDay(), isHol = dow === 0 || dow === 6 || !!hol[k];
        var cell = arrCell(get('d', d) || '', get('x', d) === true, get('x', d) === 'dine', isHol);
        if (cell) { var col = arrColors(cell.t) || ARR_KIND[cell.k]; rrect(x0 + 6, y0 + 8, x0 + CW - 6, y0 + CH - 8, 18, col[0]); }
        if (+d === +today) rrect(x0 + 4, y0 + 6, x0 + CW - 4, y0 + CH - 6, 20, null, '#1f5eff', 5);
        var label = (c === fc && (r === 0 || divider) && !monthLeft) ? (d.getMonth() + 1) + '/' + d.getDate() : String(d.getDate());
        text(label, 30, true, (dow === 0 || hol[k]) ? '#e5484d' : dow === 6 ? '#1f5eff' : '#1d1d1f', x0 + 18, y0 + 16);
        if (cell) text(cell.t, cell.t.length <= 4 ? 46 : 42, true, col[1], x0 + CW / 2, y0 + 72, 'center');
        var note = get('sc', d);
        if (typeof note === 'string' && note) text(note.length <= 5 ? note : note.slice(0, 4) + '…', 22, false, '#8a8a8e', x0 + CW / 2, y0 + CH - 38, 'center');
      });
      line(PAD, y0 + CH, W - PAD, y0 + CH, '#e5e5ea', 1);
      if (divider && r > 0) line(PAD, y0, W - PAD, y0, '#1d1d1f', 4);   // 달 구분선
    });
    return cv;
  }
  // ===== 근무 문자: 받는 사람 목록 · 메인 '✉ 문자 보내기' 버튼 (김동주 전용) =====
  // 받는 사람은 설정값 smsList: [{n: 이름, t: '01012345678', off: true(보내지 않음, 없으면 보냄)}] (☁ 서버 저장 때 같이 올라감)
  var SMS_MAX = 10;
  function smsList(o) {
    o = o || read();
    if (Array.isArray(o.smsList)) return o.smsList;
    return o.smsTo ? [{ n: '나', t: o.smsTo }] : [];   // 예전 한 명짜리 번호(smsTo)는 목록 첫 줄로
  }
  function smsActive(o) { return smsList(o).filter(function (c) { return !c.off; }).map(function (c) { return { n: c.n, t: c.t }; }); }   // 켜 둔 사람만
  function saveSmsList(list) { var cur = read(); cur.smsList = list; delete cur.smsTo; write(cur); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  (function () {   // 받는 사람 창·문자 보내기 버튼 모양
    var st = document.createElement('style');
    st.textContent =
      '#setBox .hq.gear{margin-left:4px;display:inline-flex;align-items:center;justify-content:center}#setBox .hq.gear svg{width:13px;height:13px;display:block}#setBox .hq.gear:disabled{opacity:.35}' +
      '#calPop .ctl{margin:8px 0;border:1px solid var(--line);border-radius:10px;overflow:hidden}' +
      '#calPop .ct{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid var(--line);font-size:15px}#calPop .ct:first-child{border-top:0}' +
      '#calPop .ct b{flex:none;min-width:56px}#calPop .ct span{flex:1;color:var(--muted);font-variant-numeric:tabular-nums}' +
      '#calPop .ct button{font:inherit;font-size:13px;padding:4px 10px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:#c62828}' +
      '#calPop .csw{position:relative;width:40px;height:24px;flex:none;border-radius:12px;border:0!important;background:var(--line)!important;padding:0!important}#calPop .csw::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}#calPop .csw.on{background:var(--accent)!important}#calPop .csw.on::after{left:19px}' +
      '#calPop .ct.off b,#calPop .ct.off span{opacity:.4}' +
      '#calPop .ctpick{display:block;width:100%;margin-top:6px;font:inherit;font-size:14px;padding:9px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}' +
      '#calPop label.ct{cursor:pointer}#calPop label.ct input{flex:none;width:20px;height:20px;margin:0}#calPop .cbtn{flex-wrap:wrap}' +
      '#calPop .ct.none{color:var(--muted);justify-content:center}' +
      '#calPop .cta{display:flex;gap:6px;margin-top:8px}#calPop .cta input{min-width:0;font:inherit;font-size:15px;padding:9px 8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}' +
      '#calPop .cta #ctName{flex:0 0 28%}#calPop .cta #ctTel{flex:1}#calPop .cta button{flex:none;font:inherit;font-size:14px;font-weight:700;padding:9px 12px;border-radius:8px;border:1px solid var(--accent);background:var(--accent);color:var(--on-accent)}' +
      '#calPop .rcv{font-size:13px;color:var(--fg);margin:8px 0 0}' +
      '#smsToast{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:95;max-width:calc(100% - 64px);padding:10px 18px;border-radius:14px;background:rgba(40,40,44,.62);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;font-size:14px;text-align:center;pointer-events:none;transition:opacity .25s}#smsToast.bad{background:rgba(198,40,40,.85)}#smsToast.hide{opacity:0}' +
      '#smsSend:disabled{opacity:.4}#smsSend{flex:none;white-space:nowrap;font:inherit;font-size:15px;line-height:1;padding:6px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}';
    document.head.appendChild(st);
  })();
  // 받는 사람 창: 목록(삭제) + 이름·번호 넣고 추가. 창 안에서 바꾼 건 임시(draft)로만 두고 '완료'에서 저장, '취소'는 버림
  function openContacts() {
    var old = document.getElementById('calPop'); if (old) old.remove();
    var e = document.createElement('div'); e.id = 'calPop';
    // 폰 연락처 고르기(Contact Picker). 아이폰은 사파리 기능 플래그를 켜야 있음. 없으면 버튼을 안 보여 줌
    var canPick = !!(navigator.contacts && navigator.contacts.select);
    var draft = smsList().map(function (c) { return Object.assign({}, c); });   // 복사본(취소하면 버림)
    function draw() {
      var list = draft;
      e.innerHTML = '<div class="cbox"><h3>받는 사람</h3>' +
        '<p style="color:var(--muted);font-size:12px">메인 화면의 ✉ 를 누르면 스위치를 켠 사람에게만 도착 시간 이미지를 보내요. 아이폰(iMessage) 번호만 돼요.</p>' +
        '<div class="ctl">' + (list.length ? list.map(function (c, i) { return '<div class="ct' + (c.off ? ' off' : '') + '"><b>' + esc(c.n) + '</b><span>' + telFmt(c.t) + '</span><button type="button" class="csw' + (c.off ? '' : ' on') + '" data-tg="' + i + '" aria-label="' + esc(c.n) + ' 보내기 켜기/끄기"></button><button type="button" data-del="' + i + '">삭제</button></div>'; }).join('') : '<div class="ct none">아직 없어요</div>') + '</div>' +
        (list.length < SMS_MAX ? '<div class="cta"><input id="ctName" placeholder="이름" maxlength="8"><input id="ctTel" type="tel" inputmode="numeric" placeholder="010-0000-0000"><button type="button" id="ctAdd">추가</button></div>' : '<p style="font-size:12px;color:var(--muted)">최대 ' + SMS_MAX + '명까지예요.</p>') +
        (list.length < SMS_MAX && canPick ? '<button type="button" id="ctPick" class="ctpick">📇 연락처에서 불러오기</button>' : '') +
        '<p id="ctErr" style="color:#c62828;font-size:13px;min-height:1em"></p>' +
        '<p style="color:var(--muted);font-size:12px">완료를 누르면 저장돼요. ☁ 서버 저장까지 하면 다른 기기에도 반영돼요.</p>' +
        '<div class="cbtn"><button type="button" id="ctCancel">취소</button><button type="button" id="ctDone" class="pri">완료</button></div></div>';
      e.querySelector('#ctCancel').addEventListener('click', function () { e.remove(); });   // 바꾼 것 버림
      e.querySelector('#ctDone').addEventListener('click', function () { saveSmsList(draft); e.remove(); if (back) build(); });
      Array.prototype.forEach.call(e.querySelectorAll('[data-tg]'), function (b) {   // 켜기/끄기 (지우지 않고 잠깐 빼 두기)
        b.addEventListener('click', function () { var c = draft[+b.getAttribute('data-tg')]; if (c.off) delete c.off; else c.off = true; draw(); });
      });
      Array.prototype.forEach.call(e.querySelectorAll('[data-del]'), function (b) {
        b.addEventListener('click', function () { draft.splice(+b.getAttribute('data-del'), 1); draw(); });
      });
      var pick = e.querySelector('#ctPick');
      if (pick) pick.addEventListener('click', function () {   // 고른 한 사람의 이름·번호만 받아서 칸에 채움(저장은 '추가'·'완료'에서)
        var err = e.querySelector('#ctErr');
        navigator.contacts.select(['name', 'tel'], { multiple: false }).then(function (r) {
          var c = r && r[0]; if (!c) return;
          var tels = (c.tel || []).map(function (t) { return String(t).replace(/\D/g, '').replace(/^82(?=10)/, '0'); });   // +82 10… → 010…
          var t = tels.filter(function (x) { return /^01[0-9]{8,9}$/.test(x); })[0];
          e.querySelector('#ctName').value = String((c.name || [])[0] || '').trim().slice(0, 8);
          e.querySelector('#ctTel').value = t ? telFmt(t) : '';
          err.textContent = t ? '' : '이 연락처에 휴대폰 번호가 없어요. 직접 적어 주세요.';
        }).catch(function () { err.textContent = '연락처를 열지 못했어요.'; });
      });
      var add = e.querySelector('#ctAdd');
      if (add) add.addEventListener('click', function () {
        var n = e.querySelector('#ctName').value.trim(), t = e.querySelector('#ctTel').value.replace(/\D/g, ''), err = e.querySelector('#ctErr');
        if (!n) { err.textContent = '이름을 적어 주세요.'; return; }
        if (!/^01[0-9]{8,9}$/.test(t)) { err.textContent = '휴대폰 번호를 확인해 주세요.'; return; }
        var l = draft;
        if (l.some(function (c) { return c.t === t; })) { err.textContent = '이미 있는 번호예요.'; return; }
        l.push({ n: n, t: t }); draw();
      });
    }
    draw();
    document.body.appendChild(e);
  }
  // 메인 맨 아래 줄 맨 왼쪽: ✉ 문자 보내기 (근무 문자 받기를 켠 김동주 계정에서만 보임)
  var smsBtn = null;
  function refreshSmsBtn() {
    var row = document.getElementById('cloudRow'); if (!row) return;
    if (!smsBtn) {
      smsBtn = document.createElement('button'); smsBtn.id = 'smsSend'; smsBtn.type = 'button'; smsBtn.textContent = '✉'; smsBtn.setAttribute('aria-label', '문자 보내기'); smsBtn.title = '문자 보내기';
      smsBtn.addEventListener('click', function () {   // 실수로 여러 번 누르지 않게 한 번 누르면 5초 동안 꺼 둠
        if (smsBtn.disabled) return;
        smsBtn.disabled = true; setTimeout(function () { smsBtn.disabled = false; }, 5000);
        openArrival();
      });
    }
    if (smsBtn.parentNode !== row || row.firstChild !== smsBtn) row.insertBefore(smsBtn, row.firstChild);
    smsBtn.hidden = !(smsAllowed() && on(read(), 'sms'));
  }
  setTimeout(refreshSmsBtn, 0);
  window.addEventListener('settingschanged', refreshSmsBtn);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refreshSmsBtn(); });
  // 미리 보기 창: 이미지 + 받는 사람 + 보내기
  // 보내기 → 서버에 '보내줘' 요청(이미지 + 받는 사람) → 맥미니가 1분 안에 iMessage로 보냄 → 결과를 여기서 보여줌
  var SMS_ERR = { bad_login: '이름·PIN을 확인해 주세요.', locked: '로그인이 잠시 잠겼어요. 10분 뒤에 해 주세요.', too_soon: '방금 보냈어요. 잠시 뒤에 다시 눌러 주세요.',
    bad_to: '받는 사람을 확인해 주세요.', bad_image: '이미지를 만들지 못했어요.', network: '연결을 확인해 주세요.' };
  // 맥미니(worklog_sms_listen.py)가 듣고 있는 실시간 채널에 신호만 보냄. 내용은 없음(요청은 이름+PIN으로만 읽힘)
  function smsPing() {
    try {
      fetch('https://iqzswnpfxdjsnxlvisxf.supabase.co/realtime/v1/api/broadcast', {
        method: 'POST', headers: { apikey: 'sb_publishable_xL6Ih_CqeQ0PzfTJvJxMew_BtSMd68T', 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ topic: 'worklog-sms', event: 'new', payload: {} }] })
      }).catch(function () {});
    } catch (x) {}
  }
  // 화면 가운데에 잠깐 뜨는 작은 알림 (문자 보내기 결과). keep: 보이는 시간(ms)
  var toastT = null;
  function smsToast(text, bad, keep) {
    var t = document.getElementById('smsToast');
    if (!t) { t = document.createElement('div'); t.id = 'smsToast'; document.body.appendChild(t); }
    t.textContent = text; t.className = bad ? 'bad' : '';   // 가운데 작은 반투명 팝업, keep(ms) 뒤 흐려지며 사라짐
    clearTimeout(toastT); if (keep) toastT = setTimeout(function () { t.className += ' hide'; }, keep);
  }
  document.addEventListener('pointerdown', function () {   // 알림이 떠 있을 때 아무 데나 누르면 바로 사라짐(누른 곳의 동작은 그대로)
    var t = document.getElementById('smsToast');
    if (t && !/\bhide\b/.test(t.className)) { clearTimeout(toastT); t.className += ' hide'; }
  }, true);
  function openArrival() {
    var old = document.getElementById('calPop'); if (old) old.remove();
    var cv = drawArrival(), e = document.createElement('div'), all = smsList(), img = cv.toDataURL('image/png'), timer = null;
    e.id = 'calPop';   // 캘린더 안내창과 같은 모양(CSS)을 씀
    // 등록한 연락처 전부를 체크박스로 보여 줌 (설정에서 '보내지 않음'으로 꺼 둔 사람은 처음에 체크 해제)
    var rows = all.map(function (c, i) {
      return '<label class="ct"><input type="checkbox" class="arrCk" data-i="' + i + '"' + (c.off ? '' : ' checked') + '><b>' + esc(c.n) + '</b><span>' + esc(c.t) + '</span></label>';
    }).join('');
    e.innerHTML = '<div class="cbox"><h3>문자 보내기</h3><img id="arrImg" alt="집 도착 시간 이미지" style="width:100%;border-radius:8px;border:1px solid var(--line)">' +
      '<p class="rcv"><b>받는 사람</b> 고르기</p>' +
      (all.length ? '<div class="ctl">' + rows + '</div>' : '<p class="rcv">등록된 연락처가 없어요. ' + GEAR_SVG + ' 설정 → 근무 문자 받기 ' + GEAR_SVG + ' 에서 추가해 주세요.</p>') +
      '<p id="arrMsg" style="color:var(--muted);font-size:12px">체크한 사람에게 보내거나, 전체 보내기로 등록한 모두에게 보내요. 보내기를 누르면 창이 닫히고, 맥미니가 아이폰 문자(iMessage)로 보내요.</p>' +
      '<div class="cbtn"><button type="button" id="arrNo">닫기</button><button type="button" id="arrAll"' + (all.length ? '' : ' disabled') + '>전체 보내기</button><button type="button" id="arrGo" class="pri"' + (all.length ? '' : ' disabled') + '>선택 보내기</button></div></div>';
    document.body.appendChild(e);
    document.getElementById('arrImg').src = img;
    var go = document.getElementById('arrGo'), goAll = document.getElementById('arrAll'), msg = document.getElementById('arrMsg');
    function picked() { var r = []; e.querySelectorAll('.arrCk').forEach(function (k) { if (k.checked) r.push({ n: all[+k.dataset.i].n, t: all[+k.dataset.i].t }); }); return r; }
    function sync() { go.disabled = !picked().length; }   // 아무도 안 골랐으면 '선택 보내기' 꺼 둠
    e.addEventListener('change', sync); sync();
    function say(t, bad) { msg.textContent = t; msg.style.color = bad ? '#c62828' : 'var(--muted)'; }
    document.getElementById('arrNo').addEventListener('click', function () { clearTimeout(timer); e.remove(); });
    function send(list) {
      var lg = cloudLogin(); if (!lg) { say('먼저 ☁ 서버 저장/불러오기에서 로그인해 주세요.', true); return; }
      go.disabled = goAll.disabled = true; say('보내는 중…');
      calRpc('app_sms_request', { p_name: lg.name, p_pin: lg.pin, p_to: list, p_image: img }).then(function (r) {
        if (!r || !r.ok) { goAll.disabled = false; sync(); say('요청하지 못했어요. ' + (SMS_ERR[r && r.error] || '서버에 문자 기능이 아직 준비되지 않았을 수 있어요.'), true); return; }
        var id = r.id, t0 = Date.now();
        smsPing();   // 맥미니에 '새 요청' 실시간 신호(놓쳐도 맥미니가 5분마다 직접 확인)
        clearTimeout(timer); e.remove();   // 요청이 들어가면 창은 바로 닫고, 결과는 가운데 작은 알림으로
        (function poll() {   // 3초마다 결과 확인, 3분까지 (창을 닫아도 계속)
          setTimeout(function () {
            calRpc('app_sms_status', { p_name: lg.name, p_pin: lg.pin }).then(function (s) {
              if (s && s.ok && s.id === id && s.sent_at) { var ok = /^sent/.test(s.result || ''); smsToast(ok ? '보냈어요 ✓' : '보내지 못했어요: ' + (s.result || ''), !ok, ok ? 4000 : 5000); return; }
              if (Date.now() - t0 > 180000) { smsToast('아직 안 갔어요. 맥미니가 켜져 있는지 확인해 주세요.', true, 5000); return; }
              poll();
            });
          }, 3000);
        })();
      });
    }
    go.addEventListener('click', function () { send(picked()); });   // 체크한 사람만
    goAll.addEventListener('click', function () { send(all.map(function (c) { return { n: c.n, t: c.t }; })); });   // 등록한 전체
  }
  function swRow(name, k, on_) { return '<div class="it"><div class="t"><b>' + name + '</b>' + hq(name) + '</div><button type="button" class="sw' + (on_ ? ' on' : '') + '" data-k="' + k + '" aria-label="' + name + '"></button></div>'; }
  function build() {
    var bx0 = document.getElementById('setBox'), prevTop = bx0 ? bx0.scrollTop : 0;
    var o = read();
    var h = '<div id="setBox"><div class="top"><h2>설정</h2><span class="tb"><button type="button" id="setClose2">닫기</button></span></div>';
    h += swRow('약속', 'dine', on(o, 'dine'));
    // 선호 근무시간: 스위치를 켜면 순위 칸이 열림
    var pf = o.pref || {}, pe = (pf.ex || [9, 10, 7]), pn = (pf.no || [10, 11, 8]), exOnS = on(o, 'ex'), pOpen = !!o.prefOpen;
    h += '<div class="it"><div class="t"><b>선호 근무시간</b>' + hq('선호 근무시간') + '</div><button type="button" class="sw' + (pOpen ? ' on' : '') + '" id="prefSw" aria-label="선호 근무시간 설정 열기"></button></div>';
    function opts(sel, lo, hi, none) { var s = none ? '<option value="">없음</option>' : ''; for (var v = lo; v <= hi; v++) s += '<option value="' + v + '"' + (+sel === v ? ' selected' : '') + '>' + v + '시간</option>'; return s; }
    var head = '<div class="pr hd"><span></span><em class="r1">1순위<i>가장 선호</i></em><em class="r2">2순위<i>다음 선호</i></em><em class="r3">3순위<i>그다음 선호</i></em></div>';
    var rowNo = function (label) { return '<div class="pr"><span>' + label + '</span><select class="r1" data-p="no0">' + opts(pn[0], 5, 13, false) + '</select><select class="r2" data-p="no1">' + opts(pn[1], 5, 13, true) + '</select><select class="r3" data-p="no2">' + opts(pn[2], 5, 13, true) + '</select></div>'; };
    var rowEx = '<div class="pr"><span>운동 있는 날</span><select class="r1" data-p="ex0">' + opts(pe[0], 5, 12, false) + '</select><select class="r2" data-p="ex1">' + opts(pe[1], 5, 12, true) + '</select><select class="r3" data-p="ex2">' + opts(pe[2], 5, 12, true) + '</select></div>';
    if (pOpen) h += '<div class="pref">' + head + (exOnS ? rowEx + rowNo('운동 없는 날') : rowNo('근무시간')) + '</div>';
    // 운동, 운동 목표 횟수(운동을 켠 경우에만)
    h += swRow('운동', 'ex', exOnS);
    if (exOnS) {
      var vk = (window.__viewKey && window.__viewKey()) || '', mo = (o.exM || {})[vk], exNv = Math.min(12, Math.max(1, parseInt(mo, 10) || parseInt(o.exN, 10) || 7)), eo = ''; for (var q = 1; q <= 12; q++) eo += '<option value="' + q + '"' + (q === exNv ? ' selected' : '') + '>' + q + '번</option>';
      h += '<div class="it"><div class="t"><b>운동 목표 횟수</b>' + hq('운동 목표 횟수') + '<small class="m">' + (vk ? (+vk.slice(5)) + '월 · 달마다 따로' : '') + '</small></div><select class="exn" id="exNsel">' + eo + '</select></div>';
    }
    h += swRow('캘린더 출근 연동', 'cal', on(o, 'cal'));
    if (on(o, 'cal')) { h += calUrlHtml(); calLoadTok(); }
    if (smsAllowed()) {
      var nC = smsActive(o).length, nAll = smsList(o).length;   // 근무 문자 받기: 이름 옆 ⚙ 를 누르면 받는 사람 목록 창
      var smsOn = on(o, 'sms');   // ⚙ 는 스위치를 켰을 때만 누를 수 있음
      h += '<div class="it"><div class="t"><b>근무 문자 받기</b>' + hq('근무 문자 받기') + '<button type="button" class="hq gear" id="smsGear" aria-label="받는 사람 설정"' + (smsOn ? '' : ' disabled') + '>' + GEAR_SVG + '</button>' +
        '<small class="m">' + (!smsOn ? '켜면 ' + GEAR_SVG + ' 에서 받는 사람을 넣어요' : nC ? '받는 사람 ' + nC + '명' + (nAll > nC ? ' (꺼 둠 ' + (nAll - nC) + '명)' : '') : nAll ? '모두 꺼 둠 · ' + GEAR_SVG + ' 에서 켜기' : '받는 사람 없음 · ' + GEAR_SVG + ' 에서 추가') + '</small></div>' +
        '<button type="button" class="sw' + (on(o, 'sms') ? ' on' : '') + '" data-k="sms" aria-label="근무 문자 받기"></button></div>';
    }
    h += '<div class="it"><div class="t"><b>지난 기록 지우기</b>' + hq('지난 기록 지우기') + '</div><button type="button" class="mini" id="purgeOpen"' + (pastMonths().length ? '' : ' disabled') + '>' + (pastMonths().length ? '달 선택' : '지울 달 없음') + '</button></div>' +
      '<div class="it"><div class="t"><b>기기 이름</b>' + hq('기기 이름') + '<small class="m">' + devNameS() + '</small></div><button type="button" class="mini" id="devBtn">변경</button></div>' +
      '<div class="it"><div class="t"><b>앱 업데이트</b>' + hq('앱 업데이트') + '<small class="m" id="updMsg">현재 ' + curVer() + '</small></div><button type="button" class="mini" id="updBtn">확인</button></div>' +
      '<div class="it"><div class="t"><b>관리자</b>' + hq('관리자') + '</div><button type="button" class="mini" id="admBtn">페이지 열기</button></div>' +
      '<button type="button" class="close" id="setClose">닫기</button></div>';
    back.innerHTML = h;
    var bx1 = document.getElementById('setBox'); if (bx1) bx1.scrollTop = prevTop;
    var exs = document.getElementById('exNsel');
    if (exs) exs.addEventListener('change', function () { var cur = read(), v = +exs.value, k = (window.__viewKey && window.__viewKey()) || ''; if (k) { cur.exM = cur.exM || {}; cur.exM[k] = v; } else cur.exN = v; write(cur); applyNow(); });
    document.getElementById('setClose').addEventListener('click', close);
    document.getElementById('setClose2').addEventListener('click', close);   // 맨 위 닫기(스크롤해도 위에 붙어 있음)
    Array.prototype.forEach.call(back.querySelectorAll('.hq[data-hq]'), function (b) { b.addEventListener('click', function () { showHelp(b.getAttribute('data-hq')); }); });
    document.getElementById('updBtn').addEventListener('click', checkUpdate);
    document.getElementById('purgeOpen').addEventListener('click', openPurge);
    document.getElementById('devBtn').addEventListener('click', function () {
      var v = prompt('이 기기의 이름 (예: 내 폰, 회사 아이패드)', devNameS()); if (v === null) return;
      v = v.trim().slice(0, 12); try { if (v) localStorage.setItem('device-name-v1', v); else localStorage.removeItem('device-name-v1'); } catch (e) {}
      build();
    });
    Array.prototype.forEach.call(back.querySelectorAll('.pref select'), function (sl) {
      sl.addEventListener('change', function () {
        var g = function (k) { var e = back.querySelector('select[data-p="' + k + '"]'); return e && e.value ? +e.value : null; };
        var cur = read(), no = [g('no0'), g('no1'), g('no2')].filter(Boolean), ex = back.querySelector('select[data-p="ex0"]') ? [g('ex0'), g('ex1'), g('ex2')].filter(Boolean) : ((cur.pref && cur.pref.ex) || [9, 10, 7]);   // 운동을 끈 상태면 기존 값을 그대로 보존
        cur.pref = { ex: ex, no: no }; write(cur); applyNow();
      });
    });
    document.getElementById('prefSw').addEventListener('click', function () { var cur = read(); if (cur.prefOpen) delete cur.prefOpen; else cur.prefOpen = true; write(cur); build(); });
    var cA = document.getElementById('calAdd'), cC = document.getElementById('calCopy'), cN = document.getElementById('calNew');
    if (cA) cA.addEventListener('click', function () { location.href = 'webcal://' + FN + calTok; });
    if (cC) cC.addEventListener('click', function () {
      var u = 'https://' + FN + calTok;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { cC.textContent = '복사했어요 ✓'; }, function () { prompt('주소를 길게 눌러 복사하세요', u); });
    });
    if (cN) cN.addEventListener('click', function () {
      var lg = cloudLogin(); if (!lg || !confirm('주소를 새로 만들면 지금 구독 중인 캘린더는 더 이상 갱신되지 않아요. 새 주소로 다시 구독해야 해요. 계속할까요?')) return;
      calRpc('app_cal_enable', { p_name: lg.name, p_pin: lg.pin, p_rotate: true }).then(function (r) { if (r && r.ok) { calTok = r.token; build(); } else alert('새로 만들지 못했어요.'); });
    });
    var sg = document.getElementById('smsGear'); if (sg) sg.addEventListener('click', openContacts);
    document.getElementById('admBtn').addEventListener('click', function () { location.href = 'admin.html'; });   // 같은 창에서 열고, 관리자 페이지의 '← 앱으로'로 돌아옴
    Array.prototype.forEach.call(back.querySelectorAll('.sw[data-k]'), function (b) {
      b.addEventListener('click', function () {
        var cur = read(), k = b.getAttribute('data-k');
        if (k === 'cal') { if (on(cur, k)) calOff(); else confirmCal(); return; }   // 켤 때는 안내창을 먼저 보여줌
        if (on(cur, k)) cur[k] = false; else if (k === 'ex' || k === 'sms') cur[k] = true; else delete cur[k];
        write(cur);
        applyNow();
      });
    });
  }
})();
