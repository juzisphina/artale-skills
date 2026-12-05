// 🍊 羅朱跳台：推理核心（不碰畫面，check.js 會測）
// 規則：每一層 4 個人（顏色 0~3）的正確格子（0~3）都不一樣 → 這一層的答案是 4 的一個排列。
// 每個顏色在這層的資料：ok = 跳對的格子（-1＝還不知道），bad = 摔過的格子（位元：1<<格子）。
(function (root) {
  var PERMS = [];
  (function gen(a, used) {
    if (a.length === 4) { PERMS.push(a.slice()); return; }
    for (var c = 0; c < 4; c++) if (!(used & (1 << c))) { a.push(c); gen(a, used | (1 << c)); a.pop(); }
  })([], 0);

  // 這一層還可能的答案（排列）
  function consistent(ok, bad) {
    return PERMS.filter(function (pm) {
      for (var p = 0; p < 4; p++) {
        if (ok[p] >= 0 && pm[p] !== ok[p]) return false;
        if (bad[p] & (1 << pm[p])) return false;
      }
      return true;
    });
  }

  // 每個顏色在每一格的機率（0~1）。沒有任何可能（標記互相矛盾）時 bad=true。
  function probs(ok, bad) {
    var ps = consistent(ok, bad), out = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    ps.forEach(function (pm) { for (var p = 0; p < 4; p++) out[p][pm[p]] += 1 / ps.length; });
    return { p: out, n: ps.length, broken: ps.length === 0 };
  }

  // 推得出來的答案：某顏色只剩一格可能 → 那格（-1＝還不確定）
  function sure(ok, bad) {
    var r = probs(ok, bad);
    return r.p.map(function (row) { for (var c = 0; c < 4; c++) if (row[c] > 0.999) return c; return -1; });
  }

  // 建議這個顏色下一跳：機率最高的格子，一樣高就挑號碼小的（全隊都照「先跳最小號」最不會撞）
  function suggest(ok, bad, p) {
    var r = probs(ok, bad);
    if (r.broken || ok[p] >= 0) return -1;
    var best = -1;
    for (var c = 0; c < 4; c++) if (r.p[p][c] > 0.0001 && (best < 0 || r.p[p][c] > r.p[p][best] + 1e-9)) best = c;
    return best;
  }

  root.RJ = { PERMS: PERMS, consistent: consistent, probs: probs, sure: sure, suggest: suggest };
})(typeof window !== 'undefined' ? window : globalThis);
