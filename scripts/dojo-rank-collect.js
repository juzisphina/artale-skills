// 在瀏覽器打開 https://rank.artale.live/dojo 之後，把整個檔案貼進該頁執行（例如內建瀏覽器的 javascript_tool）。
// 一頁一頁慢慢讀第 SEASON 季的個人／組隊排行榜（每頁間隔 0.6 秒），算好統計，最後回傳一串 JSON 文字。
// 把回傳的 JSON 存成 tmp/rank.json，再跑：node scripts/dojo-rank.js ../../tmp/rank.json
(async function () {
  var SEASON = '2';
  // SvelteKit 的 __data.json 是 devalue 格式：陣列裡的數字是指向其他位置的索引
  function dv(d) {
    var memo = {};
    function h(i) {
      if (i === -1) return undefined; if (i < 0) return null; if (i in memo) return memo[i];
      var v = d[i];
      if (Array.isArray(v)) { var a = []; memo[i] = a; v.forEach(function (x) { a.push(h(x)); }); return a; }
      if (v && typeof v === 'object') { var o = {}; memo[i] = o; for (var k in v) o[k] = h(v[k]); return o; }
      memo[i] = v; return v;
    }
    return h(0);
  }
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var A = { solo: [], party: [] }, updated = '';
  for (var m of ['solo', 'party']) {
    for (var p = 1; p <= 30; p++) {
      var res = await fetch('/dojo/__data.json?mode=' + m + '&season=' + SEASON + '&page=' + p);
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + m + ' p' + p);
      var D = dv((await res.json()).nodes[1].data);
      if (p === 1) { A[m].push.apply(A[m], D.topThree || []); updated = updated || String(D.updatedAt || ''); }
      var L = m === 'solo' ? D.players : D.parties;
      if (!L || !L.length) break;
      A[m].push.apply(A[m], L);
      if (p >= D.pagination.totalPages) break;
      await wait(600);
    }
  }
  function q(a, x) { a = a.slice().sort(function (u, v) { return u - v; }); return a[Math.min(a.length - 1, Math.floor(x * (a.length - 1) + 0.5))]; }
  function per(list) {
    var fl = {}, o = {};
    list.forEach(function (p) { (p.floorRecords || []).forEach(function (r) { (fl[r.floor] = fl[r.floor] || []).push(r.timeSec); }); });
    for (var f in fl) o[f] = [fl[f].length, q(fl[f], 0.5), q(fl[f], 0.9)];
    return o;
  }
  var solo = A.solo.filter(function (p, i, s) { return s.findIndex(function (x) { return x.nickname === p.nickname; }) === i; });
  var party = A.party.filter(function (p, i, s) { return s.findIndex(function (x) { return x.rank === p.rank; }) === i; });
  var jobs = {};
  solo.forEach(function (p) { (jobs[p.job] = jobs[p.job] || []).push(p); });
  var lvMin = Math.min.apply(null, solo.map(function (p) { return p.level; }));
  var lvb = [[lvMin, 179], [180, 189], [190, 200]].filter(function (b) { return b[0] <= b[1]; }).map(function (b) {
    var a = solo.filter(function (p) { return p.level >= b[0] && p.level <= b[1]; });
    return [b[0] + '–' + b[1], a.length, a.length ? q(a.map(function (p) { return p.clearTimeSec; }), 0.5) : 0];
  }).filter(function (b) { return b[1]; });
  var times = solo.map(function (p) { return p.clearTimeSec; });
  return JSON.stringify({
    updated: new Date().toISOString().slice(0, 10), season: SEASON, source: updated,
    solo: {
      n: solo.length, top: Math.max.apply(null, solo.map(function (p) { return p.maxFloor; })),
      lv: [lvMin, q(solo.map(function (p) { return p.level; }), 0.5)],
      clear: [Math.min.apply(null, times), q(times, 0.5), Math.max.apply(null, times)],
      floors: per(solo), lvb: lvb,
      jobs: Object.keys(jobs).map(function (k) {
        var a = jobs[k], t = a.map(function (p) { return p.clearTimeSec; });
        return [k, a.length, Math.min.apply(null, a.map(function (p) { return p.level; })), Math.min.apply(null, t), q(t, 0.5)];
      }).sort(function (a, b) { return b[1] - a[1]; })
    },
    party: {
      n: party.length,
      list: party.map(function (p) { return [p.maxFloor, p.clearTimeSec, [p.leader].concat(p.members || []).map(function (x) { return x.job + ' ' + x.level; })]; })
        .sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }),
      floors: per(party)
    }
  });
})();
