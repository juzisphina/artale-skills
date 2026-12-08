// npm run check：檢查所有推薦加點都符合遊戲規則，並測試自由配點模擬器的規則
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = vm.createContext({ window: {} });
const files = ['data/classes.js', 'data/builds.js'].concat(fs.readdirSync(path.join(root, 'data/skills')).map(f => 'data/skills/' + f));
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
const { SKILLS_BY, BUILDS, CLASSES } = ctx.window;
const E = require(path.join(root, 'engine.js'));
let fail = 0;
const ok = (c, msg) => { if (!c) { fail++; console.log('  ✗ ' + msg); } };

for (const c of CLASSES) for (const v of c.vers) for (const b of ['burn', 'save']) {
  const cls = SKILLS_BY[c.key][v], build = BUILDS[c.key] && BUILDS[c.key][v] && BUILDS[c.key][v][b];
  if (!cls || !build) { ok(false, `${c.key}/${v}/${b}: 缺資料`); continue; }
  const idx = E.index(cls), swap = {};
  for (const k in (c.swap || {})) if (idx[k] && idx[c.swap[k]]) { swap[k] = c.swap[k]; swap[c.swap[k]] = k; }
  for (const weapon of c.weapon ? ['a', 'b'] : ['-']) {
    const before = fail;
    const tag = `${c.key}/${v}/${b}${weapon !== '-' ? '/' + weapon : ''}`;
    const vr = E.validate(cls, build.steps, weapon === 'b' ? swap : null, build.maxLv), r = vr.sim;
    vr.errors.forEach(e => ok(false, tag + ': ' + e));
    for (const k of ['title', 'summary', 'pros', 'cons', 'potion']) ok(build[k] != null && build[k] !== '', tag + ': 缺少 ' + k);
    const at = L => E.stageSums(cls, E.levelsAt(r.log, L));
    const s200 = at(200), used = s200.slice(1).reduce((a, x) => a + x, 0);
    console.log(`${fail > before ? '✗' : '✓'} ${tag}  Lv200 用 ${used}/${E.mainSp(cls, 200)}  4轉:${s200[4]}  步驟:${r.steps.length}`);
  }
}

// 技能資料（網站上管理員可以改）：每一級都有效果、前置技能存在且要求不超過它的最高等級
{ const bad = [];
  for (const key in SKILLS_BY) for (const v in SKILLS_BY[key]) {
    const cls = SKILLS_BY[key][v], idx = E.index(cls);
    cls.stages.forEach(st => st.skills.forEach(s => {
      if (!(s.max >= 1) || !Array.isArray(s.lv) || s.lv.length !== s.max) bad.push(`${key}/${v}/${s.name}: 效果 ${s.lv && s.lv.length} 行 ≠ 最高 ${s.max} 級`);
      if (!(s.req >= 1 && s.req <= 200)) bad.push(`${key}/${v}/${s.name}: 需求等級 ${s.req}`);
      for (const p in (s.pre || {})) if (!idx[p] || !(s.pre[p] >= 1 && s.pre[p] <= idx[p].skill.max)) bad.push(`${key}/${v}/${s.name}: 前置 ${p} ${s.pre[p]} 級不合理`);
    }));
  }
  ok(!bad.length, '技能資料格式' + (bad.length ? '：' + bad.slice(0, 10).join('、') : ''));
  if (!bad.length) console.log('✓ 技能資料：每一級都有效果、前置都合理'); }

// 模擬器規則
const P = SKILLS_BY.Paladin.old;
ok(E.mainSp(P, 30) === 62 && E.mainSp(P, 200) === 576, 'Paladin SP 公式');
ok(E.mainSp(SKILLS_BY.Bishop.old, 30) === 68, 'Bishop SP 公式');
let cur = {};
ok(E.whyNotAdd(P, cur, 30, 'swordMastery') === 'gate', '1 轉沒點滿不能點 2 轉');
ok(E.whyNotAdd(P, cur, 20, 'swordMastery') === 'lv', '等級不到不能點 2 轉');
ok(E.whyNotAdd(P, cur, 20, 'powerStrike') === 'pre', '前置技能');
ok(E.whyNotAdd(P, { slashBlast: 1 }, 10, 'powerStrike') === 'sp', '沒點數');
cur = { hpRecovery: 16, hpBoost: 10, hpRestore: 8, ironBody: 20, slashBlast: 7 };
ok(E.whyNotAdd(P, cur, 30, 'swordMastery') === null, '1 轉點 61 後可點 2 轉');
cur.swordMastery = 5; cur.swordBooster = 1;
ok(E.whyNotRemove(P, cur, 'swordMastery') === 'dep', '降前置會擋');
ok(E.whyNotRemove(P, cur, 'slashBlast') === 'gate', '降 1 轉會讓 2 轉失效要擋');
ok(E.whyNotAdd(P, { b_recovery: 3, b_nimbleFeet: 3 }, 15, 'b_snailThrow') === 'sp', '新手只有 6 點');

// 武陵道場資料與停層計算
const dctx = vm.createContext({ window: {} });
for (const f of ['data/dojo.js', 'dojo.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), dctx);
const DJ = dctx.window.DOJO, DM = dctx.window.Dojo;
for (const f of ['app.js', 'admin.js', 'dojo.js', 'engine.js', 'pageedit.js']) { try { new vm.Script(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { ok(false, f + ' 語法錯誤：' + e.message); } }
{ const tctx = vm.createContext({ window: {} }); vm.runInContext(fs.readFileSync(path.join(root, 'data/text.js'), 'utf8'), tctx);
  const PT = tctx.window.PAGETEXT; ok(PT && typeof PT === 'object' && Object.values(PT).every(v => typeof v === 'string' && !/<script|on\w+=/i.test(v)), '網站上改過的說明文字（data/text.js）格式正確、沒有程式碼'); }
{ // Buff 機攻略：分身代號存在、技能配點的技能名稱和等級對得上技能資料
  const gc = vm.createContext({ window: {} }); vm.runInContext(fs.readFileSync(path.join(root, 'data/buff.js'), 'utf8'), gc);
  const BG2 = gc.window.BUFFGUIDE, bad = [];
  (BG2.guides || []).forEach(g => {
    if (!BG2.alts[g.alt]) bad.push(g.id + ' 分身代號 ' + g.alt);
    const sc = vm.createContext({ window: {} }); vm.runInContext(fs.readFileSync(path.join(root, 'data/skills/' + g.cls + '.js'), 'utf8'), sc);
    const max = {}; (function walk(o) { if (!o || typeof o !== 'object') return; if (o.name && o.max) max[o.name] = Math.max(max[o.name] || 0, o.max); Object.values(o).forEach(walk); })(sc.window.SKILLS_BY[g.cls]);
    g.skills.forEach(k => k.ways.forEach(w => w.w.forEach(t => { const m = t.match(/^(.+?)\((\d+)\)$/); if (m && !(max[m[1]] >= +m[2])) bad.push(g.id + '：' + t); })));
    if (!g.route.length || !g.facts.length) bad.push(g.id + ' 沒有路線或重點');
  });
  ok(!bad.length, 'Buff 機攻略 ' + (BG2.guides || []).length + ' 隻：技能名稱、等級都對得上' + (bad.length ? '（' + bad.join('、') + '）' : '')); }
ok(DJ.floors.length === 47 && DJ.floors.every((x, i) => x.f === i + 1 && x.solo > 0 && x.party > 0), '道場 47 層連號且都有分數');
const dc = DM.cumulative(DJ.floors, 'solo');
ok(dc[36] === 274 && dc[47] === 627, '道場個人累計分數（36 層 274、47 層 627）');
ok(DM.cumulative(DJ.floors, 'party')[47] === 557, '道場組隊累計分數（47 層 557）');
ok(DM.parseLeft('44:26') > 44.43 && DM.parseLeft('44:26') < 44.44 && DM.parseLeft('abc') === null && DM.parseLeft('61:00') === null, '計時器時間解析');
const dp = DM.plan(DJ.floors, 'solo', [{ floor: 34, left: '47:00' }, { floor: 36, left: '44:26' }, { floor: 38, left: '38:32' }], 1, 60);
ok(dp.list.length === 3 && dp.best.floor === 34 && Math.abs(dp.list[0].rate - 233 / 14) < 1e-9, '停層計算：選每分鐘分數最高的樓層');
ok(DM.nextBelt(DJ.belts, 5359).pts === 8500 && DM.nextBelt(DJ.belts, 9000) === null, '下一條腰帶');
ok(DJ.bosses.length >= 10 && DJ.bosses.every(b => b.name && b.s1 > 0), '道場 BOSS 招式資料');
ok(DJ.floors.every(x => x.boss) && DJ.floors[43].boss === '拉圖斯' && DJ.floors[46].boss === '武公', '道場 47 層都有 BOSS');
ok(DJ.records.length === 0 || DJ.records.every(r => !/主教/.test(r.cls) || r.left !== '44:26'), '道場不放站長個人紀錄');
ok(!DJ.progress && DJ.value && DJ.value.rows.every(r => /^[物魔]$/.test(r.type) && r.atk > 0 && r.floor >= 1 && r.floor <= 47 && r.min > 0), '道場性價比回報資料格式');
const bt = DM.avgByTier(DJ);
const t45 = bt.find(g => g.tier.name === '物理 4000～5000');
ok(bt.length >= 6 && t45 && t45.n === 6 && t45.floor === 37 && t45.rate > 1360 && t45.rate < 1370 && DJ.value.rows.every(r => r.season === '第1季' && !/^同一位/.test(r.note)) && !DJ.value.s2.jobs, '性價比：每組取平均（4000～5000：6 人、通常 37 層、平均約 1365 分/時），不放排行榜高手');
console.log('✓ 武陵道場：47 層、累計 ' + dc[47] + ' 分、計算器、性價比 ' + bt.length + ' 組');

// 特殊任務資料：每個任務欄位齊全、圖片檔都存在
const qctx = vm.createContext({ window: {} });
for (const f of ['data/quests.js', 'quests.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), qctx);
const QS = qctx.window.QUESTS;
try { new vm.Script(fs.readFileSync(path.join(root, 'quests.js'), 'utf8')); } catch (e) { ok(false, 'quests.js 語法錯誤：' + e.message); }
ok(Array.isArray(QS) && QS.length >= 1 && new Set(QS.map(q => q.id)).size === QS.length, '任務 id 不重複');
for (const q of QS) {
  ok(/^[a-z0-9-]+$/.test(q.id) && q.name && q.line && q.steps.length >= 3 && q.steps.every(s => !s.img) && q.facts.length && q.who.length && q.stuck.length, q.id + '：任務欄位齊全');
  const imgs = [q.img.split('/').pop(), q.map && q.map.img, q.routeMap && q.routeMap.img].concat(...q.steps.map(s => (s.pics || []).map(p => p.f)), (q.rewards || []).concat(q.cardRewards || []).map(p => p.f), ...(q.spots || []).map(s => [s.img, s.itemImg, s.dropImg]), ...(q.items || []).map(i => [i.icon, i.mat, i.mob]), ...(q.mats || []).map(m => [m.icon, m.mob])).filter(Boolean);
  imgs.forEach(f => ok(fs.existsSync(path.join(root, 'img/quests', q.id, f)), q.id + '：缺圖片 ' + f));
  console.log('✓ 任務 ' + q.name + '：' + q.steps.length + ' 步、' + imgs.length + ' 張圖');
}
const gc = qctx.window.Quests.find('ghost-cape');
ok(gc && gc.spots.length === 3 && gc.spots.find(s => s.drop === '鬼怪披風').item === '蕎麥蒟蒻' && gc.items.every(i => i.need === 2) && gc.spots.every(s => s.x > 0 && s.x < 100 && s.y > 0 && s.y < 100), '鬼怪披風：蒟蒻叫綠鬼掉披風、供品各準備 2 個');

// 道場 47 層每層都有 BOSS 圖
{ const dc = vm.createContext({ window: {} }); vm.runInContext(fs.readFileSync(path.join(root, 'data/dojo.js'), 'utf8'), dc);
  const FL = dc.window.DOJO.floors; ok(FL.length === 47 && FL.every(f => f.img && fs.existsSync(path.join(root, f.img))), '道場 47 層 BOSS 圖都在'); }
// 練等比較：任務百分比、等級段總經驗要跟升級經驗表一致
const xctx = vm.createContext({ window: {} });
for (const f of ['data/exp.js', 'data/expmaps.js', 'exp.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), xctx);
const XG = xctx.window.EXPGUIDE;
// 升級經驗表（升下一級所需），只放用得到的等級
const NEED = { 10: 1716, 12: 3216, 15: 7050, 20: 20216, 25: 47216, 30: 95700, 33: 138666, 35: 174216, 36: 194832, 37: 216600, 40: 294216, 45: 468450, 71: 2175973, 77: 2996910, 50: 709716, 55: 926689, 58: 1087536, 60: 1209994, 62: 1346242, 64: 1497832, 65: 1579913, 70: 2062925, 75: 2693603 };
const CUM = { 10: 3347, 21: 97841, 35: 1169783, 55: 10810993, 70: 31545355, 71: 33608280, 78: 51585850 };
XG.quests.forEach(q => ok(NEED[q.lv] && Math.round(q.exp / NEED[q.lv] * 100) === q.pct && /^(buy|talk|farm)$/.test(q.get) && (q.get !== 'buy' || q.cost > 0), '經驗任務 ' + q.n + ' 的百分比／取得方式'));
const bandTotal = { '10～21': CUM[21] - CUM[10], '21～35': CUM[35] - CUM[21], '35～55': CUM[55] - CUM[35], '55～70': CUM[70] - CUM[55], '71～78': CUM[78] - CUM[71] };
XG.bands.forEach(b => {
  ok(b.total === bandTotal[b.lv] && b.need === NEED[b.rep], 'Lv ' + b.lv + ' 總經驗／代表等級');
  const ids = XG.pqs.map(p => p.id);
  ok(b.opts.length >= 1 && b.opts.every(o => (o.k === 'pq' ? ids.includes(o.pq) : o.k === 'field' && ((o.min > 0 && o.max >= o.min) || (o.hp > 0 && o.exp > 0 && o.mlv > 0 && o.acc >= 0 && b.dmg && b.dmg[0] > 0 && b.dmg[1] >= b.dmg[0]))) && (!o.rep || o.need === ({ 52: 789631, 19: 16680 })[o.rep])) && b.opts.some(o => o.k === 'pq') && xctx.window.ExpGuide.fieldOpts(XG, b).length >= 8, 'Lv ' + b.lv + ' 組隊和刷圖都有（刷圖至少 8 張圖可以排）');
});
ok(XG.pqs.every(p => p.base > 0 && p.t[0] > 0 && p.t[1] >= p.t[0]) && XG.pqs.find(p => p.id === 'ppq70').t[1] <= 5 && XG.pqs.find(p => p.id === 'rjpq').base === 210000, '組隊任務一場經驗與時間（金勾大帶小 5 分內、羅朱 21 萬＝1萬+2萬×3+12.5萬+1.5萬）');
const L = XG.lpq, LS = L.stages;
ok(LS.length === 9 && LS.reduce((s, x) => s + x.base, 0) === 41500 && LS.reduce((s, x) => s + x.rec, 0) === 232 && LS[6].base === 5800, '101 各關經驗合計 41500、紀錄團 3 分 52 秒、第 7 關泥人 5800');
const lc = xctx.window.ExpGuide.lpqCalc(XG, 2, 0);
const EG = xctx.window.ExpGuide, EN = EG.NEED;
ok(EN.length === 200 && EN[169] === 405810702 && Object.keys(NEED).every(k => EN[k] === NEED[k]) && EN[19] === 16680 && EN[52] === 789631, '升級經驗表 Lv1～199（Lv169＝405,810,702，跟遊戲內一樣）');
ok(Math.round(EG.readExp('56.43%', 169)) === Math.round(405810702 * 0.5643) && EG.readExp('229,030,839', 169) === 229030839 && isNaN(EG.readExp('abc', 169)), '自己測：經驗可填數字或百分比');
ok(EG.pctNum('0.8') === 0.8 && EG.pctNum('1.5%') === 1.5 && isNaN(EG.pctNum('')) && isNaN(EG.pctNum('a')), '組隊還是單練：% 欄位讀得懂');
const pj2 = EG.project(169, 400000000, 1e6, 60);
ok(pj2.lv === 170 && Math.round(pj2.cur) === 60000000 - 5810702, '自己測：跨等級往後算（多出來的經驗帶到下一級）');
const ppq = XG.bands[3].opts.find(o => o.pq === 'ppq70');
const c3 = EG.calc(XG, XG.bands[3], ppq, { pq: 3, field: 2 }), c1 = EG.calc(XG, XG.bands[3], ppq, { pq: 1, field: 1 });
const fo3 = EG.fieldOpts(XG, XG.bands[3])[0], cd3 = EG.calc(XG, XG.bands[3], fo3, { pq: 3, field: 2 }), cd4 = EG.calc(XG, XG.bands[3], fo3, { pq: 3, field: 4 });
ok(Math.abs(c3.mx - 50) < 1e-9 && Math.abs(c1.mx * 3 - c3.mx) < 1e-9 && c1.off && !c3.off && Math.abs(cd4.mn - cd3.mn * 2) < 1e-9, '倍數：組隊一場固定經驗×倍數、刷圖照倍數換算、1 倍不能大帶小');
{ // 刷圖地圖資料（data/expmaps.js，scripts/pull-exp.js 從怪物圖鑑＋遊戲地圖資料產生）
  const XM = xctx.window.EXPMAPS.maps, byK = {}, mob = (k, n) => (byK[k].mobs.find(x => x.n === n) || {}).c;
  XM.forEach(M => byK[M.k] = M);
  ok(XM.length >= 400 && Object.keys(byK).length === XM.length && XM.every(M => M.n && M.mobs.length && M.mobs.every(x => x.n && x.lv > 0 && x.hp > 0 && x.exp > 0 && x.c >= 0) && (M.est ? M.mobs.every(x => x.c === 0) : M.floor > 0 && M.mobs.some(x => x.c > 0))), '刷圖地圖：400 張以上，每張都有怪物（等級、血、經驗、同時幾隻）');
  ok(mob('dungeon-wild-cargos-area', '魔龍') === 12 && mob('dungeon-wild-cargos-area', '冰獨眼獸') === 15 && mob('victoria-road-golems-temple-ii', '石巨人') === 12 && mob('dungeon-drake-hunting-ground', '青龍') === 22 && mob('victoria-road-remains-tomb-ii', '骷髏士兵') === 1, '刷圖地圖怪物數量跟遊戲一樣（魔龍領土 魔龍 12＋冰獨眼獸 15、石人寺院Ⅱ 石巨人 12、龍族狩獵場 青龍 22、遺跡之墓Ⅱ 骷髏士兵只有 1）');
  ok(Object.keys(XG.mapFix).every(k => byK[k] && Object.keys(XG.mapFix[k].c || {}).every(n => byK[k].mobs.some(x => x.n === n))), '刷圖地圖修正都對得到地圖和怪物');
  { const k = 'dungeon-wild-cargos-area', keep = XG.mapFix[k]; XG.mapFix[k] = { c: { '魔龍': 30 } }; const S2 = EG.mapStats(byK[k], XG); const hid = (XG.mapFix[k] = { hide: true }, EG.fieldOpts(XG, XG.bands[3]).some(o => o.map === k)); if (keep) XG.mapFix[k] = keep; else delete XG.mapFix[k];
    ok(S2.N === 45 && !hid && EG.mapStats(byK[k], XG).N === 27, '管理員改某張圖的怪物數量會重算、勾「隱藏」就不排名；拿掉修正又回到原本'); }
  const S = EG.mapStats(byK['dungeon-wild-cargos-area']), b3 = XG.bands[3], kc = EG.calc(XG, b3, { k: 'field', M: byK['dungeon-wild-cargos-area'] }, { pq: 1, field: 1, cls: '' });
  ok(S.N === 27 && Math.abs(S.hp - (12 * 5500 + 15 * 2000) / 27) < 1e-6 && kc.h === 1 && Math.abs(kc.kl[0] - Math.min(1 / (S.hp / (b3.dmg[0] * 1e4) + (1000 / S.spot / 150) / 60), S.spot * 60 / 8)) < 1e-9 && S.spot === 15 && S.crowd === 5 && Math.abs(kc.mn - kc.kl[0] * S.exp * 10 / 1e4) < 1e-9, '刷圖照整張圖算：平均一隻的血、經驗用每種怪的數量加權；站一個點打：打一群的時間＋走到下一群的時間（怪越密走越少），每分鐘最多＝一個畫面的怪×每 8 秒重生一輪');
}
{ // 選職業：一次打幾隻＝職業這一轉能打幾隻 和 地圖怪多擠取小的
  const keys = (() => { const c = vm.createContext({ window: {} }); vm.runInContext(fs.readFileSync(path.join(root, 'data/classes.js'), 'utf8'), c); return c.window.CLASSES.map(x => x.key); })();
  ok(XG.jobs.length === keys.length && keys.every(k => XG.jobs.some(j => j.k === k)) && XG.jobs.every(j => j.h.length === 3 && j.s.length === 3 && j.h.every(n => n >= 1 && n <= 6)), '練等：17 個職業都有「1～3 轉一次打幾隻」');
  ok(XG.bands.every(b => b.job >= 0 && b.job <= 2), '練等：每段標幾轉');
  const rank = (b, cls) => EG.fieldOpts(XG, b).map(o => EG.calc(XG, b, o, { pq: 1, field: 1, cls })).sort((x, y) => (y.lmn + y.lmx) - (x.lmn + x.lmx));
  const B = XG.bands, top = (bi, cls) => rank(B[bi], cls)[0], st = r => EG.mapStats(r.o.M);
  ok(B.every((b, bi) => rank(b, '').every(r => r.h === 1)), '沒選職業：每張圖都照一次打 1 隻');
  ok(top(0, 'Hero').h === 6 && st(top(0, 'Hero')).crowd >= 5 && top(0, 'NightLord').h === 1, '劍士 1 轉一次打 6 隻 → 第 1 名是怪擠的圖；夜使者 1 轉單體');
  ok(top(2, 'ArchMageIL').h >= 5 && top(2, 'FlameWizard').h >= 5 && top(2, 'NightLord').h === 1, '35～55：冰雷、烈焰巫師二轉一次打一群，夜使者二轉還是單體');
  ok(st(top(3, 'Bishop')).u >= 0.5 && st(top(2, 'Bishop')).u >= 0.5, '主教二轉：群體治癒打不死系，第 1 名是不死系的圖');
  ok(B.every((b, bi) => { const r = rank(b, 'Hero'), lo = +String(b.lv).match(/\d+/g)[0], hi = +String(b.lv).match(/\d+/g)[1]; return r.every(x => st(x).lv >= lo - Math.max(5, Math.round(lo * 0.15)) && st(x).lv <= hi + 5 && !st(x).est); }), '每段只排等級合適、有怪物數量資料的圖');
  { const byK = {}; xctx.window.EXPMAPS.maps.forEach(M => byK[M.k] = M); const b2 = B[2], crab = { k: 'field', M: byK['victoria-road-lorang-and-clang-2'] };
    const il = EG.calc(XG, b2, crab, { pq: 1, field: 1, cls: 'ArchMageIL' }), hero = EG.calc(XG, b2, crab, { pq: 1, field: 1, cls: 'Hero' });
    ok(il.weak && !hero.weak && il.kl[0] > hero.kl[0] * 1.2, '屬性：青螃蟹怕雷，冰雷二轉打起來比英雄快（劍士沒有屬性）');
    const W = byK['dungeon-wild-cargos-area'].mobs.find(x => x.n === '魔龍');
    ok(W.acc === 74 && Math.abs(W.dec - 2.67) < 0.01 && EG.accAt(W, 62) === 74 && EG.accAt(W, 52) === Math.ceil(74 + 26.7) && EG.accAt(W, 70) === 74, '命中：魔龍同等級要 74，你每低 1 等多 2.67（52 等要 101）；比魔龍高不會更少');
    const recN = Object.keys(XG.mapFix).filter(k => XG.mapFix[k].rec).length; ok(recN >= 20, '玩家常去的圖有標（' + recN + ' 張）'); }
}
ok(lc[0].exp === 65100 && lc[1].exp === 82500 && lc[2].exp === 124500 && lc[3].min > lc[2].min, '101 四種打法的一場經驗');
// 刷圖估算：怪物經驗（圖鑑）× 2 倍 × 備註寫的「每分鐘打 A～B 隻」× 10 分鐘，要跟 min/max 一致
const MOB = { '菇菇寶貝': 15, '耳罩蜥蜴': 45, '圍巾蜥蜴': 50, '黑肥肥': 42, '火肥肥': 60, '藍菇菇': 32 };
XG.bands.forEach(b => b.opts.forEach(o => {
  const mob = Object.keys(MOB).find(m => o.n.includes(m)), k = (o.note || '').match(/每分鐘打 (\d+)～(\d+) 隻/);
  if (!mob || !k) return;
  const f = n => Math.round(MOB[mob] * 2 * n * 10 / 1000) / 10;
  ok(Math.abs(o.min - f(+k[1])) < 0.06 && Math.abs(o.max - f(+k[2])) < 0.06, 'Lv ' + b.lv + ' ' + o.n + ' 估算＝' + f(+k[1]) + '～' + f(+k[2]) + ' 萬');
}));
// 刷圖地點有寫 map 的，路線圖要存在：圖檔存在、線和標籤都在圖內（新加的地點還沒畫路線圖）
const rctx = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(path.join(root, 'data/exproutes.js'), 'utf8'), rctx);
const XR = rctx.window.EXPROUTES, inside = p => p[0] >= 0 && p[0] <= 100 && p[1] >= 0 && p[1] <= 100;
XG.bands.forEach(b => (b.routes || []).concat(b.opts.filter(o => o.k === 'field').map(o => o.map)).forEach(id => ok(id && XR[id], 'Lv ' + b.lv + ' 路線圖 ' + id + ' 存在')));
Object.keys(XR).forEach(id => {
  const M = XR[id];
  ok(fs.existsSync(path.join(root, 'img/exp', M.img)) && M.lines.every(l => l.p.every(inside)) && M.marks.every(m => inside([m.x, m.y])) && M.ways.length && M.ways.every(w => w.length >= 2), '路線圖 ' + id + '：圖檔、座標、走法');
});
console.log('✓ 練等比較：' + XG.bands.length + ' 段、' + XG.quests.length + ' 個經驗任務、' + Object.keys(XR).length + ' 張路線圖');

// Buff 機：自己就有的技能要跟技能資料一致、圖示存在、解鎖等級＝照點數規則最低幾等點滿
const bctx = vm.createContext({ window: {} });
for (const f of ['data/buff.js', 'buff.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), bctx);
for (const f of ['buff.js', 'app.js']) { try { new vm.Script(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { ok(false, f + ' 語法錯誤：' + e.message); } }
const BG = bctx.window.BUFFGUIDE, BN = new Set(BG.skills.map(s => s.n));
ok(BG.skills.length === 15 && BN.size === 15, 'Buff：15 個祝福技能不重複');
const srcOf = { sin: 'NightLord', berserk: 'Hero', spear: 'DarkKnight', flame: 'FlameWizard', nw: 'NightWalker', cleric: 'Bishop', knight: 'Paladin', buc: 'Buccaneer', bow: 'Bowmaster', pala: 'Paladin' };
for (const s of BG.skills) {
  ok(BG.alts[s.alt] && fs.existsSync(path.join(root, 'img/skills', s.icon + '.png')) && FOR_OK(s.for), 'Buff：' + s.n + ' 分身／圖示／對象');
  const cl = SKILLS_BY[srcOf[s.alt]].new; let si = -1, sk;
  cl.stages.forEach((st, i) => st.skills.forEach(x => { if ((BG.alias[x.name] || x.name) === s.n) { si = i; sk = x; } }));
  if (!sk) { ok(false, 'Buff：' + s.n + ' 在 ' + srcOf[s.alt] + ' 找不到'); continue; }
  const byId = {}; cl.stages[si].skills.forEach(x => byId[x.id] = x); const need = {};
  (function add(x, lv) { need[x.id] = Math.max(need[x.id] || 0, lv); for (const p in (x.pre || {})) if (byId[p]) add(byId[p], x.pre[p]); })(sk, sk.max);
  const P = Object.values(need).reduce((a, b) => a + b, 0), before = si >= 2 ? cl.req[si - 2] : 0;
  let L = sk.req; while (E.mainSp(cl, L) < before + P && L < 200) L++;
  ok(L === s.lv, 'Buff：' + s.n + ' 最低 ' + L + ' 等點滿（資料寫 ' + s.lv + '）');
}
// 管理員在網站上勾的計畫（pick）、列底色（rowc）、標籤顏色要是看得懂的值
const TAGOK = ['go', 'later', 'c-green', 'c-red', 'c-purple', 'low', 'far'];
for (const k in (BG.pick || {})) ok(Array.isArray(BG.pick[k]) && BG.pick[k].every(n => BN.has(n)), 'Buff：pick.' + k + ' 只能是 15 個祝福技能的名字');
for (const k in (BG.rowc || {})) for (const p in BG.rowc[k]) ok(/^p\d+$/.test(p) && TAGOK.concat('none').includes(BG.rowc[k][p]), 'Buff：rowc.' + k + '.' + p + ' 顏色不對');
for (const k in (BG.no || {})) for (const p in BG.no[k]) ok(/^p\d+$/.test(p) && TAGOK.includes(BG.no[k][p][1]), 'Buff：no.' + k + '.' + p + ' 顏色不對');
BG.skills.forEach(s => s.tag && ok(TAGOK.includes(s.tag[1]), 'Buff：' + s.n + ' 標籤顏色不對'));
// 同一隻分身點滿兩個祝福（烈焰巫師：精神強力＋自然力重置）＝最低幾等
for (const id in BG.alts) if (BG.alts[id].combo) {
  const cl = SKILLS_BY[srcOf[id]].new, need = {}, byId = {}; let maxSi = 0;
  cl.stages.forEach(st => st.skills.forEach(x => byId[x.id] = x));
  const names = BG.alts[id].comboOf || BG.skills.filter(s => s.alt === id).map(s => s.n);
  cl.stages.forEach((st, i) => st.skills.forEach(x => { if (names.includes(BG.alias[x.name] || x.name)) { maxSi = Math.max(maxSi, i); (function add(y, lv) { need[y.id] = Math.max(need[y.id] || 0, lv); for (const p in (y.pre || {})) if (byId[p]) add(byId[p], y.pre[p]); })(x, x.max); } }));
  const P = Object.values(need).reduce((a, b) => a + b, 0), before = maxSi >= 2 ? cl.req[maxSi - 2] : 0;
  let L = 10; while (E.mainSp(cl, L) < before + P && L < 200) L++;
  ok(names.length === 2 && L === BG.alts[id].combo, 'Buff：' + id + ' 兩個都點滿最低 ' + L + ' 等（資料寫 ' + BG.alts[id].combo + '）');
}
// 效果欄的數字要跟技能資料最高級一致（神聖祈禱寫 +50%＝資料 150%；精神強力資料空白，對冒險家的精神強化）
{
  const lvTxt = {}; for (const k in SKILLS_BY) for (const v of ['old', 'new']) if (SKILLS_BY[k][v]) SKILLS_BY[k][v].stages.forEach(st => st.skills.forEach(x => { if (x.lv && x.lv.length && x.lv[x.lv.length - 1]) lvTxt[x.name] = x.lv[x.lv.length - 1]; }));
  const nums = { '速度激發': [40, 20], '激勵': [8, 10, 100], '神聖之火': [60], '精神強化': [20], '禦魔陣': [20], '天使祝福': [20], '幸運術': [60], '神聖祈禱': [150, 125], '魔防消除': [10], '防禦消除': [20], '會心之眼': [15, 40], '聖騎士防禦': [20], '最終極速': [300] };
  for (const s of BG.skills) {
    const effN = (s.eff.replace(/（法師屬性魔法 ×1\.1）/, '').match(/\d+/g) || []).map(Number).map(n => s.n === '神聖祈禱' ? n + 100 : n).filter(n => !(s.n === '最終極速' && [1, 2, 20].includes(n)));
    const want = nums[s.n] || [];
    ok(JSON.stringify(effN.slice().sort()) === JSON.stringify(want.slice().sort()) && want.filter(n => !(s.n === '神聖祈禱' && n === 125)).every(n => new RegExp('(^|[^0-9])' + n + '([^0-9]|$)').test(' ' + (lvTxt[s.n] || ''))), 'Buff：' + s.n + ' 效果數字 ' + effN + ' 對技能資料「' + (lvTxt[s.n] || '') + '」');
  }
  // 頁面文字裡用「」提到的技能名稱，都要真的存在（技能資料或祝福名）
  const allNames = new Set(BN); for (const k in SKILLS_BY) for (const v of ['old', 'new']) if (SKILLS_BY[k][v]) SKILLS_BY[k][v].stages.forEach(st => st.skills.forEach(x => allNames.add(x.name)));
  const texts = [].concat(BG.skills.map(s => s.why + s.eff), Object.values(BG.key).flat().map(k => k[1]), fs.readFileSync(path.join(root, 'buff.js'), 'utf8'));
  const bad = new Set(); texts.forEach(tx => (tx.match(/「[^」]{2,8}」/g) || []).forEach(m => { const n = m.slice(1, -1).replace(/^祝福的/, ''); if (/[術擊陣火眼速化力置禦除禱福性劍衝]$/.test(n) && !allNames.has(n) && n !== '女皇的祝福' && n !== '精靈的祝福') bad.add(n); }));
  ok(bad.size === 0, 'Buff：頁面提到的技能都存在（找不到：' + [...bad].join('、') + '）');
}
function BuffKeysAll() { const P = bctx.window.BuffGuide.plan; return CLASSES.every(cl => BG.key[cl.key] && BG.key[cl.key].length) && P(BG, 'NightLord').alts[0].id === 'bow' && P(BG, 'SoulMaster').alts[0].id === 'knight' && P(BG, 'Striker').alts[0].id === 'knight' && P(BG, 'Bishop').alts.length <= 6; }
for (const a in BG.alts) ok(fs.existsSync(path.join(root, 'img/skills', BG.alts[a].icon + '.png')), 'Buff：分身圖示 ' + a);
for (const s of BG.skills) for (const a in (s.nameIn || {})) ok(fs.existsSync(path.join(root, 'img/skills', s.nameIn[a][1] + '.png')) && SKILLS_BY[{ flame: 'FlameWizard', nw: 'NightWalker' }[a]].new.stages.some(st => st.skills.some(x => x.name === s.nameIn[a][0] && x.img === 'img/skills/' + s.nameIn[a][1] + '.png')), 'Buff：' + s.n + ' 在 ' + a + ' 的技能名稱與圖示');
for (const s of BG.skills) for (const o of (s.also || [])) { const st = SKILLS_BY[o.cls].old || SKILLS_BY[o.cls].new; ok(o.why && fs.existsSync(path.join(root, 'img/skills', o.icon + '.png')) && st.stages.some(g => g.skills.some(x => x.name === o.sk && x.img === 'img/skills/' + o.icon + '.png')), 'Buff：' + s.n + ' 的方法 2（' + o.n + '）技能名稱與圖示'); }
function FOR_OK(f) { return /^(all|mage|phys|elem|fpil|hp|boss)$/.test(f); }
for (const k in SKILLS_BY) {
  const cl = SKILLS_BY[k].new || SKILLS_BY[k].old, has = [];
  cl.stages.forEach(st => st.skills.forEach(x => { const nm = BG.alias[x.name] || x.name; if (BN.has(nm)) has.push(nm); }));
  ok(JSON.stringify(has.sort()) === JSON.stringify((BG.own[k] || []).slice().sort()), 'Buff：' + k + ' 自己有的祝福技能 ' + has.join('、'));
}
const bp = bctx.window.BuffGuide.plan(BG, 'Bishop');
ok(BuffKeysAll() && bp.own.length === 2 && bp.alts[0].id === 'knight' && bp.alts[1].id === 'flame' && CLASSES.every(cl => { const ns = bctx.window.BuffGuide.plan(BG, cl.key).alts.map(a => a.sk.map(s => s.n).join()).join(); return !/速度激發.*速度激發/.test(ns) && !bctx.window.BuffGuide.plan(BG, cl.key).alts.some(a => a.id === 'sin' && a.sk.some(s => s.n === '幸運術') && !a.sk.some(s => s.n === '速度激發') && !(BG.own[cl.key] || []).includes('速度激發')); }) && bctx.window.BuffGuide.plan(BG, 'FlameWizard').own.length === 2 && bctx.window.BuffGuide.plan(BG, 'NightLord').alts[0].id === 'bow' && Object.values(BG.key).every(ks => ks.every(k => BN.has(k[0]))) && !bp.alts.some(a => a.id === 'cleric') && bctx.window.BuffGuide.plan(BG, null).alts.length === 4, 'Buff：主教先練魔消再巫師、鏢賊先練眼機、不用練自己有的；通用 4 隻；速度激發不重複（刺客順便拿）');
console.log('✓ Buff 機：' + BG.skills.length + ' 個祝福技能');

// 羅朱跳台推理：每層 4 人答案互不相同
{
  const rctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root, 'rjpq-logic.js'), 'utf8'), rctx);
  const RJ = rctx.RJ, N = [-1, -1, -1, -1], Z = [0, 0, 0, 0], near = (a, b) => Math.abs(a - b) < 1e-9;
  ok(RJ.PERMS.length === 24, '羅朱：24 種排列');
  ok(RJ.probs(N, Z).p.every(r => r.every(x => near(x, 0.25))), '羅朱：什麼都不知道 → 每格 25%');
  let r = RJ.probs([0, 1, -1, -1], Z).p;
  ok(near(r[2][2], 0.5) && near(r[2][3], 0.5) && r[2][0] === 0 && r[2][1] === 0, '羅朱：前 2 人標好 → 第 3 人剩兩格各 50%');
  ok(RJ.sure([0, 1, -1, -1], [0, 0, 1 << 2, 0]).join() === '0,1,3,2', '羅朱：第 3 人在 3 號摔了 → 第 3 人一定 4 號、第 4 人一定 3 號');
  ok(RJ.sure([0, 1, 2, -1], Z)[3] === 3, '羅朱：前 3 人標好 → 第 4 人自動推出');
  ok(RJ.probs([0, 0, -1, -1], Z).broken, '羅朱：兩人標同一格 → 標記矛盾');
  r = RJ.probs(N, [1, 0, 0, 0]).p;
  ok(r[0][0] === 0 && near(r[0][1], 1 / 3) && near(r[1][0], 1 / 3), '羅朱：只知道 1 人在 1 號摔了 → 他剩 3 格各 1/3，別人在 1 號變 1/3');
  ok(RJ.suggest([0, -1, -1, -1], Z, 1) === 1 && RJ.suggest([0, -1, -1, -1], [0, 1 << 1, 0, 0], 1) === 2, '羅朱：建議先跳最小的可能號碼');
  console.log('✓ 羅朱跳台推理：8 個情況');
}

console.log(fail ? `\n${fail} 個問題` : '\n全部通過');
process.exit(fail ? 1 : 0);
