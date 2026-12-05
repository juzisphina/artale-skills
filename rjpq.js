// 🍊 羅朱跳台小幫手：4 人即時同步（免費公用 MQTT，同時連兩台，一台掛了還能用）
(function () {
  var COLORS = ['#E5484D', '#2F9E44', '#1C7ED6', '#9C36B5'], NAMES = ['101', '102', '103', '104'];
  var BROKERS = [['HiveMQ', 'wss://broker.hivemq.com:8884/mqtt'], ['EMQX', 'wss://broker.emqx.io:8084/mqtt']];
  var BASE = 'orange-rjpq/v1/', FLOORS = 10;
  var $ = function (s) { return document.querySelector(s); };
  var app = $('#app'), enc = new TextEncoder(), dec = new TextDecoder();
  var myId = 'orj' + Math.random().toString(36).slice(2, 10);

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var toastT;
  function toast(t) { var el = $('#toast'); el.textContent = t; conv(el); el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('show'); }, 2200); }

  // ---------- 簡／繁（跟主站同一個設定） ----------
  var lang = store('askills.lang') === 'cn' ? 'cn' : 'tw', converter = null;
  function loadConv() {
    if (converter) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/opencc-js@1.0.5/dist/umd/t2cn.js';
      s.onload = function () { converter = window.OpenCC.Converter({ from: 'tw', to: 'cn' }); res(); }; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function conv(el) {
    if (lang !== 'cn' || !converter || !el) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) n.nodeValue = converter(n.nodeValue);
    el.querySelectorAll && el.querySelectorAll('[placeholder]').forEach(function (x) { x.placeholder = converter(x.placeholder); });
  }
  function setLang(l) {
    lang = l; store('askills.lang', l);
    $('#langBtn').textContent = l === 'cn' ? '繁' : '简';
    document.documentElement.lang = l === 'cn' ? 'zh-Hans-CN' : 'zh-Hant-TW';
    if (l === 'cn') loadConv().then(render, render); else render();
  }
  $('#langBtn').onclick = function () { setLang(lang === 'cn' ? 'tw' : 'cn'); };

  // ---------- 很小的 MQTT 3.1.1 客戶端（只用 QoS 0） ----------
  function u16(n) { return [n >> 8, n & 255]; }
  function mstr(s) { var b = enc.encode(s); return u16(b.length).concat(Array.from(b)); }
  function vlen(n) { var o = []; do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; }
  function pkt(h, body) { return new Uint8Array([h].concat(vlen(body.length), body)); }
  function Broker(name, url, onMsg, onState) {
    var ws = null, buf = new Uint8Array(0), ping = null, wait = 1000, self = this;
    this.name = name; this.on = false; this.sub = null;
    function connect() {
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return retry(); }
      ws.binaryType = 'arraybuffer';
      ws.onopen = function () { ws.send(pkt(0x10, mstr('MQTT').concat([4, 0x02], u16(30), mstr(myId + name)))); };
      ws.onmessage = function (e) {
        var a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length); b.set(buf); b.set(a, buf.length); buf = b;
        for (;;) {
          if (buf.length < 2) break;
          var len = 0, mul = 1, i = 1, byte;
          do { if (i >= buf.length) return; byte = buf[i++]; len += (byte & 127) * mul; mul *= 128; } while (byte & 128);
          if (buf.length < i + len) break;
          var type = buf[0] >> 4, qos = (buf[0] >> 1) & 3, body = buf.subarray(i, i + len);
          if (type === 2 && body[1] === 0) {
            self.on = true; wait = 1000; onState();
            if (self.sub) ws.send(pkt(0x82, u16(1).concat(mstr(self.sub), [0])));
            clearInterval(ping); ping = setInterval(function () { if (ws.readyState === 1) ws.send(new Uint8Array([0xC0, 0])); }, 20000);
          } else if (type === 3) {
            var tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)), p = 2 + tl + (qos ? 2 : 0);
            onMsg(topic, dec.decode(body.subarray(p)));
          }
          buf = buf.slice(i + len);
        }
      };
      ws.onclose = function () { self.on = false; clearInterval(ping); buf = new Uint8Array(0); onState(); retry(); };
      ws.onerror = function () { try { ws.close(); } catch (e) {} };
    }
    function retry() { setTimeout(connect, wait); wait = Math.min(wait * 1.6, 10000); }
    this.subscribe = function (f) { self.sub = f; if (self.on) ws.send(pkt(0x82, u16(1).concat(mstr(f), [0]))); };
    this.pub = function (topic, str, retain) { if (self.on && ws.readyState === 1) ws.send(pkt(0x30 | (retain ? 1 : 0), mstr(topic).concat(Array.from(enc.encode(str))))); };
    connect();
  }

  // 有滑鼠的電腦：左鍵＝跳對、右鍵＝摔了，不用切換模式（手機照舊用下面兩個按鈕）
  var MOUSE = window.matchMedia('(hover: hover) and (pointer: fine)');
  MOUSE.addEventListener && MOUSE.addEventListener('change', function () { render(); });

  // ---------- 房間狀態 ----------
  var room = (location.hash.replace('#', '').match(/^[A-Z0-9]{4,8}$/i) || [''])[0].toUpperCase();
  var round = 0, cols = [], peers = {}, brokers = [], me = -1, mode = 'ok';
  function blank(r) { var o = []; for (var k = 0; k < 4; k++) o.push({ r: r, v: 0, t: 0, ok: fill(-1), bad: fill(0) }); return o; }
  function fill(x) { var a = []; for (var i = 0; i < FLOORS; i++) a.push(x); return a; }
  cols = blank(0);

  function topic(t) { return BASE + room + '/' + t; }
  function pubAll(t, data, retain) { var s = JSON.stringify(data); brokers.forEach(function (b) { b.pub(topic(t), s, retain); }); }
  function saveColor(k) { var c = cols[k]; c.v++; c.t = Date.now(); c.r = round; pubAll('c/' + k, c, true); }

  function onMsg(tp, s) {
    var key = tp.slice((BASE + room + '/').length), d;
    try { d = JSON.parse(s); } catch (e) { return; }
    if (key === 'round') { if (d.r > round) newRound(d.r, false); return; }
    var m = key.match(/^c\/([0-3])$/);
    if (m) {
      var k = +m[1], c = cols[k];
      if (!Array.isArray(d.ok) || d.ok.length !== FLOORS) return;
      if (d.r > round) newRound(d.r, false);
      if (d.r < round) return;
      if (d.v > c.v || (d.v === c.v && d.t > c.t)) { cols[k] = d; render(); }
      return;
    }
    m = key.match(/^hi\/(.+)$/);
    if (m && m[1] !== myId) {
      var isNew = !peers[m[1]], was = peers[m[1]] && peers[m[1]].c;
      peers[m[1]] = { c: d.c, at: Date.now() };
      if (isNew) hello();   // 新人進來 → 馬上回報自己是誰，他才知道哪些顏色有人了
      if (was !== d.c) render(); else renderNet();
    }
  }
  function newRound(r, mine) {
    round = r; cols = blank(r);
    if (mine) { pubAll('round', { r: r, t: Date.now() }, true); for (var k = 0; k < 4; k++) pubAll('c/' + k, cols[k], true); }
    render();
  }

  // 這個顏色這一輪有沒有標過東西（標過就不能換顏色，不然路線會亂）
  function used(k) { var c = cols[k]; return c.ok.some(function (x) { return x >= 0; }) || c.bad.some(function (x) { return x; }); }
  // 有沒有別的在線玩家正在用這個顏色
  function takenBy(k) { var now = Date.now(); for (var id in peers) if (peers[id].c === k && now - peers[id].at < 45000) return true; return false; }

  // ---------- 推理 ----------
  function rowOf(f) { return { ok: cols.map(function (c) { return c.ok[f]; }), bad: cols.map(function (c) { return c.bad[f]; }) }; }
  function pathOf(k) {
    var out = '';
    for (var f = 0; f < FLOORS; f++) {
      var r = rowOf(f), c = r.ok[k];
      if (c >= 0) out += (c + 1);
      else { var s = RJ.sure(r.ok, r.bad)[k]; out += s >= 0 ? '<i>' + (s + 1) + '</i>' : '?'; }
      if (f === 4) out += ' ';
    }
    return out;
  }

  // ---------- 畫面 ----------
  // 使用說明（首頁和房間裡共用）
  var sideOpen = false;
  function guide() {
    return '<ol class="rj-steps">' +
      '<li><b>開房</b>：一個人按「建立新房間」，再按「📋 複製連結給隊友」，貼到隊伍聊天。隊友點連結就進同一個房間。</li>' +
      '<li><b>選自己</b>：每個人在畫面最下面選自己的號碼 <b>101～104</b>（一人一個，別人選了的會寫「有人了」）。<b>標過格子就不能換</b>，免得路線亂掉。</li>' +
      '<li><b>跳一格、標一格</b>：<br>🖱️ 電腦：<b>左鍵＝✅ 跳對了</b>，<b>右鍵＝❌ 摔下來了</b>。<br>📱 手機：先按下面「✅ 跳對了」或「❌ 摔了」，再點格子。<br>點錯了？再點同一格一次就取消。</li>' +
      '<li><b>照著跳</b>：左邊有 👉 的那層是你現在要跳的層，先跳有 <b>⭐ 先跳這</b> 的格子。最上面「我的路徑」會自動寫出你 1～10 層的答案。</li>' +
      '<li><b>下一場</b>：按上面「🚪 換房間」旁邊的「🔄 開新的一場」，全隊一起清空。</li></ol>' +
      '<b>格子怎麼看</b><ul class="rj-legend">' +
      '<li><span class="lg" style="background:' + COLORS[0] + ';color:#fff;border-color:transparent">✓</span><span>整格塗滿顏色＝那個人<b>跳對了</b></span></li>' +
      '<li><span class="lg" style="border-style:dashed;border-color:' + COLORS[2] + ';color:' + COLORS[2] + '">100%</span><span>虛線框＝還沒人跳，但<b>已經算出來</b>一定是他的</span></li>' +
      '<li><span class="lg"><b class="x" style="background:' + COLORS[1] + '">✕</b></span><span>右上角有 ✕＝那個顏色的人在這格<b>摔過</b></span></li>' +
      '<li><span class="lg" style="border-color:var(--accent);background:var(--accent-soft)">⭐</span><span>數字 %＝你跳這格會對的機率；⭐＝建議先跳</span></li>' +
      '<li><span class="lg" style="opacity:.45">0%</span><span>變淡寫「不是你的」＝別跳這格</span></li></ul>';
  }

  function render() {
    if (!room) return home();
    var locked = me >= 0 && used(me);
    document.body.classList.add('inroom');
    var h = '<div class="rj-main" id="main">' +
      '<div class="card rj-top"><div class="rj-room">房間 <code>' + esc(room) + '</code><button class="rj-btn" id="copy">📋 複製連結給隊友</button>' +
      '<button class="rj-btn rj-helpbtn" id="help">📖 說明</button><a class="rj-btn" href="rjpq.html" id="leave">🚪 換房間</a><button class="rj-btn" id="reset">🔄 開新的一場</button></div>' +
      '<div class="rj-net" id="net"></div></div>';
    var bar = '<div class="rj-bar"><div class="in"><div class="rj-who">' + NAMES.map(function (n, k) {
        var tag = k === me ? '我' : locked ? '🔒' : takenBy(k) ? '有人了' : ['紅', '綠', '藍', '紫'][k];
        return '<button data-me="' + k + '" class="' + (k === me ? 'on' : '') + (k !== me && (locked || takenBy(k)) ? ' lock' : '') + '" style="background:' + COLORS[k] + '">' + n + '<small>' + tag + '</small></button>';
      }).join('') + '</div>' +
      '<div class="rj-mode"><button data-mode="ok" class="' + (mode === 'ok' ? 'on' : '') + '">點格子＝✅ 跳對了</button><button data-mode="bad" class="' + (mode === 'bad' ? 'on' : '') + '">點格子＝❌ 摔了</button></div>' +
      '<div class="rj-mousehint">🖱️ <b>左鍵</b>＝✅ 跳對了　<b>右鍵</b>＝❌ 摔了</div></div></div>';
    var full = me < 0 && [0, 1, 2, 3].every(takenBy);
    if (full) h += '<p class="notice warn rj-pick">🚫 <b>這個房間已經有 4 個人了</b>（101～104 都有人選）。你可以在旁邊看，但不能點格子。要自己組隊，請 <a href="rjpq.html">建立新房間</a>。</p>';
    else if (me < 0) h += '<p class="notice warn rj-pick">👇 先在最下面選你是 101～104 哪一個。</p>';
    var pathCard = '';
    if (me >= 0) pathCard = '<div class="card rj-pathcard"><b>我的路徑（1 → 10 層）</b><div class="rj-path" style="color:' + COLORS[me] + '">' + pathOf(me) + '</div>' +
      '<div class="rj-paths">' + [0, 1, 2, 3].filter(function (k) { return k !== me; }).map(function (k) { return '<span style="color:' + COLORS[k] + '">' + NAMES[k] + '　' + pathOf(k) + '</span>'; }).join('') + '</div>' +
      '<p class="muted small" style="margin:4px 0 0">虛線底的數字＝還沒人標，但已經推得出來。</p></div>';
    h += pathCard.replace('rj-pathcard', 'rj-pathcard in-main') + '<div class="card rj-gridcard">';
    var cur = -1;
    if (me >= 0) for (var g = 0; g < FLOORS && cur < 0; g++) { var rg = rowOf(g); if (rg.ok[me] < 0 && RJ.sure(rg.ok, rg.bad)[me] < 0) cur = g; }
    h += '<div class="rj-grid">';
    for (var f = FLOORS - 1; f >= 0; f--) {
      var r = rowOf(f), pr = RJ.probs(r.ok, r.bad), sure = RJ.sure(r.ok, r.bad), best = me >= 0 ? RJ.suggest(r.ok, r.bad, me) : -1;
      var done = r.ok.every(function (x) { return x >= 0; }) || sure.every(function (x) { return x >= 0; });
      h += '<div class="rj-row' + (pr.broken ? ' broken' : '') + (done ? ' done' : '') + (f === cur ? ' cur' : '') + '"><div class="rj-fl">' + (f === cur ? '👉' : '') + (f + 1) + '</div>';
      for (var c = 0; c < 4; c++) {
        var owner = r.ok.indexOf(c), inf = owner < 0 ? sure.indexOf(c) : -1, cls = 'rj-cell', st = '', inner = '<span class="n">' + (c + 1) + '</span>';
        if (owner >= 0) {
          cls += ' ok' + (owner === me ? ' mine' : ''); st = 'background:' + COLORS[owner];
          inner += '<span class="pc">✓</span><span class="lb">' + NAMES[owner] + (owner === me ? ' 我' : '') + '</span>';
        } else if (inf >= 0) {
          cls += ' inf' + (inf === me ? ' mine' : ''); st = 'border-color:' + COLORS[inf] + ';background:color-mix(in srgb,' + COLORS[inf] + ' 18%, var(--card))';
          inner += '<span class="pc" style="color:' + COLORS[inf] + '">100%</span><span class="lb" style="color:' + COLORS[inf] + '">' + (inf === me ? '👉 你的' : NAMES[inf]) + '</span>';
        } else if (me >= 0 && r.ok[me] < 0 && sure[me] < 0 && !pr.broken && (f === cur || r.ok.some(function (x) { return x >= 0; }) || r.bad.some(function (x) { return x; }))) {
          var p = pr.p[me][c];
          if (p < 0.0001) { cls += ' no'; inner += '<span class="pc">—</span><span class="lb">不是你的</span>'; }
          else { var star = c === best && f === cur; if (star) cls += ' best'; inner += '<span class="pc">' + Math.round(p * 100) + '%</span>' + (star ? '<span class="lb">⭐ 先跳這</span>' : ''); }
        }
        var xs = [0, 1, 2, 3].filter(function (k) { return r.bad[k] & (1 << c); });
        if (xs.length) inner += '<span class="rj-x">' + xs.map(function (k) { return '<b style="background:' + COLORS[k] + '">✕' + NAMES[k].slice(2) + '</b>'; }).join('') + '</span>';
        h += '<button class="' + cls + '" style="' + st + '" data-f="' + f + '" data-c="' + c + '">' + inner + '</button>';
      }
      h += '</div>' + (pr.broken ? '<div class="rj-bad">⚠️ 第 ' + (f + 1) + ' 層的標記互相矛盾，有人點錯了，檢查一下。</div>' : '');
    }
    h += '</div></div>' + bar + '</div>' +
      '<aside class="rj-side' + (sideOpen ? ' open' : '') + '" id="side">' +
      pathCard.replace('rj-pathcard', 'rj-pathcard in-side') +
      '<div class="rj-sidehead"><b>📖 怎麼用</b><button class="rj-btn" id="sideClose">✕ 知道了，開始用</button></div>' +
      '<div class="card rj-guide">' + guide() + '</div>' +
      '<div class="card rj-tips"><b>💡 怎麼跳最快</b><ul>' +
      '<li>規則：同一層 4 個人的正確格子<b>一定都不一樣</b>。</li>' +
      '<li>全隊約好：<b>先跳格子上有 ⭐ 的</b>（還沒被標、號碼最小的那格）。大家順序一樣，摔的次數最少。</li>' +
      '<li><b>摔了也要點 ❌</b>：例如剩 2 格，你在其中一格摔了，另一個人那格就變 100%，不用再猜。</li>' +
      '<li>前 3 個人標好，第 4 個人的格子會自動亮出來（虛線框 100%）。</li>' +
      '<li>格子上的 % ＝ 你跳那格會對的機率。沒人跳之前算不出來誰是哪格，只能靠大家標。</li></ul></div>' +
      '</aside>';
    var keep = $('#side') ? $('#side').scrollTop : 0;
    app.innerHTML = h;
    $('#side').scrollTop = keep;
    renderNet();
    bind();
    conv(app);
  }

  function renderNet() {
    var el = $('#net'); if (!el) return;
    var now = Date.now(), cnt = 1;
    for (var id in peers) if (now - peers[id].at < 45000) cnt++;
    el.innerHTML = brokers.map(function (b) { return '<span><span class="rj-dot' + (b.on ? ' on' : '') + '"></span>' + b.name + '</span>'; }).join('') +
      '<span>・在線 ' + cnt + ' 人</span>' + (brokers.some(function (b) { return b.on; }) ? '' : '<span style="color:var(--bad)">・連線中…</span>');
    conv(el);
  }

  function bind() {
    app.querySelectorAll('[data-me]').forEach(function (b) { b.onclick = function () {
      var k = +b.dataset.me;
      if (k === me) return;
      if (me >= 0 && used(me)) return toast('你這輪已經用 ' + NAMES[me] + ' 標了格子，不能換顏色（要換請按「重新開始」）');
      if (takenBy(k)) return toast(NAMES[k] + ' 已經有隊友選了，請選別的');
      me = k; store('rjpq.me.' + room, me); hello(); render(); }; });
    $('#help').onclick = function () { sideOpen = true; $('#side').classList.add('open'); };
    $('#sideClose').onclick = function () { sideOpen = false; $('#side').classList.remove('open'); };
    app.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { mode = b.dataset.mode; render(); }; });
    app.querySelectorAll('.rj-cell').forEach(function (b) { b.onclick = function () { tap(+b.dataset.f, +b.dataset.c, MOUSE.matches ? 'ok' : mode); };
      b.oncontextmenu = function (e) { e.preventDefault(); tap(+b.dataset.f, +b.dataset.c, 'bad'); }; });
    $('#copy').onclick = function () {
      var link = location.href.split('#')[0] + '#' + room;
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast('已複製，貼給隊友就能加入'); }, function () { prompt('複製這個連結給隊友', link); });
    };
    $('#reset').onclick = function () { if (confirm(lang === 'cn' && converter ? converter('全隊的標記都會清空，確定嗎？') : '全隊的標記都會清空，確定嗎？')) newRound(round + 1, true); };
  }

  function tap(f, c, mode) {
    if (me < 0) return toast([0, 1, 2, 3].every(takenBy) ? '房間已經滿 4 個人了，請建立新房間' : '先在下面選你是 101～104 哪一個');
    var mine = cols[me], other = cols.map(function (x) { return x.ok[f]; }).indexOf(c);
    if (mode === 'ok') {
      if (other >= 0 && other !== me) return toast('這格已經是 ' + NAMES[other] + ' 的');
      if (mine.ok[f] === c) mine.ok[f] = -1;
      else { mine.ok[f] = c; mine.bad[f] &= ~(1 << c); }
    } else {
      if (mine.ok[f] === c) return toast('你標了這格是對的；要改先切回 ✅ 再點一次取消');
      mine.bad[f] ^= (1 << c);
    }
    saveColor(me);
    render();
  }

  function hello() { if (room) pubAll('hi/' + myId, { c: me, t: Date.now() }, false); }

  function home() {
    document.body.classList.remove('inroom');
    app.innerHTML = '<h1>🎯 羅朱跳台小幫手</h1>' +
      '<p class="muted">羅密歐與茱麗葉組隊第 6 關（研究室走廊）用。4 個人即時同步，<b>摔了也能標</b>，自動推出剩下的格子和機率。</p>' +
      '<div class="card"><button class="rj-btn big" id="mk">✨ 建立新房間</button>' +
      '<p class="muted small" style="margin:10px 0 0">或輸入隊友給的房號：</p><div class="rj-join"><input id="code" maxlength="8" placeholder="例如 K7Q2MX"><button class="rj-btn" id="go">加入</button></div></div>' +
      '<div class="card rj-guide"><b>📖 怎麼用</b>' + guide() + '</div>';
    $('#mk').onclick = function () {
      var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
      for (var i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
      location.hash = s;
    };
    $('#go').onclick = function () { var v = $('#code').value.trim().toUpperCase(); if (/^[A-Z0-9]{4,8}$/.test(v)) location.hash = v; else toast('房號是 6 個英文或數字'); };
    conv(app);
  }

  function start() {
    room = (location.hash.replace('#', '').match(/^[A-Z0-9]{4,8}$/i) || [''])[0].toUpperCase();
    round = 0; cols = blank(0); peers = {};
    var saved = store('rjpq.me.' + room); me = saved === null || saved === '' ? -1 : +saved;
    sideOpen = me < 0;
    if (room) {
      document.title = '羅朱跳台 ' + room + '｜Artale 橘子攻略站';
      if (!brokers.length) brokers = BROKERS.map(function (b) { return new Broker(b[0], b[1], function (t, s) { if (t.indexOf(BASE + room + '/') === 0) onMsg(t, s); }, function () { renderNet(); if (brokers.some(function (x) { return x.on; })) hello(); }); });
      brokers.forEach(function (b) { b.subscribe(BASE + room + '/#'); });
    }
    render();
  }
  window.addEventListener('hashchange', function () { location.reload(); });
  setInterval(hello, 15000);
  // 有人離線（45 秒沒消息）→ 他的顏色空出來，畫面要跟著更新
  var lastTaken = '';
  setInterval(function () {
    if (!room) return;
    var t = [0, 1, 2, 3].map(takenBy).join();
    if (t !== lastTaken) { lastTaken = t; render(); } else renderNet();
  }, 10000);
  if (lang === 'cn') { $('#langBtn').textContent = '繁'; document.documentElement.lang = 'zh-Hans-CN'; loadConv().then(start, start); } else start();
})();
