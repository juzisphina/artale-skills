// 🧙 Buff 機頁：#/buff 祝福技能、分身先練哪隻（資料在 data/buff.js）
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(f) { return '<img class="bf-ic" src="img/skills/' + f + '.png" alt="" loading="lazy">'; }
  var FOR = { all: '所有人', mage: '法師', phys: '物理職', elem: '用屬性打的（法師、聖騎、聖魂劍士、閃雷悍將）', fpil: '火毒、冰雷', hp: '血多的近戰', boss: '打王的人' };
  var P = window.PEH;
  var SLOTS = 4;
  var cur = '';
  var gcur = '';
  var TABS = [['plan', '🎯 先練哪隻', '結論＋依你的職業排順序'], ['all', '📋 全部祝福技', '4 條規則、15 個技能一覽'], ['guide', '📘 各機怎麼練', '每隻的路線、裝備、配點']];
  function tabOf() { var t = location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[1]; return TABS.some(function (x) { return x[0] === t; }) ? t : 'plan'; }
  function headH() { var h = document.querySelector('header.top'); return (h ? h.offsetHeight : 60) + 10; }
  var keepTabs = false;   // 切分頁時捲到分頁列，不捲回最上面  // 「各 Buff 機怎麼練」目前看哪一隻   // 「依你的本尊職業」目前選的職業（重畫頁面時保留） // 5 個角色欄 − 本尊

  function fits(G, s, key) {
    if (!key) return s.for === 'all' || s.for === 'boss';
    var f = s.for;
    if (f === 'mage') return G.mage.indexOf(key) >= 0;
    if (f === 'phys') return G.mage.indexOf(key) < 0;
    if (f === 'elem' || f === 'fpil' || f === 'hp') return G[f].indexOf(key) >= 0;
    return true;
  }

  // 依本尊職業排出：先練、之後、可有可無、要 4 轉；自己就有的另外列
  function plan(G, key) {
    var own = (key && G.own[key]) || [], exp = key && G.cyg.indexOf(key) < 0, mage = key && G.mage.indexOf(key) >= 0;
    // 速度激發一律由刺客拿：刺客練到 77 等拿幸運術的途中 37 等就有，不用另外練暗夜行者
    var list = G.skills.slice();
    if (mage) list.sort(function (a, b) { return (b.n === '精神強化') - (a.n === '精神強化'); });
    var keys = (key && G.key[key]) || [], keyN = keys.map(function (k) { return k[0]; });
    var out = { key: [], keyWhy: keys, early: [], late: [], low: [], far: [], own: [], skip: [], off: [] };
    // 管理員勾選過要練哪些祝福：pick[職業 key 或 all] = 技能名稱；沒勾過＝照規則自動排
    var pick = G.pick && G.pick[key || 'all'];
    out.picked = !!pick;
    list.forEach(function (s) {
      if (own.indexOf(s.n) >= 0) return out.own.push(s);
      if (pick) {
        if (pick.indexOf(s.n) >= 0) return keyN.indexOf(s.n) >= 0 ? out.key.push(s) : s.lv <= 41 ? out.early.push(s) : out.late.push(s);
        if (!fits(G, s, key)) return out.skip.push(s);
        return s.far ? out.far.push(s) : s.low ? out.low.push(s) : out.off.push(s);
      }
      if (keyN.indexOf(s.n) >= 0) return out.key.push(s);
      if (!fits(G, s, key)) return out.skip.push(s);
      if (s.far && !(s.physLate && key && G.mage.indexOf(key) < 0)) out.far.push(s); else if (s.low) out.low.push(s); else if (s.lv <= 41) out.early.push(s); else out.late.push(s);
    });
    out.key.sort(function (a, b) { return keyN.indexOf(a.n) - keyN.indexOf(b.n); });
    var alts = [];
    out.key.concat(out.early, out.late).forEach(function (s) {
      var a = alts.filter(function (x) { return x.id === s.alt; })[0];
      if (!a) alts.push(a = { id: s.alt, sk: [] });
      a.sk.push(s);
    });
    // 管理員在網站上拖過的順序：order[職業 key 或 all] = 分身 id 的先後
    var ord = G.order && G.order[key || 'all'];
    if (ord) {
      var pos = function (a, i) { var j = ord.indexOf(a.id); return j < 0 ? 1000 + i : j; };
      alts = alts.map(function (a, i) { return [pos(a, i), a]; }).sort(function (x, y) { return x[0] - y[0]; }).map(function (x) { return x[1]; });
    }
    out.alts = alts; out.exp = exp;
    return out;
  }

  function chip(s, mine) { var m = !mine && s.nameIn && s.nameIn[s.alt]; return '<span class="bf-chip">' + icon(m ? m[1] : s.icon) + esc(m ? m[0] : s.n) + '</span>'; }   // 用負責那隻的名字和圖示（烈焰巫師＝紅色精神強力）

  // 「第 N 隻」：管理員可以改字和顏色，每個職業分開存（BUFFGUIDE.no[職業].pN）
  function noTag(G, key, i) {
    var v = G.no && G.no[key || 'all'] && G.no[key || 'all']['p' + (i + 1)];
    return '<span class="bf-no' + (v ? ' ' + esc(v[1]) : '') + '" data-etagv="no.' + (key || 'all') + '.p' + (i + 1) + '">' + (v ? esc(v[0]) : '第' + (i + 1) + '<br>隻') + '</span>';
  }
  // 同一隻要點滿兩個祝福（combo 等級）：comboOf 寫是哪兩個，沒寫＝這隻的全部祝福技能（烈焰巫師）
  function comboNames(G, id) { var A = G.alts[id]; return A.comboOf || G.skills.filter(function (x) { return x.alt === id; }).map(function (x) { return x.n; }); }
  // 計畫第 j 步幾等：這一步和前一步剛好是同一組（例 打火機 禦魔陣→神聖之火），兩個都點滿要 combo 等
  function stepLv(G, a, j) {
    var A = G.alts[a.id], s = a.sk[j], N = A.combo ? comboNames(G, a.id) : [];
    return j && A.combo && N.indexOf(s.n) >= 0 && a.sk.slice(0, j).some(function (x) { return N.indexOf(x.n) >= 0; }) ? Math.max(A.combo, s.lv) : s.lv;
  }
  // ＋ 加／減 Buff 機（編輯中才有）：勾要練哪些祝福，存進 pick[職業]
  function pickForm(G) {
    var key = cur || null, p = plan(G, key), inPlan = {}, d = document.getElementById('peDlg');
    p.alts.forEach(function (a) { a.sk.forEach(function (s) { inPlan[s.n] = 1; }); });
    if (!d) { d = document.createElement('dialog'); d.id = 'peDlg'; document.body.appendChild(d); }
    var cname = key ? ((window.CLASSES || []).filter(function (c) { return c.key === key; })[0] || {}).name : '通用';
    // 跟頁面一樣的分組：計畫裡（第 N 隻）／這次沒排／可有可無／要 4 轉／對你沒用／自己就有
    function item(s, on, dis, why) {
      var nm = s.nameIn && s.nameIn[s.alt] ? s.nameIn[s.alt][0] : s.n, ic = s.nameIn && s.nameIn[s.alt] ? s.nameIn[s.alt][1] : s.icon;
      return '<label' + (dis ? ' class="faint"' : '') + '><input type="checkbox" value="' + esc(s.n) + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '>' +
        icon(ic) + '<b>' + esc(nm) + '</b><small class="muted">' + esc(G.alts[s.alt].n.split(' → ')[0]) + '練・' + s.lv + ' 等・' + esc(s.eff.replace(/<[^>]+>/g, '').slice(0, 20)) + (why ? '・' + why : '') + '</small></label>';
    }
    function box(t, list, on, dis) { return list.length ? '<fieldset><legend>' + t + '</legend>' + list.map(function (s) { return item(s, on, dis); }).join('') + '</fieldset>' : ''; }
    d.innerHTML = '<div class="dlg pe"><h3>＋ 加／減 Buff 機（' + esc(cname) + '）</h3>' +
      '<p class="muted small">打勾＝排進計畫（同一隻分身的技能會排在同一隻）。新加的那隻排在最後，可以再用 ⠿ 拖 調順序。</p>' +
      '<div class="bf-pick">' +
      (p.alts.length ? '<fieldset class="in"><legend>🎯 在計畫裡（取消勾＝拿掉）</legend>' + p.alts.map(function (a, i) {
        return '<div class="bf-pick-no">第 ' + (i + 1) + ' 隻：' + esc(G.alts[a.id].n.split(' → ')[0]) + '</div>' + a.sk.map(function (s) { return item(s, true); }).join('');
      }).join('') + '</fieldset>' : '') +
      box('⏸️ 這次沒排進去', p.off) + box('🤏 可有可無', p.low) + box('🏔️ 要練到 4 轉（126～129 等）', p.far) +
      box('❌ 對你沒用（也可以勾）', p.skip) + box('✅ 你自己就有，不用練', p.own, false, true) + '</div>' +
      '<div class="dlg-row">' + (p.picked ? '<button type="button" value="auto" class="ghost" title="不用自己勾的，照網站規則自動排">↩️ 用自動排的</button>' : '') +
      '<span class="grow"></span><button type="button" value="no" class="ghost">取消</button><button type="button" value="ok" class="primary">套用</button></div></div>';
    function close(fn) { return function () { d.close(); if (fn) { fn(); window.PageEdit.refresh(); } }; }
    d.querySelector('button[value=no]').onclick = close();
    var auto = d.querySelector('button[value=auto]');
    if (auto) auto.onclick = close(function () { delete G.pick[key || 'all']; });
    d.querySelector('button[value=ok]').onclick = close(function () {
      G.pick = G.pick || {};
      G.pick[key || 'all'] = Array.prototype.map.call(d.querySelectorAll('.bf-pick input:checked'), function (x) { return x.value; });
    });
    d.showModal();
  }
  // 🎨 一列的底色（第 N 個位置），存進 rowc[職業].pN；'none'＝不要底色
  function rowColorForm(G, n) {
    var key = cur || 'all', v = G.rowc && G.rowc[key] && G.rowc[key]['p' + n], d = document.getElementById('peDlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'peDlg'; document.body.appendChild(d); }
    var C = [['', '自動（職業重點才橘色）'], ['go', '橘'], ['later', '藍'], ['c-green', '綠'], ['c-red', '紅'], ['c-purple', '紫'], ['low', '灰'], ['none', '不要底色']];
    d.innerHTML = '<div class="dlg pe"><h3>🎨 第 ' + n + ' 列的底色</h3><div class="bf-rcpick">' + C.map(function (c) {
      return '<label><input type="radio" name="bfRc" value="' + c[0] + '"' + ((v || '') === c[0] ? ' checked' : '') + '><span class="bf-rcsw rc-' + (c[0] || 'auto') + '">' + c[1] + '</span></label>';
    }).join('') + '</div><p class="muted small">底色跟著位置走：把別隻拖到第 ' + n + ' 列，就會用這個顏色。改完按「套用」，最後按「💾 存檔」。</p>' +
      '<div class="dlg-row"><span class="grow"></span><button type="button" value="no" class="ghost">取消</button><button type="button" value="ok" class="primary">套用</button></div></div>';
    d.querySelector('button[value=no]').onclick = function () { d.close(); };
    d.querySelector('button[value=ok]').onclick = function () {
      var c = (d.querySelector('input[name=bfRc]:checked') || {}).value || '';
      d.close();
      G.rowc = G.rowc || {}; G.rowc[key] = G.rowc[key] || {};
      if (c) G.rowc[key]['p' + n] = c; else delete G.rowc[key]['p' + n];
      window.PageEdit.refresh();
    };
    d.showModal();
  }
  // ---------- 技能怎麼點：編輯時用下拉選技能＋填級數，不用手打 ----------
  var NUMS = '0０零1１一2２二3３三4４四';
  function stageSkills(g, job) {   // 這個職業、這一轉的技能（job 寫「3 轉（騎士）」或「二轉」）；找不到哪一轉就給全部
    var S = window.SKILLS_BY && window.SKILLS_BY[g.cls] && window.SKILLS_BY[g.cls].new;
    if (!S) return null;
    var m = String(job).match(/([0-4０-４零一二三四])\s*轉/), n = m ? Math.floor(NUMS.indexOf(m[1]) / 3) : -1;
    return n >= 0 && S.stages[n] ? S.stages[n].skills : [].concat.apply([], S.stages.map(function (st) { return st.skills; }));
  }
  function parseStep(t) { var m = String(t).match(/^(.+?)\s*[（(]\s*(\d+|滿)\s*[)）]$/); return m ? { n: m[1].trim(), lv: m[2] === '滿' ? 0 : +m[2] } : { n: String(t), lv: 0 }; }   // 「(滿)」＝點滿（級數框顯示最高級）
  function nextStep(g, job, arr) {   // ＋ 加技能：這一轉還沒出現在這條路線的第一個技能，點滿
    var L = stageSkills(g, job) || [], used = arr.map(function (t) { return parseStep(t).n; });
    var s = L.filter(function (x) { return used.indexOf(x.name) < 0; })[0] || L[0];
    return s ? s.name + '(' + s.max + ')' : '新技能(1)';
  }
  function stepEd(g, job, p, t, i) {
    var L = stageSkills(g, job);
    if (!L) {   // 技能資料還沒載入：先載，載好重畫
      if (window.App && window.App.ensureSkills) window.App.ensureSkills(g.cls).then(function () { if (window.PageEdit && window.PageEdit._state()) window.PageEdit.redraw(); });
      return '<span>' + esc(t) + '</span>';
    }
    var S = window.SKILLS_BY[g.cls].new, others = [].concat.apply([], S.stages.map(function (x) { return x.skills; })).filter(function (x) { return L.indexOf(x) < 0; });
    var st = parseStep(t), all = L.concat(others), hit = all.filter(function (x) { return x.name === st.n; })[0];
    function opt(x) { return '<option value="' + esc(x.name) + '"' + (hit === x ? ' selected' : '') + '>' + esc(x.name) + '（最高 ' + x.max + '）</option>'; }
    return '<span class="pe-ui bf-wsel" contenteditable="false"><select data-bfsel="1" data-p="' + p + '" data-i="' + i + '" title="選技能">' +
      (hit ? '' : '<option value="__keep" selected>' + esc(t) + '</option>') +
      '<optgroup label="這一轉">' + L.map(opt).join('') + '</optgroup><optgroup label="其他轉">' + others.map(opt).join('') + '</optgroup>' +
      '<option value="__text">✏️ 自己打字…</option></select>' +
      (hit ? '<input type="number" data-bflv="1" data-p="' + p + '" data-i="' + i + '" min="1" max="' + hit.max + '" value="' + (st.lv || hit.max) + '" title="點到幾級（最高 ' + hit.max + '）"><small class="muted">級</small>' : '') + '</span>';
  }
  function planHtml(G, key, name) {
    // 計畫下面的提醒：管理員改過就用改過的（每個職業分開存 notes[職業].over/fit/queen），清空＝回到自動
    function note(k, cls, def) { var v = G.notes && G.notes[key || 'all'] && G.notes[key || 'all'][k]; return '<p class="notice ' + cls + '">' + P.EH('notes.' + (key || 'all') + '.' + k, v || def) + '</p>'; }
    var p = plan(G, key), editing = window.PageEdit && window.PageEdit._state() && window.PageEdit._state().id === 'bf-mine';
    var lateOnly = p.alts.filter(function (a) { return !(G.alts[a.id].cyg && p.exp) && a.sk.every(function (s, j) { return stepLv(G, a, j) <= 41; }); });
    var html = '<div class="bf-plan">' +
      '<h3>' + (name ? '本尊是<b>' + esc(name) + '</b>：' : '還沒選職業（通用順序）：') + '要練 <b>' + p.alts.length + ' 隻</b> Buff 機</h3>' +
      (editing ? '<p class="pe-ui bf-pickbar" contenteditable="false"><button type="button" class="primary" data-bfpick="1">＋ 加／減 Buff 機（勾要練哪些）</button>' + (p.picked ? ' <small class="muted">這個職業是手動勾的</small>' : ' <small class="muted">目前照規則自動排</small>') + '</p>' : '') +
      (p.keyWhy.length ? p.keyWhy.map(function (k) { return '<p class="notice bf-key">🎯 <b>你的職業重點：' + esc(k[0]) + '</b>　' + esc(k[1]) + '</p>'; }).join('') : '') +
      '<ol class="bf-alts" data-el="order.' + (key || 'all') + '">' + p.alts.map(function (a, i) {
        var A = G.alts[a.id], top = a.sk[a.sk.length - 1], isKey = a.sk.some(function (s) { return p.key.indexOf(s) >= 0; });
        var rc = G.rowc && G.rowc[key || 'all'] && G.rowc[key || 'all']['p' + (i + 1)];   // 管理員選的底色（跟著位置），沒選＝職業重點才橘色
        return '<li' + (rc ? (rc === 'none' ? '' : ' class="rc-' + esc(rc) + '"') : isKey ? ' class="key"' : '') + ' data-er="order.' + (key || 'all') + '.' + i + '" data-erv="' + a.id + '">' + noTag(G, key, i) + icon(A.icon) + (editing ? '<button type="button" class="pe-ui bf-rcbtn ghost" contenteditable="false" data-bfrc="' + (i + 1) + '" title="改這一列的底色">🎨 底色</button>' : '') +
          '<div><b>' + esc(top.lv <= 41 ? A.n.split(' → ')[0] : A.n) + '</b> <small class="muted">' + esc(A.job) + '</small>' +
          (isKey ? ' <span class="bf-tag ' + esc(G.keyTag ? G.keyTag[1] : 'go') + '" data-etagv="keyTag">' + esc(G.keyTag ? G.keyTag[0] : '職業重點') + '</span>' : '') + guideLink(G, a.id) + (a.sk.length > 1 ? '<div class="bf-same">這一隻要拿 ' + a.sk.length + ' 個祝福：</div>' : '') +
          '<div class="bf-steps">' + a.sk.map(function (s, j) {   // 每個祝福自己一行：幾等、圖示、名字、效果
            var m = s.nameIn && s.nameIn[a.id];
            return '<div class="bf-step"><em class="bf-step-lv">' + stepLv(G, a, j) + ' 等</em>' + icon(m ? m[1] : s.icon) +
              '<span><b>' + esc(m ? m[0] : s.n) + '</b>' + (m && m[0] !== s.n ? '<small class="muted">（＝' + esc(s.n) + '）</small>' : '') +
              '<small class="bf-step-eff">' + esc(String(s.eff).replace(/<[^>]+>/g, '')) + '</small></span></div>';
          }).join('') + '</div>' +
          '<small class="muted">練到 ' + Math.max.apply(null, a.sk.map(function (s, j) { return stepLv(G, a, j); })) + ' 等就可以停' + (top.lv <= 41 && !(A.cyg && p.exp) ? '，之後刪掉也不會失去祝福' : '') + '</small>' + (A.cyg && p.exp ? '<small class="bf-cyg">👑 皇家角色：之後越練越高，你的「女皇的祝福」越高（突襲也有效），建議留著</small>' : '') + '</div></li>';
      }).join('') + '</ol>' +
      (p.alts.length > SLOTS ? note('over', 'ok', '👉 超過 4 個空位也沒關係：' + (lateOnly.length ? lateOnly.map(function (a) { return esc(G.alts[a.id].n.split(' → ')[0]); }).join('、') +
        ' 這種只要練到 41 等以下的，' : '先練到等級的那隻，') + '<b>解鎖後就可以刪角</b>（祝福技能永久保留），空出來的欄位再練下一隻。')
        : note('fit', 'ok', '👉 5 個角色欄（本尊＋4 隻）剛好夠用。')) +
      (p.exp && !p.alts.some(function (a) { return G.alts[a.id].cyg; }) ? note('queen', 'bf-key', '👑 你的 Buff 機都是冒險家，拿不到「女皇的祝福」。想要的話，另外練一隻皇家（最高等那隻算，每 20 等 +1 攻擊、+3 魔力，突襲也有效）。') : '') +
      (p.own.length ? '<p class="small">✅ <b>你自己就有，不用練：</b>' + p.own.map(function (s) { return chip(s, 1); }).join(' ') + '</p>' : '') +
      (p.off.length ? '<p class="small">⏸️ <b>這次沒排進去：</b>' + p.off.map(chip).join(' ') + '</p>' : '') +
      (p.low.length ? '<p class="small">🤏 <b>可有可無：</b>' + p.low.map(chip).join(' ') + '</p>' : '') +
      (p.far.length ? '<p class="small">🏔️ <b>要練到 4 轉（126～129 等）才有，最後再練：</b>' + p.far.map(chip).join(' ') + '</p>' : '') +
      (key && p.skip.length ? '<p class="small muted">❌ 對你沒用：' + p.skip.map(function (s) { return esc(s.n); }).join('、') + '</p>' : '') +
      '</div>';
    return html;
  }

  // ---------- 📘 各 Buff 機怎麼練（練功路線、裝備、技能配點）----------
  function guideOf(G) {
    var L = G.guides || [];
    for (var i = 0; i < L.length; i++) if (L[i].id === gcur) return i;
    return L.length ? 0 : -1;
  }
  function guideLink(G, alt) {
    var L = (G.guides || []).filter(function (x) { return x.alt === alt; });
    return L.map(function (g) {   // 同一隻有兩份（會心機：弓／弩）就各放一個
      var tag = L.length > 1 ? (g.title.split('｜')[0].match(/[（(]([^）)]+)[）)]/) || [])[1] : '';
      return ' <a href="#" class="bf-glink" data-guide="' + esc(g.id) + '">📘 怎麼練' + (tag ? '（' + esc(tag) + '）' : '') + '</a>';
    }).join('');
  }
  function guidesHtml(G) {
    var L = G.guides || [], gi = guideOf(G);
    if (gi < 0) return '';
    var sked = window.PageEdit && window.PageEdit._state() && window.PageEdit._state().id === 'bf-g-skills';   // 技能怎麼點 正在編輯
    var g = L[gi], gp = 'guides.' + gi, dash = '<span class="faint pe-hide">—</span>';
    function lvs(x) {   // 從「最低畢業等級」抓出幾等畢業，選單上直接看得到
      var f = (x.facts || []).filter(function (f) { return /畢業等級/.test(f[0]); })[0];
      var m = f ? String(f[1]).match(/Lv\.?\s*\d+/g) : null;
      return m ? m.map(function (t) { return t.replace(/\D/g, ''); }).join('／') + ' 等畢業' : '';
    }
    var picker = L.length > 1 ? '<div class="bf-gpick">' + L.map(function (x, i) {
      return '<button type="button" class="bf-gcard' + (i === gi ? ' on' : '') + '" data-g="' + esc(x.id) + '">' + icon(G.alts[x.alt] ? G.alts[x.alt].icon : '') + '<b>' + esc(x.title.split('｜')[0]) + '</b><small>' + esc(lvs(x)) + '</small></button>';
    }).join('') + '</div>' : '';
    return '<section class="card" id="bf-guide" data-ed="' + gp + '.alt,' + gp + '.cls">' + P.TX('h2', 'buff.guide.h', '📘 各 Buff 機怎麼練') +
      P.TX('p', 'buff.guide.p', '每一隻 Buff 機自己的練功路線、裝備和技能怎麼點。<b>暖金色</b>的等級＝這隻可以畢業了。', 'class="muted small"') + picker +
      '<h3 class="bf-g-title">' + icon(G.alts[g.alt] ? G.alts[g.alt].icon : '') + P.E(gp + '.title', g.title) + '</h3>' +
      '<nav class="dojo-nav bf-g-nav pe-hide"><a href="#" data-jump="bf-g-route">🗺️ 練功路線</a><a href="#" data-jump="bf-g-gear">🛡️ 裝備</a><a href="#" data-jump="bf-g-skills">📝 技能怎麼點</a><a href="#" data-jump="bf-how">🏃 練最快的方法</a></nav>' +
      '<dl class="bf-g-facts"' + P.L(gp + '.facts') + '>' + g.facts.map(function (f, i) {
        var fp = gp + '.facts.' + i;
        return '<div' + P.R(fp) + '><dt>' + P.E(fp + '.0', f[0]) + '</dt><dd>' + P.E(fp + '.1', f[1]) + '</dd></div>';
      }).join('') + '</dl></section>' +

      '<section class="card" id="bf-g-route">' + P.TX('h2', 'buff.guide.route.h', '🗺️ 練功路線 <span class="muted">暖金色＝祝福技能畢業的等級</span>') +
      '<div class="tbl-wrap"><table class="dojo-tbl bf-g-tbl bf-g-rt" style="min-width:860px"><thead><tr><th>等級</th><th>方式</th><th>地圖／組隊任務</th><th>打什麼</th><th>每 10 分鐘經驗</th><th>重點</th></tr></thead><tbody' + P.L(gp + '.route') + '>' +
      g.route.map(function (r, i) {
        var rp = gp + '.route.' + i;
        return '<tr' + (r.grad ? ' class="bf-grad"' : '') + P.R(rp) + '><td><b>' + P.E(rp + '.lv', r.lv) + '</b>' + (r.grad ? '<br><span class="bf-tag go">畢業</span>' : '') + '</td><td>' + P.E(rp + '.how', r.how) + '</td><td class="l">' + P.E(rp + '.map', r.map) + '</td><td class="l small">' + P.E(rp + '.mob', r.mob) + '</td>' +
          '<td class="small">' + P.E(rp + '.eff', r.eff || '') + (r.eff ? '' : dash) + '</td><td class="l small">' + P.E(rp + '.note', r.note) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>' +

      '<section class="card" id="bf-g-gear">' + P.TX('h2', 'buff.guide.gear.h', '🛡️ 裝備和資源怎麼用') +
      '<div class="tbl-wrap"><table class="dojo-tbl bf-g-tbl"><thead><tr><th>項目</th><th>推薦</th><th>怎麼拿、建議</th></tr></thead><tbody' + P.L(gp + '.gear') + '>' +
      g.gear.map(function (x, i) {
        var xp = gp + '.gear.' + i;
        return '<tr' + P.R(xp) + '><td class="l"><b>' + P.E(xp + '.k', x.k) + '</b></td><td class="l">' + P.E(xp + '.item', x.item) + '</td><td class="l small">' + P.E(xp + '.how', x.how) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>' +

      '<section class="card" id="bf-g-skills">' + P.TX('h2', 'buff.guide.skills.h', '📝 技能怎麼點 <span class="muted">照箭頭順序，括號＝點到幾級</span>') +
      '<ol class="bf-g-sk"' + P.L(gp + '.skills') + '>' + g.skills.map(function (k, i) {
        var kp = gp + '.skills.' + i;
        return '<li' + P.R(kp) + '><b class="bf-g-job">' + P.E(kp + '.job', k.job) + '</b>' + k.ways.map(function (w, j) {
          var wp = kp + '.ways.' + j;
          if (!sked) return '<div class="q-route">' + (w.k ? '<span class="q-route-k">' + esc(w.k) + '</span>' : '') +
            w.w.filter(function (t) { return t; }).map(function (t, m) { return (m ? '<i>→</i>' : '') + '<span>' + esc(t) + '</span>'; }).join('') + '</div>';
          // 編輯中：每個技能可以改字、✕ 刪；一條路線可以 ＋ 加技能、✕ 刪這條（路線名稱空白＝不顯示）
          return '<div class="q-route"><span class="q-route-k" title="這條路線的名稱，可以留空">' + P.E(wp + '.k', w.k || '') + '</span>' +
            w.w.map(function (t, m) { return (m ? '<i>→</i>' : '') + '<span class="bf-wstep" data-i="' + m + '"><button type="button" class="pe-ui bf-wgrip" contenteditable="false" data-bfdrag="' + wp + '.w" title="按住拖動，改技能順序">⠿</button>' + stepEd(g, k.job, wp + '.w', t, m) + '<button type="button" class="pe-ui bf-wx" contenteditable="false" data-bfw="del" data-p="' + wp + '.w" data-i="' + m + '" title="刪掉這個技能">✕</button></span>'; }).join('') +
            '<button type="button" class="pe-ui bf-wbtn" contenteditable="false" data-bfw="add" data-p="' + wp + '.w" title="在最後加一個技能（從下拉選單換技能、改級數）">＋ 加技能</button>' +
            '<button type="button" class="pe-ui bf-wbtn" contenteditable="false" data-bfw="del" data-p="' + kp + '.ways" data-i="' + j + '">✕ 刪這條</button></div>';
        }).join('') + (sked ? '<button type="button" class="pe-ui bf-wbtn" contenteditable="false" data-bfw="addway" data-p="' + kp + '.ways">＋ 加一條路線</button>' : '') +
          '<p class="small muted">' + P.E(kp + '.note', k.note) + '</p></li>';
      }).join('') + '</ol>' +
      (g.tip ? '<p class="notice ok">💡 ' + P.E(gp + '.tip', g.tip) + '</p>' : '') + '</section>';
  }

  // 誰練：哪隻分身、幾等拿到；同一隻要點滿兩個祝福技能時，提醒兩個都點滿要幾等
  function whoHtml(G, altId, lv, sn) {
    var A = G.alts[altId], altN = esc(lv < 70 ? A.n.split(' → ')[0] : A.n.split(' → ').pop());
    var both = A.combo && sn && comboNames(G, altId).indexOf(sn) >= 0 ? G.skills.filter(function (x) { return x.alt === altId && comboNames(G, altId).indexOf(x.n) >= 0; }).map(function (x) { return '「' + esc(x.nameIn && x.nameIn[altId] ? x.nameIn[altId][0] : x.n) + '」'; }) : [];
    var comboTip = both.length > 1 ? '<small class="bf-combo">⚠️ 同一隻' + altN + '要' + both.join('和') + '兩個都點滿：<b>' + A.combo + ' 等</b>（不是 ' + lv + ' 等）</small>' : '';
    return '<b>' + altN + '</b><br><em class="bf-lv">' + (comboTip ? '只點這個：' : '') + lv + ' 等拿到</em>' + comboTip;
  }

  // 表格一行＝一個技能。精神強化有兩個職業的技能能解鎖（烈焰巫師紅色「精神強力」、巫師綠色「精神強化」），分成兩行
  function tableHtml(G) {
    function tagOf(s) { return s.tag && s.tag[0] ? s.tag : s.far ? ['要 4 轉', 'far'] : s.low ? ['可有可無', 'low'] : s.lv <= 41 ? ['先練', 'go'] : ['之後', 'later']; }
    var rows = [];
    G.skills.forEach(function (s, i) {
      var nm = s.nameIn && s.nameIn[s.alt], sp = 'skills.' + i;
      rows.push({ s: s, p: sp, np: nm ? null : sp + '.n', n: nm ? nm[0] : s.n, ic: nm ? nm[1] : s.icon, who: whoHtml(G, s.alt, s.lv, s.n), why: s.why, wp: sp + '.why', other: s.also && s.also[0].sk });
      (s.also || []).forEach(function (o, j) { var op = sp + '.also.' + j; rows.push({ s: s, p: op, np: op + '.sk', n: o.sk, ic: o.icon, who: '<b>' + P.E(op + '.n', o.n) + '</b><br><em class="bf-lv">' + o.lv + ' 等拿到</em>', why: o.why, wp: op + '.why', other: nm ? nm[0] : s.n }); });
    });
    return '<div class="tbl-wrap"><table class="dojo-tbl bf-tbl"><thead><tr><th>祝福技能</th><th>效果</th><th>誰練、幾等拿到</th><th>誰用得到</th></tr></thead><tbody' + P.L('skills') + '>' +
      rows.map(function (r) {
        var s = r.s, t = tagOf(s);
        return '<tr' + P.R(r.p) + '><td class="l">' + icon(r.ic) + '<b>' + (r.np ? P.E(r.np, r.n) : esc(r.n)) + '</b>' + (r.n !== s.n ? '<small class="muted">（解鎖祝福的' + esc(s.n) + '）</small>' : '') + '<br><span class="bf-tag ' + esc(t[1]) + '" data-etag="' + r.p.replace(/\.also\.\d+$/, '') + '">' + esc(t[0]) + '</span>' +
          (r.other ? '<small class="bf-combo">和「' + esc(r.other) + '」解鎖同一個祝福，兩個練一個就好</small>' : '') + '</td>' +
          '<td class="l">' + P.E(r.p.indexOf('.also.') > 0 ? r.p.replace(/\.also\.\d+$/, '') + '.eff' : r.p + '.eff', s.eff) + '</td>' +
          '<td class="l">' + r.who + '</td>' +
          '<td class="l">誰用得到：<b>' + esc(FOR[s.for]) + '</b>' + '<br><small class="muted">' + P.E(r.wp, r.why) + '</small></td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function render(app) {
    var G = window.BUFFGUIDE, C = window.CLASSES || [];
    document.title = 'Buff 機：祝福技能先練哪隻｜Artale 橘子攻略站';
    var tab = tabOf();
    var html = '<p class="crumb"><a href="#/">← 回首頁</a></p>' +
      '<section class="hero" id="bf-hero">' + P.TX('h1', 'buff.h1', '🧙 Buff 機：<b>先練哪隻？要練幾隻？</b>') +
      P.TX('p', 'buff.intro', '任何一隻角色把指定技能<b>點滿</b>，整個帳號的角色都能用「祝福的〇〇」。所以 Buff 機只要練到<b>點滿那個技能的等級</b>就好，不用練很高。') +
      '</section>' +
      '<div class="tabs bf-tabs" id="bf-tabs">' + TABS.map(function (t) { return '<a class="tab' + (t[0] === tab ? ' on' : '') + '" href="#/buff/' + t[0] + '"><b>' + t[1] + '</b><span>' + t[2] + '</span></a>'; }).join('') + '</div>' +

      (tab === 'plan' ? 
      '<section class="card" id="bf-sum">' + P.TX('h2', 'buff.sum.h', '🏁 結論：大部分人這樣練') +
      P.TX('div', 'buff.sum',
        '<div><span class="bf-tag go">先練</span><b>3 隻，都只要 37～41 等</b><span>刺客（速度激發）、狂戰士（激勵）、槍騎兵（神聖之火）。<b>主教</b>再加一隻葉子機，用皇家<b>烈焰巫師</b>練（精神強力＝精神強化）；火毒、冰雷自己就有葉子，不用練。皇家分身還會加你的女皇的祝福。3 倍活動中一兩天就練完。</span></div>' +
        '<div><span class="bf-tag later">之後</span><b>練等、賺錢再升級</b><span>刺客練到 77 等拿幸運術（楓幣 +60%）；有耐心再練祭司到 81 等拿神聖祈禱（經驗 +25～50%）。</span></div>' +
        '<div><span class="bf-tag far">看職業</span><b>要 4 轉的</b><span>會心之眼、最終極速、聖騎士防禦要 126～129 等，等於再練一隻主力。但很多職業特別吃會心之眼、最終極速，這些職業就該先練（下面選職業會排好）。</span></div>', 'class="bf-sum"') + '</section>' +

      '<section class="card" id="bf-mine" data-ed="alts,key,own">' + P.TX('h2', 'buff.mine.h', '🎯 依你的本尊職業') +
      P.TX('p', 'buff.mine.p', '點你的職業，會排出「第幾隻練什麼、練到幾等」：先排<b>職業重點</b>（這個職業特別吃的，依傷害計算和職業屬性判斷），再照通用順序；自己就有的技能會自動跳過。', 'class="muted small"') +
      '<div class="chips bf-cls"><button type="button" class="chip feat' + (cur ? '' : ' on') + '" data-k=""><img class="bf-av" src="img/orange.svg" alt="">通用</button>' +
      C.map(function (c) { return '<button type="button" class="chip feat' + (cur === c.key ? ' on' : '') + '" data-k="' + esc(c.key) + '"><img class="bf-av" src="' + esc(c.img) + '" alt="" loading="lazy">' + esc(c.name) + '</button>'; }).join('') + '</div>' +
      '<div id="bfOut">' + planHtml(G, cur || null, cur ? (C.filter(function (c) { return c.key === cur; })[0] || {}).name : '') + '</div></section>' : '') +

      (tab === 'all' ?
      '<section class="card" id="bf-rule">' + P.TX('h2', 'buff.rule.h', '📏 先懂 4 條規則') +
      P.TX('div', 'buff.rules',
        '<div><b>點滿就解鎖</b><span>帳號內任一角色把技能點到最高級，全帳號永久解鎖。</span></div>' +
        '<div><b>刪角也不會消失</b><span>解鎖後重置技能、刪掉那隻角色都沒關係，所以角色欄可以重複用。</span></div>' +
        '<div><b>只加自己</b><span>祝福技能只對施放的角色有效，不能分給隊友。在「0 轉技能」裡設快捷鍵。</span></div>' +
        '<div><b>突襲、道場不能用</b><span>一般地圖、村莊可以用；進突襲、武陵道場會被取消。所以主要是<b>練等、賺錢</b>用。</span></div>', 'class="bf-rules"') +
      P.TX('div', 'buff.queen', '<b>👑 皇家騎士團的兩個被動（不用點，自動有）</b>' +
        '<span><b>女皇的祝福</b>（冒險家才有）：看帳號裡<b>最高等的皇家角色</b>，每 10 等 +1 級，每 2 級 +1 攻擊、+3 魔力。例：皇家練到 80 等＝+4 攻擊、+12 魔力。<b>突襲、組隊任務、道場都有效</b>。</span>' +
        '<span><b>精靈的祝福</b>（皇家才有）：反過來看最高等的冒險家角色。</span>' +
        '<span>皇家的「精神強力」（烈焰巫師）、「速度激發」（暗夜行者）點滿，一樣解鎖祝福的精神強化、速度激發，<b>還會加女皇的祝福</b>。所以主教的葉子機選烈焰巫師；速度激發則用刺客拿，因為刺客之後還要練到 77 等拿幸運術，一隻就夠。</span>', 'class="bf-queen"') + '</section>' +

      '<section class="card" id="bf-all">' + P.TX('h2', 'buff.all.h', '📋 全部 15 個祝福技能') +
      P.TX('p', 'buff.all.p', '精神強化有兩個職業的技能可以解鎖：烈焰巫師的「精神強力」（紅色葉子）、巫師的「精神強化」（綠色葉子），所以分成兩行。', 'class="muted small"') + tableHtml(G) +
      P.TX('p', 'buff.all.foot', '「幾等拿到」＝照轉職點數算，最快幾等能把技能點滿。效果是 V3 技改後的數字。11/25 新增：防禦消除、聖騎士防禦、自然力重置。', 'class="muted small"') + '</section>' : '') +

      (tab === 'guide' ? guidesHtml(G) +

      '<section class="card" id="bf-how">' + P.TX('h2', 'buff.how.h', '🏃 Buff 機怎麼練最快') +
      P.TX('ul', 'buff.how',
        '<li><b>先練刺客：</b>37 等拿到速度激發後，之後每隻分身一出生就有滿速，練起來都更快。</li>' +
        '<li><b>點技能：</b>先點能打怪的技能，目標技能在剛好夠點的等級一次點滿；Buff 機不用管血量、不用洗點。</li>' +
        '<li><b>趁 3 倍組隊活動（到 12/15）：</b>10～21 打月妙、21～35 打超綠、35 起打 101，37～41 等很快。77～81 等那隻可以找人金勾大帶小。<a href="#/exp">看練等比較 →</a></li>' +
        '<li><b>錢和裝備：</b>倉庫可以把本尊的錢、裝備給分身；升級箱子送的裝備就夠用。</li>', 'class="bf-how"') + '</section>' : '') +

      '<section class="card" id="cmtCard">' + P.TX('h2', 'buff.cmt.h', '💬 你練了哪些 Buff 機？') +
      P.TX('p', 'buff.cmt.p', '留言寫：本尊職業／練了哪幾隻／練到幾等／哪個祝福最有感。', 'class="muted small"') + '<div id="giscusBox"></div></section>';
    app.innerHTML = html;
    app.querySelectorAll('.bf-tabs a').forEach(function (a) { a.onclick = function () { keepTabs = true; }; });
    app.querySelectorAll('[data-jump]').forEach(function (a) {
      a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - headH(), behavior: 'smooth' }); };
    });
    // 📘 換看哪一隻的攻略；計畫裡的「📘 怎麼練」直接跳過去
    function showGuide(id) {
      gcur = id;
      if (tabOf() !== 'guide') { keepTabs = true; location.hash = '#/buff/guide'; return; }
      if (document.querySelector('#app .pe-on') && window.PageEdit) return window.PageEdit.refresh();
      var y = window.scrollY; window.App.render(); window.scrollTo(0, y);
    }
    ['bf-mine', 'bf-guide', 'bf-g-skills'].forEach(function (id) {   // 區塊每次重畫都是新的，掛在區塊上不會重複
      var sec = document.getElementById(id); if (!sec) return;
      // ⠿ 按住拖動技能，改同一條路線裡的先後（滑鼠、手機都可以）
      if (id === 'bf-g-skills') sec.addEventListener('pointerdown', function (e) {
        var h = e.target.closest('[data-bfdrag]'); if (!h) return;
        e.preventDefault();
        var step = h.closest('.bf-wstep'), box = step.parentNode, start = +step.dataset.i;
        function steps() { return Array.prototype.slice.call(box.querySelectorAll(':scope > .bf-wstep')); }
        box.classList.add('bf-wdragging'); step.classList.add('pe-dragging');
        try { h.setPointerCapture(e.pointerId); } catch (x) {}
        function move(ev) {
          if (ev.clientY < 80) window.scrollBy(0, -14); else if (ev.clientY > window.innerHeight - 60) window.scrollBy(0, 14);
          var t = document.elementFromPoint(ev.clientX, ev.clientY); t = t && t.closest('.bf-wstep');
          if (!t || t === step || t.parentNode !== box) return;
          var all = steps(); if (all.indexOf(step) < all.indexOf(t)) t.after(step); else t.before(step);
        }
        function up() {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          var order = steps().map(function (x) { return +x.dataset.i; });
          window.PageEdit.collect();
          if (order.join() !== order.slice().sort(function (a, b) { return a - b; }).join()) {
            var arr = h.dataset.bfdrag.split('.').reduce(function (o, k) { return o[/^\d+$/.test(k) ? +k : k]; }, G), copy = arr.slice();
            arr.splice.apply(arr, [0, arr.length].concat(order.map(function (i) { return copy[i]; })));
          }
          window.PageEdit.redraw();
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
      if (id === 'bf-g-skills') sec.addEventListener('change', function (e) {   // 下拉換技能、改級數：直接寫回資料
        var el = e.target; if (!el.dataset || !(el.dataset.bfsel || el.dataset.bflv)) return;
        window.PageEdit.collect();
        var arr = el.dataset.p.split('.').reduce(function (o, k) { return o[/^\d+$/.test(k) ? +k : k]; }, G), i = +el.dataset.i, ks = el.dataset.p.split('.');
        var L = [].concat.apply([], ((window.SKILLS_BY[G.guides[+ks[1]].cls] || {}).new || { stages: [] }).stages.map(function (x) { return x.skills; })), st = parseStep(arr[i]);
        if (el.dataset.bfsel) {
          if (el.value === '__keep') return;
          if (el.value === '__text') { var v = prompt('自己打字（例：剩下點數隨意分配）', arr[i]); if (v != null && v.trim()) arr[i] = v.trim(); }
          else { var x = L.filter(function (y) { return y.name === el.value; })[0]; arr[i] = x.name + '(' + Math.min(st.lv || x.max, x.max) + ')'; }
        } else {
          var h = L.filter(function (y) { return y.name === st.n; })[0], lv = Math.max(1, Math.min(+el.value || 1, h ? h.max : 99));
          arr[i] = st.n + '(' + lv + ')';
        }
        window.PageEdit.redraw();
      });
      sec.addEventListener('click', function (e) {
        var a = e.target.closest('[data-guide]'), b = e.target.closest('.bf-gpick [data-g]');
        var wb = e.target.closest('[data-bfw]');
        if (wb) {   // 技能怎麼點：加／刪技能、加／刪路線（先把畫面上改的字收進資料，再改陣列、重畫）
          e.preventDefault(); window.PageEdit.collect();
          var arr = wb.dataset.p.split('.').reduce(function (o, k) { return o[/^\d+$/.test(k) ? +k : k]; }, G);
          if (wb.dataset.bfw === 'del') arr.splice(+wb.dataset.i, 1);
          else {
            var ks = wb.dataset.p.split('.'), gd = G.guides[+ks[1]], job = gd.skills[+ks[3]].job;
            if (wb.dataset.bfw === 'add') arr.push(nextStep(gd, job, arr)); else arr.push({ k: '', w: [nextStep(gd, job, [])] });
          }
          return window.PageEdit.redraw();
        }
        var rcb = e.target.closest('[data-bfrc]');
        if (rcb) { e.preventDefault(); return rowColorForm(G, +rcb.dataset.bfrc); }
        var pk = e.target.closest('[data-bfpick]');
        if (pk) { e.preventDefault(); return pickForm(G); }
        if (a && !a.closest('.pe-on')) { e.preventDefault(); showGuide(a.dataset.guide); }
        else if (b) showGuide(b.dataset.g);
      });
    });
    app.querySelectorAll('.bf-cls [data-k]').forEach(function (b) {
      b.onclick = function () {
        cur = b.dataset.k || '';
        if (document.querySelector('#bf-mine.pe-on') && window.PageEdit) return window.PageEdit.refresh();   // 編輯中換職業：重畫並保留編輯狀態
        app.querySelectorAll('.bf-cls [data-k]').forEach(function (x) { x.classList.toggle('on', x === b); });
        document.getElementById('bfOut').innerHTML = planHtml(G, b.dataset.k || null, b.dataset.k ? b.textContent : '');
      };
    });
    if (window.App) window.App.giscus('Buff 機：祝福技能先練哪隻');
    var tb = document.getElementById('bf-tabs');
    if (keepTabs && tb) window.scrollTo(0, Math.min(window.scrollY, tb.getBoundingClientRect().top + window.scrollY - headH()));
    else window.scrollTo(0, 0);
    keepTabs = false;
  }

  window.BuffGuide = { render: render, plan: plan };
})();
