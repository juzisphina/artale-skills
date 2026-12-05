// 💰 囤貨記帳：#/market 拍賣場截圖 → AI 讀價格 → 記在自己的瀏覽器（核心在 market-logic.js）
(function () {
  var MK = window.MK, KEY = 'askills.market', DAYS = 'askills.market.days';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.deals && d.snaps) return d; } catch (e) {}
    return MK.empty();
  }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { window.App.toast('存不進瀏覽器（空間滿了？）'); return false; } }
  function days() { return +(localStorage.getItem(DAYS) || 7); }
  function ago(ms) {
    var m = Math.round((Date.now() - ms) / 60000);
    if (m < 1) return '剛剛';
    if (m < 60) return m + ' 分鐘前';
    if (m < 60 * 24) return Math.round(m / 60) + ' 小時前';
    return Math.round(m / 1440) + ' 天前';
  }
  function pct(x) { return Math.abs(Math.round(x * 1000) / 10) + '%'; }

  var app, queue = [], open = null, qid = 0;

  // ---------- 讀圖 ----------
  // 縮到最寬 1600px 再送，省流量也省額度
  function toBase64(file) {
    return new Promise(function (ok, bad) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1600 / w);
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        ok({ data: c.toDataURL('image/jpeg', 0.9).split(',')[1], url: url });
      };
      img.onerror = function () { bad(new Error('這不是圖片')); };
      img.src = url;
    });
  }
  function addFiles(files) {
    files = [].filter.call(files || [], function (f) { return /^image\//.test(f.type); });
    if (!files.length) return;
    if (!window.App.hasKey()) { window.App.openKey(); window.App.toast('先設定 Gemini 金鑰，AI 才能讀圖'); return; }
    files.forEach(function (f) {
      var q = { id: ++qid, status: 'reading', at: f.lastModified && Date.now() - f.lastModified < 864e5 ? f.lastModified : Date.now() };
      queue.unshift(q); paint();
      toBase64(f).then(function (img) {
        q.url = img.url; paint();
        return window.App.askGemini([{ text: MK.PROMPT }, { inline_data: { mime_type: 'image/jpeg', data: img.data } }],
          { temperature: 0, maxOutputTokens: 4096, responseMimeType: 'application/json', responseSchema: MK.SCHEMA });
      }).then(function (txt) {
        var j = JSON.parse(txt.replace(/^```(?:json)?\s*|\s*```$/g, ''));
        q.parsed = MK.clean(j); q.status = q.parsed.rows.length ? 'done' : 'err';
        if (!q.parsed.rows.length) q.err = 'AI 在這張圖裡找不到拍賣場的表格。請截「查詢」或「市價」那一頁。';
      }).catch(function (e) {
        q.status = 'err'; q.err = e instanceof SyntaxError ? 'AI 回的內容看不懂，再貼一次試試。' : window.App.aiErr(e);
      }).then(paint);
    });
  }

  // ---------- 畫面 ----------
  function render(el) {
    app = el; document.title = '囤貨記帳｜Artale 橘子攻略站';
    app.innerHTML =
      '<section class="card mk-intro"><h1>💰 囤貨記帳</h1>' +
      '<p>在拍賣場截圖，貼到這裡，AI 會讀出道具和價格，幫你記下來。截得越多，越看得出<b>現在該進還是該出</b>。</p>' +
      '<ol class="mk-steps"><li><b>市價</b>分頁＝已經成交的價格（最準，每次都截）</li><li><b>查詢</b>分頁＝現在掛著賣的價格（拿來比）</li><li>貼上後看一眼 AI 讀得對不對，按「存起來」</li></ol>' +
      '<p class="muted small">記錄只存在這台裝置的瀏覽器，別人看不到。換電腦前用最下面的「匯出」備份。遊戲的「市價」是低價排前面，所以截到的多半是最便宜的幾筆成交，平常價會偏低一點。</p>' +
      '<div id="mkKey"></div></section>' +
      '<label class="mk-drop" id="mkDrop" tabindex="0"><input type="file" accept="image/*" multiple hidden id="mkFile">' +
      '<b>📋 在這頁按 Ctrl+V 貼上截圖</b><span>或把圖片拖進來／點這裡選檔案（可以一次很多張）</span></label>' +
      '<div id="mkQueue"></div><div id="mkList"></div>' +
      '<section class="card mk-tools"><h2>備份</h2><div class="row">' +
      '<button class="ghost" id="mkExport">⬇ 匯出記錄</button><label class="ghost btnlike">⬆ 匯入記錄<input type="file" accept=".json,application/json" hidden id="mkImport"></label>' +
      '<span class="grow"></span><button class="ghost danger" id="mkClear">全部清除</button></div></section>';
    $('#mkFile').onchange = function () { addFiles(this.files); this.value = ''; };
    var drop = $('#mkDrop');
    drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('on'); };
    drop.ondragleave = function () { drop.classList.remove('on'); };
    drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove('on'); addFiles(e.dataTransfer.files); };
    $('#mkExport').onclick = exportData;
    $('#mkImport').onchange = function () { importData(this.files[0]); this.value = ''; };
    $('#mkClear').onclick = function () {
      if (!confirm('確定清除全部記錄？清掉就救不回來（除非你有匯出過）。')) return;
      store(MK.empty()); open = null; paint(); window.App.toast('已清除');
    };
    window.scrollTo(0, 0);
    paint();
  }

  function paint() {
    if (!app || !$('#mkList', app)) return;
    var has = window.App.hasKey();
    $('#mkKey').innerHTML = has ? '<p class="muted small">✨ AI 金鑰已設定。</p>' :
      '<p class="notice rose">要先設定 Gemini 金鑰（免費），AI 才能讀圖。 <button class="primary" id="mkSetKey">設定金鑰</button></p>';
    if (!has) $('#mkSetKey').onclick = function () { window.App.openKey(); };
    paintQueue(); paintList();
    window.App.conv(app);
  }

  function paintQueue() {
    var box = $('#mkQueue');
    box.innerHTML = queue.map(function (q) {
      var h = '<section class="card mk-q" data-q="' + q.id + '"><div class="mk-q-head">' + (q.url ? '<img src="' + q.url + '" alt="截圖">' : '');
      if (q.status === 'reading') return h + '<p class="muted">🔍 AI 讀圖中…（約 5~20 秒）</p></div></section>';
      if (q.status === 'err') return h + '<p>😵 ' + esc(q.err) + '</p><button class="ghost" data-drop>關掉</button></div></section>';
      var p = q.parsed, deals = p.page === 'deals';
      h += '<div class="grow"><div class="mk-q-type"><select data-page><option value="deals"' + (deals ? ' selected' : '') + '>成交記錄（市價分頁）</option><option value="asks"' + (!deals ? ' selected' : '') + '>目前掛單（查詢分頁）</option></select></div>' +
        '<label class="mk-q-item">道具：<input data-item value="' + esc(p.item) + '"></label></div></div>' +
        (p.warn.length ? '<ul class="mk-warn">' + p.warn.map(function (w) { return '<li>⚠️ ' + esc(w) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="mk-tbl-wrap"><table class="mk-tbl"><thead><tr><th>數量</th><th>每個價錢</th><th>' + (deals ? '成交時間' : '剩下時間') + '</th><th>代碼</th></tr></thead><tbody>' +
        p.rows.map(function (r) { return '<tr><td>' + r.qty + '</td><td class="num">' + MK.fmt(r.unit) + '</td><td>' + esc(deals ? r.t : r.left) + '</td><td class="muted">' + esc(r.code) + '</td></tr>'; }).join('') +
        '</tbody></table></div><div class="row"><button class="primary" data-save>✔ 讀得對，存起來</button><button class="ghost" data-drop>丟掉</button></div></section>';
      return h;
    }).join('');
    box.querySelectorAll('[data-q]').forEach(function (sec) {
      var q = queue.filter(function (x) { return x.id === +sec.dataset.q; })[0];
      var b;
      if ((b = sec.querySelector('[data-drop]'))) b.onclick = function () { drop(q); };
      if ((b = sec.querySelector('[data-page]'))) b.onchange = function () {
        // 換頁型：時間欄的意思跟著換
        q.parsed.page = this.value;
        q.parsed.rows.forEach(function (r) { if (q.parsed.page === 'asks') { r.left = r.left || r.t || ''; } else { r.t = r.t || ''; } });
        paint();
      };
      if ((b = sec.querySelector('[data-item]'))) b.oninput = function () { q.parsed.item = this.value.replace(/\s+/g, '').trim(); };
      if ((b = sec.querySelector('[data-save]'))) b.onclick = function () { keep(q); };
    });
  }
  function drop(q) { queue = queue.filter(function (x) { return x !== q; }); if (q.url) URL.revokeObjectURL(q.url); paint(); }
  function keep(q) {
    var p = q.parsed;
    if (!p.item) { window.App.toast('先填道具名字'); return; }
    p.rows.forEach(function (r) { r.item = p.item; });
    var d = load(), res = MK.merge(d, p, q.at);
    if (p.page === 'deals' && !res.added && !res.dup) { window.App.toast('這張讀不到成交時間，沒有存。是不是「查詢」頁？'); return; }
    if (!store(d)) return;
    open = p.item; drop(q);
    window.App.toast(p.page === 'deals' ? '存了 ' + res.added + ' 筆成交' + (res.dup ? '（' + res.dup + ' 筆之前存過，跳過）' : '') : '存了這次的掛單（' + res.added + ' 筆）');
  }

  function badge(s) {
    if (s.sig === 'buy') return '<span class="mk-sig buy">🟢 現在比平常便宜 ' + pct(s.diff) + '：可以進</span>';
    if (s.sig === 'sell') return '<span class="mk-sig sell">🔴 現在比平常貴 ' + pct(s.diff) + '：手上有貨可以出</span>';
    if (s.sig === 'flat') return '<span class="mk-sig flat">⚪ 跟平常差不多（差 ' + pct(s.diff) + '）：先不動</span>';
    return '<span class="mk-sig none">還不能判斷：' + (!s.pieces ? '缺「市價」截圖' + (s.snapCount ? '' : '和「查詢」截圖') : '缺「查詢」截圖') + '</span>';
  }

  function paintList() {
    var d = load(), now = Date.now(), dd = days(), box = $('#mkList');
    var list = MK.items(d).map(function (it) { return MK.stats(d, it, now, dd); }).sort(function (a, b) { return b.latest - a.latest; });
    if (!list.length) { box.innerHTML = '<p class="muted mk-empty">還沒有記錄。先去拍賣場截一張「市價」貼上來吧。</p>'; return; }
    box.innerHTML = '<div class="mk-list-head"><h2>我記的道具（' + list.length + '）</h2><label>平常價看最近 <select id="mkDays">' +
      [1, 3, 7, 30].map(function (n) { return '<option value="' + n + '"' + (n === dd ? ' selected' : '') + '>' + n + ' 天</option>'; }).join('') + '</select></label></div>' +
      list.map(function (s) {
        var on = open === s.item;
        return '<section class="card mk-item' + (on ? ' open' : '') + '"><button class="mk-item-head" data-open="' + esc(s.item) + '">' +
          '<b>' + esc(s.item) + '</b>' + badge(s) + '<span class="go">' + (on ? '▴' : '▾') + '</span></button>' +
          '<div class="mk-nums">' +
          '<div><small>平常成交價（中間值）</small><b>' + MK.fmt(s.median) + '</b><em>' + (s.pieces ? '最近 ' + dd + ' 天 ' + s.pieces + ' 個' : '還沒有成交記錄') + '</em></div>' +
          '<div><small>成交價範圍</small><b>' + (s.pieces ? MK.fmt(s.min) + ' ～ ' + MK.fmt(s.max) : '—') + '</b><em>最近一筆成交 ' + (s.lastDeal || '—') + '</em></div>' +
          '<div><small>現在最低掛單</small><b>' + MK.fmt(s.floor) + '</b><em>' + (s.snapCount ? ago(s.floorAt) + '截的「查詢」' : '還沒截「查詢」') + '</em></div>' +
          '</div>' + (on ? detail(d, s) : '') + '</section>';
      }).join('');
    $('#mkDays').onchange = function () { localStorage.setItem(DAYS, this.value); paint(); };
    box.querySelectorAll('[data-open]').forEach(function (b) { b.onclick = function () { open = open === b.dataset.open ? null : b.dataset.open; paint(); }; });
    box.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        var dd2 = load(), k = b.dataset.del.split('|'), i = +k[1];
        if (k[0] === 'd') dd2.deals.splice(i, 1); else dd2.snaps.splice(i, 1);
        store(dd2); paint();
      };
    });
    box.querySelectorAll('[data-delitem]').forEach(function (b) {
      b.onclick = function () {
        var it = b.dataset.delitem;
        if (!confirm('刪掉「' + it + '」的全部記錄？')) return;
        var dd2 = load();
        dd2.deals = dd2.deals.filter(function (x) { return x.item !== it; });
        dd2.snaps = dd2.snaps.filter(function (x) { return x.item !== it; });
        store(dd2); open = null; paint();
      };
    });
  }

  // 展開：價格走勢圖＋每筆記錄
  function detail(d, s) {
    var deals = [], snaps = [];
    d.deals.forEach(function (x, i) { if (x.item === s.item) deals.push({ x: x, i: i, ms: MK.timeMs(x.t) }); });
    d.snaps.forEach(function (x, i) { if (x.item === s.item) snaps.push({ x: x, i: i, ms: x.at, floor: Math.min.apply(null, x.rows.map(function (r) { return r.unit; })) }); });
    deals.sort(function (a, b) { return b.ms - a.ms; }); snaps.sort(function (a, b) { return b.ms - a.ms; });
    return '<div class="mk-detail">' + chart(deals, snaps, s) +
      '<h3>成交記錄（' + deals.length + '）</h3>' +
      (deals.length ? '<div class="mk-tbl-wrap"><table class="mk-tbl"><thead><tr><th>成交時間</th><th>數量</th><th>每個價錢</th><th></th></tr></thead><tbody>' +
        deals.map(function (r) { return '<tr><td>' + esc(r.x.t) + '</td><td>' + r.x.qty + '</td><td class="num">' + MK.fmt(r.x.unit) + '</td><td><button class="mk-x" data-del="d|' + r.i + '" title="刪掉這筆">✕</button></td></tr>'; }).join('') +
        '</tbody></table></div>' : '<p class="muted small">還沒有。截「市價」分頁貼上來。</p>') +
      '<h3>掛單截圖（' + snaps.length + '）</h3>' +
      (snaps.length ? '<div class="mk-tbl-wrap"><table class="mk-tbl"><thead><tr><th>截圖時間（台灣）</th><th>最低掛單</th><th>截到幾筆</th><th></th></tr></thead><tbody>' +
        snaps.map(function (r) { return '<tr><td>' + MK.twTime(r.ms) + '</td><td class="num">' + MK.fmt(r.floor) + '</td><td>' + r.x.rows.length + '</td><td><button class="mk-x" data-del="s|' + r.i + '" title="刪掉這次">✕</button></td></tr>'; }).join('') +
        '</tbody></table></div>' : '<p class="muted small">還沒有。截「查詢」分頁貼上來。</p>') +
      '<p class="row"><span class="grow"></span><button class="ghost danger" data-delitem="' + esc(s.item) + '">刪掉這個道具的全部記錄</button></p></div>';
  }

  function chart(deals, snaps, s) {
    var pts = deals.filter(function (r) { return isFinite(r.ms); }).map(function (r) { return { t: r.ms, v: r.x.unit, k: 'd' }; })
      .concat(snaps.map(function (r) { return { t: r.ms, v: r.floor, k: 's' }; }));
    if (pts.length < 2) return '<p class="muted small">記錄多一點就會畫出價格走勢圖。</p>';
    var W = 640, H = 200, L = 70, R = 12, T = 12, B = 28;
    var t0 = Math.min.apply(null, pts.map(function (p) { return p.t; })), t1 = Math.max.apply(null, pts.map(function (p) { return p.t; }));
    var v0 = Math.min.apply(null, pts.map(function (p) { return p.v; })), v1 = Math.max.apply(null, pts.map(function (p) { return p.v; }));
    if (t1 === t0) { t0 -= 36e5; t1 += 36e5; }
    var pad = (v1 - v0) * 0.15 || v1 * 0.05; v0 -= pad; v1 += pad;
    function X(t) { return L + (t - t0) / (t1 - t0) * (W - L - R); }
    function Y(v) { return T + (1 - (v - v0) / (v1 - v0)) * (H - T - B); }
    var g = '';
    [0, 0.5, 1].forEach(function (f) {
      var v = v0 + (v1 - v0) * f;
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="gl"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + MK.fmt(Math.round(v / 1e4) * 1e4) + '</text>';
    });
    function lab(t) { return MK.twTime(t).slice(5).replace('-', '/'); }
    g += '<text x="' + L + '" y="' + (H - 6) + '">' + lab(t0) + '</text><text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + lab(t1) + '</text>';
    if (isFinite(s.median)) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(s.median) + '" y2="' + Y(s.median) + '" class="med"/>';
    var sp = pts.filter(function (p) { return p.k === 's'; }).sort(function (a, b) { return a.t - b.t; });
    if (sp.length > 1) g += '<polyline class="ask" points="' + sp.map(function (p) { return X(p.t) + ',' + Y(p.v); }).join(' ') + '"/>';
    pts.forEach(function (p) {
      g += p.k === 'd' ? '<circle class="deal" cx="' + X(p.t) + '" cy="' + Y(p.v) + '" r="4.5"><title>成交 ' + MK.fmt(p.v) + '</title></circle>'
        : '<rect class="ask" x="' + (X(p.t) - 4.5) + '" y="' + (Y(p.v) - 4.5) + '" width="9" height="9"><title>最低掛單 ' + MK.fmt(p.v) + '</title></rect>';
    });
    return '<div class="mk-chart"><div class="mk-legend"><span><i class="deal"></i>成交價（一點＝一筆）</span><span><i class="ask"></i>當時最低掛單</span><span><i class="med"></i>平常成交價</span></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="價格走勢">' + g + '</svg></div>';
  }

  // ---------- 備份 ----------
  function exportData() {
    var d = load();
    if (!d.deals.length && !d.snaps.length) { window.App.toast('還沒有記錄可以匯出'); return; }
    var a = document.createElement('a'), day = new Date().toISOString().slice(0, 10);
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }));
    a.download = '囤貨記帳-' + day + '.json'; document.body.appendChild(a); a.click(); a.remove();
  }
  function importData(f) {
    if (!f) return;
    f.text().then(function (txt) {
      var d = load(), res = MK.importInto(d, JSON.parse(txt));
      store(d); paint(); window.App.toast('匯入了 ' + res.deals + ' 筆成交、' + res.snaps + ' 次掛單（重複的跳過）');
    }).catch(function (e) { window.App.toast('匯入失敗：' + (e.message || '檔案壞了')); });
  }

  // 在這頁按 Ctrl+V 就貼上
  document.addEventListener('paste', function (e) {
    if (!/^#\/market/.test(location.hash) || !e.clipboardData) return;
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !e.clipboardData.files.length) return;
    if (e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files); }
  });

  window.Market = { render: render, addFiles: addFiles };
})();
