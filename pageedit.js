// ✏️ 每個區塊自己的「改這塊」：管理員登入後，Buff 機／練等／特殊任務／武陵道場的每個區塊右上角有 ✏️。
// 按下去，那一塊的字直接在頁面上變成可以改（格式、表格都照原樣），改完按「存檔」寫回 GitHub。
// 頁面程式用這幾個標記告訴這裡「哪段字是哪個資料」：
//   data-ep="路徑"  一個資料欄位（例 skills.3.eff；別的資料要寫 EXPROUTES:henesys.title）；data-eh＝可以有粗體
//   data-tk="代號"  寫死在頁面程式的說明文字，改了存進 data/text.js（window.T 讀）
//   data-er="路徑"  一行／一張卡＝陣列裡的一項：可以 ✕ 刪掉、⚙️ 改看不到的欄位（數字、圖示…）
//   data-el="路徑"  一個陣列：可以 ＋ 加一個（複製最後一個）
//   data-ed="路徑,路徑"  區塊的 ⚙️ 其他設定（計算用的數字等）
(function () {
  var FILES = { BUFFGUIDE: 'data/buff.js', EXPGUIDE: 'data/exp.js', EXPROUTES: 'data/exproutes.js', QUESTS: 'data/quests.js', DOJO: 'data/dojo.js', PAGETEXT: 'data/text.js' };
  var PAGE_G = { buff: 'BUFFGUIDE', exp: 'EXPGUIDE', quests: 'QUESTS', dojo: 'DOJO' };
  var TITLE = { BUFFGUIDE: 'Buff 機', EXPGUIDE: '練等', EXPROUTES: '練等路線', QUESTS: '特殊任務', DOJO: '武陵道場', PAGETEXT: '頁面說明文字' };

  // 寫死的文字可被 data/text.js 蓋掉
  window.T = function (key, def) { var o = window.PAGETEXT && window.PAGETEXT[key]; return o != null ? o : def; };
  // 給頁面程式用的小工具：E＝純文字欄位、EH＝可粗體欄位、TX＝寫死的說明文字、R＝一項、L＝一個陣列
  window.PEH = {
    E: function (p, t) { return '<span data-ep="' + p + '">' + esc(t) + '</span>'; },
    EH: function (p, h) { return '<span data-ep="' + p + '" data-eh>' + (h == null ? '' : h) + '</span>'; },
    TX: function (tag, key, def, attrs) { return '<' + tag + (attrs ? ' ' + attrs : '') + ' data-tk="' + key + '">' + window.T(key, def) + '</' + tag + '>'; },
    R: function (p, keep) { return ' data-er="' + p + '"' + (keep ? ' data-nodel' : ''); },   // keep：固定的項目（例 47 層），不給刪
    L: function (p, nosort) { return ' data-el="' + p + '"' + (nosort ? ' data-nosort' : ''); }   // nosort：頁面自己排順序的（例 依速度排名），不給拖
  };

  var LABEL = {
    updated: '更新日期', n: '名稱', name: '名稱', job: '職業', eff: '效果', why: '為什麼', lv: '等級', 'for': '誰用得到',
    nameIn: '技能名稱', also: '也可以', low: '可有可無', far: '要 4 轉', alias: '別名', own: '職業自帶', alts: '分身', skills: '技能', alt: '哪隻分身',
    t: '時間／文字', to: '到', field: '刷圖', pqs: '組隊任務', p: '人數', base: '原本經驗', how: '怎麼打', pqRate: '組隊倍率',
    lpq: '101 組隊', stages: '各關', rec: '紀錄（秒）', typ: '一般（秒）', slow: '慢的（秒）', bonus: '獎勵關', enter: '進場',
    ways: '路線', note: '備註', bands: '等級段', rep: '代表等級', need: '升級需要經驗', total: '總共', opts: '選項', map: '地圖', min: '最少',
    max: '最多', verdict: '結論', extra: '補充', help: '要人幫', buffs: '增益', buffNote: '增益說明', quests: '任務', exp: '經驗',
    pct: '比例', get: '取得方式', cost: '花費', questNote: '任務說明', priceNote: '價格說明', event: '活動', pq: '組隊任務代號',
    line: '一句話介紹', emo: '表情符號', rewardNote: '獎勵說明', prepTitle: '準備標題', prepSub: '準備副標', prepNote: '準備說明',
    rewards: '獎勵', facts: '重點', who: '誰需要', ok: '需要', d: '說明', warn: '注意', items: '道具', mat: '材料圖', mob: '怪物圖',
    npc: 'NPC', trade: '交易', cd: '冷卻', steps: '步驟', route: '路線', w: '路線', pics: '圖片', tip: '小提示', routeMap: '路線圖',
    lines: '線', marks: '標記', a: '靠邊', spots: '地點', spot: '地點', item: '道具', ghost: '鬼怪', drop: '掉落', stuck: '卡關',
    mats: '材料', from: '來源', season: '賽季', start: '開始', end: '結束', floors: '樓層', minutes: '分鐘', minLv: '最低等級',
    source: '來源', belts: '腰帶', pts: '分數', stat: '屬性', rules: '規則', f: '層／圖片檔名', solo: '個人分數', party: '組隊分數', boss: 'BOSS',
    hp: '血量', acc: '命中需求', time: '參考用時', records: '紀錄', bossNote: 'BOSS 說明', bosses: 'BOSS 招式', s1: '第1季層',
    s2: '第2季層', dmg: '傷害', s2new: '新 BOSS', s2tips: '第2季注意', shop: '商店', coin: '硬幣', limit: '限購', reset: '重置',
    value: '價值', hide: '不放進排名（隱藏這張圖）', c: '同時有幾隻（照怪物名字）', mapFix: '刷圖地圖修正', rows: '列', cls: '職業', type: '類型', atk: '攻擊', floor: '樓層', tips: '小技巧', says: '說', left: '計時器剩',
    icon: '圖示檔名', img: '圖片', id: '代號', key: '代號', k: '類型／代號', title: '標題', color: '顏色',
    combo: '兩個都點滿等級', cyg: '皇家', physLate: '物理職最後練', itemImg: '道具圖', dropImg: '掉落圖', lock: '鎖住', imgv: '圖片版本', mlv: '怪物等級', dmg: '每分鐘傷害（萬，少～多）'
  };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function pageKey() { return location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[0]; }
  function isCN() { return document.documentElement.lang === 'zh-Hans-CN'; }

  // "skills.3.eff" → { g:'BUFFGUIDE', k:['skills',3,'eff'] }；"EXPROUTES:henesys.title" → 別的資料
  function ref(s) {
    var g = PAGE_G[pageKey()], m = s.match(/^([A-Z]+):(.*)$/);
    if (m) { g = m[1]; s = m[2]; }
    return { g: g, k: s === '' ? [] : s.split('.').map(function (x) { return /^\d+$/.test(x) ? +x : x; }) };
  }
  function getR(r) { var o = window[r.g]; for (var i = 0; i < r.k.length && o != null; i++) o = o[r.k[i]]; return o; }
  function setR(r, v) { var o = window[r.g]; for (var i = 0; i < r.k.length - 1; i++) { if (o[r.k[i]] == null || typeof o[r.k[i]] !== 'object') o[r.k[i]] = {}; o = o[r.k[i]]; } o[r.k[r.k.length - 1]] = v; }   // 路徑不存在就建立（例 Buff 機每個職業自己的說明 notes.Bishop.over）

  // 編輯中的 HTML 清乾淨：只留粗體、換行、小字、連結和原本有 class 的版面標籤
  var KEEP = { B: 1, I: 1, EM: 1, BR: 1, SMALL: 1, A: 1, SPAN: 1, DIV: 1, P: 1, UL: 1, OL: 1, LI: 1 };
  function clean(el) {
    var box = el.cloneNode(true);
    box.querySelectorAll('.pe-ui').forEach(function (x) { x.remove(); });
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) { c.nodeValue = c.nodeValue.replace(/ /g, ' '); return; }
        if (c.nodeType !== 1) { c.remove(); return; }
        walk(c);
        var tag = c.tagName === 'STRONG' ? 'B' : c.tagName;
        if (tag !== c.tagName) { var b = document.createElement('b'); while (c.firstChild) b.appendChild(c.firstChild); c.replaceWith(b); c = b; }
        var keepAttr = { 'class': 1, href: 1, target: 1, rel: 1 }, styled = c.hasAttribute('style');
        Array.prototype.slice.call(c.attributes).forEach(function (a) { if (!keepAttr[a.name]) c.removeAttribute(a.name); });
        if (c.className) { c.className = c.className.split(/\s+/).filter(function (x) { return x && !/^pe-/.test(x); }).join(' '); if (!c.className) c.removeAttribute('class'); }
        // 瀏覽器編輯時自己塞的 <span style> / <font> 拆掉，原本版面的 span/div 留著
        if (!KEEP[tag] || (tag === 'SPAN' && styled && !c.attributes.length)) c.replaceWith.apply(c, Array.prototype.slice.call(c.childNodes));
      });
    })(box);
    return box.innerHTML.replace(/(<br>\s*)+$/, '').trim();
  }
  function plain(el) {
    var box = el.cloneNode(true);
    box.querySelectorAll('.pe-ui').forEach(function (x) { x.remove(); });
    return box.textContent.replace(/ /g, ' ').replace(/\s*\n\s*/g, ' ').trim();
  }

  // ---------- 狀態：同時只改一塊 ----------
  var ed = null;   // { id, orig: {G: json}, y }
  function snapshot() { var o = {}; Object.keys(FILES).forEach(function (g) { if (window[g] !== undefined) o[g] = JSON.stringify(window[g]); }); return o; }
  function changed() { return Object.keys(ed.orig).filter(function (g) { return JSON.stringify(window[g]) !== ed.orig[g]; }); }

  // 把畫面上改的字寫回資料（還沒存檔）
  function collect(sec) {
    sec.querySelectorAll('[data-ep]').forEach(function (el) {
      var r = ref(el.dataset.ep), old = getR(r);
      var v = el.hasAttribute('data-eh') ? clean(el) : plain(el);
      if (v === el.dataset.epv) return;   // 這個框沒動（同一個欄位出現兩次時，不會被沒改的那個蓋掉）
      if (typeof old === 'number') { var n = +v.replace(/[,，\s]/g, ''); if (v === '' || isNaN(n)) return; v = n; }
      if (old !== v && !(old == null && v === '')) setR(r, v);
    });
    sec.querySelectorAll('[data-tk]').forEach(function (el) {
      var k = el.dataset.tk, v = clean(el), cur = el.dataset.tkv;
      if (v !== cur) { window.PAGETEXT = window.PAGETEXT || {}; window.PAGETEXT[k] = v; }
    });
  }

  function rerender() {
    var y = window.scrollY;
    window.App.render();
    window.scrollTo(0, y);
  }

  function tryRender() {
    var test = document.createElement('div'), A = window.App, k = pageKey(), h = location.hash.split('/');
    var sy = window.scrollY;
    try {
      if (k === 'dojo') window.Dojo.render(test, A);
      else if (k === 'quests') window.Quests.render(test, A, h[2]);
      else if (k === 'exp') window.ExpGuide.render(test);
      else window.BuffGuide.render(test);
      return null;
    } catch (e) { return e.message || String(e); } finally { window.scrollTo(0, sy); }
  }

  function header(src) {
    return src.split('\n').filter(function (l) { return /^\s*\/\//.test(l); }).map(function (l) { return l.trim(); }).join('\n') + '\n';
  }

  // ---------- 區塊按鈕 ----------
  function sections() {
    return Array.prototype.filter.call(document.querySelectorAll('#app section[id], #app details.card[id], #app .pe-sec[id]'), function (s) {
      return s.querySelector('[data-ep],[data-tk],[data-el],[data-er]') || s.hasAttribute('data-ed');
    });
  }

  function mount() {
    var on = !!(window.Admin && window.Admin.on()) && !!PAGE_G[pageKey()];
    var old = document.getElementById('peBtn'); if (old) old.remove();   // 舊版「編輯這頁」按鈕
    if (!on) { ed = null; return; }
    sections().forEach(function (s) {
      if (ed && ed.id === s.id) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pe-ui pe-sec-btn'; b.textContent = '✏️ 改這塊'; b.title = '直接在頁面上改這一塊的字';
      b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); start(s.id); };
      s.classList.add('pe-has');
      var sum = s.tagName === 'DETAILS' && s.querySelector(':scope > summary');   // 收起來的區塊：按鈕放在標題列，收著也看得到
      if (sum) sum.appendChild(b); else s.insertBefore(b, s.firstChild);
    });
    if (ed) { var s = document.getElementById(ed.id); if (s) enter(s); else ed = null; }
  }

  function start(id) {
    if (isCN()) {
      if (confirm('改字要在繁體模式下改（網站存的是繁體）。現在切換到繁體？')) document.getElementById('langBtn').click();
      return;
    }
    if (ed && ed.id !== id) {
      var cur = document.getElementById(ed.id);
      if (cur) collect(cur);
      if (changed().length && !confirm('另一塊還沒存檔，放棄那邊的修改？')) return;
      restore();
    }
    ed = { id: id, orig: snapshot() };
    rerender();
  }
  function restore() { Object.keys(ed.orig).forEach(function (g) { window[g] = JSON.parse(ed.orig[g]); }); }

  // 進入編輯：字變成可以改，加上 ✕／⚙️／＋ 和工具列
  function enter(sec) {
    sec.classList.add('pe-on');
    if (sec.tagName === 'DETAILS') sec.open = true;
    sec.querySelectorAll('details').forEach(function (d) { d.open = true; });
    sec.querySelectorAll('[data-ep]').forEach(function (el) {
      el.dataset.epv = el.hasAttribute('data-eh') ? clean(el) : plain(el);
      el.contentEditable = el.hasAttribute('data-eh') ? 'true' : 'plaintext-only';
      if (el.contentEditable !== 'plaintext-only' && !el.hasAttribute('data-eh')) el.contentEditable = 'true';
    });
    sec.querySelectorAll('[data-tk]').forEach(function (el) { el.dataset.tkv = clean(el); el.contentEditable = 'true'; });
    tagify(sec);
    sec.querySelectorAll('[data-er]').forEach(function (row) {
      var c = document.createElement('span'); c.className = 'pe-ui pe-rowctl'; c.contentEditable = 'false';
      if (row.hasAttribute('data-erv')) c = null;   // 只是順序（例 Buff 機各職業的分身先後）：只能拖，沒有 ⚙️／✕
      var list = row.closest('[data-el]'), canDrag = list && !list.hasAttribute('data-nosort') && new RegExp('^' + list.dataset.el.replace(/[.:]/g, '\\$&') + '\\.\\d+$').test(row.dataset.er);
      if (c) c.innerHTML = '<button type="button" data-pe="gear" title="改這一項看不到的欄位（數字、圖示…）">⚙️</button>' + (row.hasAttribute('data-nodel') ? '' : '<button type="button" data-pe="del" title="刪掉這一項">✕</button>');
      if (c) { c.dataset.er = row.dataset.er; (row.tagName === 'TR' ? row.lastElementChild : row).appendChild(c); }
      if (canDrag) {   // ⠿ 拖 放在這一項的最前面
        var g = document.createElement('span'); g.className = 'pe-ui pe-rowctl pe-grip'; g.contentEditable = 'false';
        g.innerHTML = '<button type="button" class="pe-drag" data-pe="drag" title="按住拖動，改順序">⠿ 拖</button>';
        var host = row.tagName === 'TR' ? row.firstElementChild : row;
        host.insertBefore(g, host.firstChild);
      }
    });
    sec.querySelectorAll('[data-el]').forEach(function (list) {
      if (list.querySelector('[data-erv]')) return;   // 只能排順序的列表，不給加
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pe-ui pe-add ghost'; b.dataset.pe = 'add'; b.dataset.el = list.dataset.el;
      b.textContent = '＋ 加一個（複製最後一個再改）';
      var after = list.closest('.tbl-wrap') || (list.tagName === 'TBODY' ? list.closest('table') : list);
      after.insertAdjacentElement('afterend', b);
    });
    var bar = document.createElement('div'); bar.className = 'pe-ui pe-tools';
    bar.innerHTML = '<span class="pe-tip">✏️ 直接點字就能改。黃色虛線框＝可以改的字</span><span class="grow"></span>' +
      '<button type="button" class="ghost" data-pe="bold" title="把選起來的字變粗體（只有說明文字可以）"><b>B</b> 粗體</button>' +
      (sec.querySelector('[data-tk]') ? '<button type="button" class="ghost" data-pe="addtag" title="在游標的位置加一個小標籤（例：先練、之後）">🏷️ 加標籤</button>' : '') +
      (sec.hasAttribute('data-ed') ? '<button type="button" class="ghost" data-pe="more">⚙️ 其他設定</button>' : '') +
      '<button type="button" class="ghost" data-pe="cancel">取消</button><button type="button" class="primary" data-pe="save">💾 存檔</button>' +
      '<span class="pe-msg small" id="peMsg"></span>';
    var btn = sec.querySelector('.pe-sec-btn'); if (btn) btn.remove();
    var sm = sec.tagName === 'DETAILS' && sec.querySelector(':scope > summary');
    if (sm) sm.insertAdjacentElement('afterend', bar); else sec.insertBefore(bar, sec.firstChild);
    if (sm) sm.addEventListener('click', function (e) { if (sec.classList.contains('pe-on') && !e.target.closest('[data-pe]')) e.preventDefault(); });   // 編輯中點標題不要把區塊收起來

    sec.addEventListener('click', onClick, true);
    sec.addEventListener('pointerdown', onDrag);
    sec.addEventListener('keydown', onKey);
    sec.addEventListener('paste', onPaste);
  }

  // ⠿ 按住拖動改順序（滑鼠、手機都可以）：放開後照畫面上的順序重排資料
  function onDrag(e) {
    var h = e.target.closest && e.target.closest('[data-pe=drag]'); if (!h) return;
    e.preventDefault();
    var sec = e.currentTarget, row = h.parentNode.parentElement.closest('[data-er]:not(.pe-rowctl)'), list = row.closest('[data-el]');
    var lp = list.dataset.el, re = new RegExp('^' + lp.replace(/[.:]/g, '\\$&') + '\\.(\\d+)$');
    function items() { return Array.prototype.filter.call(list.querySelectorAll('[data-er]'), function (x) { return re.test(x.dataset.er) && !x.classList.contains('pe-rowctl') && x.closest('[data-el]') === list; }); }
    var start = items().map(function (x) { return x.dataset.er; }).join();
    row.classList.add('pe-dragging');
    try { h.setPointerCapture(e.pointerId); } catch (x) {}
    function move(ev) {
      if (ev.clientY < 70) window.scrollBy(0, -14); else if (ev.clientY > window.innerHeight - 70) window.scrollBy(0, 14);
      var t = document.elementFromPoint(ev.clientX, ev.clientY), all = items();
      t = t && t.closest('[data-er]');
      while (t && all.indexOf(t) < 0) t = t.parentElement && t.parentElement.closest('[data-er]');
      if (!t || t === row) return;
      if (all.indexOf(row) < all.indexOf(t)) t.after(row); else t.before(row);
    }
    function up() {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      row.classList.remove('pe-dragging');
      var order = items().map(function (x) { return x.dataset.er; });
      if (order.join() === start) return rerender();
      collect(sec);
      if (row.hasAttribute('data-erv')) {   // 存成「值的順序」，路徑不存在就建立
        var vals = items().map(function (x) { return x.dataset.erv; }), r = ref(lp), o = window[r.g];
        r.k.slice(0, -1).forEach(function (k) { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
        o[r.k[r.k.length - 1]] = vals;
        return rerender();
      }
      var arr = getR(ref(lp)), next = order.map(function (er) { return arr[+er.match(re)[1]]; });
      arr.splice.apply(arr, [0, arr.length].concat(next));
      rerender();
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }

  function say(t, bad) { var m = document.getElementById('peMsg'); if (m) { m.textContent = t; m.className = 'pe-msg small ' + (bad ? 'bad' : 'muted'); } }

  function onKey(e) {
    var el = e.target.closest && e.target.closest('[data-ep],[data-tk]');
    if (!el || e.key !== 'Enter') return;
    e.preventDefault();
    if (el.hasAttribute('data-eh') || el.hasAttribute('data-tk')) document.execCommand('insertLineBreak');
  }
  function onPaste(e) {   // 貼上只貼純文字，不帶別的網站的格式
    if (!e.target.closest || !e.target.closest('[data-ep],[data-tk]')) return;
    e.preventDefault();
    document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
  }

  function onClick(e) {
    var sec = e.currentTarget, b = e.target.closest('[data-pe]'), tg = e.target.closest('.pe-tag');
    if (tg && !b) { e.preventDefault(); e.stopPropagation(); return tagForm(sec, tg); }
    if (!b) {   // 編輯中：連結、展開、按鈕都先不動作，讓人可以點字
      if (e.target.closest('a, summary, button, label') && !e.target.closest('.pe-ui')) e.preventDefault();
      return;
    }
    e.preventDefault(); e.stopPropagation();
    var act = b.dataset.pe;
    if (act === 'bold') return document.execCommand('bold');
    if (act === 'addtag') {
      var host = window.getSelection().anchorNode, h = host && (host.nodeType === 1 ? host : host.parentElement);
      if (!h || !h.closest('[data-tk]') || !sec.contains(h)) return say('先在說明文字裡點一下要放標籤的位置', true);
      document.execCommand('insertHTML', false, '<span class="bf-tag go">新標籤</span>&nbsp;');
      tagify(sec); return say('加好了，點一下標籤可以改字和顏色');
    }
    if (act === 'cancel') { restore(); ed = null; return rerender(); }
    if (act === 'save') return save(sec);
    collect(sec);
    if (act === 'del') {
      var r = ref(b.parentNode.dataset.er), arr = getR({ g: r.g, k: r.k.slice(0, -1) }), it = arr[r.k[r.k.length - 1]];
      if (!confirm('刪掉「' + (titleOf(it) || '這一項') + '」？（存檔前按「取消」都能復原）')) return;
      arr.splice(r.k[r.k.length - 1], 1); return rerender();
    }
    if (act === 'add') {
      var a = getR(ref(b.dataset.el)), last = a[a.length - 1], nu = clone(last);
      if (nu && typeof nu === 'object' && !Array.isArray(nu)) {
        ['n', 'name', 'boss', 't', 'title', 'item', 'cls'].some(function (k) { if (typeof nu[k] === 'string') { nu[k] = '（新）' + nu[k]; return true; } });
        if (typeof nu.id === 'string') nu.id += '-new';
      } else if (Array.isArray(nu)) nu = nu.map(function (x) { return typeof x === 'string' ? '（新）' : x; });
      else if (typeof nu === 'string') nu = '（新）';
      a.push(nu); return rerender();
    }
    if (act === 'drag') return;
    if (act === 'gear') { var gr = b.parentNode.parentElement.closest('[data-er]'); return form([b.parentNode.dataset.er], gr && gr.dataset.erdef ? [JSON.parse(gr.dataset.erdef)] : null, gr && gr.dataset.ername); }
    if (act === 'more') return form(sec.dataset.ed.split(','));
  }

  function save(sec) {
    collect(sec);
    var gs = changed();
    if (!gs.length) return say('沒有改動');
    var err = tryRender();
    if (err) return say('這樣改頁面會壞掉，先不存：' + err, true);
    say('存檔中…');
    var label = TITLE[PAGE_G[pageKey()]] + '：改「' + (plain(sec.querySelector('h2') || sec.querySelector('h1') || sec).slice(0, 24) || sec.id) + '」';
    gs.reduce(function (p, g) {
      return p.then(function () { return window.Admin.saveData(FILES[g], g, window[g], header, label); });
    }, Promise.resolve()).then(function () {
      ed = null; rerender(); window.App.toast('已存檔 ✓ 約 1 分鐘後網站更新');
    }, function (e) {
      say('存檔失敗：' + (e && (e.status === 401 || e.status === 403) ? '登入過期或沒有權限，請重新登入管理員' : e && e.status === 409 ? '別人剛好也改了，請重新整理再改' : (e && e.message || e)), true);
    });
  }

  // ---------- ⚙️ 表單：改一項裡看不到的欄位 ----------
  function titleOf(v) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      var s = v.n || v.name || v.boss || v.t || v.title || v.item || v.cls || v.k || v.id;
      if (s != null) return (typeof v.f === 'number' ? v.f + '層 ' : '') + String(s).replace(/<[^>]+>/g, '').slice(0, 40);
    }
    if (typeof v === 'string') return v.replace(/<[^>]+>/g, '').slice(0, 40);
    if (Array.isArray(v)) return v.filter(function (x) { return typeof x === 'string'; }).join('｜').slice(0, 40);
    return '';
  }
  function isCoords(v) { return Array.isArray(v) && v.length && v.every(function (x) { return typeof x === 'number' || (Array.isArray(x) && x.every(function (y) { return typeof y === 'number'; })); }); }
  function label(k) { return LABEL[k] ? LABEL[k] + ' <small class="faint">' + esc(k) + '</small>' : esc(k); }
  function field(v, id, k) {
    if (typeof v === 'string' && (k === 'id' || k === 'key')) return '<p class="pe-f faint small">' + label(k) + '：' + esc(v) + '（網址／程式用，不能改）</p>';
    if (typeof v === 'string') {
      var long = v.length > 40 || /<br|<b>/.test(v);
      return '<label class="pe-f"><span>' + label(k) + '</span>' + (long
        ? '<textarea data-p="' + esc(id) + '" rows="' + Math.min(6, Math.max(2, Math.ceil(v.length / 46))) + '">' + esc(v) + '</textarea>'
        : '<input data-p="' + esc(id) + '" value="' + esc(v) + '">') + '</label>';
    }
    if (typeof v === 'number') return '<label class="pe-f"><span>' + label(k) + '</span><input type="number" step="any" data-p="' + esc(id) + '" data-t="n" value="' + v + '"></label>';
    if (typeof v === 'boolean') return '<label class="pe-f pe-ck"><input type="checkbox" data-p="' + esc(id) + '" data-t="b"' + (v ? ' checked' : '') + '><span>' + label(k) + '</span></label>';
    if (v == null) return '';
    if (isCoords(v)) return '<p class="pe-f faint small">' + label(k) + '：座標，不在這裡改</p>';
    var arr = Array.isArray(v), keys = arr ? v.map(function (_, i) { return i; }) : Object.keys(v);
    return '<fieldset class="pe-g"><legend>' + label(k) + '</legend>' + keys.map(function (kk) { return field(v[kk], id + '.' + kk, arr ? '#' + (kk + 1) : kk); }).join('') + '</fieldset>';
  }
  function form(paths, defs, name) {   // name：這一項的顯示名稱（例 地圖中文名）   // defs：還沒存過的項目（例 練等某張地圖的修正）先用這個預設值，缺的欄位也補上
    var d = document.getElementById('peDlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'peDlg'; document.body.appendChild(d); }
    var items = paths.map(function (p, i) { var v = clone(getR(ref(p))), d = defs && defs[i]; if (d) { if (v == null) v = clone(d); else if (typeof v === 'object') Object.keys(d).forEach(function (k) { if (v[k] == null) v[k] = clone(d[k]); }); } return { p: p, v: v }; });
    d.innerHTML = '<div class="dlg pe"><h3>⚙️ ' + esc(items.length === 1 ? (name || titleOf(items[0].v) || '這一項') : '其他設定') + '</h3>' +
      '<p class="muted small">這裡是頁面上看不到、或是用來計算的欄位。改完按「套用」，頁面會先更新給你看，最後還是要按區塊上的「💾 存檔」。</p>' +
      '<div class="pe-body">' + items.map(function (it, i) { return name && items.length === 1 && it.v && typeof it.v === 'object' ? Object.keys(it.v).map(function (k) { return field(it.v[k], i + '.' + k, k); }).join('') : field(it.v, i + '', paths[i].split(/[.:]/).pop()); }).join('') + '</div>' +
      '<div class="dlg-row"><span class="grow"></span><button type="button" value="no" class="ghost">取消</button><button type="button" value="ok" class="primary">套用</button></div></div>';
    d.querySelector('button[value=no]').onclick = function () { d.close(); };
    d.querySelector('button[value=ok]').onclick = function () {
      d.close();
      d.querySelectorAll('[data-p]').forEach(function (el) {
        var ks = el.dataset.p.split('.'), it = items[+ks.shift()], v = el.type === 'checkbox' ? el.checked : el.value;
        if (el.dataset.t === 'n') { v = +v; if (isNaN(v)) return; }
        if (!ks.length) { it.v = v; return; }
        var o = it.v; ks.slice(0, -1).forEach(function (k) { o = o[k]; }); o[ks[ks.length - 1]] = v;
      });
      var sec = document.getElementById(ed.id); if (sec) collect(sec);
      items.forEach(function (it) { setR(ref(it.p), it.v); });
      rerender();
    };
    d.showModal();
  }

  // ---------- 🏷️ 小標籤（先練、之後…）：點一下改字、換顏色 ----------
  var TAGC = [['go', '橘'], ['later', '藍'], ['c-green', '綠'], ['c-red', '紅'], ['c-purple', '紫'], ['low', '灰'], ['far', '虛線框']];
  function tagify(sec) {
    sec.querySelectorAll('.bf-tag, [data-etagv]').forEach(function (t) {
      if (!t.closest('[data-tk]') && !t.hasAttribute('data-etag') && !t.hasAttribute('data-etagv')) return;   // 程式算出來、沒地方存的標籤不給改
      t.contentEditable = 'false'; t.classList.add('pe-tag'); t.title = '點一下改標籤的字和顏色';
    });
  }
  function tagColor(t) { var c = TAGC.filter(function (x) { return t.classList.contains(x[0]); })[0]; return c ? c[0] : 'go'; }
  function tagForm(sec, t) {
    var d = document.getElementById('peDlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'peDlg'; document.body.appendChild(d); }
    var col = tagColor(t), fixed = t.closest('[data-tk]');
    d.innerHTML = '<div class="dlg pe"><h3>🏷️ 改標籤</h3>' +
      '<label class="pe-f"><span>標籤上的字</span><input data-tag="txt" value="' + esc(t.textContent.trim()) + '"></label>' +
      '<div class="pe-f"><span>顏色</span><div class="pe-tagc">' + TAGC.map(function (c) {
        return '<label><input type="radio" name="peTagC" value="' + c[0] + '"' + (c[0] === col ? ' checked' : '') + '><span class="bf-tag ' + c[0] + '">' + c[1] + '</span></label>';
      }).join('') + '</div></div>' +
      '<p class="muted small">改完按「套用」先看效果，最後還是要按區塊上的「💾 存檔」。</p>' +
      '<div class="dlg-row">' + (fixed ? '<button type="button" value="del" class="ghost">🗑️ 刪掉這個標籤</button>' : '<button type="button" value="auto" class="ghost" title="回到網站自動給的字和顏色">↩️ 用原本自動的</button>') +
      '<span class="grow"></span><button type="button" value="no" class="ghost">取消</button><button type="button" value="ok" class="primary">套用</button></div></div>';
    function done(fn) { return function () { d.close(); fn(); }; }
    d.querySelector('button[value=no]').onclick = function () { d.close(); };
    var del = d.querySelector('button[value=del]'), auto = d.querySelector('button[value=auto]');
    if (del) del.onclick = done(function () { t.remove(); });
    var vp = t.dataset.etagv;   // 標籤值直接存在這個路徑（例 Buff 機「第 1 隻」＝no.Hero.p1），路徑不存在就建立
    function setV(v) { var r = ref(vp), o = window[r.g]; r.k.slice(0, -1).forEach(function (k) { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; }); if (v) o[r.k[r.k.length - 1]] = v; else delete o[r.k[r.k.length - 1]]; }
    if (auto) auto.onclick = done(function () { collect(sec); if (vp) setV(null); else { var o = getR(ref(t.dataset.etag)); if (o) delete o.tag; } rerender(); });
    d.querySelector('button[value=ok]').onclick = done(function () {
      var txt = d.querySelector('[data-tag=txt]').value.trim() || '標籤', c = (d.querySelector('input[name=peTagC]:checked') || {}).value || 'go';
      if (fixed) { t.textContent = txt; t.className = 'bf-tag ' + c + ' pe-tag'; return; }
      collect(sec); if (vp) setV([txt, c]); else { var o = getR(ref(t.dataset.etag)); if (o) o.tag = [txt, c]; } rerender();
    });
    d.showModal();
  }

  function refresh() { var s = ed && document.getElementById(ed.id); if (s) collect(s); rerender(); }
  // 頁面自己的按鈕（例 Buff 機技能步驟 ＋／✕）：先 collect 收字，改完資料再 redraw（不再收一次，避免位置錯開）
  function collectNow() { var s = ed && document.getElementById(ed.id); if (s) collect(s); }
  window.PageEdit = { mount: mount, refresh: refresh, collect: collectNow, redraw: function () { rerender(); }, _ref: ref, _clean: clean, _state: function () { return ed; } };
})();
