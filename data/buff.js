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
    flame: { n: '烈焰巫師', job: '皇家騎士團（法師）', icon: 'c_12101001', cyg: 1, combo: 45 },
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
    { n: '精神強化', icon: 'mentalClarity', nameIn: { flame: ['精神強力', 'c_12101001'] }, alt: 'flame', lv: 37, eff: '魔法攻擊 +20', for: 'mage', why: '火毒、冰雷、烈焰巫師自己就有，只有主教要練；建議練烈焰巫師，還會多加女皇的祝福',
      also: [{ n: '火毒或冰雷巫師', cls: 'ArchMageFP', sk: '精神強化', icon: 'mentalClarity', lv: 37 }], pick: '兩種練一種就好，解鎖的是同一個祝福' },
    { n: '禦魔陣', icon: 'hyperBody', alt: 'spear', lv: 37, eff: '物防、魔防 +20', for: 'all', why: '加得不多；槍騎兵練到 47 等順便點滿就好', low: 1 },
    { n: '天使祝福', icon: 'angelBlessing', alt: 'cleric', lv: 40, eff: '物防、魔防、命中、迴避 +20', for: 'all', why: '命中不夠打不到怪時才需要；不能和其他同類 buff、藥水一起用', low: 1 },
    { n: '自然力重置', icon: 'c_12101002', alt: 'flame', lv: 38, eff: '屬性魔法變成無屬性', for: 'fpil', why: '火毒、冰雷的合擊、核爆術本來就會自動挑比較痛的屬性，而且變無屬性後吃不到魔防消除；只有常打抗你屬性的怪才需要', low: 1 },
    { n: '幸運術', icon: 'luckyCharm', alt: 'sin', lv: 77, eff: '打怪掉的楓幣 +60%', for: 'all', why: '賺錢；刺客那隻繼續練到 77 等就拿到' },
    { n: '神聖祈禱', icon: 'holySymbol', alt: 'cleric', lv: 81, eff: '打怪經驗 +50%（單人或隊裡沒有祭司／主教：+25%）', for: 'all', why: '練等最有感，但祭司很難練，81 等才拿到' },
    { n: '魔防消除', icon: 'magicCrash', alt: 'knight', lv: 77, eff: '屬性傷害 +10%（法師屬性魔法 ×1.1）', for: 'elem', why: '用屬性打的才有效：法師、聖騎、聖魂劍士（聖屬）、閃雷悍將（雷屬）' },
    { n: '防禦消除', icon: 'guardCancel', alt: 'berserk', lv: 78, eff: '無視怪物防禦 20%', for: 'boss', why: '打王才明顯，打小怪差很少；狂戰士那隻練到 78 等拿' },
    { n: '力量消除', icon: 'powerCrash', alt: 'spear', lv: 78, eff: '撞到怪的傷害減少（看自己 HP：每 1,000 HP 減 1%，最多 20%）', for: 'hp', why: '看自己的血量，血少的法師幾乎沒用' },
    { n: '最終極速', icon: 'finalAttackS', alt: 'buc', lv: 126, eff: '武器的攻擊速度再快 1 段：出招動作變快，同樣時間能多打幾下，傷害跟著變多；可以和自己的加速技能（快速之劍、快速之矛、極速暗殺這類）疊加', for: 'phys', why: '武器越慢越有感（槍、矛、弩、劍）；技能說明寫的是「武器」攻速，法師的魔法用不到。要練到 4 轉，等於再練一隻主力', far: 1 },
    { n: '會心之眼', icon: 'sharpEyes', alt: 'bow', lv: 129, eff: '爆擊率 +15%、爆擊傷害 140%', for: 'all', why: '加傷害最多的祝福（法師也吃），但要練到 4 轉', far: 1 },
    { n: '聖騎士防禦', icon: 'patch_1221005', alt: 'pala', lv: 129, eff: '受到的所有傷害 −20%', for: 'boss', why: '要 4 轉＋30 級技能書（困難拉圖斯），不建議專門練', far: 1 }
  ],
  // 職業分類（key 對應 data/classes.js）
  cyg: ['SoulMaster', 'FlameWizard', 'WindBreaker', 'NightWalker', 'Striker'],
  // 皇家的技能名稱不同但解鎖同一個祝福（官方 11/24 公告）
  alias: { '精神強力': '精神強化' },
  mage: ['Bishop', 'ArchMageFP', 'ArchMageIL', 'FlameWizard'],
  fpil: ['ArchMageFP', 'ArchMageIL'],
  elem: ['Bishop', 'ArchMageFP', 'ArchMageIL', 'FlameWizard', 'Paladin', 'SoulMaster', 'Striker'],
  hp: ['Hero', 'Paladin', 'DarkKnight', 'SoulMaster', 'Buccaneer', 'Striker'],
  // 職業重點：這個職業最吃的祝福，不管幾等都排第一
  key: {
    NightLord: [['會心之眼', '鏢賊的傷害大多靠爆擊，爆擊傷害 140%＋爆擊率 15% 加最多；雖然要 129 等，還是第一隻就練眼機。'], ['神聖之火', '鏢賊血少，HP +60% 才不會被一下秒掉。']],
    Shadower: [['會心之眼', '刀賊沒有特別缺的，會心之眼是加傷害最多的一個；自己沒有激勵以外的增傷 buff。']],
    Hero: [['會心之眼', '激勵、防禦消除自己就有，剩下加最多的是會心之眼。']],
    Paladin: [['最終極速', '聖騎打得慢，攻速再快 1 段（出招更快、多打幾下）很有感（傷害計算表特別標出）。'], ['會心之眼', '再來就是爆擊。魔防消除、聖騎士防禦自己就有。']],
    DarkKnight: [['會心之眼', '黑騎特別吃爆擊（傷害計算表特別標出）。'], ['最終極速', '槍、矛攻速慢，+1 級很有感。']],
    Bowmaster: [['神聖之火', '弓手血少，HP +60% 最需要；會心之眼自己就有。']],
    Marksman: [['最終極速', '弩攻速再快 1 段（出招更快、多打幾下）很有感（傷害計算表特別標出）。'], ['神聖之火', '血少，HP +60% 才不會被秒；會心之眼自己就有。']],
    Corsair: [['神聖之火', '槍神血少，最需要保命：先拿 HP +60%（聖騎士防禦也很有用，但要 129 等＋技能書）。']],
    Buccaneer: [['會心之眼', '最終極速自己就有，剩下加最多的是會心之眼。']],
    Bishop: [['魔防消除', '主教的攻擊是聖屬性魔法，魔消直接讓屬性魔法傷害 ×1.1（乘算），77 等就拿到。'], ['精神強化', '主教自己沒有精神強化，練皇家烈焰巫師的「精神強力」37 等就拿到，還會加女皇的祝福。']],
    ArchMageFP: [['魔防消除', '火、毒都是屬性魔法，魔消直接 ×1.1（乘算），77 等就拿到。精神強化自己就有，不用練烈焰巫師。']],
    ArchMageIL: [['魔防消除', '冰、雷都是屬性魔法，魔消直接 ×1.1（乘算），77 等就拿到。精神強化自己就有，不用練烈焰巫師。']],
    FlameWizard: [['魔防消除', '火屬性魔法，魔消直接 ×1.1（乘算）；精神強力（＝精神強化）、自然力重置自己就有。']],
    SoulMaster: [['魔防消除', '4 轉魂之劍是聖屬性攻擊，魔消讓屬性傷害 +10%，77 等就拿到。'], ['會心之眼', '特別吃爆擊（傷害計算表特別標出）。'], ['最終極速', '攻速再快 1 段（出招更快、多打幾下）也很有感。']],
    WindBreaker: [['會心之眼', '特別吃爆擊（傷害計算表特別標出）。'], ['神聖之火', '血少，HP +60% 才不會被秒。']],
    NightWalker: [['會心之眼', '特別吃爆擊（傷害計算表特別標出）。'], ['神聖之火', '血少，HP +60% 才不會被秒。']],
    Striker: [['魔防消除', '閃雷是雷屬性攻擊，魔消讓屬性傷害 +10%，77 等就拿到。'], ['會心之眼', '特別吃爆擊（傷害計算表特別標出）。'], ['最終極速', '攻速再快 1 段（出招更快、多打幾下）也很有感。']]
  },

  // 各職業自己就有的祝福來源技能（npm run check 會跟技能資料核對）
  own: {
    ArchMageFP: ['精神強化'], ArchMageIL: ['精神強化'], Bishop: ['天使祝福', '神聖祈禱'], Bowmaster: ['會心之眼'], Marksman: ['會心之眼'],
    Buccaneer: ['最終極速'], DarkKnight: ['禦魔陣', '神聖之火', '力量消除'], FlameWizard: ['精神強化', '自然力重置'], Hero: ['激勵', '防禦消除'],
    NightLord: ['速度激發', '幸運術'], NightWalker: ['速度激發'], Shadower: ['速度激發'], Paladin: ['魔防消除', '聖騎士防禦']
  }
};
