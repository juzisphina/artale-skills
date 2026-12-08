// 📈 練等頁：#/exp 組隊任務 vs 刷圖、經驗任務（資料在 data/exp.js）
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function f1(n) { return n < 1 ? n.toFixed(2) : n.toFixed(1); }
  var P = window.PEH;
  // 倍數：組隊、打怪各自選（1／2／3／4 倍）。活動期間預設現在的倍數，結束後預設 1 倍。
  // 資料裡 pqs.base 是 1 倍的過關經驗；刷圖 min/max 是照「打怪 2 倍」寫的
  var RATE = null, BAND = -1;
  var CLS_KEY = 'artale.xpCls';
  var ACC_KEY = 'artale.xpAcc';
  function savedAcc() { try { var v = +localStorage.getItem(ACC_KEY); return v > 0 ? v : 0; } catch (e) { return 0; } }
  function savedCls() { try { return localStorage.getItem(CLS_KEY) || ''; } catch (e) { return ''; } }
  function defRate(G) { return Date.now() < Date.parse(G.event.to) ? { pq: G.pqRate, field: 2 } : { pq: 1, field: 1 }; }
  function jobOf(G, k) { return k ? (G.jobs || []).filter(function (j) { return j.k === k; })[0] : null; }
  // 一次打幾隻＝你的職業在這段（幾轉）一次能打幾隻，跟這張圖怪有多擠（pack）取小的；沒選職業＝一次 1 隻
  function hitsOf(G, b, o, R) {
    var J = jobOf(G, R && R.cls), t = (b && b.job) || 0;
    var h = J ? ((o.undead && J.u) ? J.u : J.h)[t] : 1;
    return Math.max(1, Math.min(h, o.pack || 1));
  }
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

  // 🧮 自己測來比：每一列＝一種練法，填「用了幾分鐘、升了幾 %」（組隊就填一場）
  var XT_KEY = 'artale.xpCmp';
  function xtLoad() {
    try { var d = JSON.parse(localStorage.getItem(XT_KEY)); if (d && d.rows && d.rows.length) return d; } catch (e) {}
    return { lv: '', now: '', rows: [{ k: 'pq', n: '金勾', min: '', pct: '' }, { k: 'field', n: '單練', min: '', pct: '' }] };
  }
  function xtSave(d) { try { localStorage.setItem(XT_KEY, JSON.stringify(d)); } catch (e) {} }
  function pctNum(v) { v = String(v == null ? '' : v).replace(/[%％\s]/g, ''); return /^\d*\.?\d+$/.test(v) ? +v : NaN; }
  function timeTxt(m) { m = Math.max(0, Math.round(m)); return m >= 60 ? Math.floor(m / 60) + ' 小時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '') : m + ' 分鐘'; }

  function testHtml(clsSel) {
    return '<section class="card" id="xp-test">' + P.TX('h2', 'exp.test.h', '🧮 組隊還是單練？<span class="muted">填你自己測的，最準</span>') +
      P.TX('p', 'exp.test.p', '看經驗條上的 <b>%</b>：開始前記一次、結束後記一次，相減就是「升了幾 %」。組隊填<b>一場</b>用幾分鐘、一場升幾 %；單練打 10 分鐘左右再看。', 'class="muted small"') +
      '<div class="xc-top"><label>現在等級<input id="xcLv" type="number" inputmode="numeric" min="1" max="199" placeholder="例如 169"></label>' +
      '<label><span>現在經驗 % <small>（選填）</small></span><input id="xcNow" inputmode="decimal" placeholder="例如 56.43"></label>' +
      '<label class="xc-cls"><span>你的職業 <small>（下面排名照這個算）</small></span>' + clsSel + '</label></div>' +
      '<div id="xcRows"></div>' +
      '<button type="button" class="ghost xc-add" id="xcAdd">＋ 再加一種練法來比</button>' +
      '<div id="xcOut"></div></section>';
  }
  function wireTest() {
    var $ = function (id) { return document.getElementById(id); };
    if (!$('xcLv')) return;
    var D = xtLoad();
    $('xcLv').value = D.lv; $('xcNow').value = D.now;
    function rowsHtml() {
      $('xcRows').innerHTML = D.rows.map(function (r, i) {
        var pq = r.k === 'pq';
        return '<div class="xc-row" data-i="' + i + '">' +
          '<span class="seg xc-kind"><button type="button" data-k="pq"' + (pq ? ' class="on"' : '') + '>組隊</button><button type="button" data-k="field"' + (!pq ? ' class="on"' : '') + '>單練</button></span>' +
          '<label>名字<input data-f="n" value="' + esc(r.n) + '" placeholder="' + (pq ? '例如 金勾' : '例如 CD') + '"></label>' +
          '<label>' + (pq ? '一場幾分鐘' : '打了幾分鐘') + '<input data-f="min" inputmode="decimal" value="' + esc(r.min) + '" placeholder="' + (pq ? '例如 4' : '例如 10') + '"></label>' +
          '<label>' + (pq ? '<span>一場升了幾 % <small>（填實際拿到的，活動倍數已經算在裡面）</small></span>' : '升了幾 %') + '<input data-f="pct" inputmode="decimal" value="' + esc(r.pct) + '" placeholder="例如 ' + (pq ? '0.8' : '1.5') + '"></label>' +
          (D.rows.length > 2 ? '<button type="button" class="linkbtn xc-del" aria-label="刪掉這列">✕</button>' : '') + '</div>';
      }).join('');
      $('xcRows').querySelectorAll('.xc-row').forEach(function (el) {
        var r = D.rows[+el.dataset.i];
        el.querySelectorAll('input').forEach(function (inp) { inp.oninput = function () { r[inp.dataset.f] = inp.value; xtSave(D); draw(); }; });
        el.querySelectorAll('.xc-kind button').forEach(function (b) { b.onclick = function () { r.k = b.dataset.k; xtSave(D); rowsHtml(); draw(); }; });
        var del = el.querySelector('.xc-del'); if (del) del.onclick = function () { D.rows.splice(+el.dataset.i, 1); xtSave(D); rowsHtml(); draw(); };
      });
    }
    function draw() {
      var out = $('xcOut'), lv = Math.floor(+D.lv), now = pctNum(D.now);
      var ok = D.rows.map(function (r, i) { var m = pctNum(r.min), p = pctNum(r.pct); return m > 0 && p > 0 ? { i: i, r: r, perH: p / m * 60 } : null; }).filter(Boolean);
      if (!ok.length) { out.innerHTML = '<p class="notice">每一列填好<b>幾分鐘</b>和<b>升了幾 %</b>，就會比出哪個快。</p>'; return; }
      ok.sort(function (a, b) { return b.perH - a.perH; });
      var best = ok[0], hasLv = lv >= 1 && lv <= 199, hasNow = hasLv && now >= 0 && now < 100;
      var html = '<div class="xc-res">' + ok.map(function (x, k) {
        var name = esc(x.r.n || (x.r.k === 'pq' ? '組隊' : '單練'));
        var left = (hasNow ? 100 - now : 100) / (x.perH / 60);
        var after = hasNow ? project(lv, now / 100 * NEED[lv], x.perH / 100 * NEED[lv] / 60, 60) : null;
        return '<div class="xc-card' + (k === 0 && ok.length > 1 ? ' best' : '') + '">' +
          '<div class="xc-name"><span class="xp-tag ' + x.r.k + '">' + (x.r.k === 'pq' ? '組隊' : '單練') + '</span><b>' + name + '</b>' + (k === 0 && ok.length > 1 ? '<span class="xp-tag pq">最快</span>' : '') + '</div>' +
          '<div class="xc-big"><b>' + num(x.perH) + '%</b><small>每小時升</small></div>' +
          '<div class="xc-line">' + (x.r.k === 'pq' ? '1 小時打 ' + num(60 / pctNum(x.r.min)) + ' 場・' : '') + (hasNow ? '升到 Lv ' + (lv + 1) + ' 還要 <b>' + timeTxt(left) + '</b>' : '升 1 整等要 <b>' + timeTxt(left) + '</b>') + '</div>' +
          (after ? '<div class="xc-line muted">練 1 小時後：Lv ' + after.lv + '（' + num(after.pct) + '%）</div>' : '') +
          (k > 0 ? '<div class="xc-line muted">比最快的慢 ' + Math.round((1 - x.perH / best.perH) * 100) + '%</div>' : '') + '</div>';
      }).join('') + '</div>';
      if (ok.length > 1) {
        var b2 = ok[1], times = best.perH / b2.perH;
        html += '<p class="notice ok">👉 <b>' + esc(best.r.n || '第一種') + '</b> 比 <b>' + esc(b2.r.n || '第二種') + '</b> 快 <b>' + num(times) + ' 倍</b>（每小時多升 ' + num(best.perH - b2.perH) + '%）。' +
          (times < 1.15 ? '差不多快，挑輕鬆、不耗水的就好。' : '') +
          (best.r.k === 'pq' ? '組隊記得把找隊伍、等人的時間也算進「一場幾分鐘」。' : '') + '</p>';
      }
      if (!hasNow) html += '<p class="muted small">填了<b>現在等級</b>和<b>現在經驗 %</b>，還會算升級還要多久、練 1 小時後到哪。</p>';
      out.innerHTML = html;
    }
    $('xcLv').oninput = function () { D.lv = $('xcLv').value; xtSave(D); draw(); if (window.ExpGuide.pickBand) window.ExpGuide.pickBand(+D.lv); };
    $('xcNow').oninput = function () { D.now = $('xcNow').value; xtSave(D); draw(); };
    $('xcAdd').onclick = function () { if (D.rows.length >= 6) return; D.rows.push({ k: 'field', n: '', min: '', pct: '' }); xtSave(D); rowsHtml(); draw(); };
    rowsHtml(); draw();
  }

  // 🗺️ 刷圖地點：從 data/expmaps.js（怪物圖鑑＋遊戲資料，scripts/pull-exp.js 產生）自動挑
  // 每張圖：同時有幾隻怪（N）、平均一隻多少血／經驗、怪多擠（地板每 800 寬幾隻 → 群攻一次最多打幾隻）
  var EST_N = 20, EST_CROWD = 3, RESPAWN = 8, WALK = 150;   // 沒有數量資料的圖照 20 隻、擠度 3 估；怪被打死約 8 秒重生
  // 屬性：你的主力技能屬性 打這隻怪 是幾倍（弱 1.5、抗 0.5、無效 0）
  function elMul(el, x) { if (!el || !x.el) return 1; var m = x.el.match(new RegExp(el + '([20x])')); return !m ? 1 : m[1] === '2' ? 1.5 : m[1] === '0' ? 0.5 : 0; }
  // 命中：你 L 等時打這隻怪要多少命中＝同等級的需求 ＋ 怪每高你 1 等多 dec（比你低就不加）。可以越級打，命中夠就打得到
  function accAt(x, L) { return Math.ceil(x.acc + (x.dec || 0) * Math.max(0, x.lv - L)); }
  function mapAcc(S, L) { return Math.max.apply(null, S.mobs.filter(function (x) { return x.c >= S.N * 0.2; }).map(function (x) { return accAt(x, L); })); }
  function bandLv(G, b) { var lv = +xtLoad().lv, r = bandRange(b); return lv >= r[0] && lv <= r[1] ? lv : b.rep; }
  function fixOf(k, G) { G = G || window.EXPGUIDE; return (G && G.mapFix && G.mapFix[k]) || {}; }
  function mapStats(M, G) {
    var F = fixOf(M.k, G), FK = JSON.stringify(F);
    if (M._s && M._sk === FK) return M._s;
    M._sk = FK;
    var mobs = M.mobs.map(function (x) { var c = F.c && F.c[x.n] != null && !isNaN(+F.c[x.n]) ? +F.c[x.n] : x.c; return { n: x.n, lv: x.lv, hp: x.hp, exp: x.exp, acc: x.acc, dec: x.dec || 0, el: x.el || '', u: x.u, c0: x.c, c: M.est ? EST_N / M.mobs.length : c }; });
    var N = 0, hp = 0, ex = 0, lv = 0, u = 0;
    N = 0; mobs.forEach(function (x) { N += x.c; hp += x.c * x.hp; ex += x.c * x.exp; lv += x.c * x.lv; if (x.u) u += x.c; });
    var top = mobs.slice().sort(function (a, c) { return c.c * c.exp - a.c * a.exp; })[0];
    var N0 = M.mobs.reduce(function (t, x) { return t + x.c; }, 0) || N, spot = M.est ? EST_N / 2 : Math.max(1, Math.round((M.spot || 1) * N / N0));
    // 站一個點打：一次打得到的＝crowd（同一層一個群攻範圍最多幾隻）；每分鐘最多＝一個畫面的怪（spot）× 每分鐘重生幾輪
    return (M._s = { N: N, spot: spot, cap: spot * 60 / RESPAWN, hp: hp / N, exp: ex / N, lv: lv / N, u: u / N, top: top, mobs: mobs, est: !!M.est,
      crowd: M.est ? EST_CROWD : Math.max(1, Math.min(10, Math.round((M.crowd || 1) * N / N0))),
      maxLv: Math.max.apply(null, mobs.filter(function (x) { return x.c * x.exp >= ex * 0.2; }).map(function (x) { return x.lv; })) });
  }
  // 這段能去的圖：怪的平均等級在「段落最低 −5」（高等段 −15%，例 55 等段從 47 起）～「段落最高」，經驗佔比大的怪不超過「段落最高 +5」
  function bandRange(b) { var m = String(b.lv).match(/(\d+)\D+(\d+)/); return m ? [+m[1], +m[2]] : [1, 200]; }
  function fieldOpts(G, b) {
    var r = bandRange(b), X = window.EXPMAPS ? window.EXPMAPS.maps : [], adm = !!(window.Admin && window.Admin.on()), acc = RATE && RATE.acc, L = bandLv(G, b);
    return (X.filter(function (M) {
      if (fixOf(M.k, G).hide && !adm) return false;   // 隱藏的圖：只有管理員看得到（才能改回來）
      var S = mapStats(M, G); return !S.est && S.N >= 5 && S.lv >= r[0] - Math.max(5, Math.round(r[0] * 0.15)) && S.lv <= r[1] + 5 && (acc ? S.maxLv <= r[1] + 20 && mapAcc(S, L) <= acc : S.maxLv <= r[1] + 10);
    }).map(function (M) { var F = fixOf(M.k, G); return { k: 'field', auto: 1, map: M.k, M: M, n: M.n, note: F.note || '', rec: !!F.rec, hidden: !!F.hide }; }));
  }
  function allOpts(G, b) { return b.opts.concat(fieldOpts(G, b)); }

  // 每個選項算出：每 10 分鐘經驗（萬）min/max、每小時幾等 min/max
  function calc(G, b, o, R) {
    R = R || { pq: G.pqRate, field: 2 };
    var mn = o.min / 2 * R.field, mx = o.max / 2 * R.field, p = null, kl = null, h = 1, weak = false;
    if (o.k === 'field' && o.hp && b.dmg) {   // 怪物資料：每分鐘打幾隻＝傷害×一次打幾隻÷血量（最多 pack×15 隻，怪重生的速度）× 經驗 × 倍數
      h = hitsOf(G, b, o, R); var cap = (o.pack || 1) * 15;
      kl = [Math.min(b.dmg[0] * 10000 * h / o.hp, cap), Math.min(b.dmg[1] * 10000 * h / o.hp, cap)];
      mn = kl[0] * o.exp * R.field * 10 / 10000; mx = kl[1] * o.exp * R.field * 10 / 10000;
    }
    if (o.M && b.dmg) {   // 地圖整張算：一次打幾隻＝職業技能 和 怪多擠 取小的；每分鐘打幾隻＝傷害×一次打幾隻÷平均血量（最多＝整張圖繞一圈的怪 × 每分鐘繞幾圈）
      var S = mapStats(o.M, G);
      var J = jobOf(G, R.cls), el = J && J.e ? J.e[b.job || 0] : '', hpE = 0;
      S.mobs.forEach(function (x) { hpE += x.c * x.hp / Math.max(elMul(el, x), 0.1); }); hpE /= S.N;   // 怕你屬性的怪等於血少一半
      h = hitsOf(G, b, { pack: S.crowd, undead: S.u >= 0.5 }, R); var capN = S.cap;
      // 打一群（h 隻）要 血÷傷害 分鐘，再走到下一群：一個畫面寬 1000、有 spot 隻 → 每隻隔 1000÷spot，走路每秒約 150
      var walk = function (d) { return h / (hpE / (d * 10000) + (1000 * h / S.spot / WALK) / 60); };
      kl = [Math.min(walk(b.dmg[0]), capN), Math.min(walk(b.dmg[1]), capN)];
      var weak = el ? S.mobs.filter(function (x) { return elMul(el, x) > 1 && x.c >= S.N * 0.3; }).length > 0 : false;
      mn = kl[0] * S.exp * R.field * 10 / 10000; mx = kl[1] * S.exp * R.field * 10 / 10000;
    }
    if (o.pq) {
      p = G.pqs.filter(function (x) { return x.id === o.pq; })[0];
      mn = p.base * R.pq / p.t[1] * 10 / 10000;
      mx = p.base * R.pq / p.t[0] * 10 / 10000;
    }
    var need = o.need || b.need;
    return { o: o, p: p, kl: kl, h: h, weak: weak, off: R.pq === 1 && /大帶小/.test(o.n), mn: mn, mx: mx, lmn: mn * 10000 * 6 / need, lmx: mx * 10000 * 6 / need };
  }

  var TOPN = 8;   // 每段先秀前 8 張圖，其他收在「再看其他地圖」
  function mobsTxt(S) {
    return S.mobs.slice().sort(function (x, y) { return y.c - x.c; }).map(function (x) { return '<b>' + esc(x.n) + '</b> Lv' + x.lv + ' ×' + Math.round(x.c); }).join('・') + '（同時 ' + Math.round(S.N) + ' 隻）';
  }
  function accOf(S) { return Math.max.apply(null, S.mobs.filter(function (x) { return x.c >= S.N * 0.2; }).map(function (x) { return x.acc || 0; })); }
  function bandHtml(G, b, bi) {
    var bp = 'bands.' + bi;
    var order = function (x, y) { return (x.o.help || x.off ? 1 : 0) - (y.o.help || y.off ? 1 : 0) || (x.off ? 1 : 0) - (y.off ? 1 : 0) || (y.lmn + y.lmx) - (x.lmn + x.lmx); };
    var auto = fieldOpts(G, b).map(function (o) { return calc(G, b, o, RATE); }).sort(order);
    var rows = b.opts.map(function (o) { return calc(G, b, o, RATE); }).concat(auto.slice(0, TOPN)).sort(order), more = auto.slice(TOPN);
    // 長條從 0 開始：刻度取整數，深色＝下限（一般拿得到），淺色＝到上限（打得順）
    var mx = Math.max.apply(null, rows.filter(function (r) { return !r.o.help && !r.off; }).map(function (r) { return r.lmx; }));
    var step = mx > 4 ? 2 : (mx > 1.5 ? 1 : 0.5), top = Math.ceil(mx / step) * step, ticks = [];
    for (var t = 0; t <= top; t += step) ticks.push(t);
    function rowHtml(r, no, first) {
      var o = r.o, S = o.M ? mapStats(o.M, G) : null, op = S ? 'mapFix.' + o.map : bp + '.opts.' + b.opts.indexOf(o);
      var E = P.E;
      var pills = S ? (RATE.cls ? '<span class="xp-aoe">你一次打 ' + r.h + ' 隻</span>' : S.crowd >= 5 ? '<span class="xp-aoe">怪擠：群攻一次最多 ' + S.crowd + ' 隻</span>' : '') + (S.u >= 0.5 ? '<span class="xp-help">不死系</span>' : '') + (r.weak ? '<span class="xp-aoe">怕你的屬性：打 1.5 倍</span>' : '') + (o.rec ? '<span class="xp-rec">👍 玩家常去</span>' : '') + (o.hidden ? '<span class="xp-help">🙈 已隱藏（只有管理員看得到）</span>' : '') + (S.mobs.some(function (x) { return x.c !== x.c0; }) ? '<span class="xp-help">✏️ 數量手動改過</span>' : '')
        : (o.k === 'field' && o.pack ? (RATE.cls ? '<span class="xp-aoe">你一次打 ' + r.h + ' 隻</span>' : o.pack >= 5 ? '<span class="xp-aoe">怪擠：群攻一次最多 ' + o.pack + ' 隻</span>' : '') : '');
      var note = r.p ? '一場固定 ' + expTxt(r.p.base * RATE.pq) + '・' + r.p.t[0] + '～' + r.p.t[1] + ' 分打完一場（10 分鐘打 ' + num(10 / r.p.t[1]) + '～' + num(10 / r.p.t[0]) + ' 場）'
        : S ? mobsTxt(S) + '<br>站一個點：一個畫面最多 ' + S.spot + ' 隻、一次群攻最多 ' + S.crowd + ' 隻・命中要 ' + mapAcc(S, bandLv(G, b)) + '（' + bandLv(G, b) + ' 等時）<br>每 10 分鐘 ' + wan(r.mn) + '～' + wan(r.mx) + ' 萬（平均一隻 ' + Math.round(S.hp).toLocaleString('en-US') + ' 血・' + Math.round(S.exp) + ' 經驗・每分鐘 ' + Math.round(r.kl[0]) + '～' + Math.round(r.kl[1]) + ' 隻）'
        : '每 10 分鐘 ' + wan(r.mn) + '～' + wan(r.mx) + ' 萬' + (r.kl ? '（Lv' + o.mlv + '・' + o.hp.toLocaleString('en-US') + ' 血・一隻 ' + o.exp + ' 經驗・命中 ' + o.acc + '・每分鐘 ' + Math.round(r.kl[0]) + '～' + Math.round(r.kl[1]) + ' 隻）' : '');
      return '<li class="xp-r' + (first ? ' first' : '') + (r.off ? ' off' : '') + '"' + (S ? P.R(op, 1) + ' data-ername="' + esc(o.n) + '" data-erdef="' + esc(JSON.stringify({ rec: !!o.rec, hide: !!o.hidden, note: o.note || '', c: S.mobs.reduce(function (a, x) { a[x.n] = x.c; return a; }, {}) })) + '"' : P.R(op)) + '>' +
        '<span class="xp-no' + (o.help || r.off ? ' help' : '') + '">' + (r.off ? '平常<br>不行' : o.help ? '要<br>人幫' : '第' + no + '<br>快') + '</span>' +
        '<div class="xp-main"><div class="xp-name"><span class="xp-tag ' + o.k + '">' + (o.k === 'pq' ? '組隊任務' : '刷圖') + '</span>' + (S ? esc(o.n) + ' ' + RATE.field + ' 倍' : P.E(op + '.n', rateName(o, RATE))) + (r.off ? '<span class="xp-help">平常不能大帶小</span>' : o.help ? '<span class="xp-help">要有人幫</span>' : '') + pills + '</div>' +
        '<div class="xp-bar ' + o.k + '" title="' + f1(r.lmn) + '～' + f1(r.lmx) + ' 等 / 小時">' +
        '<i class="solid" style="width:' + Math.min(r.lmn / top * 100, 100) + '%"></i>' +
        '<i class="light" style="left:' + Math.min(r.lmn / top * 100, 100) + '%;width:' + Math.max(Math.min((r.lmx - r.lmn) / top * 100, 100 - r.lmn / top * 100), 1) + '%"></i>' +
        (r.lmx > top ? '<em class="xp-over">超出 ➜</em>' : '') +
        ticks.slice(1, -1).map(function (t) { return '<b style="left:' + (t / top * 100) + '%"></b>'; }).join('') + '</div>' +
        '<div class="xp-note">' + note + (o.note ? '・' : '') + E(op + '.note', o.note) + (o.rep ? '（以 ' + o.rep + ' 等算）' : '') + '</div></div>' +
        '<div class="xp-lv"><b>' + f1(r.lmn) + '～' + f1(r.lmx) + '</b><small>等 / 小時</small></div></li>';
    }
    var ranked = rows.filter(function (r) { return !r.o.help && !r.off; }).length;
    var J = jobOf(G, RATE.cls), best = auto.filter(function (r) { return !r.o.hidden; }).slice(0, 3).map(function (r) { return '<b>' + esc(String(r.o.n).replace(/^\S+ /, '')) + '</b>'; });
    return '<section class="card xp-band" id="xp-band-' + bi + '" data-ed="' + bp + '.rep,' + bp + '.need"><h2>Lv ' + P.E(bp + '.lv', b.lv) + '　1 小時能升幾等？<span class="muted">以 ' + b.rep + ' 等計算</span></h2>' +
      '<div class="xp-legend"><span><i class="pq"></i>組隊任務</span><span><i class="field"></i>刷圖</span>' +
      '<span class="xp-lg-bar"><i class="solid"></i>一般都拿得到</span><span class="xp-lg-bar"><i class="light"></i>打得順可以到</span>' +
      '<span class="muted">長條越長＝1 小時升越多等</span><span class="muted">「第1快」＝1 小時升最多等；「要人幫」＝要有大號幫忙，不排名' + (RATE.pq === 1 ? '；「平常不行」＝沒活動時不能大帶小' : '') + '</span></div>' +
      '<div class="xp-r xp-scale-row" aria-hidden="true"><span></span><div class="xp-scale">' + ticks.map(function (t) { return '<span style="left:' + (t / top * 100) + '%">' + t + (t === top ? ' 等' : '') + '</span>'; }).join('') + '</div><span></span></div>' +
      '<ol class="xp-rank"' + P.L(bp + '.opts', 1) + '>' + rows.map(function (r, i) { return rowHtml(r, i + 1, i === 0); }).join('') + '</ol>' +
      (more.length ? '<details class="xp-more"><summary>再看其他 ' + more.length + ' 張圖（比上面慢）</summary><ol class="xp-rank">' + more.map(function (r, i) { return rowHtml(r, ranked + i + 1); }).join('') + '</ol></details>' : '') +
      estHtml(b) +
      (b.dmg ? '<p class="muted small xp-how">刷圖怎麼算：每張圖<b>同時有幾隻怪、是哪些怪</b>都是遊戲資料裡的真實數字。練等是<b>站一個好位置</b>打眼前的怪，打完等重生（約 ' + RESPAWN + ' 秒），不是繞整張圖。所以看的是怪的<b>位置</b>：同一層一個群攻範圍擠幾隻（一次打得到幾隻）、一個畫面裡有幾隻（每分鐘最多打幾隻）。每分鐘打幾隻＝你每分鐘打出的傷害 × 一次打幾隻 ÷ 平均一隻的血，這段照 <b>' + b.dmg[0] + '～' + b.dmg[1] + ' 萬傷害／分鐘</b>算；怪怕你的屬性（例 冰雷打怕雷的螃蟹）算打 1.5 倍。一次打幾隻＝你的職業' + ['1', '2', '3'][b.job || 0] + ' 轉的技能一次打幾隻，和怪擠幾隻，取小的（沒選職業就算 1 隻）。<b>可以越級打</b>：命中夠就打得到，在上面填你的命中，排名就會把命中不夠的圖拿掉、把打得到的高等圖放進來。你打得比較痛就更快，最準的是用上面的「組隊還是單練」填你自己測的。</p>' : '') +
      '<p class="notice ok">👉 ' + P.EH(bp + '.verdict', b.verdict) + '</p>' +
      (best.length ? '<p class="notice xp-best">🗺️ ' + (J ? '<b>' + esc(J.n) + '</b>' : '沒選職業（照一次打 1 隻算）') + '：這段刷圖最快的是 ' + best.join('、') + (J ? '' : '。選了職業，排名會照你一次打幾隻重排') + '</p>' : '') +
      (function () { var rc = auto.map(function (r, i) { return r.o.rec && !r.o.hidden ? '<b>' + esc(String(r.o.n).replace(/^S+ /, '')) + '</b>（第 ' + (i + 1) + '）' : ''; }).filter(Boolean); return rc.length ? '<p class="notice xp-best">👍 玩家常去的圖（地形好站、位置好打，數字算不出來的優點）：' + rc.join('、') + '。排名是照你的職業和命中算的第幾名。</p>' : ''; })() +
      (b.extra ? '<p class="muted small">' + P.EH(bp + '.extra', b.extra) + '</p>' : '') + mapsHtml(b) + '</section>';
  }

  // 台北101、西門町：遊戲資料沒有這些圖的怪物數量 → 只列怪，不排名
  function estHtml(b) {
    var r = bandRange(b), X = (window.EXPMAPS ? window.EXPMAPS.maps : []).filter(function (M) { var S = mapStats(M, window.EXPGUIDE); return S.est && S.lv >= r[0] - 5 && S.lv <= r[1] + 5; });
    if (!X.length) return '';
    return '<details class="xp-more"><summary>🏙️ 台北101、西門町的 ' + X.length + ' 張圖（遊戲資料沒有怪物數量，不排名）</summary><ul class="xp-est">' + X.map(function (M) {
      return '<li><b>' + esc(M.n) + '</b>：' + M.mobs.filter(function (x) { return x.hp < 100000; }).map(function (x) { return esc(x.n) + ' Lv' + x.lv + '・' + x.hp.toLocaleString('en-US') + ' 血・' + x.exp + ' 經驗・命中要 ' + x.acc; }).join('；') + '</li>';
    }).join('') + '</ul></details>';
  }

  // 📍 這個等級段的刷圖地點：遊戲區域地圖＋路線線條＋標籤，下面寫一步一步怎麼走
  function mapsHtml(b) {
    var R = window.EXPROUTES || {}, ids = [];
    (b.routes || []).concat(b.opts.map(function (o) { return o.map; })).forEach(function (id) { if (id && R[id] && ids.indexOf(id) < 0) ids.push(id); });
    if (!ids.length) return '';
    return '<details class="xp-maps-d"><summary class="xp-maps-h">📍 刷圖地點怎麼去 <span class="xp-fold-hint">點開看路線圖</span></summary><div class="xp-maps">' + ids.map(function (id) {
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
    }).join('') + '</div></details>';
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

  // 等級落在哪一段（超過最後一段就算最後一段）；找不到回 -1
  function bandOfLv(G, lv) {
    var hit = -1;
    G.bands.forEach(function (b, i) { var m = String(b.lv).match(/(\d+)\D+(\d+)/); if (m && (lv >= +m[1] && lv <= +m[2] || (i === G.bands.length - 1 && lv > +m[2]))) hit = i; });
    return hit;
  }

  function render(app, keep) {
    var G = window.EXPGUIDE, E = G.event;
    if (!RATE) { RATE = defRate(G); RATE.cls = jobOf(G, savedCls()) ? savedCls() : ''; RATE.acc = savedAcc(); }
    var JB = jobOf(G, RATE.cls);
    if (BAND < 0) BAND = Math.max(0, bandOfLv(G, +xtLoad().lv));
    var dr = defRate(G), changed = RATE.pq !== dr.pq || RATE.field !== dr.field, isEv = Date.now() < Date.parse(E.to);
    var left = Math.ceil((Date.parse(E.to) - Date.now()) / 86400000);
    document.title = '練等：組隊任務還是刷圖｜Artale 橘子攻略站';
    var best = G.bands.map(function (b) {
      var rows = allOpts(G, b).map(function (o) { return calc(G, b, o, RATE); }).sort(function (x, y) { return (y.lmn + y.lmx) - (x.lmn + x.lmx); });
      return { b: b, r: rows };
    });
    function clsSel() {
      return '<select class="xp-cls" data-cls><option value="">不選（照一次打 1 隻算）</option>' +
        ['冒險家', '皇家騎士團'].map(function (gr) {
          return '<optgroup label="' + gr + '">' + G.jobs.filter(function (j) { var c = (window.CLASSES || []).filter(function (x) { return x.key === j.k; })[0]; return (c ? c.group : '冒險家') === gr; })
            .map(function (j) { return '<option value="' + j.k + '"' + (RATE.cls === j.k ? ' selected' : '') + '>' + esc(j.n) + '</option>'; }).join('') + '</optgroup>';
        }).join('') + '</select>';
    }
    var html = '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero" id="xp-hero">' + P.TX('h1', 'exp.h1', '📈 現在練等 <b>組隊還是刷圖？</b>') +
      '<p>' + (left > 0 ? '活動還剩 <b>' + left + ' 天</b>（到 12/15 維護前）：' : '本次活動已結束（以下是 12/15 前的比較）：') +
      P.TX('span', 'exp.intro', '<b>組隊任務 3 倍</b>（沒有等級上限）、<b>打怪 2 倍</b>（Lv 11～120）。全部換成「<b>1 小時大約升幾等</b>」來比。') + '</p>' +
      '<nav class="dojo-nav"><a href="#" data-jump="xp-test">🧮 組隊還是單練</a><a href="#" data-jump="xp-sum">🏁 結論</a><a href="#" data-jump="xp-bands">📊 各等級排名</a><a href="#" data-jump="xp-pq">🎟️ 組隊怎麼算</a><a href="#" data-jump="xp-lpq">🧱 101 打到哪</a><a href="#" data-jump="xp-buff">✨ 加成</a><a href="#" data-jump="xp-quests">📜 經驗任務</a><a href="#" data-jump="cmtCard">💬 留言</a></nav></section>' +

      testHtml(clsSel()) +

      '<section class="card" id="xp-sum">' + P.TX('h2', 'exp.sum.h', '🏁 結論：每個等級打什麼') + '<p class="muted small">' + (JB ? '第 1、第 2 是照<b>' + esc(JB.n) + '</b>一次能打幾隻排的；下面的文字建議是各職業都看得懂的版本。' : '第 1、第 2 是照「一次打 1 隻」排的；在上面「組隊還是單練」或下面「你幾等」選你的職業，會照你的職業重排。') + '</p><div class="xp-sum">' +
      best.map(function (x, bi) {
        var own = x.r.filter(function (r) { return !r.o.help && !r.off; }), a = own[0], b2 = own[1];
        var hp = x.r.filter(function (r) { return r.o.help; })[0];
        return '<div class="xp-sum-i"><div class="xp-sum-lv">Lv ' + esc(x.b.lv) + '</div>' +
          '<div class="xp-sum-pick"><span class="xp-tag ' + a.o.k + '">' + (a.o.k === 'pq' ? '組隊任務' : '刷圖') + '</span><b>' + esc(a.o.n) + '</b> <em>' + f1(a.lmn) + '～' + f1(a.lmx) + ' 等/時</em>' +
          '<small>第 2：' + esc(b2.o.n) + '（' + f1(b2.lmn) + '～' + f1(b2.lmx) + ' 等/時）' + (hp ? '<br>有人幫忙拆屋：' + esc(hp.o.n) + '（' + f1(hp.lmn) + '～' + f1(hp.lmx) + ' 等/時）' : '') + '</small></div>' +
          '<div class="xp-sum-why">' + P.EH('bands.' + bi + '.verdict', x.b.verdict) + '</div></div>';
      }).join('') +
      '</div>' + P.TX('p', 'exp.sum.foot', '上面挑的是「自己找隊伍就做得到」的最快選項。魚屋要有大號幫忙拆屋、還要祈禱／祝福，所以另外列。', 'class="muted small"') + '</section>' +

      '<div id="xp-bands"><div class="xp-tabs"><div class="xp-tabs-r" role="tablist"><span class="xp-tabs-k">📊 你幾等？</span>' + G.bands.map(function (b, i) { return '<button type="button" role="tab" data-band="' + i + '"' + (i === BAND ? ' class="on" aria-selected="true"' : '') + '>Lv ' + esc(b.lv) + '</button>'; }).join('') + '</div>' +
      '<div class="xp-tabs-r"><span class="xp-tabs-k">⚔️ 你的職業</span>' + clsSel() + '<span class="xp-tabs-g"><span class="xp-tabs-k xp-tabs-k2">🎯 你的命中</span><input class="xp-acc" data-acc type="number" inputmode="numeric" min="0" max="999" placeholder="選填" value="' + (RATE.acc || '') + '"></span>' +
      '<span class="xp-tabs-g"><span class="xp-tabs-k xp-tabs-k2">🎚️ 打怪經驗</span><span class="seg" data-rate="field">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" data-n="' + n + '"' + (RATE.field === n ? ' class="on"' : '') + '>' + n + ' 倍</button>'; }).join('') + '</span></span>' +
      '</div><div class="xp-tabs-r xp-tabs-pq"><span class="xp-tabs-k">🎟️ 組隊任務通關經驗<small>（月妙、超綠、101、女神、金勾、羅朱）</small></span><span class="seg" data-rate="pq">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" data-n="' + n + '"' + (RATE.pq === n ? ' class="on"' : '') + '>' + n + ' 倍</button>'; }).join('') + '</span></div>' +
      '<p class="xp-tabs-tip">' + (JB ? '<b>' + esc(JB.n) + '</b>一次打幾隻：' + JB.s.map(function (x, i) { return (i + 1) + ' 轉 ' + esc(x) + ' <b>' + JB.h[i] + ' 隻</b>'; }).join('・') + '（地圖怪不夠擠就打不到這麼多）' : '👆 <b>先選職業</b>：很多職業二轉後一次能打 5～6 隻，怪多又擠的地圖會快很多。') +
      '　' + (isEv ? '倍數預設是這次活動（打怪 ' + dr.field + ' 倍、組隊任務通關 ' + dr.pq + ' 倍，到 12/15）' : '平常沒活動都是 1 倍') + (changed ? '；<b>你換了倍數</b>，排名已重算，文字建議看排名為準' : '') + '。' + (RATE.acc ? '🎯 命中 <b>' + RATE.acc + '</b>：只排你打得到的圖（比你高等的怪，命中夠也會排進來）。' : '🎯 填你的<b>命中</b>（角色能力值裡看），就只排你打得到的圖，命中夠的高等圖也會放進來。') + '</p></div>' +
      G.bands.map(function (b, i) { return bandHtml(G, b, i).replace('<section class="card xp-band"', '<section class="card xp-band"' + (i === BAND ? '' : ' hidden')); }).join('') + '</div>' +

      '<details class="card xp-fold" id="xp-pq" data-ed="pqRate"><summary>' + P.TX('h2', 'exp.pq.h', '🎟️ 組隊任務的經驗怎麼算 <span class="muted">一場經驗 × 1 小時能打幾場</span>') + '<span class="xp-fold-hint">點開</span></summary>' +
      '<div class="tbl-wrap"><table class="dojo-tbl xp-pqt"><thead><tr><th>組隊任務</th><th>一場經驗<br><small>（' + RATE.pq + ' 倍）</small></th><th>一場幾分鐘</th><th>1 小時經驗</th><th>怎麼打</th></tr></thead><tbody' + P.L('pqs') + '>' +
      G.pqs.map(function (p, i) {
        var run = p.base * RATE.pq, pp = 'pqs.' + i;
        return '<tr' + P.R(pp) + '><td class="l"><b>' + P.E(pp + '.n', p.n) + '</b><small class="xp-sub">' + P.E(pp + '.lv', p.lv) + '・' + P.E(pp + '.p', p.p) + '</small></td><td>' + (run / 10000).toFixed(2).replace(/\.?0+$/, '') + ' 萬</td><td>' + p.t[0] + '～' + p.t[1] + ' 分</td><td><b>' + Math.round(run * 60 / p.t[1] / 10000) + '～' + Math.round(run * 60 / p.t[0] / 10000) + ' 萬</b></td><td class="l">' + P.E(pp + '.how', p.how) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      P.TX('p', 'exp.pq.foot', '時間用的是有大號帶、或熟手團的速度（含進出場）；第一次打、路人團會慢 1.5～2 倍。組隊裡打怪的經驗沒算進去，實際會再多一點。', 'class="muted small"') + '</details>' +

      lpqHtml(G) +

      '<details class="card xp-fold" id="xp-buff"><summary>' + P.TX('h2', 'exp.buff.h', '✨ 刷圖的加成怎麼疊') + '<span class="xp-fold-hint">點開</span></summary>' + '<ul class="tips"' + P.L('buffs') + '>' +
      G.buffs.map(function (x, i) { return '<li' + P.R('buffs.' + i) + '><b>' + P.E('buffs.' + i + '.0', x[0]) + '</b>：' + P.E('buffs.' + i + '.1', x[1]) + '</li>'; }).join('') + '</ul>' +
      '<p class="notice">' + P.EH('buffNote', G.buffNote) + '</p></details>' +

      '<details class="card xp-fold" id="xp-quests"><summary>' + P.TX('h2', 'exp.q.h', '📜 經驗任務獎勵 <span class="muted">％＝在可以接的等級，等於 1 等的多少</span>') + '<span class="xp-fold-hint">點開</span></summary>' +
      questSummary(G) +
      '<p class="notice ok">' + P.E('questNote', G.questNote) + '</p>' +
      '<div class="tbl-wrap"><table class="dojo-tbl xp-q"><thead><tr><th>任務</th><th>約 1 等的</th><th>怎麼解</th><th>要什麼</th></tr></thead><tbody' + P.L('quests') + '>' +
      G.quests.map(function (q, i) {
        var qp = 'quests.' + i;
        var get = q.get === 'buy' ? '<span class="xp-get buy">🛒 拍賣買齊</span><small class="xp-sub">約 ' + (q.cost >= 10000 ? Math.round(q.cost / 10000) + ' 萬' : '不到 1 萬') + ' 楓幣</small>'
          : q.get === 'talk' ? '<span class="xp-get talk">💬 跑腿就好</span>'
          : '<span class="xp-get farm">⚔️ 自己打</span>';
        return '<tr' + P.R(qp) + '><td class="l"><b>' + P.E(qp + '.n', q.n) + '</b><small class="xp-sub">Lv ' + q.lv + '・' + q.exp.toLocaleString('en-US') + ' 經驗</small><small class="xp-sub xp-how-m">' + P.E(qp + '.how', q.how) + '</small></td><td><span class="xp-pct" style="--p:' + Math.min(q.pct, 100) + '%">' + q.pct + '%</span></td><td>' + get + '</td><td class="l">' + P.E(qp + '.how', q.how) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="muted small">' + P.E('priceNote', G.priceNote) + '</p></details>' +

      '<section class="card" id="cmtCard">' + P.TX('h2', 'exp.cmt.h', '💬 你 1 小時升幾等？') + P.TX('p', 'exp.cmt.p', '留言寫：等級／職業／地圖或組隊任務／一場幾分鐘或 10 分鐘拿多少／有什麼 buff，數字會越來越準。', 'class="muted small"') + '<div id="giscusBox"></div></section>';
    app.innerHTML = html;
    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) { if (t.tagName === 'DETAILS') t.open = true; t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
    });
    wireLpq(G);
    wireTest();
    function showBand(i) {
      BAND = i;
      app.querySelectorAll('[data-band]').forEach(function (x) { var on = +x.dataset.band === i; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
      app.querySelectorAll('.xp-band').forEach(function (sec, k) { sec.hidden = k !== BAND; });
    }
    app.querySelectorAll('[data-band]').forEach(function (bt) { bt.onclick = function () { showBand(+bt.dataset.band); }; });
    window.ExpGuide.pickBand = function (lv) { var i = bandOfLv(G, lv); if (i >= 0 && i !== BAND) showBand(i); };
    app.querySelectorAll('[data-acc]').forEach(function (ip) {   // 打完停一下再重排（不然每打一個字就跳）
      var tm; ip.oninput = function () { clearTimeout(tm); tm = setTimeout(function () { var v = +ip.value; RATE.acc = v > 0 ? v : 0; try { localStorage.setItem(ACC_KEY, RATE.acc || ''); } catch (e) {} var y = window.scrollY; render(app, 1); window.scrollTo(0, y); var n = app.querySelector('[data-acc]'); if (n) { n.focus(); n.setSelectionRange && n.type !== 'number' && n.setSelectionRange(99, 99); } }, 600); };
    });
    app.querySelectorAll('[data-cls]').forEach(function (cs) { cs.onchange = function () { RATE.cls = cs.value; try { localStorage.setItem(CLS_KEY, cs.value); } catch (e) {} render(app, 1); }; });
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
    return '<details class="card xp-fold" id="xp-lpq" data-ed="lpq.enter,lpq.bonus"><summary>' + P.TX('h2', 'exp.lpq.h', '🧱 101：打到泥人就出來，還是打完王？') + '<span class="xp-fold-hint">點開</span></summary>' +
      '<div class="tbl-wrap"><table class="dojo-tbl xp-lpq-st"><thead><tr><th>關卡</th><th>這關經驗<br><small>（' + RATE.pq + ' 倍）</small></th><th>累計</th><th>高手團</th></tr></thead><tbody' + P.L('lpq.stages') + '>' +
      L.stages.map(function (s, i) { cum += s.base * RATE.pq; return '<tr' + (s.slow ? ' class="slow"' : '') + P.R('lpq.stages.' + i) + '><td class="l">' + P.E('lpq.stages.' + i + '.n', s.n) + '</td><td>' + (s.base * RATE.pq).toLocaleString('en-US') + '</td><td><b>' + cum.toLocaleString('en-US') + '</b></td><td>' + s.rec + ' 秒</td></tr>'; }).join('') +
      '<tr><td class="l">獎勵關</td><td>沒有經驗</td><td>發條 ×1</td><td>約 1 分</td></tr></tbody></table></div>' +
      P.TX('p', 'exp.lpq.foot', '最後兩關（跳箱子＋王）一共 4.2 萬經驗，佔全部的三分之一。高手團秒數是 6 人紀錄團實測（全程 3 分 52 秒）。', 'class="muted small"') +
      '<div class="xp-lpq-ctl"><label>你們跳箱子大概幾分鐘？<b id="lpqJumpV"></b><input id="lpqJump" type="range" min="0.5" max="5" step="0.5" value="2"></label>' +
      '<div class="seg" id="lpqSpeed"><button type="button" data-f="0" class="on">一般熟手團</button><button type="button" data-f="1">高手團</button></div></div>' +
      '<div id="lpqOut"></div></details>';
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

  window.ExpGuide = { accAt: accAt, fieldOpts: fieldOpts, allOpts: allOpts, mapStats: mapStats, bandOfLv: bandOfLv, render: render, calc: calc, lpqCalc: lpqCalc, NEED: NEED, project: project, readExp: readExp, pctNum: pctNum };
})();
