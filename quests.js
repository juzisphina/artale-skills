// 📜 特殊任務頁：#/quests 任務列表、#/quests/<id> 任務攻略（資料在 data/quests.js）
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var P = window.PEH;
  function find(id) { return (window.QUESTS || []).filter(function (q) { return q.id === id; })[0]; }
  function pic(q, f, alt) { return f ? '<img src="img/quests/' + q.id + '/' + f + '?v=' + (q.imgv || 1) + '" alt="' + esc(alt) + '" loading="lazy">' : ''; }
  // 遊戲裡的 NPC／怪物／道具圖，下面寫名字
  function sprites(q, list, cls) {
    return '<div class="q-sprites ' + (cls || '') + '">' + list.map(function (p) {
      return '<span class="q-sp">' + pic(q, p.f, p.n) + '<small>' + esc(p.n) + '</small></span>';
    }).join('') + '</div>';
  }

  // 怎麼走：一格一格用箭頭連起來；可以有兩條路（陣列裡放陣列）
  function routeHtml(r, rp) {
    var multi = Array.isArray(r[0]) || (r[0] && r[0].w), ways = multi ? r : [r];
    return ways.map(function (w, k) {
      var label = w.k || (ways.length > 1 ? '路線' + (k + 1) : '怎麼走'), wp = multi ? rp + '.' + k : rp;
      var lab = w.k ? P.E(wp + '.k', w.k) : esc(label);
      if (w.w) { wp += '.w'; w = w.w; }
      return '<div class="q-route"><span class="q-route-k">' + lab + '</span>' +
        w.map(function (x, i) { return (i ? '<i>→</i>' : '') + P.E(wp + '.' + i, x); }).join('') + '</div>';
    }).join('');
  }

  var lastId = null;   // 同一頁切分頁時不捲回最上面
  function render(app, A, id) {
    var q = find(id), same = q && q.id === lastId && hasParts(q);
    if (q) detail(app, A, q); else list(app);
    lastId = q ? q.id : null;
    var t = same && document.getElementById('q-tabs');
    if (t) { var h = document.querySelector('header.top'); window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - (h ? h.offsetHeight : 60) - 10); }
    else window.scrollTo(0, 0);
  }
  // 一頁好幾個任務：steps 裡有 part 的就是一個任務的開頭，每個任務一個分頁
  function hasParts(q) { return q.steps.some(function (s) { return s.part; }); }
  function partsOf(q) {
    var ps = [];
    q.steps.forEach(function (s, i) { if (s.part) ps.push({ s: s, from: i }); });
    ps.forEach(function (p, k) { p.to = k + 1 < ps.length ? ps[k + 1].from : q.steps.length; p.sub = (q.facts[k] || [])[1] || ''; });
    return ps;
  }
  function tabNow(n) { var k = parseInt(location.hash.split('?')[0].split('/')[3], 10); return k >= 1 && k <= n ? k - 1 : 0; }

  function list(app) {
    document.title = '特殊任務｜Artale 橘子攻略站';
    app.innerHTML = '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero" id="q-list-hero">' + P.TX('h1', 'q.list.h1', '📜 特殊任務 <b>一步一步帶你解</b>') + P.TX('p', 'q.list.p', '只能解一次、獎勵很好、流程又長的任務。每一步都附上要找的 NPC、要打的怪和要收的道具。') + '</section>' +
      '<div class="q-list pe-sec" id="q-all">' + window.QUESTS.map(function (q, i) {
        return '<a class="q-card" href="#/quests/' + q.id + '"><div class="pic">' + sprites(q, q.cardRewards || q.rewards) + '</div>' +
          '<div class="body"><h3>' + q.emo + ' ' + P.E(i + '.name', q.name) + '</h3><p class="muted small">' + P.E(i + '.line', q.line) + '</p></div></a>';
      }).join('') + '</div>' +
      '<p class="muted small">想看哪個任務的攻略？到任務頁最下面留言告訴我們。</p>';
  }

  function mapSvg(q) {
    // 遊戲裡的深山凶宅（乾淨背景，沒有角色），上面疊數字標記
    var M = q.map;
    return '<div class="q-map-wrap"><div class="q-map">' + pic(q, M.img, M.alt) +
      M.marks.map(function (m) { return '<span class="q-land" style="left:' + m.x + '%;top:' + m.y + '%">' + esc(m.t) + '</span>'; }).join('') +
      q.spots.map(function (p, i) {
        return '<span class="q-mark' + (p.x < 10 ? ' edge-l' : (p.x > 90 || p.a === 'r') ? ' edge-r' : '') + '" style="left:' + p.x + '%;top:' + p.y + '%;--c:' + p.color + '"><b>' + (i + 1) + '</b>' + esc(p.spot.replace(/（.*/, '')) + '：' + esc(p.item) + '<i>→</i>' + pic(q, p.img, p.ghost) + '</span>' +
          '<span class="q-drop" style="left:' + p.x + '%;--c:' + p.color + '">' + pic(q, p.itemImg, p.item) + '</span>';
      }).join('') + '</div></div><p class="q-swipe muted small">👉 左右滑動看整張地圖，點圖可以放大</p>';
  }

  // 整趟路線圖：遊戲世界地圖＋路線線條＋標籤
  function routeMapHtml(q, qp) {
    var M = q.routeMap;
    if (!M) return '';
    return '<div class="q-map-wrap"><div class="q-map q-route-map">' + pic(q, M.img, M.alt) +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + M.lines.map(function (l) {
        return '<polyline points="' + l.p.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" style="stroke:' + l.c + '"/>';
      }).join('') + '</svg>' +
      M.marks.map(function (m) {
        return '<span class="q-mark' + (m.small ? ' small' : '') + (m.below ? ' below' : '') + ((m.x < 10 || m.a === 'l') ? ' edge-l' : (m.x > 90 || m.a === 'r') ? ' edge-r' : '') + '" style="left:' + m.x + '%;top:' + m.y + '%;--c:' + m.c + '">' + esc(m.t) + '</span>';
      }).join('') + '</div></div><p class="q-swipe muted small">👉 左右滑動看整張路線圖，點圖可以放大</p>' +
      (M.note ? '<p class="muted small">' + P.E(qp + 'routeMap.note', M.note) + '</p>' : '');
  }

  // 先準備：鬼怪披風用「供品」表（items），其他任務用「材料」表（mats）
  function prepHtml(q, qp) {
    var h = '<section class="card" id="q-items"><h2>' + (q.prepTitle ? P.E(qp + 'prepTitle', q.prepTitle) : '🎒 先準備好材料') + (q.prepSub ? ' <span class="muted">' + P.E(qp + 'prepSub', q.prepSub) + '</span>' : '') + '</h2>' +
      (q.warn ? '<p class="notice warn">⚠️ ' + P.EH(qp + 'warn', q.warn) + '</p>' : '');
    if (q.items) {
      h += '<div class="tbl-wrap"><table class="dojo-tbl q-tbl"><thead><tr><th>供品</th><th>找誰換</th><th>拿什麼換</th><th>多久換一次</th></tr></thead><tbody' + P.L(qp + 'items') + '>' +
        q.items.map(function (it, i) { var ip = qp + 'items.' + i; return '<tr' + P.R(ip) + '><td class="l"><span class="q-ic">' + pic(q, it.icon, it.name) + '</span><b>' + P.E(ip + '.name', it.name) + '</b> ×' + it.need + '</td><td class="l">' + P.E(ip + '.npc', it.npc) + '</td><td class="l"><span class="q-ic">' + pic(q, it.mob, '') + pic(q, it.mat, '') + '</span>' + P.E(ip + '.trade', it.trade) + '</td><td>' + P.E(ip + '.cd', it.cd) + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    }
    if (q.mats) {
      h += '<div class="tbl-wrap"><table class="dojo-tbl q-tbl"><thead><tr><th>材料</th><th>打誰／去哪</th><th>注意</th></tr></thead><tbody' + P.L(qp + 'mats') + '>' +
        q.mats.map(function (m, i) { var mp = qp + 'mats.' + i; return (m.g ? '<tr class="q-grp"><th colspan="3">' + P.E(mp + '.g', m.g) + '</th></tr>' : '') + '<tr' + (m.lock ? ' class="q-lock"' : '') + P.R(mp) + '><td class="l"><span class="q-ic">' + pic(q, m.icon, m.name) + '</span><b>' + P.E(mp + '.name', m.name) + '</b> ×' + m.n + '</td><td class="l"><span class="q-ic">' + pic(q, m.mob, '') + '</span>' + P.E(mp + '.from', m.from) + '</td><td class="l">' + P.E(mp + '.note', m.note || '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    }
    return h + (q.prepNote ? '<p class="muted small">' + P.E(qp + 'prepNote', q.prepNote) + '</p>' : '') + '</section>';
  }

  function spotsHtml(q, qp) {
    if (!q.spots) return '';
    return '<section class="card" id="q-map">' + P.TX('h2', 'q.' + q.id + '.map.h', '📍 深山凶宅：供品放哪裡') +
      P.TX('p', 'q.' + q.id + '.map.p', '放錯位置鬼怪不會出來。打開消耗欄，站在位置旁邊點兩下供品。', 'class="muted small"') + mapSvg(q) +
      '<div class="q-spots">' + q.spots.map(function (s, i) {
        var sp = qp + 'spots.' + i;
        return '<div class="q-spot" style="--c:' + s.color + '"' + P.R(sp) + '><figure class="q-flow">' + pic(q, s.itemImg, s.item) + '<i>→</i>' + pic(q, s.img, s.ghost) + '<i>→</i>' + pic(q, s.dropImg, s.drop) + '</figure><div class="q-spot-t"><span class="q-dot">' + (i + 1) + '</span>' +
          '<b>' + P.E(sp + '.spot', s.spot) + '</b><span>放 <b>' + P.E(sp + '.item', s.item) + '</b> → ' + P.E(sp + '.ghost', s.ghost) + ' → 掉 <b>' + P.E(sp + '.drop', s.drop) + '</b></span></div></div>';
      }).join('') + '</div></section>';
  }

  function stepHtml(q, qp, s, i, n) {
    var sp = qp + 'steps.' + i;
    return '<li class="q-step' + (s.pics ? '' : ' nopic') + '"' + P.R(sp) + '><div class="q-num">' + n + '</div><div class="q-body"><h3>' + P.E(sp + '.t', s.t) + '</h3>' +
      '<p class="q-where">📍 ' + P.E(sp + '.map', s.map) + '</p>' + (s.route ? routeHtml(s.route, sp + '.route') : '') + '<p>' + P.EH(sp + '.d', s.d) + '</p>' + (s.tip ? '<p class="q-tip">💡 ' + P.E(sp + '.tip', s.tip) + '</p>' : '') + '</div>' +
      (s.pics ? sprites(q, s.pics, 'q-pic') : '') + '</li>';
  }

  // 好幾個任務的頁：上面選任務，下面只放這個任務的材料和步驟
  function partsHtml(q, qp) {
    var ps = partsOf(q), k = tabNow(ps.length), p = ps[k], base = '#/quests/' + q.id + '/';
    var mats = (q.mats || []).map(function (m, i) { return { m: m, i: i }; }), cur = null;
    mats.forEach(function (x) { if (x.m.g) cur = x.m.g.charAt(0); x.grp = cur; });
    mats = mats.filter(function (x) { return x.grp === p.s.part.charAt(0); });
    var h = '<section class="card" id="q-tabs">' + P.TX('h2', 'q.' + q.id + '.tabs.h', '🧭 選一個任務 <span class="muted">每個任務各自獨立，不用照順序</span>') +
      (q.warn ? '<p class="notice warn">⚠️ ' + P.EH(qp + 'warn', q.warn) + '</p>' : '') +
      '<div class="q-tabs">' + ps.map(function (x, j) {
        return '<a class="q-tab' + (j === k ? ' on' : '') + '" href="' + base + (j + 1) + '"><b>' + esc(x.s.part) + '</b><small>' + esc(x.sub) + '</small></a>';
      }).join('') + '</div>' +
      (q.routeMap ? '<details class="q-mapbox"><summary>🗺️ 看地圖：任務都在哪裡</summary>' + routeMapHtml(q, qp) + '</details>' : '') + '</section>';
    h += '<section class="card" id="q-items"><h2>🎒 ' + esc(p.s.part) + '：要準備的材料</h2>' +
      (p.s.partNote ? '<p class="notice warn">⚠️ ' + P.EH(qp + 'steps.' + p.from + '.partNote', p.s.partNote) + '</p>' : '') +
      (mats.length ? '<div class="tbl-wrap"><table class="dojo-tbl q-tbl"><thead><tr><th>材料</th><th>打誰／去哪</th><th>注意</th></tr></thead><tbody' + P.L(qp + 'mats') + '>' +
        mats.map(function (x) { var m = x.m, mp = qp + 'mats.' + x.i; return '<tr' + (m.lock ? ' class="q-lock"' : '') + P.R(mp) + '><td class="l"><span class="q-ic">' + pic(q, m.icon, m.name) + '</span><b>' + P.E(mp + '.name', m.name) + '</b> ×' + m.n + '</td><td class="l"><span class="q-ic">' + pic(q, m.mob, '') + '</span>' + P.E(mp + '.from', m.from) + '</td><td class="l">' + P.E(mp + '.note', m.note || '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '<p class="muted">這個任務只要打怪，不用收材料。</p>') + '</section>';
    h += '<section class="card" id="q-steps"><h2>🧭 ' + esc(p.s.part) + '：照順序解 <span class="muted">共 ' + (p.to - p.from) + ' 步</span></h2><ol class="q-steps"' + P.L(qp + 'steps') + '>' +
      q.steps.slice(p.from, p.to).map(function (s, j) { return stepHtml(q, qp, s, p.from + j, j + 1); }).join('') + '</ol>' +
      '<p class="q-next">' + (k > 0 ? '<a class="pill" href="' + base + k + '">← ' + esc(ps[k - 1].s.part) + '</a>' : '<span></span>') +
      (k + 1 < ps.length ? '<a class="pill" href="' + base + (k + 2) + '">下一個：' + esc(ps[k + 1].s.part) + ' →</a>' : '') + '</p></section>';
    return h;
  }

  function detail(app, A, q) {
    document.title = q.name + '任務｜Artale 橘子攻略站';
    var qp = window.QUESTS.indexOf(q) + '.', multi = hasParts(q);
    var html = '<p class="crumb"><a href="#/">← 回首頁</a>　<a href="#/quests">📜 全部任務</a></p>' +
      '<section class="hero q-hero" id="q-hero" data-ed="' + qp + 'emo,' + qp + 'facts,' + qp + 'rewards"><div class="q-hero-txt"><h1>' + q.emo + ' <b>' + P.E(qp + 'name', q.name) + '</b> 怎麼拿</h1><p>' + P.E(qp + 'line', q.line) + '</p>' +
      (multi ? '' : '<dl class="q-facts">' + q.facts.map(function (f, i) { return '<dt>' + P.E(qp + 'facts.' + i + '.0', f[0]) + '</dt><dd>' + P.E(qp + 'facts.' + i + '.1', f[1]) + '</dd>'; }).join('') + '</dl>') + '</div>' +
      '<div class="q-hero-pic"><p class="muted small">' + (q.rewardNote ? P.E(qp + 'rewardNote', q.rewardNote) : '獎勵') + '</p>' + sprites(q, q.rewards, 'big') + '</div>' +
      '<nav class="dojo-nav">' + (multi ? [['q-who', '🙋 要不要解'], ['q-tabs', '🧭 選任務'], ['q-steps', '📋 步驟'], ['q-stuck', '❓ 卡關'], ['cmtCard', '💬 留言']] :
        [['q-who', '🙋 要不要解'], ['q-items', '🎒 先準備'], ['q-steps', '🧭 步驟'], q.spots ? ['q-map', '📍 放供品位置'] : null, ['q-stuck', '❓ 卡關'], ['cmtCard', '💬 留言']]).filter(Boolean)
        .map(function (x) { return '<a href="#" data-jump="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav></section>' +

      '<section class="card" id="q-who">' + P.TX('h2', 'q.who.h', '🙋 誰要解') + '<div class="q-who"' + P.L(qp + 'who') + '>' + q.who.map(function (w, i) {
        var wp = qp + 'who.' + i;
        return '<div class="q-who-i ' + (w.ok ? 'yes' : 'no') + '"' + P.R(wp) + '><b>' + (w.ok ? '✅ ' : '➖ ') + P.E(wp + '.t', w.t) + '</b><span>' + P.E(wp + '.d', w.d) + '</span></div>';
      }).join('') + '</div></section>' +

      (multi ? partsHtml(q, qp) : prepHtml(q, qp) +
      '<section class="card" id="q-steps"><h2>🧭 照順序解 <span class="muted">共 ' + q.steps.length + ' 步</span></h2>' + routeMapHtml(q, qp) + '<ol class="q-steps"' + P.L(qp + 'steps') + '>' +
      q.steps.map(function (s, i) { return stepHtml(q, qp, s, i, i + 1); }).join('') + '</ol></section>') +

      spotsHtml(q, qp) +

      '<section class="card" id="q-stuck">' + P.TX('h2', 'q.stuck.h', '❓ 常見卡關 <span class="muted">玩家實際遇到的</span>') + '<div class="q-faq"' + P.L(qp + 'stuck') + '>' +
      q.stuck.map(function (x, i) { var xp = qp + 'stuck.' + i; return '<details' + P.R(xp) + '><summary>' + P.E(xp + '.0', x[0]) + '</summary><p>' + P.E(xp + '.1', x[1]) + '</p></details>'; }).join('') + '</div></section>' +

      '<section class="card" id="cmtCard">' + P.TX('h2', 'q.cmt.h', '💬 解任務心得・卡關求助') + '<div id="giscusBox"></div></section>';
    app.innerHTML = html;
    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    });
    // 點圖放大，點任何地方或按 Esc 關閉
    app.querySelectorAll('.q-map').forEach(function (mp) {
      mp.classList.add('zoomable');
      mp.onclick = function () { openZoom(mp.outerHTML, mp.querySelector('img').alt); };
    });
    A.giscus('任務：' + q.name);
  }

  function openZoom(src, alt) { // src = 要放大的 HTML
    var box = document.createElement('div');
    box.className = 'q-zoom';
    box.innerHTML = '<div class="q-zoom-in">' + src + '</div><p>' + esc(alt) + '　（點一下關閉）</p>';
    function close() { box.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    box.onclick = close;
    document.addEventListener('keydown', onKey);
    document.body.appendChild(box);
  }

  window.Quests = { render: render, find: find };
})();
