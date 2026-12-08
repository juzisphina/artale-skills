// 練等地圖資料：重新拉一次 → data/expmaps.js
//   node scripts/pull-exp.js
// 怪物（等級、血量、經驗、命中、出現在哪些地圖）＝ artalemaplestory.com 怪物圖鑑
// 地圖中文名＝artalemaplestory.com 各區域地圖頁
// 每張圖幾隻怪、地板多長＝maplestory.io 的舊版楓之谷資料（GMS v62；台北101、西門町用 TMS）
// 怪物圖鑑改了、想加地圖，重跑這支就好；手寫的備註、路線圖在 data/exp.js，不會被蓋掉。
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const UA = { headers: { 'user-agent': 'Mozilla/5.0 (artale-skills data script)' } };
const AM = 'https://www.artalemaplestory.com', MS = 'https://maplestory.io/api';
const REGIONS = ['maple-island', 'victoria-island', 'sleepywood', 'el-nath-mts', 'dead-mine', 'ludus-lake', 'clocktower-lowerfloor', 'aqua-road', 'nautilus', 'ximending', 'taipei-101', 'mu-lung-garden', 'minar-forest', 'nihal-desert', 'mushroom-shrine', 'showa', 'singapore', 'ghost-ship', 'temple-of-time', 'ellin-forest'];
const MIN_LV = 8, MAX_LV = 90;
const SKIP = /Accompaniment|Stage>|<Bonus|Bonus Stage|Party ?Quest|Abandoned Tower|Mirror|Event|Boss|Shrine of|Sanctuary|Throne|Hall|Exit|Tomb of|Map Of/i;

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url, json) {
  for (let t = 0; t < 4; t++) {
    try { const r = await fetch(url, UA); if (r.ok) return json ? r.json() : r.text(); if (r.status === 404) return null; } catch (e) {}
    await sleep(1500 * (t + 1));
  }
  throw new Error('抓不到 ' + url);
}
// 屬性：WEAK FIRE → F2（弱，傷害 ×1.5）、STRONG ICE → I0（抗，×0.5）、IMMUNE → x（打不動）；F 火 I 冰 L 雷 H 聖 P 毒
const EL = { FIRE: 'F', ICE: 'I', LIGHTNING: 'L', HOLY: 'H', POISON: 'P' };
const elOf = t => (t.match(/"(WEAK|STRONG|IMMUNE) (FIRE|ICE|LIGHTNING|HOLY|POISON)"/g) || []).map(x => { const k = x.match(/(WEAK|STRONG|IMMUNE) (\w+)/); return EL[k[2]] + ({ WEAK: '2', STRONG: '0', IMMUNE: 'x' })[k[1]]; }).join('');
const unent = t => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const slug = s => s.toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
async function pool(list, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k], k); } })); return out; }

(async () => {
  // 1) 怪物圖鑑（一頁就有全部怪物＋英→中對照）
  const raw = (await get(AM + '/zh/monsters?viewMode=list&pageSize=500&page=1')).split('\\"').join('"');
  const mobs = [];
  const re = /\{"name":"([^"]+)","level":(\d+),"hp":(\d+),"mp":\d+,"exp":(\d+),"def":\{[^}]*\},"accuracy":\{"required":(\d+),"decrease":([\d.]+)\},"modifiers":\[([^\]]*)\],"regionToMapsList":(\[(?:\{"region":"[^"]*","maps":\[[^\]]*\]\},?)*\])/g;
  let m; while ((m = re.exec(raw))) mobs.push({ en: m[1], lv: +m[2], hp: +m[3], exp: +m[4], acc: +m[5], dec: +m[6], el: elOf(m[7]), maps: JSON.parse(m[8]).flatMap(x => x.maps) });
  const zhOf = {}; (raw.match(/"[A-Z][A-Za-z .'\-]+":"[^"\x00-\x7f][^"]*"/g) || []).forEach(p => { const k = p.match(/^"([^"]+)":"([^"]+)"$/); if (k && !zhOf[k[1]]) zhOf[k[1]] = k[2]; });
  console.log('怪物', mobs.length, '隻；有中文名', mobs.filter(x => zhOf[x.en]).length);
  if (mobs.length < 300) throw new Error('怪物圖鑑格式變了，只抓到 ' + mobs.length + ' 隻');
  // 沒經驗的怪（任務變身怪等）不算；對照表沒有中文名的，去怪物自己的頁面拿（網頁標題「魔龍 (LV. 62) | 怪物」）
  for (let i = mobs.length - 1; i >= 0; i--) if (!(mobs[i].exp > 0)) mobs.splice(i, 1);
  await pool(mobs.filter(x => !zhOf[x.en] && x.lv >= MIN_LV && x.lv <= MAX_LV), 3, async x => {
    const h = await get(AM + '/zh/monsters/' + slug(x.en)); const t = h && h.match(/<title>([^<(|]{1,20}?) \(LV/);
    if (t && /[^\x00-\x7f]/.test(t[1])) zhOf[x.en] = unent(t[1]);
  });
  console.log('補完中文名後', mobs.filter(x => zhOf[x.en]).length, '/', mobs.length);

  // 2) 地圖中文名：各區域頁的 title="街名 地圖名" href="/zh/maps/區域/slug"
  const mapZh = {};
  await pool(REGIONS, 3, async r => {
    const h = await get(AM + '/zh/maps/' + r); if (!h) return;
    for (const a of h.matchAll(/title="([^"]+)" href="\/zh\/maps\/([a-z0-9-]+)\/([a-z0-9-]+)"(.{0,600}?)<\/a>/g)) {
      if (!mapZh[a[3]]) mapZh[a[3]] = { zh: unent(a[1]), region: a[2], hidden: /隱藏地圖/.test(a[4]) };
    }
  });
  console.log('地圖中文名', Object.keys(mapZh).length);

  // 3) 候選地圖：有 Lv8～90 怪物出沒的地圖
  const byMap = {};
  mobs.forEach(x => x.maps.forEach(n => { (byMap[n] = byMap[n] || []).push(x); }));
  const cands = Object.keys(byMap).filter(n => !SKIP.test(n) && byMap[n].some(x => x.lv >= MIN_LV && x.lv <= MAX_LV));
  console.log('候選地圖', cands.length);

  // 4) 遊戲資料：地圖 id → 怪物出生點、地板長度
  const gms = await get(MS + '/GMS/62/map', 1), tms = await get(MS + '/TMS/209/map', 1);
  const gIdx = {}; gms.forEach(x => { if (x.name) gIdx[(x.streetName + ': ' + x.name).toLowerCase()] = x.id; });
  const tIdx = {}; tms.forEach(x => { const nm = String(x.name || '').replace(/\s+/g, ''), st = String(x.streetName || '').replace(/\s+/g, ''); if (!nm) return; tIdx[st + nm] = x.id; if (!tIdx[nm]) tIdx[nm] = x.id; });
  const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9 };
  const norm = t => String(t).toLowerCase().replace(/(.*?)/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/(i|ii|iii|iv|v|vi|vii|viii|ix)/g, r => ROMAN[r]).replace(/(the|area)/g, ' ').replace(/s+/g, ' ').trim();
  const gList = gms.filter(x => x.name).map(x => ({ id: x.id, n: norm(x.name) }));
  function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
  // TMS（台北101、西門町）：用中文名找，同名常有好幾張，挑出生的怪跟圖鑑一樣的那張
  const ZR = { 'Ⅰ': 1, 'Ⅱ': 2, 'Ⅲ': 3, 'Ⅳ': 4, 'Ⅴ': 5, 'Ⅵ': 6, 'Ⅶ': 7, 'Ⅷ': 8, 'Ⅸ': 9 }, RR = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 };
  const nz = t => String(t).replace(/\s+/g, '').replace(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨ]/g, r => ZR[r]).replace(/(IX|VIII|VII|VI|IV|V|III|II|I)$/, r => RR[r]).replace(/區域$/, '').replace(/廂/g, '箱').replace(/^(台北101|西門町(?=街道|捷運)?)/, x => x === '西門町' ? x : '');
  const tList = tms.filter(x => x.name).map(x => ({ id: x.id, n: nz(x.name) }));
  async function findTms(zh, en) {
    const want = byMap[en], parts = zh.split(' '), nm = nz(parts[parts.length - 1]);
    const c = tList.filter(t => t.n === nm || (nm.length >= 4 && (t.n.startsWith(nm) || nm.startsWith(t.n)) && Math.abs(t.n.length - nm.length) <= 2));
    let best = null, bs = 0;
    for (const t of c.slice(0, 16)) {
      const d = await mapData('TMS/209', t.id); if (!d || !d.mobs || !d.mobs.length) continue;
      const names = new Set(d.mobs.map(x => x.name)), sc = want.filter(w => names.has(zhOf[w.en]) || names.has(w.en)).length;
      if (sc > bs) { bs = sc; best = t.id; }
    }
    return bs > 0 ? best : null;
  }
  const mapCache = {};
  async function mapData(reg, id) { const k = reg + id; if (!(k in mapCache)) mapCache[k] = await get(MS + '/' + reg + '/map/' + id, 1); return mapCache[k]; }
  // 名字不完全一樣時（Gollem/Golem、Forest Up North I/Tree Dungeon, Forest Up North I…）：
  // 找名字相近的幾張，只收「出生的怪跟圖鑑寫的這張圖一樣」的那張
  async function findGms(en) {
    if (gIdx[en.toLowerCase()] != null) return gIdx[en.toLowerCase()];
    const nm = norm(en.split(': ').slice(1).join(': ') || en);
    if (nm.length < 4) return null;
    const c = gList.filter(g => g.n === nm || g.n.endsWith(' ' + nm) || (g.n.length >= 6 && (nm.startsWith(g.n + ' ') || nm.endsWith(' ' + g.n))) || (nm.length >= 8 && Math.abs(g.n.length - nm.length) <= 2 && lev(g.n, nm) <= 2)).slice(0, 8);
    const want = byMap[en];
    let best = null, bs = 0;
    for (const g of c) {
      const d = await mapData('GMS/62', g.id); if (!d || !d.mobs) continue;
      const names = new Set(d.mobs.map(x => x.name)), sc = want.filter(w => names.has(w.en)).length;
      if (sc > bs) { bs = sc; best = g.id; }
    }
    return bs > 0 ? best : null;
  }
  // 區域頁沒列到的地圖（例如地鐵 1號線）：從怪物頁的「出沒地圖」拿中文名
  const mobPage = {};
  async function zhFromMobs(en) {
    for (const a of byMap[en]) {
      const ms = slug(a.en);
      if (!(ms in mobPage)) mobPage[ms] = await get(AM + '/zh/monsters/' + ms);
      const h = mobPage[ms]; if (!h) continue;
      for (const x of h.matchAll(/href="\/zh\/maps\/([a-z0-9-]+)\/([a-z0-9-]+)"><span[^>]*><span class="truncate[^>]*>([^<]+)</g)) if (!mapZh[x[2]]) mapZh[x[2]] = { zh: unent(x[3]), region: x[1], hidden: 0 };
      if (mapZh[slug(en)]) return mapZh[slug(en)];
      const tail = '-' + slug(en.split(': ').slice(1).join(': ')), k = Object.keys(mapZh).filter(x => x.endsWith(tail));
      if (k.length === 1) return mapZh[k[0]];
    }
    return null;
  }
  const mobMeta = {};
  async function meta(reg, id) { const k = reg + id; if (!mobMeta[k]) mobMeta[k] = await get(MS + '/' + reg + '/mob/' + id, 1); return mobMeta[k]; }
  const segs = o => { const out = []; (function w(v) { if (Array.isArray(v)) v.forEach(w); else if (v && typeof v === 'object') { if ('x1' in v && 'x2' in v) out.push(v); else Object.values(v).forEach(w); } })(o); return out; };

  const miss = [], est = [];
  const maps = (await pool(cands, 4, async en => {
    const s = slug(en), z = mapZh[s] || await zhFromMobs(en);
    if (!z) { miss.push('沒中文名：' + en); return null; }
    let reg = 'GMS/62', id = await findGms(en);
    if (id == null) { reg = 'TMS/209'; id = await findTms(z.zh, en); }
    if (id == null && /^(taipei-101|ximending)$/.test(z.region)) {
      est.push(z.zh);
      return { k: s, n: z.zh, r: z.region, h: z.hidden ? 1 : 0, est: 1, floor: 0, mobs: byMap[en].filter(a => a.lv >= MIN_LV).map(a => ({ n: zhOf[a.en] || a.en, en: a.en, lv: a.lv, hp: a.hp, exp: a.exp, acc: a.acc, dec: a.dec, el: a.el, u: 0, c: 0 })), src: '' };
    }
    if (id == null) { miss.push('遊戲資料找不到：' + en + '（' + z.zh + '）'); return null; }
    const d = await mapData(reg, id); if (!d || !d.mobs) { miss.push('沒有怪物資料：' + en); return null; }
    const spawns = d.mobs.filter(x => !x.hidden);
    if (spawns.length < 4) return null;
    const floor = Math.round(segs(d.footholds).reduce((t, f) => { const dx = Math.abs(f.x2 - f.x1), dy = Math.abs(f.y2 - f.y1); return t + (dx > dy ? dx : 0); }, 0));
    // 把遊戲資料的出生點對回圖鑑裡這張圖的怪：先比英文名，再比等級
    const here = byMap[en], cnt = new Map(), pts = [];
    for (const sp of spawns) {
      let a = here.find(x => x.en === sp.name || zhOf[x.en] === sp.name);
      if (!a) { const mm = await meta(reg, sp.id); a = mm && here.find(x => x.lv === mm.meta.level); if (a && mm.meta.isUndead) a.u = 1; }
      else if (a.u == null) { const mm = await meta(reg, sp.id); a.u = mm && mm.meta.isUndead ? 1 : 0; }
      if (!a) continue;   // 圖鑑說這張圖沒有的怪（改版拿掉的）不算
      cnt.set(a, (cnt.get(a) || 0) + 1); pts.push([sp.x, sp.y]);
    }
    if (!cnt.size) return null;
    const rate = d.mobRate > 0 ? d.mobRate : 1, total = [...cnt.values()].reduce((a, b) => a + b, 0);
    // 站一個點能打到多少：一個畫面（1000×600）裡最多幾隻＝spot；同一層一個群攻範圍（600×100）裡最多幾隻＝crowd
    const most = (w, h) => pts.reduce((best, a) => Math.max(best, ...pts.map(b => pts.filter(c => c[0] >= b[0] && c[0] <= b[0] + w && c[1] >= a[1] - h && c[1] <= a[1]).length)), 0);
    const spot = Math.max(1, Math.round(most(1000, 600) / rate)), crowd = Math.max(1, Math.round(most(600, 100) / rate));
    const list = [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(([a, c]) => ({ n: zhOf[a.en] || a.en, en: a.en, lv: a.lv, hp: a.hp, exp: a.exp, acc: a.acc, dec: a.dec, el: a.el, u: a.u ? 1 : 0, c: Math.max(1, Math.round(c / rate)) }));
    return { k: s, n: z.zh, r: z.region, h: z.hidden ? 1 : 0, floor, spot, crowd, mobs: list, src: reg.split('/')[0] };
  })).filter(Boolean);

  maps.sort((a, b) => a.k < b.k ? -1 : 1);
  const out = '// 自動產生：node scripts/pull-exp.js（不要手改，改了重跑會被蓋掉）\n' +
    '// 每張圖：k＝代號、n＝中文名、r＝區域、h＝隱藏地圖、floor＝地板總長（像素）、spot＝站一個點、一個畫面最多幾隻、crowd＝同一層一個群攻範圍最多幾隻\n' +
    '// mobs：n 名字、lv 等級、hp 血量、exp 1 倍經驗、acc 同等級的命中需求、dec 怪每高你 1 等命中要多幾、el 屬性（F火 I冰 L雷 H聖 P毒；2弱 0抗 x無效）、u 不死系、c 這張圖同時有幾隻\n' +
    'window.EXPMAPS = ' + JSON.stringify({ updated: new Date().toISOString().slice(0, 10), maps }) + ';\n';
  fs.writeFileSync(path.join(root, 'data/expmaps.js'), out);
  console.log('寫入 data/expmaps.js：', maps.length, '張地圖，', (out.length / 1024).toFixed(0), 'KB');
  if (est.length) console.log('沒有怪物數量資料、網站上標「估計」的（' + est.length + '）：' + est.join('、'));
  if (miss.length) console.log('沒收進來的（' + miss.length + '）：\n  ' + miss.slice(0, 40).join('\n  '));
})().catch(e => { console.error('❌', e.message); process.exit(1); });
