// 📜 特殊任務頁：#/quests 任務列表、#/quests/<id> 任務攻略（資料在 data/quests.js）
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function find(id) { return (window.QUESTS || []).filter(function (q) { return q.id === id; })[0]; }
  function pic(q, f, alt) { return f ? '<img src="img/quests/' + q.id + '/' + f + '" alt="' + esc(alt) + '" loading="lazy">' : ''; }

  function render(app, A, id) {
    var q = find(id);
    if (q) detail(app, A, q); else list(app);
    window.scrollTo(0, 0);
  }

  function list(app) {
    document.title = '特殊任務｜Artale 技能加點站';
    app.innerHTML = '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero"><h1>📜 特殊任務 <b>一步一步帶你解</b></h1><p>只能解一次、獎勵很好、流程又長的任務。每一步都有截圖，照著做就好。</p></section>' +
      '<div class="q-list">' + window.QUESTS.map(function (q) {
        return '<a class="q-card" href="#/quests/' + q.id + '"><div class="pic">' + pic(q, q.img.split('/').pop(), '') + '</div>' +
          '<div class="body"><h3>' + q.emo + ' ' + esc(q.name) + '</h3><p class="muted small">' + esc(q.line) + '</p></div></a>';
      }).join('') + '</div>' +
      '<p class="muted small">想看哪個任務的攻略？到任務頁最下面留言告訴我們。</p>';
  }

  function mapSvg(q) {
    // 深山凶宅示意圖：左→右 樹洞、大樹、鬼屋＋石燈、石堆
    var s = q.spots;
    function pin(x, i) {
      return '<g><circle cx="' + x + '" cy="128" r="15" fill="' + s[i].color + '"/><text x="' + x + '" y="133" text-anchor="middle" class="n">' + (i + 1) + '</text>' +
        '<text x="' + x + '" y="166" text-anchor="middle" class="l">' + esc(s[i].spot.replace(/（.*/, '')) + '</text></g>';
    }
    return '<svg class="q-map" viewBox="0 0 640 180" role="img" aria-label="深山凶宅放供品的位置">' +
      '<rect x="0" y="0" width="640" height="180" rx="14" class="sky"/>' +
      '<rect x="0" y="140" width="640" height="40" class="ground"/>' +
      // 樹洞
      '<path d="M70 140 v-46 q14 -14 28 0 v46 z" class="stump"/><ellipse cx="84" cy="114" rx="7" ry="10" class="hole"/>' +
      // 大樹
      '<rect x="222" y="70" width="16" height="70" class="trunk"/><circle cx="230" cy="58" r="40" class="leaf"/>' +
      '<rect x="210" y="40" width="4" height="14" fill="#C2483F"/><rect x="246" y="46" width="4" height="14" fill="#3B7DD8"/><rect x="226" y="30" width="4" height="12" fill="#D9A21B"/>' +
      '<text x="230" y="20" text-anchor="middle" class="t">大樹（綁布條）</text>' +
      // 鬼屋
      '<path d="M330 140 v-44 h110 v44 z" class="house"/><path d="M318 98 l67 -38 l67 38 z" class="roof"/><text x="385" y="124" text-anchor="middle" class="t">鬼屋</text>' +
      // 石燈
      '<rect x="476" y="108" width="12" height="32" class="stone"/><rect x="468" y="98" width="28" height="12" class="stone"/>' +
      // 石堆
      '<ellipse cx="588" cy="136" rx="26" ry="9" class="stone"/><ellipse cx="584" cy="126" rx="16" ry="7" class="stone"/>' +
      pin(84, 0) + pin(482, 1) + pin(588, 2) +
      '<text x="14" y="24" class="t">← 左</text><text x="626" y="24" text-anchor="end" class="t">右 →</text>' +
      '</svg>';
  }

  function detail(app, A, q) {
    document.title = q.name + '任務｜Artale 技能加點站';
    var html = '<p class="crumb"><a href="#/">← 回首頁</a>　<a href="#/quests">📜 全部任務</a></p>' +
      '<section class="hero q-hero"><div class="q-hero-txt"><h1>' + q.emo + ' <b>' + esc(q.name) + '</b> 怎麼拿</h1><p>' + esc(q.line) + '</p>' +
      '<dl class="q-facts">' + q.facts.map(function (f) { return '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') + '</dl></div>' +
      '<div class="q-hero-pic">' + pic(q, q.img.split('/').pop(), q.name + '任務獎勵三選一') + '</div>' +
      '<nav class="dojo-nav">' + [['q-who', '🙋 要不要解'], ['q-items', '🍢 先準備'], ['q-steps', '🧭 步驟'], ['q-map', '📍 放供品位置'], ['q-stuck', '❓ 卡關'], ['cmtCard', '💬 留言']]
        .map(function (x) { return '<a href="#" data-jump="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav></section>' +

      '<section class="card" id="q-who"><h2>🙋 誰要解</h2><div class="q-who">' + q.who.map(function (w) {
        return '<div class="q-who-i ' + (w.ok ? 'yes' : 'no') + '"><b>' + (w.ok ? '✅ ' : '➖ ') + esc(w.t) + '</b><span>' + esc(w.d) + '</span></div>';
      }).join('') + '</div></section>' +

      '<section class="card" id="q-items"><h2>🍢 先準備好三樣供品 <span class="muted">每樣 2 個</span></h2>' +
      '<p class="notice warn">⚠️ ' + q.warn + '</p>' +
      '<div class="tbl-wrap"><table class="dojo-tbl q-tbl"><thead><tr><th>供品</th><th>找誰換</th><th>拿什麼換</th><th>多久換一次</th></tr></thead><tbody>' +
      q.items.map(function (it) { return '<tr><td class="l"><b>' + esc(it.name) + '</b> ×' + it.need + '</td><td class="l">' + esc(it.npc) + '</td><td class="l">' + esc(it.trade) + '</td><td>' + esc(it.cd) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="muted small">這三個 NPC 要先解完下面的步驟 3、4、6 才會出現換供品的選項。</p></section>' +

      '<section class="card" id="q-steps"><h2>🧭 照順序解 <span class="muted">共 ' + q.steps.length + ' 步</span></h2><ol class="q-steps">' +
      q.steps.map(function (s, i) {
        return '<li class="q-step' + (s.img ? '' : ' nopic') + '"><div class="q-num">' + (i + 1) + '</div><div class="q-body"><h3>' + esc(s.t) + '</h3>' +
          '<p class="q-where">📍 ' + esc(s.map) + '</p><p>' + s.d + '</p>' + (s.tip ? '<p class="q-tip">💡 ' + esc(s.tip) + '</p>' : '') + '</div>' +
          (s.img ? '<figure class="q-pic">' + pic(q, s.img, s.t) + '</figure>' : '') + '</li>';
      }).join('') + '</ol></section>' +

      '<section class="card" id="q-map"><h2>📍 深山凶宅：供品放哪裡</h2>' +
      '<p class="muted small">放錯位置鬼怪不會出來。打開消耗欄，站在位置旁邊點兩下供品。</p>' + mapSvg(q) +
      '<div class="q-spots">' + q.spots.map(function (s, i) {
        return '<div class="q-spot" style="--c:' + s.color + '"><figure>' + pic(q, s.img, s.ghost) + '</figure><div class="q-spot-t"><span class="q-dot">' + (i + 1) + '</span>' +
          '<b>' + esc(s.spot) + '</b><span>放 <b>' + esc(s.item) + '</b> → ' + esc(s.ghost) + ' → 掉 <b>' + esc(s.drop) + '</b></span></div></div>';
      }).join('') + '</div></section>' +

      '<section class="card" id="q-stuck"><h2>❓ 常見卡關 <span class="muted">玩家實際遇到的</span></h2><div class="q-faq">' +
      q.stuck.map(function (x) { return '<details><summary>' + esc(x[0]) + '</summary><p>' + esc(x[1]) + '</p></details>'; }).join('') + '</div></section>' +

      '<section class="card" id="cmtCard"><h2>💬 解任務心得・卡關求助</h2><div id="giscusBox"></div></section>';
    app.innerHTML = html;
    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    });
    // 點圖放大，點任何地方或按 Esc 關閉
    app.querySelectorAll('.q-hero-pic img, .q-pic img, .q-spot img').forEach(function (img) {
      img.classList.add('zoomable');
      img.onclick = function () { openZoom(img.src, img.alt); };
    });
    A.giscus('任務：' + q.name);
  }

  function openZoom(src, alt) {
    var box = document.createElement('div');
    box.className = 'q-zoom';
    box.innerHTML = '<img src="' + esc(src) + '" alt="' + esc(alt) + '"><p>' + esc(alt) + '　（點一下關閉）</p>';
    function close() { box.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    box.onclick = close;
    document.addEventListener('keydown', onKey);
    document.body.appendChild(box);
  }

  window.Quests = { render: render, find: find };
})();
