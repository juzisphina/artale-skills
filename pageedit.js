// ✏️ 編輯這頁：管理員登入後，Buff 機／練等／特殊任務／武陵道場的資料都能在網站上直接改。
// 每個文字、數字都變成輸入框；可以先「預覽」看頁面效果，再「存檔」寫回 GitHub 上的 data/*.js。
(function () {
  var PAGES = {
    buff: { file: 'data/buff.js', g: 'BUFFGUIDE', title: 'Buff 機' },
    exp: { file: 'data/exp.js', g: 'EXPGUIDE', title: '練等比較' },
    quests: { file: 'data/quests.js', g: 'QUESTS', title: '特殊任務' },
    dojo: { file: 'data/dojo.js', g: 'DOJO', title: '武陵道場' }
  };
  // 看得懂的欄位名稱；沒列到的直接顯示原本的英文 key
  var LABEL = {
    updated: '更新日期', n: '名稱', name: '名稱', job: '職業', eff: '效果', why: '為什麼', lv: '等級', 'for': '誰用得到',
    nameIn: '技能名稱', also: '也可以', low: '低等時', far: '遠程', alias: '別名', own: '職業自帶', alts: '分身', skills: '技能',
    t: '時間／文字', to: '到', field: '刷圖', pqs: '組隊任務', p: '人數', base: '原本經驗', how: '怎麼打', pqRate: '組隊倍率',
    lpq: '101 組隊', stages: '各關', rec: '紀錄（秒）', typ: '一般（秒）', slow: '慢的（秒）', bonus: '獎勵關', enter: '進場',
    ways: '路線', note: '備註', bands: '等級段', rep: '代表', need: '需要', total: '總共', opts: '選項', map: '地圖', min: '最少',
    max: '最多', verdict: '結論', extra: '補充', help: '說明', buffs: '增益', buffNote: '增益說明', quests: '任務', exp: '經驗',
    pct: '比例', get: '取得', cost: '花費', questNote: '任務說明', priceNote: '價格說明', event: '活動',
    line: '一句話介紹', emo: '表情符號', rewardNote: '獎勵說明', prepTitle: '準備標題', prepSub: '準備副標', prepNote: '準備說明',
    rewards: '獎勵', facts: '重點', who: '誰需要', ok: '需要', d: '說明', warn: '注意', items: '道具', mat: '材料', mob: '怪物',
    npc: 'NPC', trade: '交易', cd: '冷卻', steps: '步驟', route: '路線', w: '路線', pics: '圖片', tip: '小提示', routeMap: '路線圖',
    lines: '線', marks: '標記', a: '說明', spots: '地點', spot: '地點', item: '道具', ghost: '鬼怪', drop: '掉落', stuck: '卡關',
    mats: '材料', from: '來源', season: '賽季', start: '開始', end: '結束', floors: '樓層', minutes: '分鐘', minLv: '最低等級',
    source: '來源', belts: '腰帶', pts: '分數', stat: '屬性', rules: '規則', f: '層', solo: '個人分數', party: '組隊分數', boss: 'BOSS',
    hp: '血量', acc: '命中需求', time: '參考用時', records: '紀錄', bossNote: 'BOSS 說明', bosses: 'BOSS 招式', s1: '第1季層',
    s2: '第2季層', dmg: '傷害', s2new: '新 BOSS', s2tips: '第2季注意', shop: '商店', coin: '硬幣', limit: '限購', reset: '重置',
    value: '價值', rows: '列', cls: '職業', type: '類型', atk: '攻擊', floor: '樓層', tips: '小技巧', says: '說',
    icon: '圖示', img: '圖片', alt: '分身／替代文字', id: '代號', key: '代號', k: '代號', title: '標題'
  };
  // 純座標（數字陣列）不給改，避免把路線圖弄亂
  function isCoords(v) { return Array.isArray(v) && v.length && v.every(function (x) { return typeof x === 'number' || (Array.isArray(x) && x.every(function (y) { return typeof y === 'number'; })); }); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function label(k) { return LABEL[k] ? LABEL[k] + ' <small class="faint">' + esc(k) + '</small>' : esc(k); }
  function titleOf(v, i) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      var s = v.n || v.name || v.boss || v.t || v.title || v.k || v.id || v.item || v.cls;
      if (s != null) return (typeof v.f === 'number' ? v.f + '層 ' : '') + String(s).replace(/<[^>]+>/g, '').slice(0, 40);
    }
    if (typeof v === 'string') return v.replace(/<[^>]+>/g, '').slice(0, 40);
    if (Array.isArray(v)) return v.filter(function (x) { return typeof x === 'string'; }).join('｜').slice(0, 40);
    return '';
  }
  function blank(v) {
    if (typeof v === 'string') return '';
    if (typeof v === 'number') return 0;
    if (typeof v === 'boolean') return false;
    if (Array.isArray(v)) return [];
    if (v && typeof v === 'object') { var o = {}; for (var k in v) o[k] = blank(v[k]); return o; }
    return v;
  }

  function cur() {
    var h = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
    var P = PAGES[h[0]];
    if (!P || !window[P.g]) return null;
    var r = { key: h[0], P: P, sub: null };
    if (h[0] === 'quests') {
      var i = window.QUESTS.findIndex(function (q) { return q.id === h[1]; });
      if (i < 0) return r;                    // 任務列表頁：改整個陣列
      r.sub = i;
    }
    return r;
  }

  // ---------- 表單 ----------
  var draft, root, path;
  function node(v, p, k) {
    var id = p.join('.');
    if (typeof v === 'string' && (k === 'id' || k === 'key')) return '<p class="pe-f faint small">' + label(k) + '：' + esc(v) + '（網址／程式用，不能改）</p>';
    if (typeof v === 'string') {
      var long = v.length > 40 || /\n|<br|<b>/.test(v);
      return '<label class="pe-f"><span>' + label(k) + '</span>' + (long
        ? '<textarea data-p="' + esc(id) + '" rows="' + Math.min(8, Math.max(2, Math.ceil(v.length / 46))) + '">' + esc(v) + '</textarea>'
        : '<input data-p="' + esc(id) + '" value="' + esc(v) + '">') + '</label>';
    }
    if (typeof v === 'number') return '<label class="pe-f"><span>' + label(k) + '</span><input type="number" step="any" data-p="' + esc(id) + '" data-t="n" value="' + v + '"></label>';
    if (typeof v === 'boolean') return '<label class="pe-f pe-ck"><input type="checkbox" data-p="' + esc(id) + '" data-t="b"' + (v ? ' checked' : '') + '><span>' + label(k) + '</span></label>';
    if (v == null) return '';
    if (isCoords(v)) return '<p class="pe-f faint small">' + label(k) + '：座標，不在這裡改</p>';
    var arr = Array.isArray(v), keys = arr ? v.map(function (_, i) { return i; }) : Object.keys(v);
    var open = p.length < 1 ? ' open' : '';
    var inner = keys.map(function (kk) {
      var cv = v[kk], cp = p.concat(kk);
      if (cv && typeof cv === 'object' && !isCoords(cv)) {
        var t = titleOf(cv, kk);
        return '<details class="pe-g"><summary>' + (arr ? '#' + (kk + 1) + ' ' : label(kk) + ' ') + '<span class="muted">' + esc(t) + '</span>' +
          (arr ? '<button type="button" class="pe-x" data-del="' + esc(cp.join('.')) + '" title="刪除這一個">✕</button>' : '') + '</summary>' + node(cv, cp, kk) + '</details>';
      }
      var f = node(cv, cp, arr ? '#' + (kk + 1) : kk);
      return arr ? '<div class="pe-row">' + f + '<button type="button" class="pe-x" data-del="' + esc(cp.join('.')) + '" title="刪除">✕</button></div>' : f;
    }).join('');
    return inner + (arr && v.length ? '<button type="button" class="ghost pe-add" data-add="' + esc(id) + '">＋ 加一個（照最後一個的格式）</button>' : '');
  }
  function at(p) { var o = draft; p.forEach(function (k) { o = o[k]; }); return o; }
  function parseP(s) { return s === '' ? [] : s.split('.').map(function (x) { return /^\d+$/.test(x) ? +x : x; }); }
  function setP(p, val) { var o = at(p.slice(0, -1)); o[p[p.length - 1]] = val; }

  function collect(box) {
    box.querySelectorAll('[data-p]').forEach(function (el) {
      var p = parseP(el.dataset.p), v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.dataset.t === 'n') { v = v.trim() === '' ? 0 : +v; if (isNaN(v)) v = 0; }
      setP(path.concat(p), v);
    });
  }

  function apply(r, data) { window[r.P.g] = data; }
  function tryRender(r) {
    var test = document.createElement('div'), A = window.App;
    try {
      if (r.key === 'dojo') window.Dojo.render(test, A);
      else if (r.key === 'quests') window.Quests.render(test, A, r.sub == null ? undefined : window.QUESTS[r.sub].id);
      else if (r.key === 'exp') window.ExpGuide.render(test);
      else window.BuffGuide.render(test);
      return null;
    } catch (e) { return e.message || String(e); }
  }

  function header(src) {
    var lines = src.split('\n').filter(function (l) { return /^\s*\/\//.test(l); }).map(function (l) { return l.trim(); });
    return lines.join('\n') + '\n';
  }

  function open() {
    var r = cur(); if (!r) return;
    var A = window.App, orig = JSON.stringify(window[r.P.g]);
    draft = JSON.parse(orig);
    path = r.sub == null ? [] : [r.sub];
    var d = document.getElementById('peDlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'peDlg'; document.body.appendChild(d); }
    function draw() {
      root = at(path);
      d.innerHTML = '<div class="dlg pe">' +
        '<h3>✏️ 編輯「' + esc(r.P.title + (r.sub != null ? '：' + (root.name || root.id) : '')) + '」</h3>' +
        '<p class="muted small">點標題展開。改完按「預覽」看頁面效果，沒問題再「存檔」（約 1 分鐘後網站更新）。有 &lt;b&gt; 之類的是粗體標記，保留就好。</p>' +
        '<input class="pe-q" placeholder="🔍 搜尋欄位或文字（例：速度激發）">' +
        '<div class="pe-body">' + node(root, [], '') + '</div>' +
        '<div class="dlg-row"><span class="small" id="peMsg"></span><span class="grow"></span>' +
        '<button type="button" class="ghost" id="peCancel">取消</button><button type="button" class="ghost" id="pePrev">👀 預覽</button><button type="button" class="primary" id="peSave">💾 存檔</button></div></div>';
      var body = d.querySelector('.pe-body'), msg = d.querySelector('#peMsg');
      function say(t, bad) { msg.textContent = t; msg.className = 'small ' + (bad ? 'bad' : 'muted'); }
      body.addEventListener('click', function (e) {
        var del = e.target.closest('[data-del]'), add = e.target.closest('[data-add]');
        if (del) {
          e.preventDefault(); collect(body);
          var p = path.concat(parseP(del.dataset.del)), arr = at(p.slice(0, -1));
          if (!confirm('刪除「' + (titleOf(arr[p[p.length - 1]]) || '這一個') + '」？（存檔前都可以按取消復原）')) return;
          arr.splice(p[p.length - 1], 1); draw();
        } else if (add) {
          collect(body);
          var a = at(path.concat(parseP(add.dataset.add)));
          var last = a[a.length - 1], nu;
          if (last && typeof last === 'object' && !Array.isArray(last)) {   // 物件：整個複製一份，名稱標上（新）再改
            nu = JSON.parse(JSON.stringify(last));
            ['n', 'name', 't', 'title', 'boss'].some(function (k) { if (typeof nu[k] === 'string') { nu[k] = '（新）' + nu[k]; return true; } });
            if (typeof nu.id === 'string') nu.id = nu.id + '-new';
          } else nu = blank(last);
          a.push(nu); draw();
          var g = d.querySelectorAll('.pe-body [data-add="' + add.dataset.add + '"]');
          if (g.length) { var prev = g[0].previousElementSibling; if (prev && prev.tagName === 'DETAILS') { prev.open = true; prev.scrollIntoView({ block: 'center' }); } }
        }
      });
      d.querySelector('.pe-q').oninput = function () {
        var q = this.value.trim().toLowerCase();
        body.querySelectorAll('.pe-f').forEach(function (f) {
          var el = f.querySelector('[data-p]'), txt = (f.textContent + ' ' + (el ? el.value : '')).toLowerCase();
          var hit = !q || txt.indexOf(q) >= 0;
          f.classList.toggle('pe-hit', !!q && hit);
          if (q && hit) { var x = f.parentElement; while (x && x !== body) { if (x.tagName === 'DETAILS') x.open = true; x = x.parentElement; } }
        });
      };
      d.querySelector('#peCancel').onclick = function () { apply(r, JSON.parse(orig)); d.close(); A.render(); };
      d.querySelector('#pePrev').onclick = function () {
        collect(body); var bak = window[r.P.g]; apply(r, JSON.parse(JSON.stringify(draft)));
        var err = tryRender(r);
        if (err) { apply(r, bak); return say('這樣改頁面會壞掉：' + err, true); }
        d.close(); A.render(); showBar(r);
      };
      d.querySelector('#peSave').onclick = function () {
        collect(body);
        if (JSON.stringify(draft) === orig) return say('沒有改動');
        var bak = window[r.P.g]; apply(r, JSON.parse(JSON.stringify(draft)));
        var err = tryRender(r);
        if (err) { apply(r, bak); return say('這樣改頁面會壞掉，先不存：' + err, true); }
        say('存檔中…');
        window.Admin.saveData(r.P.file, r.P.g, draft, header, '編輯' + r.P.title).then(function () {
          orig = JSON.stringify(draft); d.close(); hideBar(); A.render(); A.toast('已存檔 ✓ 約 1 分鐘後網站更新');
        }, function (e) { say('存檔失敗：' + (e.status === 401 || e.status === 403 ? '登入過期或沒有權限，請重新登入管理員' : e.status === 409 ? '別人剛好也改了，請重新整理再改' : e.message), true); });
      };
    }
    draw();
    // 預覽後回來繼續改：用目前畫面上的（預覽中）資料
    open.resume = function () { if (!d.open) d.showModal(); };
    hideBar();
    d.showModal();
  }

  function showBar(r) {
    hideBar();
    var b = document.createElement('div'); b.id = 'peBar'; b.className = 'pe-bar';
    b.innerHTML = '👀 預覽中，還沒存檔 <button type="button" class="ghost" id="peBack">回去繼續改／存檔</button>';
    document.body.appendChild(b);
    b.querySelector('#peBack').onclick = function () { hideBar(); open.resume(); };
  }
  function hideBar() { var b = document.getElementById('peBar'); if (b) b.remove(); }

  // 每次換頁都檢查要不要放「編輯這頁」按鈕
  function mount() {
    var btn = document.getElementById('peBtn'), r = cur(), on = !!(window.Admin && window.Admin.on());
    if (!r || !on) { if (btn) btn.remove(); return; }
    if (!btn) {
      btn = document.createElement('button'); btn.type = 'button'; btn.id = 'peBtn'; btn.className = 'pe-btn';
      btn.textContent = '✏️ 編輯這頁'; document.body.appendChild(btn);
      btn.onclick = function () { if (document.getElementById('peBar') && open.resume) { hideBar(); open.resume(); } else open(); };
    }
  }
  window.PageEdit = { mount: mount, open: open, _cur: cur };
})();
