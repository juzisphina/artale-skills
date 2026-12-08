// 📈 練等：組隊任務 vs 刷圖
// 組隊：一場經驗（過關經驗 × 3 倍）÷ 一場幾分鐘（大帶小、熟手團）→ 每 10 分鐘經驗
// 刷圖：怪物經驗 × 打怪倍數 × 每分鐘打幾隻（傷害 ÷ 怪物血量）→ 每 10 分鐘經驗
window.EXPGUIDE = {
  updated: '2026-12-07',
  event: {
    to: '2026-12-15',
    field: [['Lv 11～120', '打怪 2 倍'], ['Lv 121～130', '打怪 1.5 倍']]
  },
  // 組隊任務一覽：base＝原本過關經驗，t＝一場幾分鐘（含進出）
  pqs: [
    { id: 'hpq', n: '月妙（弓箭手村）', lv: '10 等起', p: '3～6 人', base: 1600, t: [3, 4], how: '收 10 個年糕、顧好月妙；熟的約 3 分' },
    { id: 'kpq', n: '超綠（墮落城市）', lv: '21 等起', p: '4 人', base: 4800, t: [4, 5], how: '熟手團，速通紀錄約 4 分' },
    { id: 'lpq', n: '101（玩具城）', lv: '35 等起', p: '4～6 人', base: 41500, t: [5, 8], how: '有大號帶全關卡；路人團 9～13 分' },
    { id: 'opq', n: '女神經驗團', lv: '51 等起', p: '4～6 人', base: 24700, t: [2, 3], how: '只打 4 關就出來重開，熟的約 2 分' },
    { id: 'ppq70', n: '金勾（55～70 等）', lv: '55 等起', p: '1 大帶 5 小', base: 50000, t: [3, 5], how: '大號清怪，小號只要跟著；開加倍券 3～4 分' },
    { id: 'ppq85', n: '金勾（71～85 等）', lv: '71 等起', p: '1 大帶 5 小', base: 72500, t: [3, 5], how: '同上，等級越高一場經驗越多' },
    { id: 'rjpq', n: '羅朱', lv: '71 等起', p: '只能 4 人', base: 210000, t: [7, 12], how: '熟手約 7 分（紀錄不到 4 分）；跳格子難' }
  ],
  pqRate: 3,
  // 101 各關：base＝過關經驗；rec＝6 人紀錄團實測秒數；typ＝一般熟手團大約秒數
  lpq: {
    stages: [
      { n: '第 1 關 打老鼠', base: 3000, rec: 29, typ: 40 },
      { n: '第 2 關 打箱子拿票', base: 3500, rec: 36, typ: 45 },
      { n: '第 3 關 打章魚', base: 3800, rec: 31, typ: 40 },
      { n: '第 4 關 打眼睛', base: 4200, rec: 18, typ: 30 },
      { n: '第 5 關 進門打箱子', base: 4700, rec: 59, typ: 60 },
      { n: '第 6 關 133 221', base: 2500, rec: 13, typ: 30 },
      { n: '第 7 關 泥人領導者', base: 5800, rec: 18, typ: 40 },
      { n: '第 8 關 跳箱子', base: 6800, rec: 12, typ: 120, slow: 1 },
      { n: '王關 機械鯨魚', base: 7200, rec: 16, typ: 45 }
    ],
    bonus: 60, enter: 30,
    // 四種打法：到第幾關（含）為止；bonus＝有沒有進獎勵關
    ways: [
      { n: '打到泥人就出來', to: 6, bonus: 0, note: '最短，但一小時要多組幾次隊、進出比較多次' },
      { n: '打完泥人再出來', to: 7, bonus: 0, note: '拿到第 7 關的 5,800，不用跳箱子' },
      { n: '打完王，不進獎勵關', to: 9, bonus: 0, note: '跳箱子 2 分內過：最划算；常卡 3 分以上：反而虧' },
      { n: '全部打完＋獎勵關', to: 9, bonus: 1, note: '多花約 1 分鐘，換發條（15 個換眼鏡）和獎勵箱' }
    ]
  },
  // 各職業 1 轉／2 轉／3 轉時一次最多打幾隻（看那一轉練等最常用的技能；數字取自本站技能資料的說明）
  // u＝打不死系怪物時（主教二轉的群體治癒只打不死系）
  // 職業：h＝1～3 轉一次打幾隻、u＝打不死系時、e＝主力技能的屬性（F火 I冰 L雷 H聖；怪「弱」這屬性打 1.5 倍、「抗」0.5 倍）
  jobs: [
    { k: 'Hero', n: '英雄', h: [6, 6, 6], s: ['劍氣縱橫', '劍氣縱橫', '劍氣縱橫'] },
    { k: 'Paladin', n: '聖騎士', h: [6, 6, 6], s: ['劍氣縱橫', '劍氣縱橫', '劍氣縱橫'] },
    { k: 'DarkKnight', n: '黑騎士', h: [6, 6, 6], s: ['劍氣縱橫', '劍氣縱橫', '龍無雙'] },
    { k: 'ArchMageFP', n: '火毒大魔導', h: [1, 3, 6], e: ['', 'F', 'F'], s: ['單體', '火焰箭（貫穿 3 隻）', '末日烈焰'] },
    { k: 'ArchMageIL', n: '冰雷大魔導', h: [1, 6, 6], e: ['', 'L', 'I'], s: ['單體', '電閃雷鳴', '冰風暴'] },
    { k: 'Bishop', n: '主教', h: [1, 1, 6], u: [1, 6, 6], e: ['', 'H', 'H'], s: ['單體', '聖箭（單體）；不死系用群體治癒 6 隻', '聖光'] },
    { k: 'Bowmaster', n: '箭神', h: [1, 6, 6], s: ['單體', '炸彈箭', '箭雨'] },
    { k: 'Marksman', n: '神射手', h: [1, 6, 6], s: ['單體', '穿透之箭', '昇龍弩'] },
    { k: 'NightLord', n: '夜使者', h: [1, 1, 6], s: ['單體', '單體', '風魔手裡劍'] },
    { k: 'Shadower', n: '暗影神偷', h: [1, 1, 6], s: ['單體', '單體', '分身術'] },
    { k: 'Buccaneer', n: '拳霸', h: [6, 6, 6], s: ['旋風斬', '昇龍拳', '昇龍拳'] },
    { k: 'Corsair', n: '槍神', h: [6, 6, 6], s: ['旋風斬', '旋風斬', '海鷗突擊隊'] },
    { k: 'SoulMaster', n: '聖魂劍士', h: [6, 6, 6], s: ['劍氣縱橫', '劍氣縱橫', '劍氣縱橫'] },
    { k: 'FlameWizard', n: '烈焰巫師', h: [1, 5, 5], e: ['', 'F', 'F'], s: ['單體', '火柱', '火柱'] },
    { k: 'WindBreaker', n: '破風使者', h: [1, 6, 6], s: ['單體', '暴風射擊', '箭雨'] },
    { k: 'NightWalker', n: '暗夜行者', h: [1, 6, 6], s: ['單體', '吸血', '風魔手裏劍'] },
    { k: 'Striker', n: '閃雷悍將', h: [6, 6, 6], s: ['旋風斬', '旋風斬', '旋風斬'] }
  ],
  // 各等級段；組隊選項用 pq 指到上面那張表。刷圖選項寫怪物資料（等級 mlv、血量 hp、1 倍經驗 exp、命中需求 acc，取自 artalemaplestory.com 怪物圖鑑）
  // dmg＝這段一般玩家每分鐘打出多少傷害（萬，少～多）；job＝這段大多是幾轉（0＝1 轉）
  // 刷圖地圖的手動修正（key＝data/expmaps.js 的地圖代號）：note 小提醒、rec 玩家常去（排名上標 👍）、hide 不放進排名、c 改某種怪同時有幾隻 {怪物名: 隻數}
  // 怪物、數量、血量、經驗平常都從 expmaps 自動來；重新產生 expmaps（npm run pull:exp）不會動到這裡
  mapFix: {
    'hidden-street-an-empty-house': { rec: true, note: '一下一隻、不用買水；會掉鞋子跳躍卷 10%' },
    'victoria-road-subway-line-1-area-1': { rec: true, note: '藍水靈很多，全職業都能打' },
    'victoria-road-blue-mushroom-forest': { rec: true, note: '怪多又擠，近戰好打；18 等以後才打得動' },
    'dungeon-ant-tunnel-i': { rec: true, note: '怪多，可以一直打不用等' },
    'victoria-road-excavation-site-ii': { rec: true, note: '怪擠，還會掉好賣的卷軸' },
    'victoria-road-land-of-wild-boar-i': { rec: true, note: '怪多又擠，25 等後的經驗工廠' },
    'warning-street-the-burnt-land-ii': { rec: true, note: '火肥肥怕冰；盜賊裝備好 30 等就能來' },
    'victoria-road-lorang-lorang-2': { rec: true, note: '紅螃蟹怕雷，冰雷二轉好打' },
    'victoria-road-subway-line-1-area-2': { rec: true, note: '小幽靈怕聖光，僧侶用群體治癒打' },
    'hidden-street-monkey-forest-i': { rec: true, note: '怪多，群攻職業好打' },
    'hidden-street-monkey-swamp-iii': { rec: true, note: '很多小平台；天使猴怕聖光，僧侶好打' },
    'ludibrium-the-path-of-time-1': { rec: true, note: '進化妖魔一個畫面很多隻，位子難搶' },
    'victoria-road-lorang-and-clang-2': { rec: true, note: '青螃蟹怕雷，冰雷專用點' },
    'dungeon-drake-hunting-ground': { rec: true, note: '四層平台、怪多又擠' },
    'el-nath-watch-out-for-icy-path-i': { rec: true, note: '小雪球怕火，火毒好打' },
    'victoria-road-golems-temple-ii': { rec: true, note: '怪多又擠，站中間那層上下一起打；弓箭手特別推' },
    'victoria-road-golems-temple-i': { rec: true, note: '怪最擠的圖之一，群攻職業好打' },
    'korean-folk-town-entrance-to-black-mountain': { rec: true, note: '月妙經驗好，命中好達成' },
    'dungeon-wild-cargos-area': { rec: true, note: '三層平台，命中好達成；血量換經驗划算但人多' },
    'el-nath-cold-field-ii': { rec: true, note: '白狼怕火，火毒實際打起來比表上快' },
    'el-nath-forest-of-dead-trees-ii': { rec: true, note: '殭屍怕聖光，僧侶升級快' },
    'dungeon-the-forest-of-gollem': { rec: true, note: '怪擠、重生快；命中要夠' },
    'hidden-street-the-crown-flyer': { rec: true, note: '企鵝王怕火，火毒最好的點之一' },
    'alcadno-research-institute-lab-area-c-2': { rec: true, note: '經驗很好，全職業都能打' },
    'hidden-street-frilled-field': { note: '27 等以後' }
  },
  bands: [
    {
      lv: '10～21', rep: 15, need: 7050, total: 94494, job: 0,
      dmg: [0.15, 0.3],
      routes: ['henesys','kerning'],  // 📍 路線圖（data/exproutes.js）
      opts: [
        { k: 'pq', pq: 'hpq', n: '月妙 3 倍', note: '順便拿年糕帽' }
      ],
      verdict: '這段很短（全部只要約 9.4 萬經驗）。有隊打<b>月妙</b>最快（順便拿年糕帽）。單練：<b>劍士、海盜</b> 1 轉就能一次打 6 隻，去怪多的地圖；法師、弓箭手、盜賊 1 轉只能一次打 1 隻，挑血少、一下一隻的怪（例如<b>空屋的菇菇寶貝</b>，不用買水）。',
      extra: '10 等的<b>清掃鯨魚號 1</b>（蝴蝶結 ×50，拍賣約 5,000 楓幣）一次就給 2,600 經驗，比升 1 等還多，記得先交。'
    },
    {
      lv: '21～35', rep: 30, need: 95700, total: 1071942, job: 0,
      dmg: [1, 2],
      routes: ['perion','ximending','elnath','nihal'],  // 📍 路線圖（data/exproutes.js）
      opts: [
        { k: 'pq', pq: 'kpq', n: '超綠 3 倍', note: '劍士要有命中' }
      ],
      verdict: '有隊打<b>超綠</b>最穩。單練：<b>劍士、海盜</b>（一次打 6 隻）去同時有很多隻怪的地圖；只能打單隻的職業挑血少、經驗多、命中夠的怪。30 等二轉、群攻技能點起來以後，照下一段看。',
      extra: '這段最大的加速是<b>經驗任務</b>：Lv 20～37 的任務材料大多能在拍賣直接買齊，花約 60 萬楓幣就能拿到 21→35 <b>一半左右</b>的經驗（看下面的經驗任務表）。'
    },
    {
      lv: '35～55', rep: 45, need: 468450, total: 9641210, job: 1,
      dmg: [3, 7],
      routes: ['sleepy','henesys','kerning','perion','elnath','ludus'],  // 📍 路線圖（data/exproutes.js）
      opts: [
        { k: 'pq', pq: 'lpq', n: '101 大帶小 3 倍', note: '有大號帶全關卡' },
        { k: 'pq', pq: 'opq', n: '女神經驗團 3 倍（51 等起）', rep: 52, need: 789631, note: '只打 4 關就重開' }
      ],
      verdict: '有大號帶就打 <b>101</b>，51 起 <b>女神經驗團</b>差不多快。單練：二轉後大多職業能一次打一群（冰雷、弓箭手、劍士、海盜、烈焰巫師），去怪多的地圖；二轉還是單體的（夜使者、暗影神偷）挑一隻經驗多、命中夠的怪。'
    },
    {
      lv: '55～70', rep: 62, need: 1346242, total: 20734362, job: 1,
      dmg: [8, 15],
      routes: ['sleepy','elnath','perion','ludus','taipei'],  // 📍 路線圖（data/exproutes.js）
      opts: [
        { k: 'pq', pq: 'ppq70', n: '金勾 大帶小 3 倍', note: '小號跟著就好' },
        { k: 'pq', pq: 'opq', n: '女神經驗團 3 倍', note: '只打 4 關就重開' },
        { k: 'field', map: 'aqua', pack: 6, help: 1, n: '魚屋 刺鰭魚（Lv85）2 倍', mlv: 85, hp: 17000, exp: 1400, acc: 106, note: '要有大號拆屋＋祈禱；照你自己打的傷害算' }
      ],
      verdict: '有大號帶：<b>金勾</b>最快又最輕鬆，沒人帶就打<b>女神經驗團</b>。單練：野狼怕火、不死系怕聖光，屬性對的職業實際打起來比表上快。CD 要 70 等以後再去。'
    },
    {
      lv: '71～78', rep: 75, need: 2693603, total: 17977570, job: 2,
      dmg: [10, 20],
      routes: ['taipei','sleepy'],  // 📍 路線圖（data/exproutes.js）
      opts: [
        { k: 'pq', pq: 'rjpq', n: '羅朱 3 倍', note: '跳格子難；順便拿項鍊' },
        { k: 'pq', pq: 'ppq85', n: '金勾 大帶小 3 倍', note: '小號跟著就好，最輕鬆' },
        { k: 'field', map: 'aqua', pack: 6, help: 1, n: '魚屋 刺鰭魚（Lv85）2 倍', mlv: 85, hp: 17000, exp: 1400, acc: 106, note: '要有人拆屋' }
      ],
      verdict: '會跳格子、湊得到 4 人：<b>羅朱</b>最快（還能拿項鍊）。想輕鬆：<b>金勾大帶小</b>。單練：三轉後幾乎每個職業都能一次打 6 隻；<b>台北101</b>（CD、魔幻電音、鬼兔妮）是熱門地圖，但遊戲資料沒有那邊的怪物數量，列在排名下面，不排名。'
    }
  ],
  buffs: [
    ['經驗團', '組隊一起打同一張圖，經驗會加成，大家清怪也快。'],
    ['祝福技能', '多開的分身練好後給大號的祝福，帳號共用。'],
    ['主教', '已練成的主教有經驗加成技能，同隊都吃得到。'],
    ['魔消、聖火、滿速', '打怪更快、更不耗水，等於變相提高每 10 分鐘的經驗。'],
    ['經驗 2 倍券', '武陵道場硬幣、每日簽到都拿得到，打怪時再開。']
  ],
  buffNote: '這些加成都加在<b>打怪</b>上。加成越多，刷圖就越贏組隊；什麼都沒有的時候，3 倍組隊比較穩。',
  // 經驗任務：exp 是任務獎勵，pct＝在「可以接的等級」佔 1 等的多少
  quests: [
    {n: '清掃鯨魚號 1', lv: 10, exp: 2600, pct: 152, get: 'buy', cost: 5000, how: '蝴蝶結 ×50'},
    {n: '遺失的信件', lv: 10, exp: 1000, pct: 58, get: 'talk', cost: 0, how: '只要跑腿對話'},
    {n: '尋找眼鏡', lv: 15, exp: 1700, pct: 24, get: 'talk', cost: 0, how: '鯨魚島草叢點一點'},
    {n: '種植樹木', lv: 20, exp: 10000, pct: 49, get: 'buy', cost: 5400, how: '苗木 ×54'},
    {n: '離家出走的阿勒斯', lv: 20, exp: 7200, pct: 36, get: 'buy', cost: 20000, how: '蝴蝶結 ×100、火獨眼獸之尾巴 ×50'},
    {n: '清掃鯨魚號 2、3', lv: 25, exp: 14000, pct: 30, get: 'buy', cost: 14000, how: '捕鼠器 ×50、礦泉水 ×1'},
    {n: '特殊料理 1', lv: 25, exp: 16000, pct: 34, get: 'buy', cost: 10000, how: '火獨眼獸之尾巴 ×40'},
    {n: '懶惰的瞌睡蟲', lv: 25, exp: 12000, pct: 25, get: 'buy', cost: 2500, how: '火獨眼獸之尾巴 ×10'},
    {n: '艾溫的玻璃鞋', lv: 25, exp: 8000, pct: 17, get: 'buy', cost: 15000, how: '玻璃鞋 ×1（每 8 小時可再解）'},
    {n: '大珍珠', lv: 25, exp: 14000, pct: 30, get: 'farm', cost: 0, how: '打蚌殼拿珍珠（任務道具）'},
    {n: '醫院的神秘少女', lv: 25, exp: 9200, pct: 19, get: 'farm', cost: 0, how: '鏡子碎片 ×20（任務道具，打黑肥肥）、道符 ×100；送破舊的披風'},
    {n: '為了卡伊琳＋長裙', lv: 30, exp: 38000, pct: 40, get: 'buy', cost: 4000, how: '桌布 ×40'},
    {n: '漏水的鯨魚號', lv: 30, exp: 28000, pct: 29, get: 'buy', cost: 5000, how: '獨角獅硬角 ×50'},
    {n: '泰實夫的秘密之書', lv: 30, exp: 37600, pct: 39, get: 'buy', cost: 230000, how: '香蕉 ×50、鑽石、風獨眼獸之尾巴 ×50、肥肥頭 ×5；送桑拿服（可以賣）'},
    {n: '寂寞的波達', lv: 30, exp: 40000, pct: 42, get: 'buy', cost: 30000, how: '獨角獅硬角 ×80、動物皮、堅硬的羽毛、藥水等；名聲 +5'},
    {n: '珀斯上尉的秘密', lv: 33, exp: 29000, pct: 21, get: 'buy', cost: 10000, how: '小企鵝王的魚 ×40、小豆粥、蘋果、雞蛋（市場有賣）'},
    {n: '亞凱斯特的披風', lv: 33, exp: 29000, pct: 21, get: 'buy', cost: 30000, how: '黑利堤毛球 ×50、野狼尾巴、石榴石、魔法石；送溫和披風'},
    {n: '特殊料理 2', lv: 35, exp: 48000, pct: 28, get: 'buy', cost: 5000, how: '風獨眼獸之尾巴 ×50'},
    {n: '特殊料理 3', lv: 35, exp: 72000, pct: 41, get: 'buy', cost: 7500, how: '冰獨眼獸之尾巴 ×50'},
    {n: '羅雯和詛咒娃娃 1～5', lv: 35, exp: 162000, pct: 93, get: 'buy', cost: 230000, how: '詛咒娃娃 ×2300；名聲 +9'},
    {n: '酷獸：古老的樹', lv: 35, exp: 87000, pct: 50, get: 'farm', cost: 0, how: '乾枯的樹枝 ×100（可以買）＋打樹妖王'},
    {n: '正確的捐獻文化', lv: 36, exp: 10000, pct: 5, get: 'buy', cost: 10000, how: '藍寶石 ×1'},
    {n: '童話書的整理', lv: 37, exp: 48000, pct: 22, get: 'farm', cost: 0, how: '解童話村任務（鬼怪披風那串）拿童話書'},
    {n: '跨世紀的防禦牆建設計畫', lv: 40, exp: 50000, pct: 17, get: 'buy', cost: 10000, how: '黃色玩具積木 ×20'},
    {n: '酷獸：邪惡森林', lv: 50, exp: 225600, pct: 32, get: 'farm', cost: 0, how: '打殭屍猴王'},
    {n: '擊退巨居蟹 1～6', lv: 55, exp: 267000, pct: 29, get: 'farm', cost: 0, how: '烏龜、螃蟹各打 50，再打巨居蟹'},
    {n: '盲俠隱藏：石巨人', lv: 55, exp: 180000, pct: 19, get: 'farm', cost: 0, how: '打 80 隻'},
    {n: '盲俠隱藏：黑曜／混種石巨人', lv: 58, exp: 220000, pct: 20, get: 'farm', cost: 0, how: '打 100 隻'},
    {n: '盲俠隱藏：骷髏', lv: 60, exp: 260000, pct: 21, get: 'farm', cost: 0, how: '士兵、士官各 50'},
    {n: '盲俠隱藏：青龍冰龍', lv: 64, exp: 280000, pct: 19, get: 'farm', cost: 0, how: '各 50 隻'},
    {n: '酷獸：沼澤巨鱷', lv: 65, exp: 360000, pct: 23, get: 'farm', cost: 0, how: '鱷魚皮 ×50、黑鱷魚皮 ×50（可以買）＋打王'},
    {n: '酷獸：葛雷金剛', lv: 65, exp: 360000, pct: 23, get: 'farm', cost: 0, how: '打葛雷族做解讀器＋打王'},
    {n: '酷獸：九尾狐', lv: 70, exp: 408600, pct: 20, get: 'farm', cost: 0, how: '三樣供品＋打王（要先解完鬼怪披風）'},
    {n: '盲俠隱藏：牛魔王', lv: 70, exp: 360000, pct: 17, get: 'farm', cost: 0, how: '月牙牛魔王 ×30、冰獨眼獸 ×100'},
    {n: '酷獸：被遺忘的仙人', lv: 71, exp: 430000, pct: 20, get: 'farm', cost: 0, how: '鹿角、破舊的紙張、仙桃種子（可以買）＋打肯德熊'},
    {n: '酷獸：擊敗喵怪仙人', lv: 77, exp: 557000, pct: 19, get: 'farm', cost: 0, how: '貓咪娃娃 ×100（可以買）＋打喵怪仙人'}
  ],
  questNote: '任務獎勵是固定的經驗。材料大多是一般掉落物，可以直接在拍賣買齊再去交，幾分鐘就解完；只有打怪數量、打王、任務道具要自己來。',
  priceNote: '花費是用 2025 年 6 月玩家整理的拍賣物價估的，只當「大概多少」參考，買之前先看拍賣現價。'
};
