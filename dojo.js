// 🥋 武陵道場 Season 2 頁面：樓層表、停層計算器、職業紀錄、硬幣商店（資料在 data/dojo.js）
(function () {
  var CALC = 'askills.dojoCalc';
  var P = window.PEH;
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
    document.title = '武陵道場 Season 2｜Artale 橘子攻略站';
    var left = Math.ceil((Date.parse(S.end) - Date.now()) / 86400000);
    var html =
      '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero dojo-hero" id="dojo-hero" data-ed="season,belts">' + P.TX('h1', 'dojo.h1', '🥋 武陵道場 <b>Season 2</b>') +
      '<p>' + (left > 0 ? '賽季還剩 <b>' + left + ' 天</b>（到 2027/1/19 維護前）' : '本賽季已結束') + '・共 ' + S.floors + ' 層・限時 ' + S.minutes + ' 分鐘・' + S.minLv + ' 等以上</p>' +
      '<div class="chips">' + D.belts.map(function (b) { return '<span class="chip">' + esc(b.name) + ' <b>' + fmt(b.pts) + '</b> 分</span>'; }).join('') +
      '<a class="chip" href="' + esc(S.source) + '" target="_blank" rel="noopener">📢 官方公告</a></div>' +
      '<nav class="dojo-nav">' + [['value', '💰 打到幾層最划算'], ['calc', '🧮 停層計算器'], ['floors', '📋 樓層表'], ['boss', '👹 BOSS 招式'], ['recs', '🏅 職業紀錄'], ['shop', '🪙 硬幣商店'], ['rules', '📌 規則'], ['cmtCard', '💬 留言']]
        .map(function (x) { return '<a href="#" data-jump="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav></section>' +

      valueHtml(D) +

      // calculator
      '<section class="card" id="calc">' + P.TX('h2', 'dojo.calc.h', '🧮 停層計算器 <span class="muted">打到第幾層就重來最快？</span>') +
      P.TX('p', 'dojo.calc.p', '打一場時，在幾個樓層<b>打完的瞬間</b>看一下右上角倒數計時器，填進來（例：45:30）。會自動算出停在哪一層、每小時拿最多分。', 'class="muted small"') +
      '<div class="calc-top">' +
      '<label>模式<div class="seg" id="modeSeg"><button type="button" data-m="solo"' + (st.mode === 'solo' ? ' class="on"' : '') + '>個人</button><button type="button" data-m="party"' + (st.mode === 'party' ? ' class="on"' : '') + '>組隊</button></div></label>' +
      '<label>目前訓練分數<input id="cCur" type="number" min="0" inputmode="numeric" value="' + esc(st.cur) + '" placeholder="0"></label>' +
      '<label>重新進場要幾分鐘<input id="cOver" type="number" min="0" step="0.5" inputmode="decimal" value="' + esc(st.over) + '"></label>' +
      '</div>' +
      '<div class="calc-rows" id="cRows">' + st.rows.map(rowHtml).join('') + '</div>' +
      '<button type="button" class="ghost" id="cAdd">＋ 加一層</button>' +
      '<div id="cOut" class="calc-out"></div></section>' +

      // floors
      '<details class="card xp-fold" id="floors"><summary>' + P.TX('h2', 'dojo.floors.h', '📋 47 層分數表 <span class="muted">官方公告分數；★ = 分數比前後層高很多的樓層</span>') + '<span class="xp-fold-hint">點開</span></summary>' +
      P.TX('ul', 'dojo.floors.tips', '<li><b>個人分</b>：個人模式打完這層拿幾分；<b>個人累計</b>：從第 1 層一路打到這層總共幾分；<b>組隊分</b>：組隊模式這層拿幾分。</li>' +
      '<li>等級、圖鑑血量、命中需求是遊戲圖鑑裡道場版的數字，血量只能用來比較哪隻比較硬。「要注意」是玩家實測的招式和傷害（大多是第 1 季的），有錯歡迎留言。</li>', 'class="tips small"') +
      '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:760px"><thead><tr><th>層</th><th>BOSS</th><th>等級</th><th>圖鑑血量</th><th>命中需求</th><th>個人分</th><th>個人累計</th><th>組隊分</th><th>要注意</th></tr></thead><tbody>' +
      floorRows(D.floors) + '</tbody></table></div></details>' +

      // bosses (season 1 player notes)
      bossHtml(D) +

      // records
      '<section class="card" id="recs">' + P.TX('h2', 'dojo.recs.h', '🏅 職業實測紀錄 <span class="muted">大家打到哪、花多久</span>') + recsHtml(D.records) +
      P.TX('p', 'dojo.recs.p', '想分享你的紀錄？在最下面留言寫：職業／等級／打到幾層／打完時計時器剩多少。', 'class="muted small"') + '</section>' +

      // shop
      '<details class="card xp-fold" id="shop"><summary>' + P.TX('h2', 'dojo.shop.h', '🪙 武陵修煉硬幣商店 <span class="muted">打 BOSS 有機率掉硬幣</span>') + '<span class="xp-fold-hint">點開</span></summary>' +
      P.TX('p', 'dojo.shop.p', '💡 硬幣不多時：先換<b>每週重置</b>的經驗值 2 倍券（最便宜、每週都能再買），再換每月的 3 倍券；550 硬幣的擊破椅子（每 10 秒回 HP/MP 200）最後再存。', 'class="notice"') +
      '<div class="tbl-wrap"><table class="dojo-tbl shop"><thead><tr><th>道具</th><th>硬幣</th><th>可買</th><th>重置</th></tr></thead><tbody' + P.L('shop') + '>' +
      D.shop.map(function (s, i) { var sp = 'shop.' + i; return '<tr class="r-' + (s.reset === '每週' ? 'wk' : s.reset === '每月' ? 'mo' : 'no') + '"' + P.R(sp) + '><td class="l">' + P.E(sp + '.item', s.item) + '</td><td>' + P.E(sp + '.coin', s.coin) + '</td><td>' + P.E(sp + '.limit', s.limit) + '</td><td>' + P.E(sp + '.reset', s.reset) + '</td></tr>'; }).join('') +
      '</tbody></table></div></details>' +

      // rules
      '<details class="card xp-fold" id="rules"><summary>' + P.TX('h2', 'dojo.rules.h', '📌 本季規則重點') + '<span class="xp-fold-hint">點開</span></summary>' + '<ul class="tips"' + P.L('rules') + '>' + D.rules.map(function (r, i) { return '<li' + P.R('rules.' + i) + '>' + P.E('rules.' + i, r) + '</li>'; }).join('') + '</ul>' +
      '<div class="belts">' + D.belts.map(function (b, i) { var bp = 'belts.' + i; return '<div class="belt"' + P.R(bp) + '><b>' + P.E(bp + '.name', b.name) + '</b><span>' + fmt(b.pts) + ' 分・Lv' + b.lv + '</span><small>' + P.E(bp + '.stat', b.stat) + '</small></div>'; }).join('') + '</div></details>' +

      '<section class="card" id="cmtCard">' + P.TX('h2', 'dojo.cmt.h', '💬 道場心得・紀錄分享') + '<div id="giscusBox"></div></section>';
    app.innerHTML = html;

    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) { if (t.tagName === 'DETAILS') t.open = true; t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
    });
    wireCalc(app, A);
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
      var fp = 'floors.' + i, dash = '<span class="faint pe-hide">—</span>';
      return '<tr' + (star ? ' class="star"' : '') + P.R(fp, 1) + '><td>' + x.f + (star ? ' ★' : '') + '</td><td class="l fl-boss"><span class="fl-bn">' + (x.img ? '<img class="fl-ic" src="' + x.img + '" alt="" loading="lazy" width="40" height="40">' : '') + '<span>' + P.E(fp + '.boss', x.boss || '') + (x.boss ? '' : '<span class="faint pe-hide">待補</span>') + '</span></span></td>' +
        '<td>' + (x.lv ? 'Lv' : '') + P.E(fp + '.lv', x.lv || '') + (x.lv ? '' : dash) + '</td><td>' + P.E(fp + '.hp', x.hp || '') + (x.hp ? '' : dash) + '</td><td>' + P.E(fp + '.acc', x.acc || '') + (x.acc ? '' : dash) + '</td><td><b>' + P.E(fp + '.solo', x.solo) + '</b></td><td>' + c[x.f] + '</td><td>' + P.E(fp + '.party', x.party) + '</td>' +
        '<td class="l small">' + P.E(fp + '.note', x.note || '') + '</td></tr>';
    }).join('');
  }

  // 💰 打到第幾層重來最划算：玩家回報（攻擊力＋打到幾層＋用時）→ 用第 2 季分數算每小時分數，依攻擊力分組取平均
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
  // 每個攻擊力組取「平均」：大家通常打完第幾層（中位數）、平均一場多久、平均每小時幾分（不挑最好的那筆）
  function avgByTier(D) {
    var rows = valueRows(D);
    var midOf = function (a) { a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : Math.floor((a[m - 1] + a[m]) / 2); };
    var mean = function (a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; };
    return TIERS.map(function (T) {
      var g = rows.filter(function (r) { return r.type === T.t && r.atk >= T.lo && r.atk < T.hi && r.rate; });
      if (!g.length) return null;
      var fl = g.map(function (r) { return r.floor; });
      return { tier: T, n: g.length, floor: midOf(fl), lo: Math.min.apply(null, fl), hi: Math.max.apply(null, fl),
        min: mean(g.map(function (r) { return r.min; })), rate: mean(g.map(function (r) { return r.rate; })) };
    }).filter(Boolean);
  }
  function valueHtml(D) {
    var V = D.value; if (!V || !V.rows || !V.rows.length) return '';
    var rows = valueRows(D), belt = D.belts[D.belts.length - 1];
    var mm = function (m) { var x = Math.round(m * 60); return Math.floor(x / 60) + ' 分' + (x % 60 ? ' ' + ('0' + x % 60).slice(-2) + ' 秒' : ''); };
    var bossOf = function (f) { var x = D.floors[f - 1]; return x && x.boss ? x.boss : ''; };
    var sum = avgByTier(D).map(function (g) {
      return '<tr><td class="l"><b>' + g.tier.name + '</b></td>' +
        '<td><b>' + g.floor + ' 層</b><br><small class="muted">' + esc(bossOf(g.floor)) + '</small></td>' +
        '<td>' + mm(g.min) + '</td><td><b>' + fmt(g.rate) + ' 分</b></td>' +
        '<td>' + (belt.pts / g.rate).toFixed(1) + ' 小時</td>' +
        '<td class="small">' + g.lo + (g.hi > g.lo ? '～' + g.hi : '') + ' 層</td><td>' + g.n + ' 人</td></tr>';
    }).join('');
    var says = ((V.s2 || {}).says) || [];
    return '<section class="card" id="value">' + P.TX('h2', 'dojo.value.h', '💰 打到第幾層就重來最划算 <span class="muted">一般玩家，看你的攻擊力</span>') +
      P.TX('p', 'dojo.value.p', '攻擊力：物理職業看「乾表」（沒吃藥的表攻），法師看魔攻。每一組取<b>平均</b>：大家通常打完第幾層、平均一場多久、平均每小時拿幾分（分數用第 2 季的；一場用時＋1 分鐘重新進場）。', 'class="muted small"') +
      '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:640px"><thead><tr><th>你的攻擊力</th><th>大家通常打完</th><th>平均一場</th><th>平均每小時</th><th>0 分到藍腰帶</th><th>最少～最多</th><th>回報人數</th></tr></thead><tbody>' + sum + '</tbody></table></div>' +
      P.TX('div', 'dojo.value.warn', '<b>⚠️ 這些時間是第 1 季玩家的回報，第 2 季還沒有一般玩家的資料：</b><br>' +
      '・第 1～39 層的 BOSS 兩季一樣，所以「你大概打得到哪、要多久」可以拿來估。<br>' +
      '・第 2 季不一樣的地方：40～43 層換成四隻新 BOSS，拉圖斯移到 44 層，最後多了 46 層阿卡伊農、47 層武公；而且只能喝場內掉的藥水，水比較容易不夠。<br>' +
      '・排行榜上只有打得通整場的高手，不能代表一般玩家，所以沒有放。', 'class="notice warn small"') +
      (says.length + (V.tips || []).length ? '<details class="more"><summary>看玩家心得（' + (says.length + (V.tips || []).length) + ' 則）</summary>' : '') +
      (says.length ? '<p class="small"><b>第 2 季玩家說：</b></p><ul class="tips small"' + P.L('value.s2.says') + '>' + says.map(function (t, i) { return '<li' + P.R('value.s2.says.' + i) + '>' + P.E('value.s2.says.' + i, t) + '</li>'; }).join('') + '</ul>' : '') +
      ((V.tips || []).length ? '<p class="small"><b>大家的經驗：</b></p><ul class="tips small"' + P.L('value.tips') + '>' + V.tips.map(function (t, i) { return '<li' + P.R('value.tips.' + i) + '>' + P.E('value.tips.' + i, t) + '</li>'; }).join('') + '</ul>' : '') +
      (says.length + (V.tips || []).length ? '</details>' : '') +
      '<details class="more"><summary>看每一筆玩家回報（' + rows.length + ' 筆）</summary>' +
      '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:680px"><thead><tr><th>職業</th><th>等級</th><th>攻擊力</th><th>打完</th><th>一場</th><th>每小時</th><th>心得</th></tr></thead><tbody' + P.L('value.rows', 1) + '>' +
      rows.slice().sort(function (a, b) { return a.type === b.type ? a.atk - b.atk : (a.type === '物' ? -1 : 1); }).map(function (r) {
        var rp = 'value.rows.' + rows.indexOf(r);
        return '<tr' + P.R(rp) + '><td>' + P.E(rp + '.cls', r.cls) + '</td><td>' + (r.lv ? 'Lv' + r.lv : '—') + '</td><td>' + (r.type === '魔' ? '魔攻 ' : '') + fmt(r.atk) + '</td><td>' + r.floor + ' 層</td><td>' + mm(r.min) + '</td><td>' + (r.rate ? fmt(r.rate) + ' 分' : '—') + '</td><td class="l small">' + P.E(rp + '.note', r.note || '') + '</td></tr>';
      }).join('') + '</tbody></table></div></details>' +
      P.TX('p', 'dojo.value.foot', '想算自己的？用下面的 🧮 停層計算器，填你實際打完每層時的計時器。第 2 季打過的話，歡迎在最下面留言（職業／等級／乾表或魔攻／打到幾層／用時），整理後會換成第 2 季的平均。', 'class="muted small"') + '</section>';
  }

  function bossHtml(D) {
    var B = D.bosses || [], T = D.s2tips || [];
    if (!B.length && !T.length) return '';
    return '<details class="card xp-fold" id="boss"><summary>' + P.TX('h2', 'dojo.boss.h', '👹 BOSS 招式與傷害 <span class="muted">要注意什麼、會被打多痛</span>') + '<span class="xp-fold-hint">點開</span></summary>' +
      ((D.s2new || []).length ? '<div class="boss-new"' + P.L('s2new') + '>' + D.s2new.map(function (b, i) { var np = 's2new.' + i; return '<div class="boss-card"' + P.R(np) + '><img src="' + esc(b.img) + '" alt="' + esc(b.name) + '" loading="lazy"><b>' + P.E(np + '.name', b.name) + '</b><small>' + P.E(np + '.tip', b.tip) + '</small></div>'; }).join('') + '</div>' : '') +
      (T.length ? '<p class="notice">⚠️ <b>第 2 季已知：</b></p><ul class="tips"' + P.L('s2tips') + '>' + T.map(function (t, i) { return '<li' + P.R('s2tips.' + i) + '>' + P.E('s2tips.' + i, t) + '</li>'; }).join('') + '</ul>' : '') +
      (B.length ? '<p class="muted small">' + P.E('bossNote', D.bossNote || '') + '</p>' +
        '<div class="tbl-wrap"><table class="dojo-tbl" style="min-width:820px"><thead><tr><th>層</th><th>BOSS</th><th>等級</th><th>圖鑑血量</th><th>命中需求</th><th>會被打多痛</th><th>怎麼打</th></tr></thead><tbody' + P.L('bosses') + '>' +
        B.map(function (b, i) { var bp = 'bosses.' + i; return '<tr' + P.R(bp) + '><td>' + esc(b.s2 || b.s1) + (b.s2 && b.s2 !== b.s1 ? '<br><small class="muted">（第1季 ' + esc(b.s1) + '）</small>' : '') + '</td><td class="l boss-cell">' + (b.img ? '<img src="' + esc(b.img) + '" alt="" loading="lazy">' : '<span class="no-img">?</span>') + '<b>' + P.E(bp + '.name', b.name) + '</b></td><td>' + (b.lv ? 'Lv' : '') + P.E(bp + '.lv', b.lv || '') + '</td><td>' + P.E(bp + '.hp', b.hp || '') + '</td><td>' + P.E(bp + '.acc', b.acc || '') + '</td><td class="l small">' + P.E(bp + '.dmg', b.dmg || '') + '</td><td class="l small">' + P.E(bp + '.tip', b.tip || '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '') +
      P.TX('p', 'dojo.boss.foot', '打過的玩家歡迎在最下面留言補充第 2 季的傷害和打法。', 'class="muted small"') + '</details>';
  }

  function recsHtml(recs) {
    if (!recs.length) return '<p class="muted">本季還沒有紀錄，整理後會放上來給大家參考。</p>';
    return '<div class="tbl-wrap"><table class="dojo-tbl"><thead><tr><th>職業</th><th>賽季</th><th>模式</th><th>打到</th><th>計時器剩</th><th>用時</th><th>得分</th><th>每小時</th><th>心得</th></tr></thead><tbody' + P.L('records') + '>' +
      recs.map(function (r, i) {
        var rp = 'records.' + i;
        var lft = parseLeft(r.left), used = lft == null ? null : 60 - lft;
        var ph = used ? r.pts / (used + 1) * 60 : null;
        return '<tr' + P.R(rp) + '><td>' + P.E(rp + '.cls', r.cls) + '</td><td>' + P.E(rp + '.season', r.season) + '</td><td>' + P.E(rp + '.mode', r.mode) + '</td><td>' + P.E(rp + '.floor', r.floor) + ' 層</td><td>' + P.E(rp + '.left', r.left) + '</td>' +
          '<td>' + (used == null ? '—' : mmss(used)) + '</td><td>' + P.E(rp + '.pts', r.pts) + '</td><td>' + (ph ? '約 ' + fmt(ph) : '—') + '</td><td class="l small">' + P.E(rp + '.note', r.note) + '</td></tr>';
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

  window.Dojo = { render: render, cumulative: cumulative, parseLeft: parseLeft, plan: plan, nextBelt: nextBelt, avgByTier: avgByTier };
  if (typeof module !== 'undefined') module.exports = window.Dojo;
})();
