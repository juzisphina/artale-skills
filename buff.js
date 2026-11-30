// 🧙 Buff 機頁：#/buff 祝福技能、分身先練哪隻（資料在 data/buff.js）
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(f) { return '<img class="bf-ic" src="img/skills/' + f + '.png" alt="" loading="lazy">'; }
  var FOR = { all: '所有人', mage: '法師', phys: '物理職', elem: '用屬性打的（法師、聖騎）', fpil: '火毒、冰雷', hp: '血多的近戰', boss: '打王的人' };
  var SLOTS = 4; // 5 個角色欄 − 本尊

  function fits(G, s, key) {
    if (!key) return s.for === 'all' || s.for === 'boss';
    var f = s.for;
    if (f === 'mage') return G.mage.indexOf(key) >= 0;
    if (f === 'phys') return G.mage.indexOf(key) < 0;
    if (f === 'elem' || f === 'fpil' || f === 'hp') return G[f].indexOf(key) >= 0;
    return true;
  }

  // 依本尊職業排出：先練、之後、可有可無、要 4 轉；自己就有的另外列
  function plan(G, key) {
    var own = (key && G.own[key]) || [], list = G.skills.slice();
    if (key && G.mage.indexOf(key) >= 0) list.sort(function (a, b) { return (b.n === '精神強化') - (a.n === '精神強化'); });
    var keys = (key && G.key[key]) || [], keyN = keys.map(function (k) { return k[0]; });
    var out = { key: [], keyWhy: keys, early: [], late: [], low: [], far: [], own: [], skip: [] };
    list.forEach(function (s) {
      if (own.indexOf(s.n) >= 0) return out.own.push(s);
      if (keyN.indexOf(s.n) >= 0) return out.key.push(s);
      if (!fits(G, s, key)) return out.skip.push(s);
      if (s.far && !(s.physLate && key && G.mage.indexOf(key) < 0)) out.far.push(s); else if (s.low) out.low.push(s); else if (s.lv <= 41) out.early.push(s); else out.late.push(s);
    });
    var alts = [];
    out.key.concat(out.early, out.late).forEach(function (s) {
      var a = alts.filter(function (x) { return x.id === s.alt; })[0];
      if (!a) alts.push(a = { id: s.alt, sk: [] });
      a.sk.push(s);
    });
    out.alts = alts;
    return out;
  }

  function chip(s) { return '<span class="bf-chip">' + icon(s.icon) + esc(s.n) + '</span>'; }

  function planHtml(G, key, name) {
    var p = plan(G, key);
    var lateOnly = p.alts.filter(function (a) { return a.sk.every(function (s) { return s.lv <= 41; }); });
    var html = '<div class="bf-plan">' +
      '<h3>' + (name ? '本尊是<b>' + esc(name) + '</b>：' : '還沒選職業（通用順序）：') + '要練 <b>' + p.alts.length + ' 隻</b> Buff 機</h3>' +
      (p.keyWhy.length ? p.keyWhy.map(function (k) { return '<p class="notice bf-key">🎯 <b>你的職業重點：' + esc(k[0]) + '</b>　' + esc(k[1]) + '</p>'; }).join('') : '') +
      '<ol class="bf-alts">' + p.alts.map(function (a, i) {
        var A = G.alts[a.id], top = a.sk[a.sk.length - 1], isKey = a.sk.some(function (s) { return p.key.indexOf(s) >= 0; });
        return '<li' + (isKey ? ' class="key"' : '') + '><span class="bf-no">第' + (i + 1) + '<br>隻</span>' + icon(A.icon) +
          '<div><b>' + esc(top.lv <= 41 ? A.n.split(' → ')[0] : A.n) + '</b> <small class="muted">' + esc(A.job) + '</small>' +
          (isKey ? ' <span class="bf-tag go">職業重點</span>' : '') + '<div class="bf-steps">' + a.sk.map(function (s) { return '<span><em>' + s.lv + ' 等</em>拿到 ' + esc(s.n) + '</span>'; }).join('<i>→</i>') + '</div>' +
          '<small class="muted">練到 ' + top.lv + ' 等就可以停' + (top.lv <= 41 ? '，之後刪掉也不會失去祝福' : '') + '</small></div></li>';
      }).join('') + '</ol>' +
      (p.alts.length > SLOTS ? '<p class="notice ok">👉 超過 4 個空位也沒關係：' + lateOnly.map(function (a) { return esc(G.alts[a.id].n.split(' → ')[0]); }).join('、') +
        ' 這種只要練到 41 等以下的，<b>解鎖後就可以刪角</b>（祝福技能永久保留），空出來的欄位再練下一隻。</p>'
        : '<p class="notice ok">👉 5 個角色欄（本尊＋4 隻）剛好夠用。</p>') +
      (p.own.length ? '<p class="small">✅ <b>你自己就有，不用練：</b>' + p.own.map(chip).join(' ') + '</p>' : '') +
      (p.low.length ? '<p class="small">🤏 <b>可有可無：</b>' + p.low.map(chip).join(' ') + '</p>' : '') +
      (p.far.length ? '<p class="small">🏔️ <b>要練到 4 轉（126～129 等）才有，最後再練：</b>' + p.far.map(chip).join(' ') + '</p>' : '') +
      (key && p.skip.length ? '<p class="small muted">❌ 對你沒用：' + p.skip.map(function (s) { return esc(s.n); }).join('、') + '</p>' : '') +
      '</div>';
    return html;
  }

  function tableHtml(G) {
    function tagOf(s) { return s.far ? ['要 4 轉', 'far'] : s.low ? ['可有可無', 'low'] : s.lv <= 41 ? ['先練', 'go'] : ['之後', 'later']; }
    return '<div class="tbl-wrap"><table class="dojo-tbl bf-tbl"><thead><tr><th>祝福技能</th><th>效果</th><th>誰練、幾等拿到</th><th>誰用得到</th></tr></thead><tbody>' +
      G.skills.map(function (s) {
        var t = tagOf(s);
        return '<tr><td class="l">' + icon(s.icon) + '<b>' + esc(s.n) + '</b><br><span class="bf-tag ' + t[1] + '">' + t[0] + '</span></td>' +
          '<td class="l">' + esc(s.eff) + '</td>' +
          '<td class="l"><b>' + esc(s.lv < 70 ? G.alts[s.alt].n.split(' → ')[0] : G.alts[s.alt].n.split(' → ').pop()) + '</b><br><em class="bf-lv">' + s.lv + ' 等拿到</em></td>' +
          '<td class="l">誰用得到：<b>' + esc(FOR[s.for]) + '</b>' + '<br><small class="muted">' + esc(s.why) + '</small></td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function render(app) {
    var G = window.BUFFGUIDE, C = window.CLASSES || [];
    document.title = 'Buff 機：祝福技能先練哪隻｜Artale 技能加點站';
    var html = '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero"><h1>🧙 Buff 機：<b>先練哪隻？要練幾隻？</b></h1>' +
      '<p>任何一隻角色把指定技能<b>點滿</b>，整個帳號的角色都能用「祝福的〇〇」。所以 Buff 機只要練到<b>點滿那個技能的等級</b>就好，不用練很高。</p>' +
      '<nav class="dojo-nav"><a href="#" data-jump="bf-rule">📏 規則</a><a href="#" data-jump="bf-sum">🏁 結論</a><a href="#" data-jump="bf-mine">🎯 依你的職業</a><a href="#" data-jump="bf-all">📋 全部祝福技</a><a href="#" data-jump="bf-how">🏃 怎麼練最快</a><a href="#" data-jump="cmtCard">💬 留言</a></nav></section>' +

      '<section class="card" id="bf-rule"><h2>📏 先懂 4 條規則</h2><div class="bf-rules">' +
      '<div><b>點滿就解鎖</b><span>帳號內任一角色把技能點到最高級，全帳號永久解鎖。</span></div>' +
      '<div><b>刪角也不會消失</b><span>解鎖後重置技能、刪掉那隻角色都沒關係，所以角色欄可以重複用。</span></div>' +
      '<div><b>只加自己</b><span>祝福技能只對施放的角色有效，不能分給隊友。在「0 轉技能」裡設快捷鍵。</span></div>' +
      '<div><b>突襲、道場不能用</b><span>一般地圖、村莊可以用；進突襲、武陵道場會被取消。所以主要是<b>練等、賺錢</b>用。</span></div>' +
      '</div><p class="muted small">另外：皇家騎士團角色每練 10 等，「女皇的祝福」+1 級（每 2 級 +1 攻擊、+3 魔攻），這個突襲也能用。</p></section>' +

      '<section class="card" id="bf-sum"><h2>🏁 結論：大部分人這樣練</h2><div class="bf-sum">' +
      '<div><span class="bf-tag go">先練</span><b>3 隻，都只要 37～41 等</b><span>刺客（速度激發）、狂戰士（激勵）、槍騎兵（神聖之火）。法師本尊再加一隻巫師（精神強化）。3 倍活動中一兩天就練完。</span></div>' +
      '<div><span class="bf-tag later">之後</span><b>練等、賺錢再升級</b><span>刺客練到 77 等拿幸運術（楓幣 +60%）；有耐心再練祭司到 81 等拿神聖祈禱（經驗 +25～50%）。</span></div>' +
      '<div><span class="bf-tag far">看職業</span><b>要 4 轉的</b><span>會心之眼、最終極速、聖騎士防禦要 126～129 等，等於再練一隻主力。但<b>鏢賊</b>很吃會心之眼，所以鏢賊第一隻就練眼機（下面選職業會排好）。</span></div>' +
      '</div></section>' +

      '<section class="card" id="bf-mine"><h2>🎯 依你的本尊職業</h2><p class="muted small">點你的職業，會排出「第幾隻練什麼、練到幾等」，自己就有的技能會自動跳過。</p>' +
      '<div class="chips bf-cls"><button type="button" class="chip feat on" data-k="">通用</button>' +
      C.map(function (c) { return '<button type="button" class="chip feat" data-k="' + esc(c.key) + '">' + esc(c.name) + '</button>'; }).join('') + '</div>' +
      '<div id="bfOut">' + planHtml(G, null) + '</div></section>' +

      '<section class="card" id="bf-all"><h2>📋 全部 15 個祝福技能</h2>' + tableHtml(G) +
      '<p class="muted small">「幾等拿到」＝照轉職點數算，最快幾等能把技能點滿。效果是 V3 技改後的數字。11/25 新增：防禦消除、聖騎士防禦、自然力重置。</p></section>' +

      '<section class="card" id="bf-how"><h2>🏃 Buff 機怎麼練最快</h2><ul class="bf-how">' +
      '<li><b>先練刺客：</b>37 等拿到速度激發後，之後每隻分身一出生就有滿速，練起來都更快。</li>' +
      '<li><b>點技能：</b>先點能打怪的技能，目標技能在剛好夠點的等級一次點滿；Buff 機不用管血量、不用洗點。</li>' +
      '<li><b>趁 3 倍組隊活動（到 12/15）：</b>10～21 打月妙、21～35 打超綠、35 起打 101，37～41 等很快。77～81 等那隻可以找人金勾大帶小。<a href="#/exp">看練等比較 →</a></li>' +
      '<li><b>錢和裝備：</b>倉庫可以把本尊的錢、裝備給分身；升級箱子送的裝備就夠用。</li>' +
      '</ul></section>' +

      '<section class="card" id="cmtCard"><h2>💬 你練了哪些 Buff 機？</h2><p class="muted small">留言寫：本尊職業／練了哪幾隻／練到幾等／哪個祝福最有感。</p><div id="giscusBox"></div></section>';
    app.innerHTML = html;
    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    });
    app.querySelectorAll('.bf-cls [data-k]').forEach(function (b) {
      b.onclick = function () {
        app.querySelectorAll('.bf-cls [data-k]').forEach(function (x) { x.classList.toggle('on', x === b); });
        document.getElementById('bfOut').innerHTML = planHtml(G, b.dataset.k || null, b.dataset.k ? b.textContent : '');
      };
    });
    if (window.App) window.App.giscus('Buff 機：祝福技能先練哪隻');
    window.scrollTo(0, 0);
  }

  window.BuffGuide = { render: render, plan: plan };
})();
