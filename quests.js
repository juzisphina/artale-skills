// 📜 特殊任務頁：#/quests 任務列表、#/quests/<id> 任務攻略（資料在 data/quests.js）
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function find(id) { return (window.QUESTS || []).filter(function (q) { return q.id === id; })[0]; }
  function pic(q, f, alt) { return f ? '<img src="img/quests/' + q.id + '/' + f + '?v=' + (q.imgv || 1) + '" alt="' + esc(alt) + '" loading="lazy">' : ''; }
  // 遊戲裡的 NPC／怪物／道具圖，下面寫名字
  function sprites(q, list, cls) {
    return '<div class="q-sprites ' + (cls || '') + '">' + list.map(function (p) {
      return '<span class="q-sp">' + pic(q, p.f, p.n) + '<small>' + esc(p.n) + '</small></span>';
    }).join('') + '</div>';
  }

  // 怎麼走：一格一格用箭頭連起來；可以有兩條路（陣列裡放陣列）
  function routeHtml(r) {
    var ways = Array.isArray(r[0]) || (r[0] && r[0].w) ? r : [r];
    return ways.map(function (w, k) {
      var label = w.k || (ways.length > 1 ? '路線' + (k + 1) : '怎麼走');
      w = w.w || w;
      return '<div class="q-route"><span class="q-route-k">' + esc(label) + '</span>' +
        w.map(function (x, i) { return (i ? '<i>→</i>' : '') + '<span>' + esc(x) + '</span>'; }).join('') + '</div>';
    }).join('');
  }

  function render(app, A, id) {
    var q = find(id);
    if (q) detail(app, A, q); else list(app);
    window.scrollTo(0, 0);
  }

  function list(app) {
    document.title = '特殊任務｜Artale 技能加點站';
    app.innerHTML = '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero"><h1>📜 特殊任務 <b>一步一步帶你解</b></h1><p>只能解一次、獎勵很好、流程又長的任務。每一步都附上要找的 NPC、要打的怪和要收的道具。</p></section>' +
      '<div class="q-list">' + window.QUESTS.map(function (q) {
        return '<a class="q-card" href="#/quests/' + q.id + '"><div class="pic">' + sprites(q, q.rewards) + '</div>' +
          '<div class="body"><h3>' + q.emo + ' ' + esc(q.name) + '</h3><p class="muted small">' + esc(q.line) + '</p></div></a>';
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
  function routeMapHtml(q) {
    var M = q.routeMap;
    if (!M) return '';
    return '<div class="q-map-wrap"><div class="q-map q-route-map">' + pic(q, M.img, M.alt) +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + M.lines.map(function (l) {
        return '<polyline points="' + l.p.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" style="stroke:' + l.c + '"/>';
      }).join('') + '</svg>' +
      M.marks.map(function (m) {
        return '<span class="q-mark' + (m.small ? ' small' : '') + (m.below ? ' below' : '') + ((m.x < 10 || m.a === 'l') ? ' edge-l' : (m.x > 90 || m.a === 'r') ? ' edge-r' : '') + '" style="left:' + m.x + '%;top:' + m.y + '%;--c:' + m.c + '">' + esc(m.t) + '</span>';
      }).join('') + '</div></div><p class="q-swipe muted small">👉 左右滑動看整張路線圖，點圖可以放大</p>' +
      (M.note ? '<p class="muted small">' + esc(M.note) + '</p>' : '');
  }

  // 先準備：鬼怪披風用「供品」表（items），其他任務用「材料」表（mats）
  function prepHtml(q) {
    var h = '<section class="card" id="q-items"><h2>' + esc(q.prepTitle || '🎒 先準備好材料') + (q.prepSub ? ' <span class="muted">' + esc(q.prepSub) + '</span>' : '') + '</h2>' +
      (q.warn ? '<p class="notice warn">⚠️ ' + q.warn + '</p>' : '');
    if (q.items) {
      h += '<div class="tbl-wrap"><table class="dojo-tbl q-tbl"><thead><tr><th>供品</th><th>找誰換</th><th>拿什麼換</th><th>多久換一次</th></tr></thead><tbody>' +
        q.items.map(function (it) { return '<tr><td class="l"><span class="q-ic">' + pic(q, it.icon, it.name) + '</span><b>' + esc(it.name) + '</b> ×' + it.need + '</td><td class="l">' + esc(it.npc) + '</td><td class="l"><span class="q-ic">' + pic(q, it.mob, '') + pic(q, it.mat, '') + '</span>' + esc(it.trade) + '</td><td>' + esc(it.cd) + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    }
    if (q.mats) {
      h += '<div class="tbl-wrap"><table class="dojo-tbl q-tbl"><thead><tr><th>材料</th><th>打誰／去哪</th><th>注意</th></tr></thead><tbody>' +
        q.mats.map(function (m) { return '<tr' + (m.lock ? ' class="q-lock"' : '') + '><td class="l"><span class="q-ic">' + pic(q, m.icon, m.name) + '</span><b>' + esc(m.name) + '</b> ×' + m.n + '</td><td class="l"><span class="q-ic">' + pic(q, m.mob, '') + '</span>' + esc(m.from) + '</td><td class="l">' + esc(m.note || '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    }
    return h + (q.prepNote ? '<p class="muted small">' + esc(q.prepNote) + '</p>' : '') + '</section>';
  }

  function spotsHtml(q) {
    if (!q.spots) return '';
    return '<section class="card" id="q-map"><h2>📍 深山凶宅：供品放哪裡</h2>' +
      '<p class="muted small">放錯位置鬼怪不會出來。打開消耗欄，站在位置旁邊點兩下供品。</p>' + mapSvg(q) +
      '<div class="q-spots">' + q.spots.map(function (s, i) {
        return '<div class="q-spot" style="--c:' + s.color + '"><figure class="q-flow">' + pic(q, s.itemImg, s.item) + '<i>→</i>' + pic(q, s.img, s.ghost) + '<i>→</i>' + pic(q, s.dropImg, s.drop) + '</figure><div class="q-spot-t"><span class="q-dot">' + (i + 1) + '</span>' +
          '<b>' + esc(s.spot) + '</b><span>放 <b>' + esc(s.item) + '</b> → ' + esc(s.ghost) + ' → 掉 <b>' + esc(s.drop) + '</b></span></div></div>';
      }).join('') + '</div></section>';
  }

  function detail(app, A, q) {
    document.title = q.name + '任務｜Artale 技能加點站';
    var html = '<p class="crumb"><a href="#/">← 回首頁</a>　<a href="#/quests">📜 全部任務</a></p>' +
      '<section class="hero q-hero"><div class="q-hero-txt"><h1>' + q.emo + ' <b>' + esc(q.name) + '</b> 怎麼拿</h1><p>' + esc(q.line) + '</p>' +
      '<dl class="q-facts">' + q.facts.map(function (f) { return '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') + '</dl></div>' +
      '<div class="q-hero-pic"><p class="muted small">' + esc(q.rewardNote || '獎勵') + '</p>' + sprites(q, q.rewards, 'big') + '</div>' +
      '<nav class="dojo-nav">' + [['q-who', '🙋 要不要解'], ['q-items', '🎒 先準備'], ['q-steps', '🧭 步驟'], q.spots ? ['q-map', '📍 放供品位置'] : null, ['q-stuck', '❓ 卡關'], ['cmtCard', '💬 留言']].filter(Boolean)
        .map(function (x) { return '<a href="#" data-jump="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav></section>' +

      '<section class="card" id="q-who"><h2>🙋 誰要解</h2><div class="q-who">' + q.who.map(function (w) {
        return '<div class="q-who-i ' + (w.ok ? 'yes' : 'no') + '"><b>' + (w.ok ? '✅ ' : '➖ ') + esc(w.t) + '</b><span>' + esc(w.d) + '</span></div>';
      }).join('') + '</div></section>' +

      prepHtml(q) +
      '<section class="card" id="q-steps"><h2>🧭 照順序解 <span class="muted">共 ' + q.steps.length + ' 步</span></h2>' + routeMapHtml(q) + '<ol class="q-steps">' +
      q.steps.map(function (s, i) {
        return '<li class="q-step' + (s.pics ? '' : ' nopic') + '"><div class="q-num">' + (i + 1) + '</div><div class="q-body"><h3>' + esc(s.t) + '</h3>' +
          '<p class="q-where">📍 ' + esc(s.map) + '</p>' + (s.route ? routeHtml(s.route) : '') + '<p>' + s.d + '</p>' + (s.tip ? '<p class="q-tip">💡 ' + esc(s.tip) + '</p>' : '') + '</div>' +
          (s.pics ? sprites(q, s.pics, 'q-pic') : '') + '</li>';
      }).join('') + '</ol></section>' +

      spotsHtml(q) +

      '<section class="card" id="q-stuck"><h2>❓ 常見卡關 <span class="muted">玩家實際遇到的</span></h2><div class="q-faq">' +
      q.stuck.map(function (x) { return '<details><summary>' + esc(x[0]) + '</summary><p>' + esc(x[1]) + '</p></details>'; }).join('') + '</div></section>' +

      '<section class="card" id="cmtCard"><h2>💬 解任務心得・卡關求助</h2><div id="giscusBox"></div></section>';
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
