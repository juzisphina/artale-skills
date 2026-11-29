// 用排行榜統計（scripts/dojo-rank-collect.js 在瀏覽器跑出來的 JSON）更新 data/dojo.js 的 DOJO.progress。
// 用法：node scripts/dojo-rank.js <rank.json>
// 只改 progress，其他（BOSS、要注意、紀錄…）原樣保留；檔案格式跟網站管理員存檔一樣。
const fs = require('fs'), path = require('path'), vm = require('vm');

const FILE = path.join(__dirname, '..', 'data', 'dojo.js');

function build(OUT) {
  const S = OUT.solo, T = OUT.party;
  if (!S || !S.n || !S.floors || !T || !T.floors) throw new Error('排行榜資料不完整');
  const pick = (fl, list) => list.filter(f => fl[f]).map(f => [f, ...fl[f]]);
  const stops = {};
  T.list.forEach(x => { stops[x[0]] = (stops[x[0]] || 0) + 1; });
  return {
    updated: OUT.updated,
    solo: {
      n: S.n, top: S.top, lv: S.lv, clear: S.clear, lvb: S.lvb, jobs: S.jobs,
      checks: pick(S.floors, [10, 20, 30, 33, 35, 36, 37, 39, 43, 44, 45, 46, 47])
    },
    party: {
      n: T.n,
      best: T.list.slice(0, 5),
      checks: pick(T.floors, [10, 20, 30, 33, 34, 35, 36, 37, 39, 40, 42, 43, 44, 45, 46, 47]),
      stop: Object.keys(stops).map(f => [+f, stops[f]]).sort((a, b) => a[0] - b[0])
    },
    floorSolo: Object.fromEntries(Object.entries(S.floors).map(([f, v]) => [f, v[1]])),
    floorParty: Object.fromEntries(Object.entries(T.floors).map(([f, v]) => [f, [v[0], v[1]]]))
  };
}

function main() {
  const arg = process.argv[2];
  if (!arg) { console.error('用法：node scripts/dojo-rank.js <rank.json>'); process.exit(2); }
  let raw = fs.readFileSync(arg, 'utf8').trim();
  if (raw.startsWith('"')) raw = JSON.parse(raw);          // 被包成字串的 JSON 也接受
  const OUT = JSON.parse(raw);
  const src = fs.readFileSync(FILE, 'utf8'), ctx = { window: {} };
  vm.runInNewContext(src, ctx);
  const D = ctx.window.DOJO;
  if (OUT.season && D.season && !String(D.season.name).includes(OUT.season)) throw new Error('賽季不符：排行榜第 ' + OUT.season + ' 季，網站是 ' + D.season.name);
  const next = build(OUT);
  const before = JSON.stringify(Object.assign({}, D.progress, { updated: '' }));
  const after = JSON.stringify(Object.assign({}, next, { updated: '' }));
  if (before === after) { console.log('排行榜沒有變化，不用更新'); return; }
  D.progress = next;
  fs.writeFileSync(FILE, src.split('\n')[0] + '\nwindow.DOJO = ' + JSON.stringify(D, null, 2) + ';\n');
  // 換掉 index.html 的 ?v=，讓大家的瀏覽器拿到新資料
  const IDX = path.join(__dirname, '..', 'index.html');
  fs.writeFileSync(IDX, fs.readFileSync(IDX, 'utf8').replace(/data\/dojo\.js\?v=(\d+)/, (m, n) => 'data/dojo.js?v=' + (+n + 1)));
  console.log('已更新：單刷 ' + next.solo.n + ' 人，組隊 ' + next.party.n + ' 隊，組隊最遠 ' + (next.party.best[0] || [0])[0] + ' 層');
}

if (require.main === module) main();
module.exports = { build };
