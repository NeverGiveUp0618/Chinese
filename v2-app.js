/* =========================================================
 * 语文提分营（四上·东辰二小精准考情版）核心引擎 v2-app.js
 * 兼容：sharedWallet_v1（三科共享钱包）、treasureWriting_v1（保留旧存档+同步导航看板）
 * ========================================================= */
(function () {
  "use strict";

  const DATA = window.CN_V2;
  const STORAGE_KEY = "treasureWriting_v1";
  const WALLET_KEY = "sharedWallet_v1";
  const PARENT_PIN = "223826";

  const $ = s => document.querySelector(s);
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const esc = s => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* ---- 存档管理（不破坏旧字段，v2数据独立存在 root.v2） ---- */
  function loadRoot() {
    let root = {};
    try { root = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {}; } catch (_) { root = {}; }
    if (!root.daily || root.daily.date !== todayStr()) {
      root.daily = { date: todayStr(), quests: 0, ideas: 0, gems: 0, readings: 0, hanzi: 0, rhetoric: 0, sentence: 0, classics: 0, mock: 0 };
    }
    if (!root.timeLog || typeof root.timeLog !== "object") root.timeLog = {};
    if (!root.v2 || typeof root.v2 !== "object") root.v2 = {};
    const v = root.v2;
    if (!v.wrongState) v.wrongState = {};     // { id: { streak:0, mastered:false, custom?:{...} } }
    if (!v.topicStats) v.topicStats = {};     // { cat: { right:0, total:0, doneIds:{} } }
    if (!v.wordRanks) v.wordRanks = [];       // [{ sec, right, total, mode, date }]
    if (!v.pkStats) v.pkStats = { win: 0, total: 0, bestScore: 0 };
    if (!v.summary) v.summary = { total: 0, right: 0, rounds: 0 };

    // 确保 36 道真卷原错题都在错题本里
    DATA.WRONG_BANK.forEach(item => {
      if (!v.wrongState[item.id]) {
        v.wrongState[item.id] = { streak: 0, mastered: false, fromExam: true };
      }
    });
    return root;
  }

  let ROOT = loadRoot();
  let V2 = ROOT.v2;

  function saveRoot() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(ROOT)); } catch (_) {}
  }

  /* ---- 共享钱包（与英语/数学互通） ---- */
  function loadWallet() {
    try {
      const w = JSON.parse(localStorage.getItem(WALLET_KEY) || "null");
      return { coins: Number(w && w.coins) || 0, tickets: Number(w && w.tickets) || 0 };
    } catch (_) { return { coins: 0, tickets: 0 }; }
  }
  function addReward(coins, tickets) {
    const w = loadWallet();
    w.coins = Math.max(0, w.coins + (coins || 0));
    w.tickets = Math.max(0, w.tickets + (tickets || 0));
    try { localStorage.setItem(WALLET_KEY, JSON.stringify(w)); } catch (_) {}
    paintWallet();
  }
  function paintWallet() {
    const w = loadWallet();
    $("#coinNum").textContent = w.coins;
    $("#ticketNum").textContent = w.tickets;
  }

  /* ---- 学习时长统计（写入 ROOT.timeLog 供学习星球汇总） ---- */
  let curScreen = "home";
  let screenEnterAt = Date.now();
  function flushTime() {
    const sec = Math.round((Date.now() - screenEnterAt) / 1000);
    screenEnterAt = Date.now();
    if (sec >= 2 && sec <= 900) {
      const k = todayStr();
      if (!ROOT.timeLog[k]) ROOT.timeLog[k] = {};
      ROOT.timeLog[k][curScreen] = (Number(ROOT.timeLog[k][curScreen]) || 0) + sec;
      saveRoot();
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  /* ---- 错题本统一视图（真卷36题 + 平时做错收录） ---- */
  function getAllWrongItems() {
    const list = [];
    const examMap = {};
    DATA.WRONG_BANK.forEach(x => { examMap[x.id] = x; });
    Object.keys(V2.wrongState).forEach(id => {
      const st = V2.wrongState[id];
      const base = examMap[id] || st.custom;
      if (!base) return;
      list.push({ ...base, streak: st.streak || 0, mastered: !!st.mastered });
    });
    return list;
  }

  function recordWrongFromQuiz(qObj) {
    const id = qObj.id;
    if (!V2.wrongState[id]) {
      V2.wrongState[id] = {
        streak: 0,
        mastered: false,
        custom: {
          id: qObj.id,
          exam: qObj.exam || qObj.unit || "日常练习",
          cat: qObj.cat || "word",
          q: qObj.rawQ || qObj.q,
          opts: qObj.rawOpts || qObj.opts,
          ans: qObj.rawAns != null ? qObj.rawAns : qObj.ans,
          mistake: "日常练习答错自动收录",
          tip: qObj.tip || qObj.note || ""
        }
      };
    } else {
      V2.wrongState[id].streak = 0;
      V2.wrongState[id].mastered = false;
    }
    saveRoot();
  }

  function recordRightOnWrong(id) {
    if (!V2.wrongState[id]) return false;
    const st = V2.wrongState[id];
    st.streak = (st.streak || 0) + 1;
    let newlyMastered = false;
    if (st.streak >= 2 && !st.mastered) {
      st.mastered = true;
      newlyMastered = true;
    }
    saveRoot();
    return newlyMastered;
  }

  function recordCatStat(cat, ok, id) {
    if (!V2.topicStats[cat]) V2.topicStats[cat] = { right: 0, total: 0, doneIds: {} };
    const t = V2.topicStats[cat];
    t.total++;
    if (ok) {
      t.right++;
      if (id) t.doneIds[id] = true;
    }
    V2.summary.total++;
    if (ok) V2.summary.right++;
    saveRoot();
  }

  /* ---- 动态计算四大维度实时掌握度 ---- */
  function computeDimensions() {
    const allWrongs = getAllWrongItems();
    return Object.values(DATA.CAT_META).map(meta => {
      const catWrongs = allWrongs.filter(x => x.cat === meta.id);
      const pending = catWrongs.filter(x => !x.mastered).length;
      const mastered = catWrongs.filter(x => x.mastered).length;
      const st = V2.topicStats[meta.id] || { right: 0, total: 0, doneIds: {} };
      const wrongBonus = catWrongs.length ? Math.round((mastered / catWrongs.length) * 18) : 0;
      const accBonus = st.total >= 3 ? Math.round((st.right / st.total - 0.5) * 24) : 0;
      const score = Math.max(45, Math.min(99, meta.baseScore + wrongBonus + accBonus));
      return { ...meta, pending, mastered, wrongTotal: catWrongs.length, practiced: st.total, acc: st.total ? Math.round(st.right / st.total * 100) : null, score };
    });
  }

  /* ---- 题目标准化与选项随机打乱 ---- */
  function prepareQuestion(raw) {
    const opts = raw.opts.map((text, idx) => ({ text, isRight: idx === raw.ans }));
    const mixed = shuffle(opts);
    return {
      ...raw,
      rawQ: raw.q,
      rawOpts: raw.opts,
      rawAns: raw.ans,
      opts: mixed.map(x => x.text),
      ans: mixed.findIndex(x => x.isRight)
    };
  }

  function makeWordQuestion(kind, item) {
    if (kind === "p2w") {
      return prepareQuestion({
        id: item.id, cat: "word", unit: item.unit, kind: "p2w",
        q: item.py,
        promptTag: `看拼音选词语 · ${item.unit}`,
        opts: item.opts, ans: item.opts.indexOf(item.ans),
        tip: `${item.ans}（${item.py}）：${item.note}`
      });
    }
    return prepareQuestion({
      id: item.id, cat: "word", unit: item.unit, kind: "w2p",
      q: item.word,
      promptTag: `看词语选读音 · ${item.unit}`,
      opts: item.opts, ans: item.opts.indexOf(item.ans),
      tip: `${item.word.replace(/[【】]/g, "")} 读 ${item.ans}：${item.note}`
    });
  }

  /* ---- 页面路由 ---- */
  const TAB_SCREENS = new Set(["home", "word", "wrong", "stats"]);
  let prevScreen = "home";

  function clearPlayTimers() {
    if (playState && playState.tickTimer) { clearInterval(playState.tickTimer); playState.tickTimer = null; }
    if (playState && playState.rivalTimer) { clearTimeout(playState.rivalTimer); playState.rivalTimer = null; }
    if (playState && playState.nextTimer) { clearTimeout(playState.nextTimer); playState.nextTimer = null; }
  }

  function go(name, title) {
    flushTime();
    clearPlayTimers();
    if (TAB_SCREENS.has(curScreen) && !TAB_SCREENS.has(name)) prevScreen = curScreen;
    curScreen = name;
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("on"));
    const el = $(`#sc-${name}`);
    if (el) el.classList.add("on");
    $("#screens").scrollTop = 0;

    const isTab = TAB_SCREENS.has(name);
    $("#backBtn").classList.toggle("show", !isTab);
    document.querySelectorAll("#tabbar .tab").forEach(b => b.classList.toggle("on", b.dataset.tab === name));
    $("#barTitle").textContent = title || ({ home: "语文提分营", word: "字词极速赛", wrong: "真卷错题本", stats: "学情分析", topics: "考点提分舱", play: "实战练习" }[name] || "语文提分营");

    if (name === "home") renderHome();
    else if (name === "word") renderWordHub();
    else if (name === "wrong") renderWrongBook();
    else if (name === "stats") renderStats();
    else if (name === "topics") renderTopics();
    paintWallet();
  }

  /* =========================================================
   * 1. 首页
   * ========================================================= */
  function renderHome() {
    const wrongs = getAllWrongItems();
    const pending = wrongs.filter(x => !x.mastered).length;
    const mastered = wrongs.filter(x => x.mastered).length;
    const dims = computeDimensions().sort((a, b) => a.score - b.score);
    const weakest = dims[0];
    const bestRank = V2.wordRanks[0];

    $("#sc-home").innerHTML = `
      <div class="card heroCard">
        <div class="heroTop">
          <div>
            <h2>四上期末精准提分</h2>
            <p>紧扣东辰二小 5/7/8/9 周冲刺卷与 8 套真卷错题，当前最需补强：<b>${weakest.icon} ${weakest.name}</b>。</p>
          </div>
          <span class="badge red">待清 ${pending} 题</span>
        </div>
        <div class="heroStats">
          <div class="hStat"><b>${mastered}/${wrongs.length}</b><span>错题已攻克</span></div>
          <div class="hStat"><b>${V2.summary.total}</b><span>累计刷题</span></div>
          <div class="hStat"><b>${bestRank ? bestRank.sec.toFixed(1) + "s" : "--"}</b><span>字词最快纪录</span></div>
        </div>
        <button class="btn" id="btnQuick10">⚡ 10 分钟高效提分专练（10 题）</button>
      </div>

      <div class="secTitle">四大提分模块 <small>少而精 · 直击失分点</small></div>
      <div class="grid2">
        <div class="tile" id="tileWord">
          <span class="tIco">⚡</span>
          <div class="tName">字词极速赛</div>
          <div class="tSub">PK 对战 / 计时排名<br>看拼音选词 · 看词选音</div>
          <div class="tTag"><span class="badge">${DATA.WORD_PK_P2W.length + DATA.WORD_PK_W2P.length} 校内高频词</span></div>
        </div>
        <div class="tile" id="tileWrong">
          <span class="tIco">📕</span>
          <div class="tName">真卷错题本</div>
          <div class="tSub">8 套真卷原错题<br>连对 2 次自动清零</div>
          <div class="tTag"><span class="badge ${pending ? "red" : "green"}">${pending ? `剩 ${pending} 题待攻克` : "全部已攻克"}</span></div>
        </div>
        <div class="tile" id="tileTopics">
          <span class="tIco">🎯</span>
          <div class="tName">考点提分舱</div>
          <div class="tSub">古诗文言 · 句式病句<br>考场阅读满分公式</div>
          <div class="tTag"><span class="badge">3 大必考专项</span></div>
        </div>
        <div class="tile" id="tileStats">
          <span class="tIco">📊</span>
          <div class="tName">学情分析</div>
          <div class="tSub">8 次成绩走势图<br>薄弱维度与提分处方</div>
          <div class="tTag"><span class="badge green">实时更新</span></div>
        </div>
      </div>

      <div class="card">
        <div class="secTitle" style="margin-top:0">📌 四大考点实时掌握度</div>
        ${dims.map(d => `
          <div class="dimRow">
            <div class="dimHead"><span>${d.icon} ${d.name}</span><span>${d.score}%</span></div>
            <div class="barTrack"><div class="barFill ${d.score >= 82 ? "green" : ""}" style="width:${d.score}%"></div></div>
          </div>
        `).join("")}
      </div>
    `;

    $("#btnQuick10").onclick = startQuick10;
    $("#tileWord").onclick = () => go("word");
    $("#tileWrong").onclick = () => go("wrong");
    $("#tileTopics").onclick = () => go("topics");
    $("#tileStats").onclick = () => go("stats");
  }

  /* =========================================================
   * 2. 字词极速赛（PK / 计时排名）
   * ========================================================= */
  let wordMode = "pk";      // "pk" | "time"
  let wordKind = "mix";     // "mix" | "p2w" | "w2p"
  let rivalId = "easy";

  function renderWordHub() {
    const ranks = V2.wordRanks.slice(0, 5);
    $("#sc-word").innerHTML = `
      <div class="seg">
        <button class="${wordMode === "pk" ? "on" : ""}" data-wm="pk">⚔️ PK 对战赛</button>
        <button class="${wordMode === "time" ? "on" : ""}" data-wm="time">⏱️ 极速计时榜</button>
      </div>

      <div class="card">
        <div class="secTitle" style="margin-top:0">选择出题方式 <small>每轮 10 题 · 点选零打字</small></div>
        <div class="chips">
          <button class="chip ${wordKind === "mix" ? "on" : ""}" data-wk="mix">🔀 混合题型</button>
          <button class="chip ${wordKind === "p2w" ? "on" : ""}" data-wk="p2w">🔤 看拼音点词语 (${DATA.WORD_PK_P2W.length})</button>
          <button class="chip ${wordKind === "w2p" ? "on" : ""}" data-wk="w2p">🗣️ 看词语选拼音 (${DATA.WORD_PK_W2P.length})</button>
        </div>

        ${wordMode === "pk" ? `
          <div class="secTitle">选择 PK 对手 <small>已胜 ${V2.pkStats.win}/${V2.pkStats.total} 场</small></div>
          ${DATA.PK_RIVALS.map(r => `
            <div class="rivalCard ${rivalId === r.id ? "on" : ""}" data-rv="${r.id}">
              <div class="rAva">${r.avatar}</div>
              <div class="rInfo"><b>${r.name}</b><small>${r.desc} · 胜奖 🪙+${r.reward}</small></div>
              <span class="badge">${rivalId === r.id ? "已选" : "选择"}</span>
            </div>
          `).join("")}
          <button class="btn" id="btnStartWord">⚔️ 开始 10 题字词 PK</button>
        ` : `
          <p style="font-size:13px;color:#7e6847;line-height:1.6;margin-bottom:12px">
            连续作答 10 道校内高频字词题，精确计时并按「正确率优先 + 用时最短」计入个人排行榜，刷新自己的速度纪录！
          </p>
          <button class="btn" id="btnStartWord">⏱️ 开始 10 题计时冲刺</button>
        `}
      </div>

      <div class="card">
        <div class="secTitle" style="margin-top:0">🏆 极速计时 Top 5 排行榜 <small>${ranks.length ? "本机最佳" : "等你上榜"}</small></div>
        ${ranks.length ? ranks.map((r, i) => `
          <div class="rankRow">
            <span class="rankNo ${i === 0 ? "top1" : ""}">${i + 1}</span>
            <div style="flex:1">
              <b>${r.right}/${r.total} 正确</b>
              <div style="font-size:11px;color:#9b8565">${r.kindLabel} · ${r.date}</div>
            </div>
            <span class="rTime">${r.sec.toFixed(1)}s</span>
          </div>
        `).join("") : `<p style="font-size:13px;color:#9c8668;text-align:center;padding:12px 0">完成一轮「极速计时」即可登上排行榜！</p>`}
      </div>
    `;

    $("#sc-word").querySelectorAll("[data-wm]").forEach(b => b.onclick = () => { wordMode = b.dataset.wm; renderWordHub(); });
    $("#sc-word").querySelectorAll("[data-wk]").forEach(b => b.onclick = () => { wordKind = b.dataset.wk; renderWordHub(); });
    $("#sc-word").querySelectorAll("[data-rv]").forEach(c => c.onclick = () => { rivalId = c.dataset.rv; renderWordHub(); });
    $("#btnStartWord").onclick = startWordSession;
  }

  function buildWordDeck(kind, count) {
    let pool = [];
    if (kind === "p2w") pool = DATA.WORD_PK_P2W.map(x => makeWordQuestion("p2w", x));
    else if (kind === "w2p") pool = DATA.WORD_PK_W2P.map(x => makeWordQuestion("w2p", x));
    else {
      const p = shuffle(DATA.WORD_PK_P2W).slice(0, Math.ceil(count / 2)).map(x => makeWordQuestion("p2w", x));
      const w = shuffle(DATA.WORD_PK_W2P).slice(0, Math.floor(count / 2)).map(x => makeWordQuestion("w2p", x));
      pool = shuffle(p.concat(w));
      return pool;
    }
    return shuffle(pool).slice(0, count);
  }

  function startWordSession() {
    const deck = buildWordDeck(wordKind, 10);
    const kindLabel = wordKind === "mix" ? "混合字词" : wordKind === "p2w" ? "看拼音选词" : "看词选拼音";
    if (wordMode === "pk") {
      const rival = DATA.PK_RIVALS.find(r => r.id === rivalId) || DATA.PK_RIVALS[0];
      startPlay({ mode: "pk", title: `⚔️ PK · ${rival.name}`, deck, rival, kindLabel });
    } else {
      startPlay({ mode: "time", title: `⏱️ 计时赛 · ${kindLabel}`, deck, kindLabel });
    }
  }

  /* =========================================================
   * 3. 真卷错题本
   * ========================================================= */
  let wrongTab = "pending"; // "pending" | "mastered"
  let wrongCat = "all";

  function renderWrongBook() {
    const all = getAllWrongItems();
    const pendingList = all.filter(x => !x.mastered);
    const masteredList = all.filter(x => x.mastered);
    const baseList = wrongTab === "pending" ? pendingList : masteredList;
    const shown = wrongCat === "all" ? baseList : baseList.filter(x => x.cat === wrongCat);
    const pct = all.length ? Math.round(masteredList.length / all.length * 100) : 0;

    $("#sc-wrong").innerHTML = `
      <div class="card heroCard">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <b style="font-size:15.5px;color:#6c4d1e">错题清零进度：${masteredList.length} / ${all.length}（${pct}%）</b>
          <span class="badge ${pendingList.length ? "red" : "green"}">待攻克 ${pendingList.length}</span>
        </div>
        <div class="barTrack" style="margin-bottom:12px"><div class="barFill green" style="width:${pct}%"></div></div>
        <button class="btn" id="btnDrillWrong" ${pendingList.length ? "" : "disabled"}>🚀 一键连刷待攻克错题（最多 10 题）</button>
      </div>

      <div class="seg">
        <button class="${wrongTab === "pending" ? "on" : ""}" data-wt="pending">待攻克 (${pendingList.length})</button>
        <button class="${wrongTab === "mastered" ? "on" : ""}" data-wt="mastered">已攻克 (${masteredList.length})</button>
      </div>

      <div class="chips">
        <button class="chip ${wrongCat === "all" ? "on" : ""}" data-wc="all">全部</button>
        ${Object.values(DATA.CAT_META).map(c => `<button class="chip ${wrongCat === c.id ? "on" : ""}" data-wc="${c.id}">${c.icon} ${c.name}</button>`).join("")}
      </div>

      ${shown.length ? shown.map(item => {
        const meta = DATA.CAT_META[item.cat] || DATA.CAT_META.word;
        return `
          <div class="wItem ${item.mastered ? "done" : ""}">
            <div class="wMeta">
              <span class="badge">${esc(item.exam)}</span>
              <span class="badge">${meta.icon} ${meta.name}</span>
              ${item.mastered ? `<span class="badge green">✅ 已攻克</span>` : `<span class="badge red">连对 ${item.streak}/2</span>`}
            </div>
            <div class="wQ">${esc(item.q)}</div>
            ${item.mistake ? `<div class="wMistake">⚠️ ${esc(item.mistake)}</div>` : ""}
            <div class="wFoot">
              <span class="wStreak">💡 ${esc((item.tip || "").slice(0, 26))}${(item.tip || "").length > 26 ? "…" : ""}</span>
              <button class="btn small ${item.mastered ? "ghost" : ""}" data-redo="${item.id}">${item.mastered ? "再练一次" : "立刻重做"}</button>
            </div>
          </div>
        `;
      }).join("") : `<div class="card" style="text-align:center;color:#9a8465;padding:24px 12px">${wrongTab === "pending" ? "太棒了！当前分类没有待攻克错题 🎉" : "还没有已攻克错题，连续做对 2 次会自动进入这里！"}</div>`}
    `;

    $("#sc-wrong").querySelectorAll("[data-wt]").forEach(b => b.onclick = () => { wrongTab = b.dataset.wt; renderWrongBook(); });
    $("#sc-wrong").querySelectorAll("[data-wc]").forEach(b => b.onclick = () => { wrongCat = b.dataset.wc; renderWrongBook(); });
    $("#btnDrillWrong").onclick = () => {
      const pool = (wrongCat === "all" ? pendingList : pendingList.filter(x => x.cat === wrongCat));
      const deck = shuffle(pool).slice(0, 10).map(prepareQuestion);
      if (deck.length) startPlay({ mode: "wrong", title: "📕 错题攻克专练", deck });
    };
    $("#sc-wrong").querySelectorAll("[data-redo]").forEach(b => b.onclick = () => {
      const found = all.find(x => x.id === b.dataset.redo);
      if (found) startPlay({ mode: "wrong", title: "📕 单题重做", deck: [prepareQuestion(found)] });
    });
  }

  /* =========================================================
   * 4. 考点提分舱（三大专项）
   * ========================================================= */
  function renderTopics() {
    $("#sc-topics").innerHTML = `
      <div class="card heroCard">
        <b style="font-size:15.5px;color:#6c4d1e;display:block;margin-bottom:4px">🎯 东辰二小四上必考提分舱</b>
        <p style="font-size:12.5px;color:#846f50;line-height:1.55">浓缩第 5/7/8/9 周提升冲刺卷与第六单元测评核心考点，每轮 8 题，答错自动进错题本，每题配考场得分口诀。</p>
      </div>
      ${DATA.TOPIC_PACKS.map(p => {
        const st = V2.topicStats[p.cat] || { doneIds: {}, right: 0, total: 0 };
        const doneCnt = p.items.filter(x => st.doneIds && st.doneIds[x.id]).length;
        const pct = Math.round(doneCnt / p.items.length * 100);
        return `
          <div class="packCard" data-pack="${p.id}">
            <div class="pIco">${p.icon}</div>
            <div class="pBody">
              <b>${p.title}</b>
              <small>${p.sub}</small>
              <div class="barTrack"><div class="barFill ${pct >= 80 ? "green" : ""}" style="width:${pct}%"></div></div>
              <small style="margin-top:4px;color:#a0845c">已掌握 ${doneCnt}/${p.items.length} 题${st.total ? ` · 正确率 ${Math.round(st.right / st.total * 100)}%` : ""}</small>
            </div>
            <span class="badge">去练 →</span>
          </div>
        `;
      }).join("")}
    `;

    $("#sc-topics").querySelectorAll("[data-pack]").forEach(el => el.onclick = () => {
      const pack = DATA.TOPIC_PACKS.find(p => p.id === el.dataset.pack);
      if (!pack) return;
      const st = V2.topicStats[pack.cat] || { doneIds: {} };
      const undone = pack.items.filter(x => !(st.doneIds && st.doneIds[x.id]));
      const chosen = shuffle(undone).concat(shuffle(pack.items.filter(x => st.doneIds && st.doneIds[x.id]))).slice(0, 8);
      const deck = chosen.map(x => prepareQuestion({ ...x, cat: pack.cat, exam: pack.title }));
      startPlay({ mode: "topic", title: `${pack.icon} ${pack.title}`, deck, cat: pack.cat });
    });
  }

  /* =========================================================
   * 5. 10 分钟高效提分专练（4错题 + 3字词 + 3弱项考点）
   * ========================================================= */
  function startQuick10() {
    const pending = shuffle(getAllWrongItems().filter(x => !x.mastered)).slice(0, 4).map(prepareQuestion);
    const words = buildWordDeck("mix", 3);
    const dims = computeDimensions().filter(d => d.id !== "word").sort((a, b) => a.score - b.score);
    const weakPack = DATA.TOPIC_PACKS.find(p => p.cat === dims[0].id) || DATA.TOPIC_PACKS[0];
    const topics = shuffle(weakPack.items).slice(0, 10 - pending.length - words.length)
      .map(x => prepareQuestion({ ...x, cat: weakPack.cat, exam: weakPack.title }));
    const deck = pending.concat(words, topics);
    startPlay({ mode: "quick", title: "⚡ 10 分钟提分专练", deck });
  }

  /* =========================================================
   * 6. 统一答题舞台（支持 PK / 计时榜 / 错题 / 考点 / 10分钟专练）
   * ========================================================= */
  let playState = null;

  function startPlay(cfg) {
    clearPlayTimers();
    playState = {
      ...cfg,
      idx: 0,
      right: 0,
      streak: 0,
      maxStreak: 0,
      myScore: 0,
      rivalScore: 0,
      rivalAnswered: false,
      rivalRight: false,
      locked: false,
      startAt: Date.now(),
      qStartAt: Date.now(),
      tickTimer: null,
      rivalTimer: null,
      nextTimer: null,
      masteredNow: 0,
      records: []
    };
    go("play", cfg.title);
    renderPlayQuestion();

    if (playState.mode === "time" || playState.mode === "pk") {
      playState.tickTimer = setInterval(() => {
        const el = $("#liveTimer");
        if (el && playState) el.textContent = ((Date.now() - playState.startAt) / 1000).toFixed(1) + "s";
      }, 100);
    }
  }

  function renderPlayQuestion() {
    const ps = playState;
    if (!ps || ps.idx >= ps.deck.length) { renderPlayDone(); return; }
    const q = ps.deck[ps.idx];
    ps.locked = false;
    ps.rivalAnswered = false;
    ps.qStartAt = Date.now();
    if (ps.rivalTimer) { clearTimeout(ps.rivalTimer); ps.rivalTimer = null; }

    const isShortWord = q.kind === "p2w" || q.kind === "w2p";
    const promptHtml = q.kind === "w2p"
      ? esc(q.q).replace(/【([^】]+)】/g, '<span class="hl">$1</span>')
      : esc(q.q);

    $("#sc-play").innerHTML = `
      ${ps.mode === "pk" ? `
        <div class="pkHud">
          <div class="pkSide"><b>👧 我</b><span id="myScore">${ps.myScore}</span></div>
          <div class="pkCenter">
            <div class="pkTimer" id="liveTimer">${((Date.now() - ps.startAt) / 1000).toFixed(1)}s</div>
            <div class="pkProg">第 ${ps.idx + 1}/${ps.deck.length} 题</div>
          </div>
          <div class="pkSide right"><b>${ps.rival.avatar} ${ps.rival.name}</b><span id="rvScore">${ps.rivalScore}</span><div id="rvTalk" style="font-size:10.5px;color:#9b8460">思考中…</div></div>
        </div>
      ` : `
        <div class="pkHud">
          <div class="pkSide"><b>第 ${ps.idx + 1} / ${ps.deck.length} 题</b><div style="font-size:11.5px;color:#9b8460">连击 🔥 ${ps.streak}</div></div>
          <div class="pkSide right"><span class="pkTimer" id="liveTimer">${ps.mode === "time" ? ((Date.now() - ps.startAt) / 1000).toFixed(1) + "s" : `正确 ${ps.right}`}</span></div>
        </div>
      `}

      <div class="card">
        <div class="quizPrompt">
          <div class="qTag">${esc(q.promptTag || (q.exam ? `出自：${q.exam}` : "精准提分题"))}</div>
          <div class="qMain ${isShortWord ? "" : "long"}">${promptHtml}</div>
        </div>
        <div class="optGrid ${isShortWord ? "" : "col1"}" id="optWrap">
          ${q.opts.map((opt, i) => `<button class="optBtn" data-i="${i}">${isShortWord ? esc(opt) : `${"ABCD"[i]}. ${esc(opt)}`}</button>`).join("")}
        </div>
        <div class="fbBox" id="fbBox"></div>
        <button class="btn" id="btnNext" style="display:none;margin-top:12px">${ps.idx + 1 < ps.deck.length ? "下一题 →" : "查看本轮战绩 →"}</button>
      </div>
    `;

    // PK 对手模拟计时
    if (ps.mode === "pk") {
      const rv = ps.rival;
      const delay = rv.minMs + Math.random() * (rv.maxMs - rv.minMs);
      ps.rivalRight = Math.random() < rv.acc;
      ps.rivalTimer = setTimeout(() => {
        if (!playState || playState.idx !== ps.idx) return;
        ps.rivalAnswered = true;
        const talk = $("#rvTalk");
        if (talk) talk.textContent = "已交卷！";
      }, delay);
    }

    $("#optWrap").querySelectorAll(".optBtn").forEach(btn => btn.onclick = () => onAnswer(Number(btn.dataset.i)));
    $("#btnNext").onclick = () => {
      if (ps.nextTimer) { clearTimeout(ps.nextTimer); ps.nextTimer = null; }
      ps.idx++;
      renderPlayQuestion();
    };
  }

  function onAnswer(choice) {
    const ps = playState;
    if (!ps || ps.locked) return;
    ps.locked = true;
    if (ps.rivalTimer) { clearTimeout(ps.rivalTimer); ps.rivalTimer = null; }

    const q = ps.deck[ps.idx];
    const ok = choice === q.ans;
    const btns = $("#optWrap").querySelectorAll(".optBtn");
    btns.forEach((b, i) => {
      b.disabled = true;
      if (i === q.ans) b.classList.add("right");
      else if (i === choice && !ok) b.classList.add("wrong");
    });

    // 记录本轮作答用于结算页集中复盘
    ps.records.push({ q, choice, ok });

    // 计分与存档
    recordCatStat(q.cat || "word", ok, q.id);
    if (ok) {
      ps.right++;
      ps.streak++;
      ps.maxStreak = Math.max(ps.maxStreak, ps.streak);
      if (V2.wrongState[q.id] && !V2.wrongState[q.id].mastered) {
        if (recordRightOnWrong(q.id)) ps.masteredNow++;
      }
    } else {
      ps.streak = 0;
      recordWrongFromQuiz(q);
    }

    // PK 计分：答对+12分，先于对手交卷再+4分
    if (ps.mode === "pk") {
      if (ok) ps.myScore += ps.rivalAnswered ? 12 : 16;
      if (ps.rivalRight) ps.rivalScore += ps.rivalAnswered ? 16 : 12;
      const ms = $("#myScore"), rs = $("#rvScore"), rt = $("#rvTalk");
      if (ms) ms.textContent = ps.myScore;
      if (rs) rs.textContent = ps.rivalScore;
      if (rt) rt.textContent = ps.rivalRight ? "对手答对了" : "对手答错了！";
    }

    const fb = $("#fbBox");
    const nextBtn = $("#btnNext");

    // 字词对战（PK / 计时赛）：点完仅显示对错并自动下一题，最后结算页集中展示解析
    if (ps.mode === "pk" || ps.mode === "time") {
      fb.className = `fbBox show ${ok ? "ok" : "no"}`;
      fb.innerHTML = ok
        ? `<b>✅ 正确！</b>`
        : `<b>❌ 选错了 · 正确答案：${esc(q.opts[q.ans])}</b>`;
      nextBtn.style.display = "none";
      ps.nextTimer = setTimeout(() => {
        if (!playState || playState.idx !== ps.idx) return;
        ps.idx++;
        renderPlayQuestion();
      }, ok ? 550 : 850);
      return;
    }

    fb.className = `fbBox show ${ok ? "ok" : "no"}`;
    fb.innerHTML = `<b>${ok ? "✅ 回答正确！" : "❌ 答错了，已记入错题本"}</b>${esc(q.tip || q.note || "")}`;
    nextBtn.style.display = "block";
  }

  function renderPlayDone() {
    clearPlayTimers();
    const ps = playState;
    const elapsed = (Date.now() - ps.startAt) / 1000;
    const total = ps.deck.length;
    const acc = Math.round(ps.right / total * 100);

    // 更新今日任务计数（供学习星球看板读取）
    V2.summary.rounds++;
    ROOT.daily.date = todayStr();
    if (ps.mode === "pk" || ps.mode === "time") ROOT.daily.hanzi = (ROOT.daily.hanzi || 0) + 1;
    else if (ps.mode === "quick") ROOT.daily.mock = (ROOT.daily.mock || 0) + 1;
    else ROOT.daily.quests = (ROOT.daily.quests || 0) + 1;

    let coins = Math.max(4, ps.right * 2);
    let tickets = 0;
    let headline = acc >= 80 ? "🎉 太棒了，高效提分！" : "💪 继续加油，错题已收录！";

    if (ps.mode === "pk") {
      V2.pkStats.total++;
      const win = ps.myScore >= ps.rivalScore;
      if (win) {
        V2.pkStats.win++;
        coins = ps.rival.reward;
        if (acc >= 80) tickets = 1;
        headline = `🏆 战胜了 ${ps.rival.name}！`;
      } else {
        coins = Math.round(ps.rival.reward * 0.5);
        headline = `⚔️ 惜败给 ${ps.rival.name}，再来一局！`;
      }
      V2.pkStats.bestScore = Math.max(V2.pkStats.bestScore, ps.myScore);
    } else if (ps.mode === "time") {
      V2.wordRanks.push({ sec: Number(elapsed.toFixed(1)), right: ps.right, total, kindLabel: ps.kindLabel, date: todayStr() });
      V2.wordRanks.sort((a, b) => (b.right / b.total) - (a.right / a.total) || a.sec - b.sec);
      V2.wordRanks = V2.wordRanks.slice(0, 10);
      if (acc >= 90) tickets = 1;
      headline = `⏱️ 冲刺完成！用时 ${elapsed.toFixed(1)} 秒`;
    } else if (acc >= 80 && total >= 8) {
      tickets = 1;
    }

    saveRoot();
    addReward(coins, tickets);

    const reviewHtml = (ps.records && ps.records.length && (ps.mode === "pk" || ps.mode === "time")) ? (() => {
      const wrongRecs = ps.records.filter(r => !r.ok);
      const rightRecs = ps.records.filter(r => r.ok);
      const renderRec = (r, isWrong) => `
        <div class="wItem ${isWrong ? "" : "done"}" style="text-align:left;padding:11px 12px;margin-bottom:8px">
          <div class="wMeta">
            <span class="badge ${isWrong ? "red" : "green"}">${isWrong ? "❌ 答错（已入错题本）" : "✅ 答对"}</span>
            <span class="badge">${esc(r.q.unit || "高频字词")}</span>
          </div>
          <div class="wQ" style="margin-bottom:4px">${esc(r.q.q)} → <b style="color:#4a7c36">${esc(r.q.opts[r.q.ans])}</b>${isWrong ? ` <span style="color:#b94a48;font-size:12px">（你选了：${esc(r.q.opts[r.choice])}）</span>` : ""}</div>
          <div style="font-size:12px;color:#7a6445;line-height:1.55">💡 ${esc(r.q.tip || r.q.note || "")}</div>
        </div>
      `;
      return `
        <div class="card" style="text-align:left">
          <div class="secTitle" style="margin-top:0">📝 本轮字词复盘与解析 <small>错 ${wrongRecs.length} · 对 ${rightRecs.length}</small></div>
          ${wrongRecs.length ? wrongRecs.map(r => renderRec(r, true)).join("") : `<div class="badge green" style="margin-bottom:10px">🎉 全部答对，零失误！</div>`}
          ${rightRecs.length ? `<details ${wrongRecs.length ? "" : "open"} style="margin-top:6px"><summary style="cursor:pointer;font-size:13px;font-weight:800;color:#8a6428;padding:4px 0">查看答对的 ${rightRecs.length} 题解析 ▾</summary><div style="margin-top:8px">${rightRecs.map(r => renderRec(r, false)).join("")}</div></details>` : ""}
        </div>
      `;
    })() : "";

    $("#sc-play").innerHTML = `
      <div class="card heroCard" style="text-align:center">
        <div style="font-size:40px;margin-bottom:6px">${acc >= 80 ? "🏆" : "🌟"}</div>
        <h2 style="font-size:19px;color:#6c4d1e;margin-bottom:6px">${headline}</h2>
        <p style="font-size:13px;color:#8a7250;margin-bottom:14px">
          ${ps.mode === "pk" ? `最终比分：我 ${ps.myScore} 分 vs ${ps.rival.name} ${ps.rivalScore} 分` : `本轮用时 ${elapsed.toFixed(1)} 秒 · 最高连击 ${ps.maxStreak}`}
        </p>
        <div class="heroStats">
          <div class="hStat"><b>${ps.right}/${total}</b><span>答对题数</span></div>
          <div class="hStat"><b>${acc}%</b><span>正确率</span></div>
          <div class="hStat"><b>+${coins}🪙${tickets ? ` +${tickets}🎟️` : ""}</b><span>获得奖励</span></div>
        </div>
        ${ps.masteredNow ? `<div class="badge green" style="margin-bottom:12px;padding:6px 12px;font-size:12.5px">🎯 本轮攻克 ${ps.masteredNow} 道历史错题！</div>` : ""}
        <div style="display:flex;gap:10px">
          <button class="btn ghost" id="btnBackHub">返回</button>
          <button class="btn" id="btnReplay">再来一轮</button>
        </div>
      </div>
      ${reviewHtml}
    `;

    $("#btnBackHub").onclick = () => go(ps.mode === "pk" || ps.mode === "time" ? "word" : ps.mode === "wrong" ? "wrong" : "home");
    $("#btnReplay").onclick = () => {
      if (ps.mode === "pk" || ps.mode === "time") startWordSession();
      else if (ps.mode === "quick") startQuick10();
      else if (ps.mode === "wrong") go("wrong");
      else go("topics");
    };
  }

  /* =========================================================
   * 7. 学情分析（8套真卷走势 + 四大维度 + 动态处方 + 家长区）
   * ========================================================= */
  let parentUnlocked = false;

  function buildExamSvg() {
    const exams = DATA.EXAM_HISTORY;
    const W = 460, H = 165, padL = 28, padR = 22, padT = 26, padB = 34;
    const stepX = (W - padL - padR) / (exams.length - 1);
    const yOf = pct => padT + (100 - pct) / 50 * (H - padT - padB); // 50~100 区间铺开更清晰
    const pts = exams.map((e, i) => ({ x: padL + i * stepX, y: Math.min(H - padB, Math.max(padT, yOf(e.pct))), ...e }));
    const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const grid = [90, 80, 70, 60].map(v => {
      const y = yOf(v);
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#eadbc0" stroke-dasharray="3,3"/>
              <text x="4" y="${y + 4}" font-size="10" fill="#a8906e">${v}</text>`;
    }).join("");
    const nodes = pts.map(p => {
      const isLow = p.pct < 78;
      return `
        <circle cx="${p.x}" cy="${p.y}" r="${isLow ? 5.5 : 4.5}" fill="${isLow ? "#d65d5d" : "#c9862c"}" stroke="#fffdf8" stroke-width="2"/>
        <text x="${p.x}" y="${p.y - 9}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${isLow ? "#b94a48" : "#7a541e"}">${p.score}${p.full === 120 ? "/120" : ""}</text>
        <text x="${p.x}" y="${H - 10}" text-anchor="middle" font-size="10" fill="#8b7352">${p.short}</text>
      `;
    }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${grid}<polyline fill="none" stroke="#d9a441" stroke-width="2.8" stroke-linejoin="round" points="${poly}"/>${nodes}</svg>`;
  }

  function renderStats() {
    const dims = computeDimensions();
    const sorted = dims.slice().sort((a, b) => a.score - b.score);
    const wrongs = getAllWrongItems();
    const mastered = wrongs.filter(x => x.mastered).length;
    const clearRate = wrongs.length ? Math.round(mastered / wrongs.length * 100) : 0;
    const accAll = V2.summary.total ? Math.round(V2.summary.right / V2.summary.total * 100) : null;
    const bestRank = V2.wordRanks[0];

    // 近7天总时长
    let weekSec = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const dayObj = ROOT.timeLog[k] || {};
      weekSec += Object.values(dayObj).reduce((a, v) => a + (Number(v) || 0), 0);
    }
    const fmtMin = s => s < 60 ? `${s}秒` : `${Math.floor(s / 60)}分`;

    $("#sc-stats").innerHTML = `
      <div class="card">
        <div class="secTitle" style="margin-top:0">📈 校内 8 套真卷成绩走势 <small>按百分制对齐 · 红点为重点突破</small></div>
        <div class="chartWrap">${buildExamSvg()}</div>
        <p style="font-size:11.5px;color:#8e7758;line-height:1.55;margin-top:6px">
          规律诊断：平时单元卷稳定在 81~88 分，但综合大考（期中 78/120）与第四单元（76分）波动明显，主要丢在<b>选择题细节、字词偏旁、古诗错字、句式辨析</b>。
        </p>
      </div>

      <div class="card">
        <div class="secTitle" style="margin-top:0">🎯 四大失分板块实时掌握度 <small>随刷题实时提升</small></div>
        ${dims.map(d => `
          <div class="dimRow">
            <div class="dimHead"><span>${d.icon} ${d.name}</span><span>${d.score}%</span></div>
            <div class="barTrack"><div class="barFill ${d.score >= 82 ? "green" : ""}" style="width:${d.score}%"></div></div>
            <div class="dimSub">错题已清 ${d.mastered}/${d.wrongTotal} · 累计练 ${d.practiced} 题${d.acc !== null ? ` · 正确率 ${d.acc}%` : ""}</div>
          </div>
        `).join("")}
      </div>

      <div class="card">
        <div class="secTitle" style="margin-top:0">📊 提分训练数据</div>
        <div class="heroStats" style="grid-template-columns:1fr 1fr;margin-bottom:0">
          <div class="hStat"><b>${V2.summary.total} 题</b><span>累计练习${accAll !== null ? `（正确率 ${accAll}%）` : ""}</span></div>
          <div class="hStat"><b>${clearRate}%</b><span>错题清零率 (${mastered}/${wrongs.length})</span></div>
          <div class="hStat"><b>${bestRank ? bestRank.sec.toFixed(1) + "s" : "--"}</b><span>字词 10 题最快纪录</span></div>
          <div class="hStat"><b>${fmtMin(weekSec)}</b><span>近 7 天有效学习</span></div>
        </div>
      </div>

      <div class="card">
        <div class="secTitle" style="margin-top:0">🩺 动态提分处方 <small>按当前最弱项生成</small></div>
        ${sorted.slice(0, 2).map((w, idx) => `
          <div class="rxBox">
            <b>优先级 ${idx + 1}：主攻「${w.icon} ${w.name}」（当前 ${w.score}%）</b>
            <p>${w.desc}。目前该维度还有 ${w.pending} 道错题待清零，建议每天先清 5 道错题再做一轮专项巩固。</p>
            <button class="btn small" style="margin-top:8px" data-rx="${w.id}">立刻去补强 →</button>
          </div>
        `).join("")}
      </div>

      <div class="card">
        <div class="secTitle" style="margin-top:0">🔐 家长中心 · 备份与旧版归档</div>
        ${parentUnlocked ? `
          <p style="font-size:12.5px;color:#7a6445;line-height:1.6">
            • 原版「寻宝作文记」全部模块（作文/200篇阅读/拼音/六学期等）已完整封存在项目目录 <code>_archive_v1/</code> 及 Git 标签 <code>archive-v1-20261230</code>，随时可按需调回。<br>
            • 共享钱包（金币/转盘券）与「我的学习星球」看板保持互通。
          </p>
          <div class="parentRow">
            <button class="btn small" id="btnExport">导出语文进度</button>
            <button class="btn small ghost" id="btnResetWrong">重置演示错题</button>
          </div>
        ` : `
          <p style="font-size:12px;color:#8e7758">输入家长密码（默认 223826）查看进度导出与归档说明：</p>
          <input id="pinBox" class="pinInput" type="password" inputmode="numeric" maxlength="6" placeholder="••••••">
          <button class="btn small ghost" id="btnPinOk">解锁家长工具</button>
        `}
      </div>
    `;

    $("#sc-stats").querySelectorAll("[data-rx]").forEach(b => b.onclick = () => {
      const id = b.dataset.rx;
      if (id === "word") go("word");
      else {
        wrongCat = id;
        wrongTab = "pending";
        go("wrong");
      }
    });

    if (parentUnlocked) {
      $("#btnExport").onclick = () => {
        const blob = new Blob([JSON.stringify(ROOT, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `语文提分营进度-${todayStr()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        showToast("进度文件已导出");
      };
      $("#btnResetWrong").onclick = () => {
        DATA.WRONG_BANK.forEach(item => { V2.wrongState[item.id] = { streak: 0, mastered: false, fromExam: true }; });
        saveRoot();
        showToast("已重置 36 道真卷错题状态");
        renderStats();
      };
    } else {
      $("#btnPinOk").onclick = () => {
        if ($("#pinBox").value === PARENT_PIN) { parentUnlocked = true; renderStats(); }
        else showToast("密码不对，请重试");
      };
    }
  }

  /* ---- 全局事件绑定 ---- */
  document.querySelectorAll("#tabbar .tab").forEach(b => b.onclick = () => go(b.dataset.tab));
  $("#backBtn").onclick = () => go(prevScreen || "home");
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flushTime();
    else { screenEnterAt = Date.now(); paintWallet(); }
  });
  window.addEventListener("storage", paintWallet);

  // 注册 Service Worker（带防死循环守卫）
  if (navigator.serviceWorker) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (sessionStorage.getItem("cn_sw_reloaded")) return;
        sessionStorage.setItem("cn_sw_reloaded", "1");
        location.reload();
      });
    });
  }

  // 暴露钩子便于自动化测试
  window.__cnV2 = { go, startQuick10, startWordSession, computeDimensions, getAllWrongItems, loadWallet, ROOT };

  paintWallet();
  renderHome();
})();
