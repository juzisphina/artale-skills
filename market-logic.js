// 💰 囤貨記帳：資料處理核心（不碰畫面，check.js 會測）
// 記錄只存在玩家自己的瀏覽器：{ v:1, deals:[成交], snaps:[掛單截圖] }
//   deal = { item, t:'2026-12-05 22:25', unit, qty, code, added }
//   snap = { item, at:毫秒, rows:[{ unit, qty, left, code }] }
(function (root) {
  // 「6,499,999」「(649萬 9,999)」「649萬」「1億2,000萬」「22E」「885W」→ 數字
  function num(s) {
    if (typeof s === 'number') return isFinite(s) ? Math.round(s) : NaN;
    if (s == null) return NaN;
    var t = String(s).replace(/[()（）\s,，楓幣元]/g, '').replace(/[Ee]$/, '億').replace(/[Ww]$/, '萬');
    if (!t) return NaN;
    if (/^\d+(\.\d+)?$/.test(t)) return Math.round(+t);
    var m = t.match(/^(?:(\d+(?:\.\d+)?)億)?(?:(\d+(?:\.\d+)?)萬)?(\d+)?$/);
    if (!m || !(m[1] || m[2] || m[3])) return NaN;
    return Math.round((+(m[1] || 0)) * 1e8 + (+(m[2] || 0)) * 1e4 + (+(m[3] || 0)));
  }

  // 跟遊戲一樣的寫法：6499999 → 649萬 9,999；130000000 → 1億 3,000萬
  function fmt(n) {
    if (!isFinite(n)) return '—';
    n = Math.round(n);
    var yi = Math.floor(n / 1e8), wan = Math.floor((n % 1e8) / 1e4), rest = n % 1e4, out = [];
    if (yi) out.push(yi + '億');
    if (wan) out.push(wan.toLocaleString('en-US') + '萬');
    if (rest || !out.length) out.push(rest.toLocaleString('en-US'));
    return out.join(' ');
  }

  function cleanName(s) {
    return String(s || '').replace(/％/g, '%').replace(/\s+/g, '').trim();
  }
  // 成交時間統一成「2026-12-05 22:25」
  function cleanTime(s) {
    var m = String(s || '').match(/(\d{4})[-\/.年](\d{1,2})[-\/.月](\d{1,2})日?\s*(\d{1,2}):(\d{2})/);
    if (!m) return '';
    function p(x) { return ('0' + x).slice(-2); }
    return m[1] + '-' + p(m[2]) + '-' + p(m[3]) + ' ' + p(m[4]) + ':' + m[5];
  }

  // AI 讀出來的東西 → 檢查過的資料。page：'deals'（市價＝成交）或 'asks'（查詢＝掛單）
  function clean(ai) {
    var out = { page: ai && ai.page === 'asks' ? 'asks' : 'deals', item: cleanName(ai && ai.item), rows: [], warn: [] };
    ((ai && ai.rows) || []).forEach(function (r, i) {
      var qty = num(r.qty), total = num(r.total), unit = num(r.unit);
      if (!(qty >= 1)) qty = 1;
      if (!(unit > 0) && total > 0) unit = Math.round(total / qty);
      if (!(unit > 0)) { out.warn.push('第 ' + (i + 1) + ' 列讀不到價格，已略過'); return; }
      // 總價 ≈ 單價 × 數量（遊戲會四捨五入，容許差一點）
      if (total > 0 && Math.abs(total - unit * qty) > qty + 1) out.warn.push('第 ' + (i + 1) + ' 列：總價 ' + fmt(total) + ' ≠ 單價 ' + fmt(unit) + ' × ' + qty + '，請對一下');
      var row = { unit: unit, qty: qty, code: String(r.code || '').trim(), item: cleanName(r.item) || out.item };
      if (out.page === 'deals') {
        row.t = cleanTime(r.time);
        if (!row.t) out.warn.push('第 ' + (i + 1) + ' 列讀不到成交時間');
      } else row.left = String(r.time || '').trim();
      out.rows.push(row);
    });
    if (!out.item && out.rows[0]) out.item = out.rows[0].item;
    if (!out.item) out.warn.push('讀不到道具名字，請自己填');
    return out;
  }

  function empty() { return { v: 1, deals: [], snaps: [] }; }
  function dealKey(d) { return [d.item, d.t, d.code, d.unit, d.qty].join('|'); }

  // 存進記錄：同一筆成交截兩次只記一次
  function merge(store, parsed, now) {
    var res = { added: 0, dup: 0 };
    if (parsed.page === 'deals') {
      var seen = {};
      store.deals.forEach(function (d) { seen[dealKey(d)] = 1; });
      parsed.rows.forEach(function (r) {
        var d = { item: r.item || parsed.item, t: r.t, unit: r.unit, qty: r.qty, code: r.code, added: now };
        if (!d.t) return;
        var k = dealKey(d);
        if (seen[k]) { res.dup++; return; }
        seen[k] = 1; store.deals.push(d); res.added++;
      });
    } else if (parsed.rows.length) {
      store.snaps.push({ item: parsed.item, at: now, rows: parsed.rows.map(function (r) { return { unit: r.unit, qty: r.qty, left: r.left, code: r.code }; }) });
      res.added = parsed.rows.length;
    }
    return res;
  }

  function median(a) {
    if (!a.length) return NaN;
    var s = a.slice().sort(function (x, y) { return x - y; }), h = s.length >> 1;
    return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
  }
  function timeMs(t) {
    var m = String(t).match(/(\d+)-(\d+)-(\d+) (\d+):(\d+)/);
    return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) - TW : NaN;
  }
  // 遊戲顯示台灣時間（UTC+8）：不管玩家電腦設在哪個時區，都用台灣時間顯示
  var TW = 8 * 36e5;
  function twTime(ms) {
    var d = new Date(ms + TW);
    function p(x) { return ('0' + x).slice(-2); }
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
  }

  // 一個道具的統計：最近 days 天的成交（每張算一次）、最新一次截到的最低掛單、跟平常比便宜/貴幾 %
  function stats(store, item, now, days) {
    days = days || 7;
    var from = now - days * 864e5;
    var deals = store.deals.filter(function (d) { return d.item === item; });
    var recent = deals.filter(function (d) { var ms = timeMs(d.t); return !(ms < from); });
    var units = [];
    recent.forEach(function (d) { for (var i = 0; i < Math.min(d.qty, 50); i++) units.push(d.unit); });
    var snaps = store.snaps.filter(function (s) { return s.item === item; }).sort(function (a, b) { return a.at - b.at; });
    var last = snaps[snaps.length - 1];
    var floor = last ? Math.min.apply(null, last.rows.map(function (r) { return r.unit; })) : NaN;
    var mid = median(units);
    var diff = isFinite(floor) && isFinite(mid) ? floor / mid - 1 : NaN;
    var sig = 'none';
    if (isFinite(diff)) sig = diff <= -0.03 ? 'buy' : diff >= 0.03 ? 'sell' : 'flat';
    var lastDeal = deals.map(function (d) { return d.t; }).sort().pop() || '';
    return {
      item: item, dealCount: recent.length, pieces: units.length, allDeals: deals.length,
      min: units.length ? Math.min.apply(null, units) : NaN, max: units.length ? Math.max.apply(null, units) : NaN,
      median: mid, floor: floor, floorAt: last ? last.at : 0, snapCount: snaps.length,
      diff: diff, sig: sig, lastDeal: lastDeal,
      latest: Math.max(timeMs(lastDeal) || 0, last ? last.at : 0, deals.reduce(function (m, d) { return Math.max(m, d.added || 0); }, 0))
    };
  }
  function items(store) {
    var seen = {}, out = [];
    store.deals.concat(store.snaps).forEach(function (x) { if (!seen[x.item]) { seen[x.item] = 1; out.push(x.item); } });
    return out;
  }

  // 匯入：檢查格式，合併進現有記錄（成交不重複）
  function importInto(store, data) {
    if (!data || !Array.isArray(data.deals) || !Array.isArray(data.snaps)) throw new Error('檔案格式不對');
    var res = { deals: 0, snaps: 0 }, seen = {}, seenS = {};
    store.deals.forEach(function (d) { seen[dealKey(d)] = 1; });
    store.snaps.forEach(function (s) { seenS[s.item + '|' + s.at] = 1; });
    data.deals.forEach(function (d) {
      if (!d || !d.item || !(d.unit > 0) || !d.t) return;
      var k = dealKey(d); if (seen[k]) return;
      seen[k] = 1; store.deals.push({ item: cleanName(d.item), t: cleanTime(d.t) || d.t, unit: num(d.unit), qty: num(d.qty) || 1, code: String(d.code || ''), added: d.added || 0 }); res.deals++;
    });
    data.snaps.forEach(function (s) {
      if (!s || !s.item || !Array.isArray(s.rows) || seenS[s.item + '|' + s.at]) return;
      seenS[s.item + '|' + s.at] = 1; store.snaps.push(s); res.snaps++;
    });
    return res;
  }

  // 給 AI 的說明＋要它回傳的格式
  var PROMPT =
    '這是 Artale（楓之谷懷舊版，台服）拍賣場的截圖。請把表格逐列讀出來，只回 JSON。\n' +
    '- 上方分頁「市價」被選中（藍色）＝成交記錄：最右欄是成交時間（例如 2026-12-05 22:25），page 填 "deals"。\n' +
    '- 上方分頁「查詢」被選中＝目前掛單：最右欄是「剩下時間」（例如 47小時 43分），page 填 "asks"。\n' +
    '- 每一列：道具名字、數量（圖示左下角的小數字，沒有就 1）、價錢（總價）、每個價錢（單價）、最右欄的時間、時間下面那串英數字代碼。\n' +
    '- 價錢照大的那行數字抄（例如 6,499,999），不要抄括號裡的「萬」寫法。\n' +
    '- 不要讀左邊搜尋欄、上方的楓幣餘額或角色名字。看不清楚的欄位留空字串，不要猜。';
  var SCHEMA = {
    type: 'OBJECT',
    properties: {
      page: { type: 'STRING', enum: ['deals', 'asks'] },
      item: { type: 'STRING' },
      rows: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: { item: { type: 'STRING' }, qty: { type: 'STRING' }, total: { type: 'STRING' }, unit: { type: 'STRING' }, time: { type: 'STRING' }, code: { type: 'STRING' } },
          required: ['item', 'qty', 'total', 'unit', 'time', 'code']
        }
      }
    },
    required: ['page', 'item', 'rows']
  };

  root.MK = { num: num, fmt: fmt, clean: clean, empty: empty, merge: merge, stats: stats, items: items, importInto: importInto, median: median, timeMs: timeMs, twTime: twTime, PROMPT: PROMPT, SCHEMA: SCHEMA };
})(typeof window !== 'undefined' ? window : globalThis);
