// 🧙 Buff 機（祝福技能）：哪個分身先練、要練幾隻
// 規則來源：官方祝福技能教學（10/20）＋ 11/25 技改新增 3 個；效果數字取自本站 V3 技能資料
// lv＝最低幾等能把技能點滿（照轉職點數規則算）；alt＝哪一隻分身拿得到
window.BUFFGUIDE = {
  updated: '2026-11-30',
  // 分身：同一隻練下去可以再拿到後面的技能
  alts: {
    sin: { n: '刺客 → 暗殺者', job: '盜賊（飛鏢）', icon: 'booster' },
    berserk: { n: '狂戰士 → 十字軍', job: '劍士（英雄線）', icon: 'rage' },
    spear: { n: '槍騎兵 → 龍騎士', job: '劍士（黑騎線）', icon: 'holyFire' },
    flame: { n: '烈焰巫師', job: '皇家騎士團（法師）', icon: 'mentalClarity', cyg: 1, combo: 45 },
    nw: { n: '暗夜行者', job: '皇家騎士團（盜賊）', icon: 'booster', cyg: 1 },
    cleric: { n: '僧侶 → 祭司', job: '法師（主教線）', icon: 'holySymbol' },
    knight: { n: '騎士', job: '劍士（聖騎線）', icon: 'magicCrash' },
    buc: { n: '拳霸', job: '海盜（打手）', icon: 'finalAttackS' },
    bow: { n: '箭神（或神射手）', job: '弓箭手', icon: 'sharpEyes' },
    pala: { n: '聖騎士', job: '劍士（聖騎線）', icon: 'patch_1221005' }
  },
  // for：誰用得到。all＝所有人；phys＝物理職；mage＝法師；elem＝用屬性打的；hp＝血多的近戰；boss＝打王
  skills: [
    { n: '速度激發', icon: 'booster', alt: 'sin', lv: 37, eff: '移動速度 +40、跳躍 +20', for: 'all', why: '跑圖、找怪都快，人人都用得到；37 等就拿到' },
    { n: '激勵', icon: 'rage', alt: 'berserk', lv: 37, eff: '攻擊 +8、魔力 +10（物防、魔防 −100）', for: 'all', why: 'V3 後法師也加；直接多打傷害' },
    { n: '神聖之火', icon: 'holyFire', alt: 'spear', lv: 41, eff: 'HP、MP 上限 +60%', for: 'all', why: '更耐打、少喝水；血少的法師最有感' },
    { n: '精神強化', icon: 'mentalClarity', alt: 'flame', lv: 37, eff: '魔法攻擊 +20', for: 'mage', why: '法師最便宜的加傷害；烈焰巫師的「精神強力」點滿也算（巫師也行）' },
    { n: '禦魔陣', icon: 'hyperBody', alt: 'spear', lv: 37, eff: '物防、魔防 +20', for: 'all', why: '加得不多；槍騎兵練到 47 等順便點滿就好', low: 1 },
    { n: '天使祝福', icon: 'angelBlessing', alt: 'cleric', lv: 40, eff: '物防、魔防、命中、迴避 +20', for: 'all', why: '命中不夠打不到怪時才需要；不能和其他同類 buff、藥水一起用', low: 1 },
    { n: '自然力重置', icon: 'c_12101002', alt: 'flame', lv: 38, eff: '屬性魔法變成無屬性', for: 'fpil', why: '火毒、冰雷打「抗你屬性」的怪不會被抗；烈焰巫師順便拿' },
    { n: '幸運術', icon: 'luckyCharm', alt: 'sin', lv: 77, eff: '打怪掉的楓幣 +60%', for: 'all', why: '賺錢；刺客那隻繼續練到 77 等就拿到' },
    { n: '神聖祈禱', icon: 'holySymbol', alt: 'cleric', lv: 81, eff: '打怪經驗 +50%（單人或隊裡沒有祭司／主教：+25%）', for: 'all', why: '練等最有感，但祭司很難練，81 等才拿到' },
    { n: '魔防消除', icon: 'magicCrash', alt: 'knight', lv: 77, eff: '屬性傷害 +10%（法師屬性魔法 ×1.1）', for: 'elem', why: '法師、聖騎這種用屬性打的才有效' },
    { n: '防禦消除', icon: 'guardCancel', alt: 'berserk', lv: 78, eff: '無視怪物防禦 20%', for: 'boss', why: '打王才明顯，打小怪差很少；狂戰士那隻練到 78 等拿' },
    { n: '力量消除', icon: 'powerCrash', alt: 'spear', lv: 78, eff: '撞到怪的傷害減少（看自己 HP：每 1,000 HP 減 1%，最多 20%）', for: 'hp', why: '看自己的血量，血少的法師幾乎沒用' },
    { n: '最終極速', icon: 'finalAttackS', alt: 'buc', lv: 126, eff: '攻擊速度 +1 級', for: 'phys', why: '要練到 4 轉，等於再練一隻主力', far: 1 },
    { n: '會心之眼', icon: 'sharpEyes', alt: 'bow', lv: 129, eff: '爆擊率 +15%、爆擊傷害 140%', for: 'phys', why: '物理職加最多的祝福，但要練到 4 轉；鏢賊最需要', far: 1, physLate: 1 },
    { n: '聖騎士防禦', icon: 'patch_1221005', alt: 'pala', lv: 129, eff: '受到的所有傷害 −20%', for: 'boss', why: '要 4 轉＋30 級技能書（困難拉圖斯），不建議專門練', far: 1 }
  ],
  // 職業分類（key 對應 data/classes.js）
  cyg: ['SoulMaster', 'FlameWizard', 'WindBreaker', 'NightWalker', 'Striker'],
  // 皇家的技能名稱不同但解鎖同一個祝福（官方 11/24 公告）
  alias: { '精神強力': '精神強化' },
  mage: ['Bishop', 'ArchMageFP', 'ArchMageIL', 'FlameWizard'],
  fpil: ['ArchMageFP', 'ArchMageIL'],
  elem: ['Bishop', 'ArchMageFP', 'ArchMageIL', 'FlameWizard', 'Paladin'],
  hp: ['Hero', 'Paladin', 'DarkKnight', 'SoulMaster', 'Buccaneer', 'Striker'],
  // 職業重點：這個職業最吃的祝福，不管幾等都排第一
  key: {
    NightLord: [['會心之眼', '鏢賊的傷害大多靠爆擊，爆擊傷害 140%＋爆擊率 15% 是加最多的；雖然要 129 等，還是第一隻就練眼機。']],
    Bishop: [['魔防消除', '主教的攻擊是聖屬性魔法，魔消直接讓屬性魔法傷害 ×1.1（乘算），77 等就拿到。']],
    ArchMageFP: [['魔防消除', '火、毒都是屬性魔法，魔消直接 ×1.1（乘算），77 等就拿到。']],
    ArchMageIL: [['魔防消除', '冰、雷都是屬性魔法，魔消直接 ×1.1（乘算），77 等就拿到。']],
    FlameWizard: [['魔防消除', '火屬性魔法，魔消直接 ×1.1（乘算），77 等就拿到。']]
  },
  // 各職業自己就有的祝福來源技能（npm run check 會跟技能資料核對）
  own: {
    ArchMageFP: ['精神強化'], ArchMageIL: ['精神強化'], Bishop: ['天使祝福', '神聖祈禱'], Bowmaster: ['會心之眼'], Marksman: ['會心之眼'],
    Buccaneer: ['最終極速'], DarkKnight: ['禦魔陣', '神聖之火', '力量消除'], FlameWizard: ['精神強化', '自然力重置'], Hero: ['激勵', '防禦消除'],
    NightLord: ['速度激發', '幸運術'], NightWalker: ['速度激發'], Shadower: ['速度激發'], Paladin: ['魔防消除', '聖騎士防禦']
  }
};
