// 📈 練等頁：#/exp 組隊任務 vs 刷圖、經驗任務（資料在 data/exp.js）
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function f1(n) { return n < 1 ? n.toFixed(2) : n.toFixed(1); }
  var P = window.PEH;
  // 倍數：組隊、打怪各自選（1／2／3／4 倍）。活動期間預設現在的倍數，結束後預設 1 倍。
  // 資料裡 pqs.base 是 1 倍的過關經驗；刷圖 min/max 是照「打怪 2 倍」寫的
  var RATE = null, XT = {};
  function defRate(G) { return Date.now() < Date.parse(G.event.to) ? { pq: G.pqRate, field: 2 } : { pq: 1, field: 1 }; }
  function rateName(o, R) { return String(o.n).replace(/\d+(?:\.\d+)? 倍/, (o.k === 'pq' ? R.pq : R.field) + ' 倍'); }
  function wan(n) { return (Math.round(n * 10) / 10).toString(); }
  function num(n) { return (Math.round(n * 10) / 10).toString(); }
  function expTxt(n) { return n >= 10000 ? (Math.round(n / 100) / 100).toString() + ' 萬' : n.toLocaleString('en-US'); }

  // 每一級升級要的經驗（Lv1～199）：1～50 照遊戲表，51 起每級 × 1.0548（Lv169＝405,810,702，跟遊戲內一樣）
  var NEED = [0, 15, 34, 57, 92, 135, 372, 560, 840, 1242, 1716, 2360, 3216, 4200, 5460, 7050, 8840, 11040, 13716, 16680, 20216, 24402, 28980, 34320, 40512, 47216, 54900, 63666, 73080, 83720, 95700, 108480, 122760, 138666, 155540, 174216, 194832, 216600, 240550, 266682, 294216, 324240, 356916, 391160, 428280, 468450, 510420, 555680, 604416, 655200, 709716];
  for (var nl = 51; nl < 200; nl++) NEED[nl] = Math.floor(NEED[nl - 1] * 1.0548);

  // 從「現在等級＋經驗」開始，每分鐘拿 perMin 經驗，練 min 分鐘後到哪
  function project(lv, cur, perMin, min) {
    var left = perMin * min;
    while (lv < 200 && cur + left >= NEED[lv]) { left -= NEED[lv] - cur; cur = 0; lv++; }
    return { lv: lv, cur: lv < 200 ? cur + left : 0, pct: lv < 200 ? (cur + left) / NEED[lv] * 100 : 100 };
  }
  // 「229030839」或「56.43%」都可以
  function readExp(txt, lv) {
    txt = String(txt || '').replace(/[,\s，]/g, '');
    var m = txt.match(/^(\d+(?:\.\d+)?)[%％]$/);
    if (m) return Math.min(+m[1], 100) / 100 * NEED[lv];
    return /^\d+$/.test(txt) ? +txt : NaN;
  }

  function testHtml() {
    return '<section class="card" id="xp-test"><h2>🧮 自己測：練 10 分鐘，能升幾等？</h2>' +
      '<p class="muted small">照遊戲裡「角色資料」或下面經驗條的數字填。經驗可以填數字，也可以填百分比（例如 <b>56.43%</b>）。</p>' +
      '<div class="xt-form">' +
      '<label>現在等級<input id="xtLv" type="number" inputmode="numeric" min="1" max="199" placeholder="例如 169"></label>' +
      '<label>測之前的經驗<input id="xtA" inputmode="decimal" placeholder="例如 229030839 或 56.43%"></label>' +
      '<label>測了幾分鐘<input id="xtMin" type="number" inputmode="decimal" min="1" max="600" value="10"></label>' +
      '<label>測完後的經驗<input id="xtB" inputmode="decimal" placeholder="測完再看一次經驗條"></label>' +
      '<label>打算練幾小時<input id="xtH" type="number" inputmode="decimal" min="0.5" max="24" step="0.5" value="1"></label>' +
      '<label>測的時候打怪是幾倍<select id="xtX"><option value="1">1 倍（平常）</option><option value="2">2 倍</option><option value="3">3 倍</option><option value="4">4 倍</option></select></label>' +
      '</div><p class="muted small" id="xtNeed"></p><div id="xtOut"></div>' +
      '<div class="xt-save"><input id="xtName" placeholder="這是哪裡？例如 CD、金勾"><button type="button" class="primary" id="xtAdd">➕ 存起來，跟別的地方比</button></div>' +
      '<div id="xtList"></div></section>';
  }
  function wireTest() {
    var $ = function (id) { return document.getElementById(id); };
    if (!$('xtLv')) return;
    var KEY = 'artale.xpTests', last = null;
    function list() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
    function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
    function draw() {
      var lv = Math.floor(+$('xtLv').value), min = +$('xtMin').value, h = +$('xtH').value || 1, out = $('xtOut');
      last = null;
      if (!(lv >= 1 && lv <= 199)) { $('xtNeed').textContent = ''; out.innerHTML = '<p class="notice">先填<b>現在等級</b>（1～199）。</p>'; return; }
      $('xtNeed').innerHTML = 'Lv ' + lv + ' 升到 ' + (lv + 1) + ' 要 <b>' + NEED[lv].toLocaleString('en-US') + '</b> 經驗。';
      var a = readExp($('xtA').value, lv), b = readExp($('xtB').value, lv);
      if (isNaN(a) || isNaN(b) || !(min > 0)) { out.innerHTML = '<p class="notice">填好<b>測之前</b>和<b>測完後</b>的經驗，就會算出來。</p>'; return; }
      if (a >= NEED[lv]) { out.innerHTML = '<p class="notice warn">測之前的經驗比這一級的上限還多，等級是不是填錯了？</p>'; return; }
      // 測完比測之前少＝中間升了一級
      var got = b >= a ? b - a : NEED[lv] - a + b, up = b < a;
      if (!(got > 0)) { out.innerHTML = '<p class="notice">測完後的經驗跟測之前一樣，再測一次看看。</p>'; return; }
      var perMin = got / min, per10 = perMin * 10;
      var startLv = up ? lv + 1 : lv, startCur = b; // 從「測完那一刻」往後算
      var hs = [1, 2, 3, 5]; if (hs.indexOf(h) < 0) hs.push(h); hs.sort(function (x, y) { return x - y; });
      var rows = hs.map(function (x) { var r = project(startLv, startCur, perMin, x * 60); return { h: x, r: r, gain: r.lv - startLv + (r.pct - (startCur / NEED[startLv] * 100)) / 100 }; });
      var mine = rows.filter(function (x) { return x.h === h; })[0];
      last = { per10: per10, lvh: project(startLv, startCur, perMin, 60), lv: startLv, cur: startCur, perMin: perMin };
      out.innerHTML = '<div class="xt-big">' +
        '<div><small>每 10 分鐘</small><b>' + expTxt(Math.round(per10)) + '</b><em>＝這一級的 ' + num(per10 / NEED[startLv] * 100) + '%</em></div>' +
        '<div><small>' + (up ? '測的時候已經升級了！升下一級' : '升到 Lv ' + (lv + 1) + ' ') + '還要</small><b>' + timeTxt((NEED[startLv] - startCur) / perMin) + '</b><em>照這個速度一直打</em></div>' +
        '<div><small>練 ' + num(h) + ' 小時後</small><b>Lv ' + mine.r.lv + '</b><em>' + num(mine.r.pct) + '%・升了 ' + num(mine.gain) + ' 等</em></div></div>' +
        '<div class="tbl-wrap"><table class="dojo-tbl xt-tbl"><thead><tr><th>再練多久</th><th>會到</th><th>升了幾等</th></tr></thead><tbody>' +
        rows.map(function (x) { return '<tr' + (x.h === h ? ' class="best"' : '') + '><td>' + num(x.h) + ' 小時</td><td><b>Lv ' + x.r.lv + '</b>（' + num(x.r.pct) + '%）</td><td>' + num(x.gain) + ' 等</td></tr>'; }).join('') +
        '</tbody></table></div>' + (function () {
          var x = +$('xtX').value || 1;
          return '<p class="xt-alt">換成別的倍數，1 小時大約升：' + [1, 2, 3, 4].filter(function (m) { return m !== x; }).map(function (m) {
            var r = project(startLv, startCur, perMin * m / x, 60);
            return '<span><b>' + m + ' 倍</b> ' + num(r.lv - startLv + (r.pct - startCur / NEED[startLv] * 100) / 100) + ' 等' + (m === 1 ? '（平常）' : '') + '</span>';
          }).join('') + '</p>';
        })() + '<p class="muted small">從「測完後」那一刻往後算；等級越高一級要的經驗越多，已經算進去了。換倍數是照打怪經驗等比例換算（你測的時候是 ' + ($('xtX').value) + ' 倍）。</p>';
    }
    function timeTxt(m) { m = Math.max(0, Math.round(m)); return m >= 60 ? Math.floor(m / 60) + ' 小時 ' + (m % 60) + ' 分' : m + ' 分鐘'; }
    function drawList() {
      var a = list(), box = $('xtList');
      if (!a.length) { box.innerHTML = ''; return; }
      var best = Math.max.apply(null, a.map(function (x) { return x.lvh; }));
      box.innerHTML = '<h3 class="xt-h">📋 你測過的地方 <span class="muted">只存在這台裝置</span></h3><div class="tbl-wrap"><table class="dojo-tbl xt-tbl"><thead><tr><th>地方</th><th>測的等級</th><th>每 10 分鐘</th><th>1 小時升幾等</th><th></th></tr></thead><tbody>' +
        a.map(function (x, i) { return '<tr' + (x.lvh === best && a.length > 1 ? ' class="best"' : '') + '><td class="l"><b>' + esc(x.n) + '</b>' + (x.lvh === best && a.length > 1 ? ' <span class="xp-tag pq">最快</span>' : '') + '</td><td>Lv ' + x.lv + '</td><td>' + expTxt(Math.round(x.per10)) + '</td><td><b>' + num(x.lvh) + '</b> 等</td><td><button type="button" class="linkbtn" data-xtdel="' + i + '" aria-label="刪掉">✕ 刪掉</button></td></tr>'; }).join('') +
        '</tbody></table></div>' + (a.some(function (x) { return x.lv !== a[0].lv; }) ? '<p class="muted small">等級不一樣的話，看「1 小時升幾等」比較準，「每 10 分鐘」只是參考。</p>' : '');
      box.querySelectorAll('[data-xtdel]').forEach(function (bt) { bt.onclick = function () { var l = list(); l.splice(+bt.dataset.xtdel, 1); save(l); drawList(); }; });
    }
    var IDS = ['xtLv', 'xtA', 'xtMin', 'xtB', 'xtH', 'xtX', 'xtName'];
    // 換倍數會重畫整頁：把剛剛填的值放回去
    IDS.forEach(function (id) { if (XT[id] != null) $(id).value = XT[id]; else if (id === 'xtX') $(id).value = String(RATE.field); });
    IDS.forEach(function (id) { $(id).oninput = $(id).onchange = function () { XT[id] = $(id).value; if (id !== 'xtName') draw(); }; });
    $('xtAdd').onclick = function () {
      if (!last) { draw(); $('xtOut').scrollIntoView({ block: 'nearest' }); return; }
      var n = $('xtName').value.trim() || ('第 ' + (list().length + 1) + ' 次');
      var r = last.lvh, gain = r.lv - last.lv + (r.pct - last.cur / NEED[last.lv] * 100) / 100;
      var l = list(); l.push({ n: n.slice(0, 30), lv: last.lv, per10: last.per10, lvh: Math.round(gain * 100) / 100 }); save(l.slice(-20));
      $('xtName').value = ''; drawList();
    };
    draw(); drawList();
  }

  // 每個選項算出：每 10 分鐘經驗（萬）min/max、每小時幾等 min/max
  function calc(G, b, o, R) {
    R = R || { pq: G.pqRate, field: 2 };
    var mn = o.min / 2 * R.field, mx = o.max / 2 * R.field, p = null;
    if (o.pq) {
      p = G.pqs.filter(function (x) { return x.id === o.pq; })[0];
      mn = p.base * R.pq / p.t[1] * 10 / 10000;
      mx = p.base * R.pq / p.t[0] * 10 / 10000;
    }
    var need = o.need || b.need;
    return { o: o, p: p, off: R.pq === 1 && /大帶小/.test(o.n), mn: mn, mx: mx, lmn: mn * 10000 * 6 / need, lmx: mx * 10000 * 6 / need };
  }

  function bandHtml(G, b, bi) {
    var bp = 'bands.' + bi;
    var rows = b.opts.map(function (o) { return calc(G, b, o, RATE); })
      .sort(function (x, y) { return (x.o.help || x.off ? 1 : 0) - (y.o.help || y.off ? 1 : 0) || (x.off ? 1 : 0) - (y.off ? 1 : 0) || (y.lmn + y.lmx) - (x.lmn + x.lmx); });
    // 長條從 0 開始：刻度取整數，深色＝下限（一般拿得到），淺色＝到上限（打得順）
    var mx = Math.max.apply(null, rows.filter(function (r) { return !r.o.help && !r.off; }).map(function (r) { return r.lmx; }));
    var step = mx > 4 ? 2 : (mx > 1.5 ? 1 : 0.5), top = Math.ceil(mx / step) * step, ticks = [];
    for (var t = 0; t <= top; t += step) ticks.push(t);
    return '<section class="card xp-band" id="xp-band-' + bi + '" data-ed="' + bp + '.rep,' + bp + '.need"><h2>Lv ' + P.E(bp + '.lv', b.lv) + '　1 小時能升幾等？<span class="muted">以 ' + b.rep + ' 等計算</span></h2>' +
      '<div class="xp-legend"><span><i class="pq"></i>組隊</span><span><i class="field"></i>刷圖</span>' +
      '<span class="xp-lg-bar"><i class="solid"></i>一般都拿得到</span><span class="xp-lg-bar"><i class="light"></i>打得順可以到</span>' +
      '<span class="muted">長條越長＝1 小時升越多等</span><span class="muted">「第1快」＝1 小時升最多等；「要人幫」＝要有大號幫忙，不排名' + (RATE.pq === 1 ? '；「平常不行」＝沒活動時不能大帶小' : '') + '</span></div>' +
      '<div class="xp-r xp-scale-row" aria-hidden="true"><span></span><div class="xp-scale">' + ticks.map(function (t) { return '<span style="left:' + (t / top * 100) + '%">' + t + (t === top ? ' 等' : '') + '</span>'; }).join('') + '</div><span></span></div>' +
      '<ol class="xp-rank"' + P.L(bp + '.opts', 1) + '>' + rows.map(function (r, i) {
        var o = r.o, op = bp + '.opts.' + b.opts.indexOf(o);
        return '<li class="xp-r' + (i === 0 ? ' first' : '') + (r.off ? ' off' : '') + '"' + P.R(op) + '>' +
          '<span class="xp-no' + (o.help || r.off ? ' help' : '') + '">' + (r.off ? '平常<br>不行' : o.help ? '要<br>人幫' : '第' + (i + 1) + '<br>快') + '</span>' +
          '<div class="xp-main"><div class="xp-name"><span class="xp-tag ' + o.k + '">' + (o.k === 'pq' ? '組隊' : '刷圖') + '</span>' + P.E(op + '.n', rateName(o, RATE)) + (r.off ? '<span class="xp-help">平常不能大帶小</span>' : o.help ? '<span class="xp-help">要有人幫</span>' : '') + '</div>' +
          '<div class="xp-bar ' + o.k + '" title="' + f1(r.lmn) + '～' + f1(r.lmx) + ' 等 / 小時">' +
          '<i class="solid" style="width:' + Math.min(r.lmn / top * 100, 100) + '%"></i>' +
          '<i class="light" style="left:' + Math.min(r.lmn / top * 100, 100) + '%;width:' + Math.max(Math.min((r.lmx - r.lmn) / top * 100, 100 - r.lmn / top * 100), 1) + '%"></i>' +
          (r.lmx > top ? '<em class="xp-over">超出 ➜</em>' : '') +
          ticks.slice(1, -1).map(function (t) { return '<b style="left:' + (t / top * 100) + '%"></b>'; }).join('') + '</div>' +
          '<div class="xp-note">' + (r.p ? '一場固定 ' + expTxt(r.p.base * RATE.pq) + '・' + r.p.t[0] + '～' + r.p.t[1] + ' 分打完一場（10 分鐘打 ' + num(10 / r.p.t[1]) + '～' + num(10 / r.p.t[0]) + ' 場）'
            : '每 10 分鐘 ' + wan(r.mn) + '～' + wan(r.mx) + ' 萬') + (o.note ? '・' : '') + P.E(op + '.note', o.note) + (o.rep ? '（以 ' + o.rep + ' 等算）' : '') + '</div></div>' +
          '<div class="xp-lv"><b>' + f1(r.lmn) + '～' + f1(r.lmx) + '</b><small>等 / 小時</small></div></li>';
      }).join('') + '</ol>' +
      '<p class="notice ok">👉 ' + P.EH(bp + '.verdict', b.verdict) + '</p>' + (b.extra ? '<p class="muted small">' + P.EH(bp + '.extra', b.extra) + '</p>' : '') + mapsHtml(b) + '</section>';
  }

  // 📍 這個等級段的刷圖地點：遊戲區域地圖＋路線線條＋標籤，下面寫一步一步怎麼走
  function mapsHtml(b) {
    var R = window.EXPROUTES || {}, ids = [];
    b.opts.forEach(function (o) { if (o.map && R[o.map] && ids.indexOf(o.map) < 0) ids.push(o.map); });
    if (!ids.length) return '';
    return '<h3 class="xp-maps-h">📍 刷圖地點怎麼去</h3><div class="xp-maps">' + ids.map(function (id) {
      var M = R[id];
      var mp = 'EXPROUTES:' + id;
      return '<figure class="xp-map"><figcaption>' + P.E(mp + '.title', M.title) + '</figcaption>' +
        '<div class="q-map q-route-map xp-map-pic" style="max-width:' + Math.round(M.w * 1.35) + 'px"><img src="img/exp/' + M.img + '" alt="' + esc(M.title) + '路線圖" width="' + M.w + '" height="' + M.h + '" loading="lazy">' +
        '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + M.lines.map(function (l) {
          return '<polyline points="' + l.p.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" style="stroke:' + l.c + '"/>';
        }).join('') + '</svg>' +
        M.marks.map(function (m) {
          return '<span class="q-mark' + (m.small ? ' small' : '') + (m.below ? ' below' : '') + (m.x < 25 ? ' edge-l' : m.x > 75 ? ' edge-r' : '') + '" style="left:' + m.x + '%;top:' + m.y + '%;--c:' + m.c + '">' + esc(m.t) + '</span>';
        }).join('') + '</div>' +
        M.ways.map(function (w, k) {
          var wp = mp + '.ways.' + k;
          return '<div class="q-route"><span class="q-route-k">' + P.E(wp + '.0', w[0]) + '</span>' + w.slice(1).map(function (x, i) { return (i ? '<i>→</i>' : '') + P.E(wp + '.' + (i + 1), x); }).join('') + '</div>';
        }).join('') + '</figure>';
    }).join('') + '</div>';
  }

  // 經驗任務總結：每個等級段「用買的就能交」的任務加起來佔多少
  function questSummary(G) {
    var bands = [['10～21', 10, 19, 94494], ['21～35', 20, 37, 1071942], ['35～55', 35, 54, 9641210], ['55～78', 55, 78, 40774857]];
    return '<div class="xp-qsum">' + bands.map(function (b) {
      var easy = G.quests.filter(function (q) { return q.lv >= b[1] && q.lv <= b[2] && q.get !== 'farm'; });
      var all = G.quests.filter(function (q) { return q.lv >= b[1] && q.lv <= b[2]; });
      var e1 = easy.reduce(function (s, q) { return s + q.exp; }, 0), e2 = all.reduce(function (s, q) { return s + q.exp; }, 0);
      var cost = easy.reduce(function (s, q) { return s + (q.cost || 0); }, 0);
      return '<div class="xp-qsum-i"><b>Lv ' + b[0] + '</b>' +
        (e1 ? '<span><em>' + Math.round(e1 / b[3] * 100) + '%</em> 的經驗用買的就能交（約 ' + Math.round(cost / 10000) + ' 萬楓幣）</span>'
          : '<span>這段的任務都要<b>自己打</b>（打怪數量、打王），買不到</span>') +
        '<small>連要自己打的算進去共 ' + Math.round(e2 / b[3] * 100) + '%</small></div>';
    }).join('') + '</div>';
  }

  function render(app, keep) {
    var G = window.EXPGUIDE, E = G.event;
    if (!RATE) RATE = defRate(G);
    var dr = defRate(G), changed = RATE.pq !== dr.pq || RATE.field !== dr.field, isEv = Date.now() < Date.parse(E.to);
    var left = Math.ceil((Date.parse(E.to) - Date.now()) / 86400000);
    document.title = '練等：組隊任務還是刷圖｜Artale 橘子攻略站';
    var best = G.bands.map(function (b) {
      var rows = b.opts.map(function (o) { return calc(G, b, o, RATE); }).sort(function (x, y) { return (y.lmn + y.lmx) - (x.lmn + x.lmx); });
      return { b: b, r: rows };
    });
    var html = '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero" id="xp-hero">' + P.TX('h1', 'exp.h1', '📈 現在練等 <b>組隊還是刷圖？</b>') +
      '<p>' + (left > 0 ? '活動還剩 <b>' + left + ' 天</b>（到 12/15 維護前）：' : '本次活動已結束（以下是 12/15 前的比較）：') +
      P.TX('span', 'exp.intro', '<b>組隊任務 3 倍</b>（沒有等級上限）、<b>打怪 2 倍</b>（Lv 11～120）。全部換成「<b>1 小時大約升幾等</b>」來比。') + '</p>' +
      '<div class="xp-rate"><span class="xp-rate-k">🎚️ 照幾倍來算？</span>' +
      '<span class="xp-rate-g"><b>組隊任務</b><span class="seg" data-rate="pq">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" data-n="' + n + '"' + (RATE.pq === n ? ' class="on"' : '') + '>' + n + ' 倍</button>'; }).join('') + '</span></span>' +
      '<span class="xp-rate-g"><b>打怪</b><span class="seg" data-rate="field">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" data-n="' + n + '"' + (RATE.field === n ? ' class="on"' : '') + '>' + n + ' 倍</button>'; }).join('') + '</span></span>' +
      '<small class="muted">平常沒有活動＝都是 1 倍；有活動時選活動的倍數（有時候會出 4 倍）。' + (isEv ? '現在預設是這次活動：組隊 ' + dr.pq + ' 倍、打怪 ' + dr.field + ' 倍。' : '') + '組隊一場的經驗是遊戲定好的，倍數一變，一場就跟著乘；變快變慢只看一場打幾分鐘。<br>組隊選 1 倍＝平常：組隊任務有<b>等級限制、不能大帶小</b>，「大帶小」的選項會標「平常不行」、不排名。</small>' +
      (changed ? '<p class="notice warn">你換了倍數：下面的<b>數字和排名都已經重算</b>，但文字建議是照' + (isEv ? '這次活動' : '平常') + '寫的，看排名為準。</p>' : '') + '</div>' +
      '<nav class="dojo-nav"><a href="#" data-jump="xp-test">🧮 自己測</a><a href="#" data-jump="xp-sum">🏁 結論</a><a href="#" data-jump="xp-bands">📊 各等級排名</a><a href="#" data-jump="xp-pq">🎟️ 組隊怎麼算</a><a href="#" data-jump="xp-lpq">🧱 101 打到哪</a><a href="#" data-jump="xp-buff">✨ 加成</a><a href="#" data-jump="xp-quests">📜 經驗任務</a><a href="#" data-jump="cmtCard">💬 留言</a></nav></section>' +

      testHtml() +

      '<section class="card" id="xp-sum">' + P.TX('h2', 'exp.sum.h', '🏁 結論：每個等級打什麼') + '<div class="xp-sum">' +
      best.map(function (x, bi) {
        var own = x.r.filter(function (r) { return !r.o.help && !r.off; }), a = own[0], b2 = own[1];
        var hp = x.r.filter(function (r) { return r.o.help; })[0];
        return '<div class="xp-sum-i"><div class="xp-sum-lv">Lv ' + esc(x.b.lv) + '</div>' +
          '<div class="xp-sum-pick"><span class="xp-tag ' + a.o.k + '">' + (a.o.k === 'pq' ? '組隊' : '刷圖') + '</span><b>' + esc(a.o.n) + '</b> <em>' + f1(a.lmn) + '～' + f1(a.lmx) + ' 等/時</em>' +
          '<small>第 2：' + esc(b2.o.n) + '（' + f1(b2.lmn) + '～' + f1(b2.lmx) + ' 等/時）' + (hp ? '<br>有人幫忙拆屋：' + esc(hp.o.n) + '（' + f1(hp.lmn) + '～' + f1(hp.lmx) + ' 等/時）' : '') + '</small></div>' +
          '<div class="xp-sum-why">' + P.EH('bands.' + bi + '.verdict', x.b.verdict) + '</div></div>';
      }).join('') +
      '</div>' + P.TX('p', 'exp.sum.foot', '上面挑的是「自己找隊伍就做得到」的最快選項。魚屋要有大號幫忙拆屋、還要祈禱／祝福，所以另外列。', 'class="muted small"') + '</section>' +

      '<div id="xp-bands">' + G.bands.map(function (b, i) { return bandHtml(G, b, i); }).join('') + '</div>' +

      '<section class="card" id="xp-pq" data-ed="pqRate">' + P.TX('h2', 'exp.pq.h', '🎟️ 組隊任務的經驗怎麼算 <span class="muted">一場經驗 × 1 小時能打幾場</span>') +
      '<div class="tbl-wrap"><table class="dojo-tbl xp-pqt"><thead><tr><th>組隊任務</th><th>一場經驗<br><small>（' + RATE.pq + ' 倍）</small></th><th>一場幾分鐘</th><th>1 小時經驗</th><th>怎麼打</th></tr></thead><tbody' + P.L('pqs') + '>' +
      G.pqs.map(function (p, i) {
        var run = p.base * RATE.pq, pp = 'pqs.' + i;
        return '<tr' + P.R(pp) + '><td class="l"><b>' + P.E(pp + '.n', p.n) + '</b><small class="xp-sub">' + P.E(pp + '.lv', p.lv) + '・' + P.E(pp + '.p', p.p) + '</small></td><td>' + (run / 10000).toFixed(2).replace(/\.?0+$/, '') + ' 萬</td><td>' + p.t[0] + '～' + p.t[1] + ' 分</td><td><b>' + Math.round(run * 60 / p.t[1] / 10000) + '～' + Math.round(run * 60 / p.t[0] / 10000) + ' 萬</b></td><td class="l">' + P.E(pp + '.how', p.how) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      P.TX('p', 'exp.pq.foot', '時間用的是有大號帶、或熟手團的速度（含進出場）；第一次打、路人團會慢 1.5～2 倍。組隊裡打怪的經驗沒算進去，實際會再多一點。', 'class="muted small"') + '</section>' +

      lpqHtml(G) +

      '<section class="card" id="xp-buff">' + P.TX('h2', 'exp.buff.h', '✨ 刷圖的加成怎麼疊') + '<ul class="tips"' + P.L('buffs') + '>' +
      G.buffs.map(function (x, i) { return '<li' + P.R('buffs.' + i) + '><b>' + P.E('buffs.' + i + '.0', x[0]) + '</b>：' + P.E('buffs.' + i + '.1', x[1]) + '</li>'; }).join('') + '</ul>' +
      '<p class="notice">' + P.EH('buffNote', G.buffNote) + '</p></section>' +

      '<section class="card" id="xp-quests">' + P.TX('h2', 'exp.q.h', '📜 經驗任務獎勵 <span class="muted">％＝在可以接的等級，等於 1 等的多少</span>') +
      questSummary(G) +
      '<p class="notice ok">' + P.E('questNote', G.questNote) + '</p>' +
      '<div class="tbl-wrap"><table class="dojo-tbl xp-q"><thead><tr><th>任務</th><th>約 1 等的</th><th>怎麼解</th><th>要什麼</th></tr></thead><tbody' + P.L('quests') + '>' +
      G.quests.map(function (q, i) {
        var qp = 'quests.' + i;
        var get = q.get === 'buy' ? '<span class="xp-get buy">🛒 拍賣買齊</span><small class="xp-sub">約 ' + (q.cost >= 10000 ? Math.round(q.cost / 10000) + ' 萬' : '不到 1 萬') + ' 楓幣</small>'
          : q.get === 'talk' ? '<span class="xp-get talk">💬 跑腿就好</span>'
          : '<span class="xp-get farm">⚔️ 自己打</span>';
        return '<tr' + P.R(qp) + '><td class="l"><b>' + P.E(qp + '.n', q.n) + '</b><small class="xp-sub">Lv ' + q.lv + '・' + q.exp.toLocaleString('en-US') + ' 經驗</small><small class="xp-sub xp-how-m">' + P.E(qp + '.how', q.how) + '</small></td><td><span class="xp-pct" style="--p:' + Math.min(q.pct, 100) + '%">' + q.pct + '%</span></td><td>' + get + '</td><td class="l">' + P.E(qp + '.how', q.how) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="muted small">' + P.E('priceNote', G.priceNote) + '</p></section>' +

      '<section class="card" id="cmtCard">' + P.TX('h2', 'exp.cmt.h', '💬 你 1 小時升幾等？') + P.TX('p', 'exp.cmt.p', '留言寫：等級／職業／地圖或組隊任務／一場幾分鐘或 10 分鐘拿多少／有什麼 buff，數字會越來越準。', 'class="muted small"') + '<div id="giscusBox"></div></section>';
    app.innerHTML = html;
    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    });
    wireLpq(G);
    wireTest();
    app.querySelectorAll('[data-rate] button').forEach(function (bt) {
      bt.onclick = function () { RATE[bt.parentNode.dataset.rate] = +bt.dataset.n; render(app, 1); };
    });
    if (window.App) window.App.giscus('練等：組隊任務還是刷圖');
    if (!keep) window.scrollTo(0, 0);
  }

  // ---------- 101：打到泥人就出來 vs 打完王 ----------
  // 依「跳箱子要幾分鐘」和「隊伍速度」算四種打法的每分鐘經驗
  function lpqCalc(G, jumpMin, fast, rate) {
    var L = G.lpq; rate = rate || G.pqRate;
    return L.ways.map(function (w) {
      var ss = L.stages.slice(0, w.to), exp = 0, sec = L.enter + (w.bonus ? L.bonus : 0);
      ss.forEach(function (s) { exp += s.base * rate; sec += s.slow ? jumpMin * 60 : (fast ? s.rec : s.typ); });
      return { w: w, exp: exp, min: sec / 60, perMin: exp / (sec / 60) };
    });
  }
  function lpqHtml(G) {
    var L = G.lpq; if (!L) return '';
    var cum = 0;
    return '<section class="card" id="xp-lpq" data-ed="lpq.enter,lpq.bonus">' + P.TX('h2', 'exp.lpq.h', '🧱 101：打到泥人就出來，還是打完王？') +
      '<div class="tbl-wrap"><table class="dojo-tbl xp-lpq-st"><thead><tr><th>關卡</th><th>這關經驗<br><small>（' + RATE.pq + ' 倍）</small></th><th>累計</th><th>高手團</th></tr></thead><tbody' + P.L('lpq.stages') + '>' +
      L.stages.map(function (s, i) { cum += s.base * RATE.pq; return '<tr' + (s.slow ? ' class="slow"' : '') + P.R('lpq.stages.' + i) + '><td class="l">' + P.E('lpq.stages.' + i + '.n', s.n) + '</td><td>' + (s.base * RATE.pq).toLocaleString('en-US') + '</td><td><b>' + cum.toLocaleString('en-US') + '</b></td><td>' + s.rec + ' 秒</td></tr>'; }).join('') +
      '<tr><td class="l">獎勵關</td><td>沒有經驗</td><td>發條 ×1</td><td>約 1 分</td></tr></tbody></table></div>' +
      P.TX('p', 'exp.lpq.foot', '最後兩關（跳箱子＋王）一共 4.2 萬經驗，佔全部的三分之一。高手團秒數是 6 人紀錄團實測（全程 3 分 52 秒）。', 'class="muted small"') +
      '<div class="xp-lpq-ctl"><label>你們跳箱子大概幾分鐘？<b id="lpqJumpV"></b><input id="lpqJump" type="range" min="0.5" max="5" step="0.5" value="2"></label>' +
      '<div class="seg" id="lpqSpeed"><button type="button" data-f="0" class="on">一般熟手團</button><button type="button" data-f="1">高手團</button></div></div>' +
      '<div id="lpqOut"></div></section>';
  }
  function wireLpq(G) {
    var r = document.getElementById('lpqJump'), L = G.lpq; if (!r) return;
    var fast = 0;
    function draw() {
      var j = +r.value, rows = lpqCalc(G, j, fast, RATE.pq), best = Math.max.apply(null, rows.map(function (x) { return x.perMin; }));
      document.getElementById('lpqJumpV').textContent = j + ' 分';
      var need = 468450; // 以 45 等換算每小時幾等
      var noBoss = rows[1].perMin, extra = (rows[2].exp - rows[1].exp) / noBoss; // 跳箱＋王 在幾分鐘內打完才划算
      document.getElementById('lpqOut').innerHTML = '<div class="tbl-wrap"><table class="dojo-tbl xp-lpq-w"><thead><tr><th>打法</th><th>一場經驗</th><th>一場幾分鐘</th><th>每分鐘經驗</th><th>1 小時（45 等）</th></tr></thead><tbody>' +
        rows.map(function (x) {
          return '<tr' + (x.perMin === best ? ' class="best"' : '') + '><td class="l"><b>' + P.E('lpq.ways.' + L.ways.indexOf(x.w) + '.n', x.w.n) + '</b>' + (x.perMin === best ? ' <span class="xp-tag pq">最划算</span>' : '') + '<small class="xp-sub">' + P.E('lpq.ways.' + L.ways.indexOf(x.w) + '.note', x.w.note) + '</small></td><td>' + (x.exp / 10000).toFixed(2) + ' 萬</td><td>' + x.min.toFixed(1) + ' 分</td><td><b>' + Math.round(x.perMin).toLocaleString('en-US') + '</b></td><td>' + (x.perMin * 60 / need).toFixed(1) + ' 等</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="notice ok">👉 跳箱子＋打王加起來 <b>' + extra.toFixed(1) + ' 分鐘</b>內能打完，打完王就比「打完泥人出來」划算；超過就早點出來重開。要湊 15 個發條換眼鏡的，才需要進獎勵關。</p>';
    }
    r.oninput = draw;
    document.querySelectorAll('#lpqSpeed button').forEach(function (b) {
      b.onclick = function () { fast = +b.dataset.f; document.querySelectorAll('#lpqSpeed button').forEach(function (x) { x.classList.toggle('on', x === b); }); if (fast && +r.value > 1) { r.value = 0.5; } else if (!fast && +r.value < 1.5) { r.value = 2; } draw(); };
    });
    draw();
  }

  window.ExpGuide = { render: render, calc: calc, lpqCalc: lpqCalc, NEED: NEED, project: project, readExp: readExp };
})();
