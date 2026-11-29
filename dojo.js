// 🥋 武陵道場 Season 2 頁面：樓層表、停層計算器、職業紀錄、硬幣商店（資料在 data/dojo.js）
(function () {
  var CALC = 'askills.dojoCalc';
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  // ---------- pure math (also used by npm run check) ----------
  function cumulative(floors, mode) {
    var c = [0], s = 0;
    floors.forEach(function (x) { s += +x[mode] || 0; c[x.f] = s; });
    return c;
  }
  // "45:30" → 45.5 minutes left; null when not a time
  function parseLeft(t) {
    var m = String(t || '').trim().match(/^(\d{1,2})[:：.](\d{1,2})$/) || String(t || '').trim().match(/^(\d{1,2})$/);
    if (!m) return null;
    var v = +m[1] + (m[2] != null ? +m[2] / 60 : 0);
    return v > 0 && v <= 60 ? v : null;
  }
  // rows: [{floor, left}] → options ranked by points per minute (re-entry overhead included)
  function plan(floors, mode, rows, over, minutes) {
    var cum = cumulative(floors, mode), out = [];
    rows.forEach(function (r) {
      var left = parseLeft(r.left), f = +r.floor;
      if (left == null || !cum[f]) return;
      var used = minutes - left;
      if (used <= 0) return;
      var run = used + over;
      out.push({ floor: f, left: r.left, used: used, pts: cum[f], run: run, rate: cum[f] / run });
    });
    out.sort(function (a, b) { return a.floor - b.floor; });
    var best = null;
    out.forEach(function (o) { if (!best || o.rate > best.rate) best = o; });
    out.forEach(function (o) { o.best = o === best; });
    return { list: out, best: best, cum: cum };
  }
  function nextBelt(belts, cur) {
    for (var i = 0; i < belts.length; i++) if (cur < belts[i].pts) return belts[i];
    return null;
  }
  function mmss(min) { var s = Math.max(0, Math.round(min * 60)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // ---------- page ----------
  function render(app, A) {
    var D = window.DOJO, S = D.season;
    var st = readCalc();
    document.title = '武陵道場 Season 2｜Artale 技能加點站';
    var left = Math.ceil((Date.parse(S.end) - Date.now()) / 86400000);
    var admin = !!(window.Admin && window.Admin.on());
    var html =
      '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero dojo-hero"><h1>🥋 武陵道場 <b>Season 2</b></h1>' +
      '<p>' + (left > 0 ? '賽季還剩 <b>' + left + ' 天</b>（到 2027/1/19 維護前）' : '本賽季已結束') + '・共 ' + S.floors + ' 層・限時 ' + S.minutes + ' 分鐘・' + S.minLv + ' 等以上</p>' +
      '<div class="chips">' + D.belts.map(function (b) { return '<span class="chip">' + esc(b.name) + ' <b>' + fmt(b.pts) + '</b> 分</span>'; }).join('') +
      '<a class="chip" href="' + esc(S.source) + '" target="_blank" rel="noopener">📢 官方公告</a></div>' +
      '<nav class="dojo-nav">' + [['value', '💰 打到幾層最划算'], ['calc', '🧮 停層計算器'], ['floors', '📋 樓層表'], ['boss', '👹 BOSS 招式'], ['recs', '🏅 職業紀錄'], ['shop', '🪙 硬幣商店'], ['rules', '📌 規則'], ['cmtCard', '💬 留言']]
        .map(function (x) { return '<a href="#" data-jump="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav></section>' +

      valueHtml(D) +

      // calculator
      '<section class="card" id="calc"><h2>🧮 停層計算器 <span class="muted">打到第幾層就重來最快？</span></h2>' +
      '<p class="muted small">打一場時，在幾個樓層<b>打完的瞬間</b>看一下右上角倒數計時器，填進來（例：45:30）。會自動算出停在哪一層、每小時拿最多分。</p>' +
      '<div class="calc-top">' +
      '<label>模式<div class="seg" id="modeSeg"><button type="button" data-m="solo"' + (st.mode === 'solo' ? ' class="on"' : '') + '>個人</button><button type="button" data-m="party"' + (st.mode === 'party' ? ' class="on"' : '') + '>組隊</button></div></label>' +
      '<label>目前訓練分數<input id="cCur" type="number" min="0" inputmode="numeric" value="' + esc(st.cur) + '" placeholder="0"></label>' +
      '<label>重新進場要幾分鐘<input id="cOver" type="number" min="0" step="0.5" inputmode="decimal" value="' + esc(st.over) + '"></label>' +
      '</div>' +
      '<div class="calc-rows" id="cRows">' + st.rows.map(rowHtml).join('') + '</div>' +
      '<button type="button" class="ghost" id="cAdd">＋ 加一層</button>' +
      '<div id="cOut" class="calc-out"></div></section>' +

      // floors
      '<section class="card" id="floors"><h2>📋 47 層分數表 <span class="muted">官方公告分數；★ = 分數比前後層高很多的樓層</span>' +
      (admin ? '<button type="button" class="btn edit-btn" id="dojoEdit">✏️ 編輯 BOSS／血量／紀錄</button>' : '') + '</h2>' +
      '<ul class="tips small"><li><b>個人分</b>：個人模式打完這層拿幾分；<b>個人累計</b>：從第 1 層一路打到這層總共幾分；<b>組隊分</b>：組隊模式這層拿幾分。</li>' +
      '<li>等級、圖鑑血量、命中需求是遊戲圖鑑裡道場版的數字，血量只能用來比較哪隻比較硬。「要注意」是玩家實測的招式和傷害（大多是第 1 季的），有錯歡迎留言。</li></ul>' +
      '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:760px"><thead><tr><th>層</th><th>BOSS</th><th>等級</th><th>圖鑑血量</th><th>命中需求</th><th>個人分</th><th>個人累計</th><th>組隊分</th><th>要注意</th></tr></thead><tbody>' +
      floorRows(D.floors) + '</tbody></table></div></section>' +

      // bosses (season 1 player notes)
      bossHtml(D) +

      // records
      '<section class="card" id="recs"><h2>🏅 職業實測紀錄 <span class="muted">大家打到哪、花多久</span></h2>' + recsHtml(D.records) +
      '<p class="muted small">想分享你的紀錄？在最下面留言寫：職業／等級／打到幾層／打完時計時器剩多少。</p></section>' +

      // shop
      '<section class="card" id="shop"><h2>🪙 武陵修煉硬幣商店 <span class="muted">打 BOSS 有機率掉硬幣</span></h2>' +
      '<p class="notice">💡 硬幣不多時：先換<b>每週重置</b>的經驗值 2 倍券（最便宜、每週都能再買），再換每月的 3 倍券；550 硬幣的擊破椅子（每 10 秒回 HP/MP 200）最後再存。</p>' +
      '<div class="tbl-wrap"><table class="dojo-tbl shop"><thead><tr><th>道具</th><th>硬幣</th><th>可買</th><th>重置</th></tr></thead><tbody>' +
      D.shop.map(function (s) { return '<tr class="r-' + (s.reset === '每週' ? 'wk' : s.reset === '每月' ? 'mo' : 'no') + '"><td class="l">' + esc(s.item) + '</td><td>' + s.coin + '</td><td>' + s.limit + '</td><td>' + esc(s.reset) + '</td></tr>'; }).join('') +
      '</tbody></table></div></section>' +

      // rules
      '<section class="card" id="rules"><h2>📌 本季規則重點</h2><ul class="tips">' + D.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<div class="belts">' + D.belts.map(function (b) { return '<div class="belt"><b>' + esc(b.name) + '</b><span>' + fmt(b.pts) + ' 分・Lv' + b.lv + '</span><small>' + esc(b.stat) + '</small></div>'; }).join('') + '</div></section>' +

      '<section class="card" id="cmtCard"><h2>💬 道場心得・紀錄分享</h2><div id="giscusBox"></div></section>';
    app.innerHTML = html;

    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    });
    wireCalc(app, A);
    if (admin) document.getElementById('dojoEdit').onclick = function () { openEditor(A); };
    A.giscus('武陵道場 Season 2');
    window.scrollTo(0, 0);
  }

  function rowHtml(r, i) {
    return '<div class="calc-row" data-i="' + i + '"><span>打完第</span><input class="cF" type="number" min="1" max="47" inputmode="numeric" value="' + esc(r.floor) + '"><span>層，剩</span>' +
      '<input class="cL" type="text" inputmode="numeric" placeholder="例 45:30" value="' + esc(r.left) + '"><button type="button" class="x" title="刪除這列" aria-label="刪除這列">✕</button></div>';
  }

  function floorRows(floors) {
    var c = cumulative(floors, 'solo');
    return floors.map(function (x, i) {
      var prev = i ? floors[i - 1].solo : 0, next = floors[i + 1] ? floors[i + 1].solo : 0;
      var star = x.solo >= prev + 3 && x.solo > next;
      return '<tr' + (star ? ' class="star"' : '') + '><td>' + x.f + (star ? ' ★' : '') + '</td><td class="l">' + (x.boss ? esc(x.boss) : '<span class="faint">待補</span>') + '</td>' +
        '<td>' + (x.lv ? 'Lv' + esc(x.lv) : '<span class="faint">—</span>') + '</td><td>' + (x.hp ? esc(x.hp) : '<span class="faint">—</span>') + '</td><td>' + (x.acc ? esc(x.acc) : '<span class="faint">—</span>') + '</td><td><b>' + x.solo + '</b></td><td>' + c[x.f] + '</td><td>' + x.party + '</td>' +
        '<td class="l small">' + esc(x.note || '') + '</td></tr>';
    }).join('');
  }

  // 💰 打到第幾層重來最划算：玩家回報（攻擊力＋打到幾層＋用時）→ 用第 2 季分數算每小時分數，依攻擊力分組挑最划算的
  var TIERS = [
    { t: '物', lo: 0, hi: 3000, name: '物理 3000 以下' }, { t: '物', lo: 3000, hi: 4000, name: '物理 3000～4000' },
    { t: '物', lo: 4000, hi: 5000, name: '物理 4000～5000' }, { t: '物', lo: 5000, hi: 6000, name: '物理 5000～6000' },
    { t: '物', lo: 6000, hi: 1e9, name: '物理 6000 以上' },
    { t: '魔', lo: 0, hi: 1000, name: '魔攻 1000 以下' }, { t: '魔', lo: 1000, hi: 1e9, name: '魔攻 1000 以上' }
  ];
  function valueRows(D) {
    var cum = cumulative(D.floors, 'solo');
    return ((D.value || {}).rows || []).map(function (r) {
      var pts = cum[r.floor] || 0, run = (+r.min || 0) + 1;   // 重新進場算 1 分鐘
      return Object.assign({ pts: pts, rate: pts && r.min ? pts / run * 60 : 0 }, r);
    });
  }
  function bestByTier(D) {
    var rows = valueRows(D);
    return TIERS.map(function (T) {
      var g = rows.filter(function (r) { return r.type === T.t && r.atk >= T.lo && r.atk < T.hi && r.rate; });
      if (!g.length) return null;
      var best = g.reduce(function (a, r) { return r.rate > a.rate ? r : a; });
      return { tier: T, n: g.length, best: best, lo: Math.min.apply(null, g.map(function (r) { return r.floor; })), hi: Math.max.apply(null, g.map(function (r) { return r.floor; })) };
    }).filter(Boolean);
  }
  // 第 2 季實測：t = 打完第 1～47 層時的累計秒數（排行榜同職業的中間值）→ 停在每層的每小時分數，挑最划算的
  function s2Rates(D, t) {
    var cum = cumulative(D.floors, 'solo');
    return t.map(function (sec, i) { var f = i + 1; return { f: f, sec: sec, pts: cum[f], rate: sec ? cum[f] / (sec / 60 + 1) * 60 : 0 }; });
  }
  function s2Best(D, t) { return s2Rates(D, t).reduce(function (a, x) { return x.rate > a.rate ? x : a; }); }
  function s2Html(D, mm, bossOf) {
    var S = (D.value || {}).s2; if (!S || !S.all) return '';
    var ms = function (sec) { return Math.floor(sec / 60) + ' 分 ' + ('0' + Math.round(sec % 60)).slice(-2) + ' 秒'; };
    var all = s2Rates(D, S.all), best = s2Best(D, S.all);
    var jobs = S.jobs.filter(function (j) { return j.n >= S.minN; }), few = S.jobs.filter(function (j) { return j.n < S.minN; });
    var bestF = jobs.map(function (j) { return s2Best(D, j.t).f; }), lo = Math.min.apply(null, bestF), hi = Math.max.apply(null, bestF);
    var bossMin = (S.all[46] - S.all[45]) / 60, bossPts = all[46].pts - all[45].pts;
    return '<h3>🔥 第 2 季實測：各職業打到第幾層重來最划算</h3>' +
      '<p class="muted small">用第 2 季單人排行榜 ' + S.n + ' 位玩家（Lv' + Math.min.apply(null, S.jobs.map(function (j) { return j.lv[0]; })) + '～200，都打得通 47 層）每一層的實際用時，每個職業取中間值，算停在每一層每小時能拿幾分（一場用時＋1 分鐘重新進場）。' + S.updated.slice(5).replace('-', '/') + ' 的資料。</p>' +
      '<div class="verdict"><b>👑 ' + (lo === hi ? '每個職業都是打完 ' + lo : '大部分職業打完 ' + lo + '～' + hi) + ' 層（' + esc(bossOf(hi)) + '）就重來最划算</b>' +
      '<br>・47 層武公一隻就要約 ' + ms(bossMin * 60) + '，只給 ' + bossPts + ' 分，<b>刷分不要打</b>（第一次通關拿勳章例外）。' +
      '<br>・第 2 季 40～43 層的新 BOSS 打得動的人都不難，越後面分數越高，不要像第 1 季那樣 36～38 層就走。</div>' +
      '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:760px"><thead><tr><th>職業</th><th>建議打完</th><th>一場用時</th><th>每小時拿幾分</th><th>0 分到藍腰帶</th><th>拿幾分</th><th>整場 47 層要多久</th><th>上榜人數</th><th>等級</th></tr></thead><tbody>' +
      jobs.map(function (j) {
        var b = s2Best(D, j.t);
        return '<tr><td><b>' + esc(j.job) + '</b></td><td><b>' + b.f + ' 層</b><br><small class="muted">' + esc(bossOf(b.f)) + '</small></td><td>' + ms(b.sec) + '</td><td><b>' + fmt(b.rate) + ' 分</b></td><td>' + (D.belts[D.belts.length - 1].pts / b.rate).toFixed(1) + ' 小時</td>' +
          '<td>' + b.pts + ' 分</td><td>' + ms(j.t[46]) + '</td><td>' + j.n + ' 人</td><td>Lv' + j.lv[0] + ' 起</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (few.length ? '<p class="muted small">' + few.map(function (j) { return esc(j.job) + ' ' + j.n + ' 人'; }).join('、') + '上榜人數太少，不列。前 ' + S.n + ' 名裡還沒有皇家騎士團的職業。</p>' : '') +
      '<h3>所有職業一起看：停在每一層的效率</h3>' +
      '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:340px"><thead><tr><th>打完第</th><th>用時</th><th>每小時拿幾分</th><th>拿幾分</th></tr></thead><tbody>' +
      S.stops.map(function (f) {
        var x = all[f - 1], on = x === best;
        return '<tr' + (on ? ' class="best"' : '') + '><td>' + f + ' 層' + (on ? ' 👑' : '') + '<br><small class="muted">' + esc(bossOf(f)) + '</small></td><td>' + ms(x.sec) + '</td><td><b>' + fmt(x.rate) + ' 分</b></td><td>' + x.pts + ' 分</td></tr>';
      }).join('') + '</tbody></table></div>' +
      ((S.says || []).length ? '<p class="small"><b>第 2 季玩家說：</b></p><ul class="tips small">' + S.says.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="muted small">排行榜只有打得通整場的高手；攻擊力比較低的人第 2 季打到哪、花多久，還沒有人回報（歡迎在最下面留言），可以先看下面第 1 季的資料估自己大概卡在哪。</p>';
  }
  function valueHtml(D) {
    var V = D.value; if (!V || !V.rows || !V.rows.length) return '';
    var rows = valueRows(D), belt = D.belts[D.belts.length - 1];
    var mm = function (m) { var x = Math.round(m * 60); return Math.floor(x / 60) + ' 分' + (x % 60 ? ' ' + ('0' + x % 60).slice(-2) + ' 秒' : ''); };
    var bossOf = function (f) { var x = D.floors[f - 1]; return x && x.boss ? x.boss : ''; };
    var sum = bestByTier(D).map(function (g) {
      var b = g.best;
      return '<tr><td class="l"><b>' + g.tier.name + '</b><br><small class="muted">' + g.n + ' 筆回報</small></td>' +
        '<td><b>' + b.floor + ' 層</b><br><small class="muted">' + esc(bossOf(b.floor)) + '</small></td>' +
        '<td>' + mm(b.min) + '</td><td>' + b.pts + ' 分</td><td><b>' + fmt(b.rate) + '</b></td>' +
        '<td>' + (belt.pts / b.rate).toFixed(1) + ' 小時</td>' +
        '<td class="l small">大家停在 ' + g.lo + (g.hi > g.lo ? '～' + g.hi : '') + ' 層</td></tr>';
    }).join('');
    return '<section class="card" id="value"><h2>💰 打到第幾層就重來最划算 <span class="muted">第 2 季實測＋第 1 季舊資料</span></h2>' +
      s2Html(D, mm, bossOf) +
      '<h3 class="s1-h">📦 第 1 季舊資料：看你的攻擊力 <span class="tag-old">第 2 季已經不一樣</span></h3>' +
      '<div class="notice warn small"><b>⚠️ 這是第 1 季的資料，第 2 季樓層已經完全不同，只能參考「你的攻擊力大概打得到哪」：</b><br>' +
      '・第 1 季的 40 層就是拉圖斯，所以大家打到 36～38 層就重來；第 2 季拉圖斯移到 <b>44 層</b>，前面多了 40～43 層四隻新 BOSS。<br>' +
      '・第 2 季只能喝場內掉的藥水，最後還多了 46 層阿卡伊農、47 層武公。<br>' +
      '・下面的「建議打完」是第 1 季的停法；每小時分數已經用第 2 季的分數重新算，但時間是第 1 季的。</div>' +
      '<p class="muted small">攻擊力：物理職業看「乾表」（沒吃藥的表攻），法師看魔攻。整理自巴哈玩家第 1 季的單刷回報，挑每一組裡每小時拿最多分的打法（一場用時＋1 分鐘重新進場）。</p>' +
      '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:640px"><thead><tr><th>你的攻擊力</th><th>建議打完</th><th>一場</th><th>拿</th><th>每小時</th><th>到藍腰帶（0→' + fmt(belt.pts) + '）</th><th>其他人</th></tr></thead><tbody>' + sum + '</tbody></table></div>' +
      ((V.tips || []).length ? '<ul class="tips">' + V.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      '<details class="more"><summary>看每一筆玩家回報（' + rows.length + ' 筆）</summary>' +
      '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:680px"><thead><tr><th>職業</th><th>等級</th><th>攻擊力</th><th>打完</th><th>一場</th><th>每小時</th><th>賽季</th><th>心得</th></tr></thead><tbody>' +
      rows.slice().sort(function (a, b) { return a.type === b.type ? a.atk - b.atk : (a.type === '物' ? -1 : 1); }).map(function (r) {
        return '<tr><td>' + esc(r.cls) + '</td><td>' + (r.lv ? 'Lv' + r.lv : '—') + '</td><td>' + (r.type === '魔' ? '魔攻 ' : '') + fmt(r.atk) + '</td><td>' + r.floor + ' 層</td><td>' + mm(r.min) + '</td><td>' + (r.rate ? fmt(r.rate) : '—') + '</td><td>' + esc(r.season) + '</td><td class="l small">' + esc(r.note || '') + '</td></tr>';
      }).join('') + '</tbody></table></div></details>' +
      '<p class="muted small">想算自己的？用下面的 🧮 停層計算器，填你實際打完每層時的計時器。有新的回報歡迎在最下面留言（職業／等級／乾表或魔攻／打到幾層／用時）。</p></section>';
  }

  function bossHtml(D) {
    var B = D.bosses || [], T = D.s2tips || [];
    if (!B.length && !T.length) return '';
    return '<section class="card" id="boss"><h2>👹 BOSS 招式與傷害 <span class="muted">要注意什麼、會被打多痛</span></h2>' +
      ((D.s2new || []).length ? '<div class="boss-new">' + D.s2new.map(function (b) { return '<div class="boss-card"><img src="' + esc(b.img) + '" alt="' + esc(b.name) + '" loading="lazy"><b>' + esc(b.name) + '</b><small>' + esc(b.tip) + '</small></div>'; }).join('') + '</div>' : '') +
      (T.length ? '<p class="notice">⚠️ <b>第 2 季已知：</b></p><ul class="tips">' + T.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      (B.length ? '<p class="muted small">' + esc(D.bossNote || '') + '</p>' +
        '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:820px"><thead><tr><th>層</th><th>BOSS</th><th>等級</th><th>圖鑑血量</th><th>命中需求</th><th>會被打多痛</th><th>怎麼打</th></tr></thead><tbody>' +
        B.map(function (b) { return '<tr><td>' + esc(b.s2 || b.s1) + (b.s2 && b.s2 !== b.s1 ? '<br><small class="muted">（第1季 ' + esc(b.s1) + '）</small>' : '') + '</td><td class="l boss-cell">' + (b.img ? '<img src="' + esc(b.img) + '" alt="" loading="lazy">' : '<span class="no-img">?</span>') + '<b>' + esc(b.name) + '</b></td><td>' + (b.lv ? 'Lv' + esc(b.lv) : '—') + '</td><td>' + esc(b.hp || '—') + '</td><td>' + esc(b.acc || '—') + '</td><td class="l small">' + esc(b.dmg || '—') + '</td><td class="l small">' + esc(b.tip || '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '') +
      '<p class="muted small">打過的玩家歡迎在最下面留言補充第 2 季的傷害和打法。</p></section>';
  }

  function recsHtml(recs) {
    if (!recs.length) return '<p class="muted">本季還沒有紀錄，整理後會放上來給大家參考。</p>';
    return '<div class="tbl-wrap"><table class="dojo-tbl"><thead><tr><th>職業</th><th>賽季</th><th>模式</th><th>打到</th><th>計時器剩</th><th>用時</th><th>得分</th><th>每小時</th><th>心得</th></tr></thead><tbody>' +
      recs.map(function (r) {
        var lft = parseLeft(r.left), used = lft == null ? null : 60 - lft;
        var ph = used ? r.pts / (used + 1) * 60 : null;
        return '<tr><td>' + esc(r.cls) + '</td><td>' + esc(r.season) + '</td><td>' + esc(r.mode) + '</td><td>' + esc(r.floor) + ' 層</td><td>' + esc(r.left) + '</td>' +
          '<td>' + (used == null ? '—' : mmss(used)) + '</td><td>' + esc(r.pts) + '</td><td>' + (ph ? '約 ' + fmt(ph) : '—') + '</td><td class="l small">' + esc(r.note) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="muted small">每小時＝得分 ÷（用時＋1 分鐘重新進場）。第 1 季的分數和第 2 季不同，只能參考速度。</p>';
  }

  // ---------- calculator ----------
  function readCalc() {
    var st = null;
    try { st = JSON.parse(load(CALC) || 'null'); } catch (e) {}
    st = st || {};
    return {
      mode: st.mode === 'party' ? 'party' : 'solo',
      cur: st.cur != null ? st.cur : '',
      over: st.over != null ? st.over : 1,
      rows: st.rows && st.rows.length ? st.rows : [33, 34, 35, 36, 37, 38].map(function (f) { return { floor: f, left: '' }; })
    };
  }
  function wireCalc(app, A) {
    var st = readCalc();
    function collect() {
      st.cur = app.querySelector('#cCur').value;
      st.over = app.querySelector('#cOver').value;
      st.rows = Array.prototype.map.call(app.querySelectorAll('.calc-row'), function (r) { return { floor: r.querySelector('.cF').value, left: r.querySelector('.cL').value }; });
      save(CALC, JSON.stringify(st));
    }
    function out() {
      collect();
      app.querySelector('#cOut').innerHTML = resultHtml(st);
      A.conv(app.querySelector('#cOut'));
    }
    function redrawRows() {
      app.querySelector('#cRows').innerHTML = st.rows.map(rowHtml).join('');
      A.conv(app.querySelector('#cRows'));
      out();
    }
    app.querySelector('#calc').addEventListener('input', out);
    app.querySelector('#cRows').addEventListener('click', function (e) {
      var x = e.target.closest('.x'); if (!x) return;
      collect(); st.rows.splice(+x.parentNode.dataset.i, 1); redrawRows();
    });
    app.querySelector('#cAdd').onclick = function () {
      collect();
      var last = st.rows.length ? +st.rows[st.rows.length - 1].floor || 30 : 30;
      st.rows.push({ floor: Math.min(47, last + 1), left: '' }); redrawRows();
    };
    app.querySelectorAll('#modeSeg button').forEach(function (b) {
      b.onclick = function () {
        st.mode = b.dataset.m;
        app.querySelectorAll('#modeSeg button').forEach(function (y) { y.classList.toggle('on', y === b); });
        save(CALC, JSON.stringify(st)); out();
      };
    });
    out();
  }
  function resultHtml(st) {
    var D = window.DOJO, over = Math.max(0, +st.over || 0);
    var p = plan(D.floors, st.mode, st.rows, over, D.season.minutes);
    if (!p.list.length) return '<p class="muted">填上至少一層的計時器時間，就會出現結果。</p>';
    var cur = Math.max(0, +st.cur || 0), b = p.best, nb = nextBelt(D.belts, cur);
    var h = '<div class="tbl-wrap"><table class="dojo-tbl calc-tbl"><thead><tr><th>停在</th><th>用時</th><th>一場</th><th>每分鐘</th><th>每小時</th></tr></thead><tbody>' +
      p.list.map(function (o) {
        return '<tr' + (o.best ? ' class="best"' : '') + '><td>' + o.floor + ' 層' + (o.best ? ' 👑' : '') + '</td><td>' + mmss(o.used) + '</td><td>' + o.pts + ' 分</td><td>' + o.rate.toFixed(1) + '</td><td>' + fmt(o.rate * 60) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    var nf = D.floors[b.floor] || null;   // the floor after the best stop (array is 0-based)
    h += '<div class="verdict"><b>👑 打完第 ' + b.floor + ' 層就重來最快</b>：一場約 ' + mmss(b.run) + '（含進場）拿 ' + b.pts + ' 分，每小時約 ' + fmt(b.rate * 60) + ' 分。';
    if (nf) h += '<br>想多打第 ' + nf.f + ' 層（' + nf[st.mode] + ' 分）的話，要在 <b>' + mmss(nf[st.mode] / b.rate) + '</b> 內打完才划算。';
    if (nb) {
      var runs = Math.ceil((nb.pts - cur) / b.pts);
      h += '<br>離<b>' + esc(nb.name) + '</b>還差 ' + fmt(nb.pts - cur) + ' 分：約 <b>' + runs + ' 場</b>、' + (runs * b.run / 60).toFixed(1) + ' 小時。';
    } else if (cur) h += '<br>🎉 三條腰帶的分數都夠了！';
    return h + '</div>';
  }

  // ---------- admin editor ----------
  function openEditor(A) {
    var D = JSON.parse(JSON.stringify(window.DOJO));
    var box = document.getElementById('floors');
    var html = '<h2>✏️ 編輯樓層資料 <span class="muted">只改 BOSS／血量／要注意；分數是官方數字</span></h2>' +
      '<div class="tbl-wrap"><table class="dojo-tbl ed"><thead><tr><th>層</th><th>BOSS</th><th>血量</th><th>要注意</th></tr></thead><tbody>' +
      D.floors.map(function (x, i) {
        return '<tr><td>' + x.f + '</td><td><input data-i="' + i + '" data-k="boss" value="' + esc(x.boss) + '"></td><td><input data-i="' + i + '" data-k="hp" value="' + esc(x.hp) + '"></td>' +
          '<td><input data-i="' + i + '" data-k="note" value="' + esc(x.note) + '"></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<h3>🏅 職業紀錄</h3><div id="recEd">' + D.records.map(recEdRow).join('') + '</div>' +
      '<button type="button" class="ghost" id="recAdd">＋ 加一筆紀錄</button>' +
      '<div class="dlg-row" style="margin-top:12px"><span class="grow"></span><button type="button" class="ghost" id="edCancel">取消</button><button type="button" class="primary" id="edSave">💾 存檔</button></div>' +
      '<p class="muted small" id="edMsg"></p>';
    box.innerHTML = html;
    A.conv(box);
    box.querySelector('#recAdd').onclick = function () {
      box.querySelector('#recEd').insertAdjacentHTML('beforeend', recEdRow({ cls: '', season: '第2季', mode: '個人', floor: '', left: '', pts: '', note: '' }));
    };
    box.querySelector('#recEd').addEventListener('click', function (e) { var x = e.target.closest('.x'); if (x) x.parentNode.remove(); });
    box.querySelector('#edCancel').onclick = function () { A.render(); };
    box.querySelector('#edSave').onclick = function () {
      box.querySelectorAll('input[data-k]').forEach(function (inp) { D.floors[+inp.dataset.i][inp.dataset.k] = inp.value.trim(); });
      D.records = Array.prototype.map.call(box.querySelectorAll('.rec-ed'), function (r) {
        var o = {};
        r.querySelectorAll('[data-r]').forEach(function (inp) { o[inp.dataset.r] = inp.value.trim(); });
        o.floor = +o.floor || o.floor; o.pts = +o.pts || o.pts;
        return o;
      }).filter(function (o) { return o.cls; });
      var msg = box.querySelector('#edMsg'), btn = box.querySelector('#edSave');
      btn.disabled = true; msg.textContent = '存檔中…';
      window.Admin.saveDojo(D, '武陵道場資料').then(function () {
        window.DOJO = D; A.toast('已存檔 ✓ 約 1 分鐘後所有人都看得到'); A.render();
      }, function (e) { btn.disabled = false; msg.textContent = '存檔失敗：' + (e && e.message || e); });
    };
  }
  function recEdRow(r) {
    var f = function (k, ph, w) { return '<input data-r="' + k + '" placeholder="' + ph + '" value="' + esc(r[k]) + '" style="width:' + w + '">'; };
    return '<div class="rec-ed">' + f('cls', '職業', '5.5em') + f('season', '賽季', '4.5em') + f('mode', '模式', '3.5em') + f('floor', '層', '3em') + f('left', '剩 45:30', '5em') + f('pts', '得分', '4em') + f('note', '心得', '14em') +
      '<button type="button" class="x" title="刪除">✕</button></div>';
  }

  window.Dojo = { render: render, cumulative: cumulative, parseLeft: parseLeft, plan: plan, nextBelt: nextBelt, bestByTier: bestByTier };
  if (typeof module !== 'undefined') module.exports = window.Dojo;
})();
