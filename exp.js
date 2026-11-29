// 📈 練等頁：#/exp 組隊任務 vs 刷圖、經驗任務（資料在 data/exp.js）
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function wan(n) { return (Math.round(n * 10) / 10) + ' 萬'; }
  function lvh(e10, need) { return (e10 * 10000 * 6 / need); }
  function f1(n) { return n < 1 ? n.toFixed(2) : n.toFixed(1); }

  function bandHtml(b) {
    var top = Math.max.apply(null, b.opts.map(function (o) { return o.max; }));
    var rows = b.opts.slice().sort(function (x, y) { return (y.min + y.max) - (x.min + x.max); }).map(function (o) {
      var l = o.min / top * 100, w = Math.max((o.max - o.min) / top * 100, 1.5);
      return '<div class="xp-row"><div class="xp-name"><span class="xp-tag ' + o.k + '">' + (o.k === 'pq' ? '組隊' : '刷圖') + '</span>' + esc(o.n) + '</div>' +
        '<div class="xp-bar"><i class="' + o.k + '" style="left:' + l + '%;width:' + w + '%"></i></div>' +
        '<div class="xp-num"><b>' + (o.min === o.max ? wan(o.min) : o.min + '～' + wan(o.max)) + '</b><small>每小時約 ' + f1(lvh(o.min, o.need || b.need)) + (o.min === o.max ? '' : '～' + f1(lvh(o.max, o.need || b.need))) + ' 等' + (o.rep ? '（以 ' + o.rep + ' 等算）' : '') + '</small></div>' +
        '<div class="xp-note">' + esc(o.note) + '</div></div>';
    }).join('');
    return '<section class="card xp-band"><h2>Lv ' + esc(b.lv) + ' <span class="muted">每 10 分鐘經驗・換算以 ' + b.rep + ' 等計</span></h2>' +
      '<div class="xp-rows">' + rows + '</div>' +
      '<p class="notice ok">👉 ' + b.verdict + '</p>' + (b.extra ? '<p class="muted small">' + b.extra + '</p>' : '') +
      '<p class="muted small">這段一共要 ' + Math.round(b.total / 10000).toLocaleString('en-US') + ' 萬經驗。</p></section>';
  }

  function render(app) {
    var G = window.EXPGUIDE, E = G.event;
    var left = Math.ceil((Date.parse(E.to) - Date.now()) / 86400000);
    document.title = '練等：組隊任務還是刷圖｜Artale 技能加點站';
    var html = '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero"><h1>📈 現在練等 <b>組隊還是刷圖？</b></h1>' +
      '<p>' + (left > 0 ? '活動還剩 <b>' + left + ' 天</b>（到 12/15 維護前）：' : '本次活動已結束（以下是 12/15 前的比較）：') +
      '<b>組隊任務 3 倍、沒有等級上限</b>；<b>打怪 2 倍</b>（Lv 11～120）。下面把兩邊換成「每 10 分鐘拿多少經驗」來比。</p>' +
      '<div class="chips">' + E.field.map(function (f) { return '<span class="chip">' + esc(f[0]) + ' <b>' + esc(f[1]) + '</b></span>'; }).join('') + '</div>' +
      '<nav class="dojo-nav"><a href="#" data-jump="xp-sum">🏁 結論</a><a href="#" data-jump="xp-bands">📊 各等級比較</a><a href="#" data-jump="xp-buff">✨ 加成</a><a href="#" data-jump="xp-quests">📜 經驗任務</a><a href="#" data-jump="cmtCard">💬 留言</a></nav></section>' +

      '<section class="card" id="xp-sum"><h2>🏁 先看結論</h2><div class="xp-sum">' +
      G.bands.map(function (b) { return '<div class="xp-sum-i"><b>Lv ' + esc(b.lv) + '</b><span>' + b.verdict + '</span></div>'; }).join('') +
      '</div><p class="muted small">簡單說：<b>沒裝備、沒 buff → 3 倍組隊比較快；命中夠又有祈禱／祝福／主教加成 → 2 倍刷圖會贏</b>。</p></section>' +

      '<section class="card"><h2>🎟️ 這次 3 倍的組隊任務 <span class="muted">最低等級照舊，最高等級暫時取消</span></h2>' +
      '<div class="tbl-wrap"><table class="dojo-tbl"><thead><tr><th>組隊任務</th><th>幾等可以進</th><th>人數</th></tr></thead><tbody>' +
      E.pq.map(function (p) { return '<tr><td class="l">' + esc(p.n) + '</td><td>' + p.lv + ' 等以上</td><td>' + esc(p.p) + '</td></tr>'; }).join('') +
      '</tbody></table></div></section>' +

      '<div id="xp-bands">' + G.bands.map(bandHtml).join('') + '</div>' +
      '<p class="muted small xp-how">數字怎麼來的：組隊＝玩家實測的過關經驗 × 3 ÷ 一場的時間；刷圖「估算」＝怪物經驗 × 2 × 每分鐘打幾隻，「實測」＝玩家回報再換成現在的 2 倍。裝備、職業、手速差很多，看大概就好。</p>' +

      '<section class="card" id="xp-buff"><h2>✨ 刷圖的加成怎麼疊</h2><ul class="tips">' +
      G.buffs.map(function (x) { return '<li><b>' + esc(x[0]) + '</b>：' + esc(x[1]) + '</li>'; }).join('') + '</ul>' +
      '<p class="notice">' + G.buffNote + '</p></section>' +

      '<section class="card" id="xp-quests"><h2>📜 經驗任務獎勵 <span class="muted">％＝在可以接的等級，等於 1 等的多少</span></h2>' +
      '<p class="notice ok">' + esc(G.questNote) + '</p>' +
      '<div class="tbl-wrap"><table class="dojo-tbl xp-q"><thead><tr><th>任務</th><th>約 1 等的</th><th>值得嗎</th><th>要做什麼</th></tr></thead><tbody>' +
      G.quests.map(function (q) {
        return '<tr><td class="l"><b>' + esc(q.n) + '</b><small class="xp-sub">Lv ' + q.lv + '・' + q.exp.toLocaleString('en-US') + ' 經驗</small></td><td><span class="xp-pct" style="--p:' + Math.min(q.pct, 100) + '%">' + q.pct + '%</span></td><td>' + (q.ok === 1 ? '✅ 解' : q.ok === 2 ? '🟡 路過再解' : '❌ 先不要') + '</td><td class="l">' + esc(q.how) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>' +

      '<section class="card" id="cmtCard"><h2>💬 你的 10 分鐘經驗是多少？</h2><p class="muted small">留言寫：等級／職業／地圖或組隊任務／10 分鐘拿多少／有什麼 buff，數字會越來越準。</p><div id="giscusBox"></div></section>';
    app.innerHTML = html;
    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    });
    if (window.App) window.App.giscus('練等：組隊任務還是刷圖');
    window.scrollTo(0, 0);
  }

  window.ExpGuide = { render: render, lvh: lvh };
})();
