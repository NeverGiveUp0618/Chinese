/* =========================================================
 * 语文提分营（成熟产品级 UI · 四上精准考情版）v2-app.js
 * ========================================================= */
(function () {
  "use strict";

  const DATA = window.CN_V2;
  const STORAGE_KEY = "treasureWriting_v1";
  const WALLET_KEY = "sharedWallet_v1";
  const PARENT_PIN = "223826";
  const CLOUD_URL = "https://udesvmkirvsdfxwdjccj.supabase.co/rest/v1/family_sync";
  const CLOUD_KEY = "sb_publishable_v_Cb9YpMTj--S7NJ2sZMeQ_f5ZKQ_nI";
  const SYNC_CODE_KEY = "familySyncCode_v1";
  const getSyncCode = () => (localStorage.getItem(SYNC_CODE_KEY) || "223826").trim() || "223826";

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

  function loadRoot() {
    let root = {};
    try { root = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {}; } catch (_) { root = {}; }
    if (!root.daily || root.daily.date !== todayStr()) {
      root.daily = { date: todayStr(), quests: 0, ideas: 0, gems: 0, readings: 0, hanzi: 0, rhetoric: 0, sentence: 0, classics: 0, mock: 0 };
    }
    if (!root.timeLog || typeof root.timeLog !== "object") root.timeLog = {};
    if (!root.v2 || typeof root.v2 !== "object") root.v2 = {};
    const v = root.v2;
    if (!v.wrongState) v.wrongState = {};
    if (!v.topicStats) v.topicStats = {};
    if (!v.wordRanks) v.wordRanks = [];
    if (!v.pkStats) v.pkStats = { win: 0, total: 0, bestScore: 0 };
    if (!v.summary) v.summary = { total: 0, right: 0, rounds: 0, mocks: 0 };
    if (!v.readGuides) v.readGuides = {};
    if (typeof v.lastRankIdx !== "number") v.lastRankIdx = 0;
    if (!v.recentSessions) v.recentSessions = [];
    if (!v.todayLog || v.todayLog.date !== todayStr()) v.todayLog = { date: todayStr(), total: 0, right: 0, rounds: 0 };
    DATA.WRONG_BANK.forEach(item => {
      if (!v.wrongState[item.id]) v.wrongState[item.id] = { streak: 0, mastered: false, fromExam: true };
    });
    return root;
  }

  let ROOT = loadRoot();
  let V2 = ROOT.v2;
  const saveRoot = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(ROOT)); } catch (_) {} };

  /* ---- 静默云端同步（Supabase family_sync，孩子零打扰，家长跨设备实时查看） ---- */
  function buildCloudPayload() {
    const wrongs = getAllWrongItems();
    const mastered = wrongs.filter(x => x.mastered).length;
    const dims = computeDimensions().map(d => ({ id: d.id, name: d.name, score: d.score, pending: d.pending }));
    const best = V2.wordRanks && V2.wordRanks[0] ? V2.wordRanks[0].sec : null;
    const readCount = Object.values(V2.readGuides || {}).filter(Boolean).length;
    return {
      today: V2.todayLog && V2.todayLog.date === todayStr() ? V2.todayLog : { date: todayStr(), total: 0, right: 0, rounds: 0 },
      summary: V2.summary,
      wrongMastered: mastered,
      wrongTotal: wrongs.length,
      bestSec: best,
      pkStats: V2.pkStats,
      readGuides: readCount,
      dims,
      recentSessions: (V2.recentSessions || []).slice(0, 15),
      updatedAt: new Date().toISOString()
    };
  }

  function pushCloudSync() {
    if (typeof fetch !== "function") return;
    if (localStorage.getItem("familyDeviceRole_v1") === "parent") return;
    try {
      const code = getSyncCode();
      fetch(`${CLOUD_URL}?on_conflict=family_code,subject`, {
        method: "POST",
        headers: { "apikey": CLOUD_KEY, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates" },
        body: JSON.stringify({ family_code: code, subject: "cn", payload: buildCloudPayload(), updated_at: new Date().toISOString() })
      }).catch(() => {});
    } catch (_) {}
  }

  async function fetchCloudCn() {
    if (typeof fetch !== "function") return null;
    try {
      const code = encodeURIComponent(getSyncCode());
      const res = await fetch(`${CLOUD_URL}?family_code=eq.${code}&subject=eq.cn&select=payload,updated_at`, {
        headers: { "apikey": CLOUD_KEY }
      });
      if (!res.ok) return null;
      const rows = await res.json();
      return rows && rows[0] ? rows[0] : null;
    } catch (_) { return null; }
  }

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
  function paintWallet() { $("#coinNum").textContent = loadWallet().coins; }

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
  /* ---- 🏅 段位计算与升段彩带庆祝 ---- */
  function getRankInfo() {
    const mastered = getAllWrongItems().filter(x => x.mastered).length;
    const pts = (V2.pkStats.win || 0) * 2 + mastered + (V2.summary.mocks || 0) * 2;
    const ranks = DATA.RANKS || [{ min: 0, name: "青铜学徒", icon: "🌱" }];
    let idx = 0;
    for (let i = 0; i < ranks.length; i++) {
      if (pts >= ranks[i].min) idx = i;
    }
    const next = ranks[idx + 1] || null;
    return { idx, pts, cur: ranks[idx], next, need: next ? Math.max(0, next.min - pts) : 0 };
  }

  function fireConfetti() {
    const wrap = $("#confetti");
    if (!wrap) return;
    const colors = ["#d9a441", "#e86c6c", "#5eb85d", "#6d9be8", "#d677c0"];
    wrap.innerHTML = Array.from({ length: 28 }, (_, i) => {
      const left = Math.round(Math.random() * 96);
      const delay = (Math.random() * 0.45).toFixed(2);
      const c = colors[i % colors.length];
      return `<i class="confPiece" style="left:${left}%;background:${c};animation-delay:${delay}s"></i>`;
    }).join("");
    setTimeout(() => { if (wrap) wrap.innerHTML = ""; }, 2200);
  }

  function checkRankUp() {
    const r = getRankInfo();
    if (r.idx > (V2.lastRankIdx || 0)) {
      V2.lastRankIdx = r.idx;
      saveRoot();
      fireConfetti();
      showToast(`🎉 晋升新段位：${r.cur.icon} ${r.cur.name}！`);
    }
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  function getWrongStatus(st) {
    if (st.mastered) return "mastered";            // ✅ 彻底消灭（连对2次）
    if (st.lastResult === "wrong") return "still"; // 🔴 练过但依旧错了
    if ((st.streak || 0) >= 1 || st.lastResult === "right") return "once"; // 🟢 已经答对1次（还差1次清零）
    return "untried";                              // 🟡 试卷错题，还没重练过
  }

  function getAllWrongItems() {
    const examMap = {};
    DATA.WRONG_BANK.forEach(x => { examMap[x.id] = x; });
    const list = [];
    Object.keys(V2.wrongState).forEach(id => {
      const st = V2.wrongState[id];
      const base = examMap[id] || st.custom;
      if (base) {
        list.push({
          ...base,
          streak: st.streak || 0,
          mastered: !!st.mastered,
          lastResult: st.lastResult || null,
          wrongCount: st.wrongCount || 0,
          rightCount: st.rightCount || 0,
          status: getWrongStatus(st)
        });
      }
    });
    return list;
  }

  function recordWrongFromQuiz(qObj) {
    const id = qObj.id;
    if (!V2.wrongState[id]) {
      V2.wrongState[id] = {
        streak: 0, mastered: false, lastResult: "wrong", wrongCount: 1, rightCount: 0,
        custom: {
          id: qObj.id, exam: qObj.exam || qObj.unit || "日常练习", cat: qObj.cat || "word",
          q: qObj.rawQ || qObj.q, opts: qObj.rawOpts || qObj.opts,
          ans: qObj.rawAns != null ? qObj.rawAns : qObj.ans,
          mistake: "日常练习答错自动收录", tip: qObj.tip || qObj.note || ""
        }
      };
    } else {
      const st = V2.wrongState[id];
      st.streak = 0;
      st.mastered = false;
      st.lastResult = "wrong";
      st.wrongCount = (st.wrongCount || 0) + 1;
    }
    saveRoot();
  }

  function recordRightOnWrong(id) {
    if (!V2.wrongState[id]) return false;
    const st = V2.wrongState[id];
    st.streak = (st.streak || 0) + 1;
    st.rightCount = (st.rightCount || 0) + 1;
    st.lastResult = "right";
    let newlyMastered = false;
    if (st.streak >= 2 && !st.mastered) { st.mastered = true; newlyMastered = true; }
    saveRoot();
    return newlyMastered;
  }

  function recordCatStat(cat, ok, id) {
    if (!V2.topicStats[cat]) V2.topicStats[cat] = { right: 0, total: 0, doneIds: {} };
    const t = V2.topicStats[cat];
    t.total++;
    if (ok) { t.right++; if (id) t.doneIds[id] = true; }
    V2.summary.total++;
    if (ok) V2.summary.right++;
    saveRoot();
  }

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

  function prepareQuestion(raw) {
    const mixed = shuffle(raw.opts.map((text, idx) => ({ text, isRight: idx === raw.ans })));
    return { ...raw, rawQ: raw.q, rawOpts: raw.opts, rawAns: raw.ans, opts: mixed.map(x => x.text), ans: mixed.findIndex(x => x.isRight) };
  }

  function makeWordQuestion(kind, item) {
    if (kind === "p2w") {
      return prepareQuestion({
        id: item.id, cat: "word", unit: item.unit, kind: "p2w",
        q: item.py, promptTag: `看拼音选词语 · ${item.unit}`,
        opts: item.opts, ans: item.opts.indexOf(item.ans),
        tip: `${item.ans}（${item.py}）：${item.note}`
      });
    }
    return prepareQuestion({
      id: item.id, cat: "word", unit: item.unit, kind: "w2p",
      q: item.word, promptTag: `看词语选读音 · ${item.unit}`,
      opts: item.opts, ans: item.opts.indexOf(item.ans),
      tip: `${item.word.replace(/[【】]/g, "")} 读 ${item.ans}：${item.note}`
    });
  }

  const TAB_SCREENS = new Set(["home", "word", "wrong", "stats"]);
  let prevScreen = "home";
  let playState = null;
  let matchTimer = null;
  let matchSpin = null;

  /* 真实感在线同学匹配池（含地区、等级，根据胜负动态微调实力） */
  const ONLINE_PEERS = [
    { name: "王萌",   city: "绵阳", lv: 7,  avatar: "🐰", acc: 0.65, minMs: 3600, maxMs: 6500 },
    { name: "陈宇",   city: "成都", lv: 9,  avatar: "🦊", acc: 0.78, minMs: 2800, maxMs: 5200 },
    { name: "张雨欣", city: "绵阳", lv: 10, avatar: "🐱", acc: 0.82, minMs: 2500, maxMs: 4800 },
    { name: "周航",   city: "德阳", lv: 8,  avatar: "🐼", acc: 0.72, minMs: 3100, maxMs: 5800 },
    { name: "李想",   city: "成都", lv: 11, avatar: "🦁", acc: 0.86, minMs: 2200, maxMs: 4200 },
    { name: "刘畅",   city: "绵阳", lv: 8,  avatar: "🐶", acc: 0.74, minMs: 3000, maxMs: 5600 },
    { name: "林可心", city: "乐山", lv: 9,  avatar: "🦉", acc: 0.80, minMs: 2600, maxMs: 5000 },
    { name: "果果",   city: "成都", lv: 7,  avatar: "🐻", acc: 0.68, minMs: 3400, maxMs: 6200 },
    { name: "吴桐",   city: "绵阳", lv: 10, avatar: "🦋", acc: 0.84, minMs: 2400, maxMs: 4500 },
    { name: "赵晨",   city: "南充", lv: 8,  avatar: "🐥", acc: 0.70, minMs: 3300, maxMs: 6000 },
    { name: "张磊",   city: "成都", lv: 12, avatar: "🐯", acc: 0.88, minMs: 2000, maxMs: 3900 },
    { name: "孙悦",   city: "绵阳", lv: 9,  avatar: "🐨", acc: 0.76, minMs: 2900, maxMs: 5400 },
    { name: "阿泽",   city: "宜宾", lv: 7,  avatar: "🐸", acc: 0.66, minMs: 3500, maxMs: 6400 },
    { name: "徐然",   city: "绵阳", lv: 10, avatar: "🦄", acc: 0.82, minMs: 2500, maxMs: 4700 },
    { name: "杨帆",   city: "成都", lv: 9,  avatar: "🐧", acc: 0.78, minMs: 2700, maxMs: 5100 },
    { name: "何俊杰", city: "绵阳", lv: 8,  avatar: "🐹", acc: 0.72, minMs: 3200, maxMs: 5900 }
  ];

  const SEED_BOARD = [
    { name: "张磊",   city: "成都", right: 10, total: 10, sec: 13.2 },
    { name: "李想",   city: "成都", right: 10, total: 10, sec: 14.6 },
    { name: "吴桐",   city: "绵阳", right: 10, total: 10, sec: 16.0 },
    { name: "张雨欣", city: "绵阳", right: 10, total: 10, sec: 17.5 },
    { name: "徐然",   city: "绵阳", right: 10, total: 10, sec: 19.3 },
    { name: "林可心", city: "乐山", right: 10, total: 10, sec: 21.8 },
    { name: "杨帆",   city: "成都", right: 10, total: 10, sec: 24.1 },
    { name: "陈宇",   city: "成都", right: 9,  total: 10, sec: 16.2 },
    { name: "孙悦",   city: "绵阳", right: 9,  total: 10, sec: 18.1 },
    { name: "刘畅",   city: "绵阳", right: 9,  total: 10, sec: 19.8 },
    { name: "周航",   city: "德阳", right: 9,  total: 10, sec: 22.0 },
    { name: "何俊杰", city: "绵阳", right: 9,  total: 10, sec: 24.4 },
    { name: "马超",   city: "成都", right: 9,  total: 10, sec: 26.5 },
    { name: "七七",   city: "绵阳", right: 9,  total: 10, sec: 28.9 },
    { name: "赵晨",   city: "南充", right: 8,  total: 10, sec: 19.4 },
    { name: "李梓涵", city: "成都", right: 8,  total: 10, sec: 21.2 },
    { name: "果果",   city: "成都", right: 8,  total: 10, sec: 23.0 },
    { name: "王浩宇", city: "绵阳", right: 8,  total: 10, sec: 25.4 },
    { name: "王萌",   city: "绵阳", right: 8,  total: 10, sec: 27.6 },
    { name: "阿泽",   city: "宜宾", right: 8,  total: 10, sec: 30.1 },
    { name: "郑凯",   city: "绵阳", right: 7,  total: 10, sec: 22.8 },
    { name: "刘嘉琪", city: "成都", right: 7,  total: 10, sec: 25.5 },
    { name: "高飞",   city: "德阳", right: 7,  total: 10, sec: 28.2 },
    { name: "豆豆",   city: "绵阳", right: 7,  total: 10, sec: 31.0 },
    { name: "陈一诺", city: "成都", right: 7,  total: 10, sec: 34.2 },
    { name: "黄涛",   city: "乐山", right: 6,  total: 10, sec: 29.4 },
    { name: "胡静",   city: "绵阳", right: 6,  total: 10, sec: 33.7 },
    { name: "郭强",   city: "南充", right: 6,  total: 10, sec: 38.1 }
  ];

  function pickMatchedPeer() {
    const streak = V2.pkStats.loseStreak || 0;
    const pool = streak >= 2 ? ONLINE_PEERS.filter(p => p.acc <= 0.74) : ONLINE_PEERS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function dateKeyOffset(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function seededHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }
  function generateDailyPeers(dayKey, scope) {
    const nowH = new Date().getHours();
    return SEED_BOARD.map((base, i) => {
      const r1 = seededHash(`${dayKey}|${scope}|${base.name}|sec`);
      const r2 = seededHash(`${dayKey}|${scope}|${base.name}|acc`);
      const r3 = seededHash(`${dayKey}|${scope}|${base.name}|act`);
      const sec = Math.max(10.8, Number((base.sec + (r1 - 0.5) * 4.2).toFixed(1)));
      let right = base.right;
      if (r2 > 0.80 && right < 10) right++;
      else if (r2 < 0.22 && right > 6) right--;
      // 生成真实的当日活跃时间（不超过当前小时）
      let activeTxt = "今日刚刷新";
      if (r3 < 0.22) activeTxt = `${Math.max(2, Math.floor(r3 * 120))}分钟前`;
      else if (r3 < 0.55) activeTxt = `${Math.max(1, Math.min(Math.max(1, nowH - 7), 1 + Math.floor(r3 * 5)))}小时前`;
      else {
        const hh = Math.max(7, Math.min(Math.max(7, nowH), 7 + Math.floor(r3 * 14)));
        const mm = String(Math.floor(seededHash(`${dayKey}|${i}|m`) * 60)).padStart(2, "0");
        activeTxt = `今日 ${String(hh).padStart(2, "0")}:${mm}`;
      }
      return { name: base.name, city: base.city, right, total: base.total, sec, activeTxt, isMe: false };
    });
  }

  function buildLeaderboard() {
    const todayK = dateKeyOffset(0), yestK = dateKeyOffset(-1);
    const yestRows = generateDailyPeers(yestK, "cn").sort((a, b) => (b.right / b.total) - (a.right / a.total) || a.sec - b.sec);
    const yestRankMap = {};
    yestRows.forEach((r, idx) => { yestRankMap[r.name] = idx + 1; });

    const myBest = V2.wordRanks[0] || null;
    const rows = generateDailyPeers(todayK, "cn");
    if (myBest) rows.push({ name: "我", city: "本机最高", activeTxt: myBest.date || todayK, right: myBest.right, total: myBest.total, sec: myBest.sec, isMe: true });
    rows.sort((a, b) => (b.right / b.total) - (a.right / a.total) || a.sec - b.sec);
    rows.forEach((r, idx) => {
      if (r.isMe) { r.delta = 0; return; }
      const prev = yestRankMap[r.name];
      r.delta = prev ? (prev - (idx + 1)) : 0;
    });
    const myIdx = rows.findIndex(r => r.isMe);
    const onlineCnt = 24 + Math.floor(seededHash(`${todayK}|cn|online|${new Date().getHours()}`) * 23);
    return { rows, myRank: myIdx >= 0 ? myIdx + 1 : null, totalUsers: rows.length, myBest, onlineCnt, dayLabel: todayK.slice(5) };
  }

  function clearPlayTimers() {
    if (matchTimer) { clearTimeout(matchTimer); matchTimer = null; }
    if (matchSpin) { clearInterval(matchSpin); matchSpin = null; }
    if (!playState) return;
    if (playState.tickTimer) { clearInterval(playState.tickTimer); playState.tickTimer = null; }
    if (playState.rivalTimer) { clearTimeout(playState.rivalTimer); playState.rivalTimer = null; }
    if (playState.nextTimer) { clearTimeout(playState.nextTimer); playState.nextTimer = null; }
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
    $("#hubLink").style.display = isTab ? "inline-flex" : "none";
    $("#backBtn").style.display = isTab ? "none" : "inline-flex";
    document.querySelectorAll("#tabbar .tab").forEach(b => b.classList.toggle("on", b.dataset.tab === name));
    $("#barTitle").textContent = title || ({ home: "语文提分营", word: "字词 PK 赛", wrong: "我的错题本", guides: "考前速背卡", guideDetail: "重点讲解", stats: "我的成绩单", topics: "期末必考题", play: "实战练习" }[name] || "语文提分营");

    if (name === "home") renderHome();
    else if (name === "word") renderWordHub();
    else if (name === "wrong") renderWrongBook();
    else if (name === "guides") renderGuides();
    else if (name === "stats") renderStats();
    else if (name === "topics") renderTopics();
    paintWallet();
  }

  /* =========================================================
   * 1. 首页（四年级孩子一眼看懂：3 步直接开练，整屏不滚动、零干扰）
   * ========================================================= */
  function renderHome() {
    const wrongs = getAllWrongItems();
    const stillCnt = wrongs.filter(x => x.status === "still").length;
    const pending = wrongs.filter(x => !x.mastered).length;
    const rank = getRankInfo();

    $("#sc-home").innerHTML = `
      <div class="homeSplit">
        <div class="panel hero" style="padding:20px 16px">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
              <span class="rankChip">${rank.cur.icon} ${rank.cur.name}${rank.next ? ` · 差 ${rank.need} 分升段` : " · 满级"}</span>
              <span class="pill ${stillCnt ? "red" : "amber"}">${stillCnt ? `依旧错 ${stillCnt} 题` : `待清 ${pending} 题`}</span>
            </div>
            <h3 style="font-size:18px;margin-bottom:6px">👋 今天先点这里开始练</h3>
            <p style="font-size:13px;color:var(--ink-2);margin-bottom:16px;line-height:1.55">
              不用自己挑题！点下面按钮自动出 10 道题（优先练错题 + 拼音字词 + 期末考点）。
            </p>
          </div>
          <button class="btnPrimary" id="btnQuick10" style="height:54px;font-size:16.5px">⚡ 每日 10 分钟提分练</button>
        </div>

        <div class="tileGrid">
          <div class="tile" id="tileWord">
            <div class="tileTop"><span class="tIco">⚔️</span><span class="pill">找人比赛</span></div>
            <div><div class="tName">字词 PK 赛</div><div class="tSub">拼音选词 · 冲年级排名</div></div>
          </div>
          <div class="tile" id="tileWrong">
            <div class="tileTop"><span class="tIco">📕</span><span class="pill ${stillCnt ? "red" : (pending ? "amber" : "green")}">${stillCnt ? `又错 ${stillCnt} 题` : (pending ? `剩 ${pending} 题` : "已清零")}</span></div>
            <div><div class="tName">我的错题本</div><div class="tSub">分清依旧错与已答对</div></div>
          </div>
          <div class="tile" id="tileTopics">
            <div class="tileTop"><span class="tIco">🎯</span><span class="pill">专项练</span></div>
            <div><div class="tName">期末必考题</div><div class="tSub">古诗 · 句式修辞 · 阅读</div></div>
          </div>
          <div class="tile" id="tileGuides">
            <div class="tileTop"><span class="tIco">📘</span><span class="pill green">只看不做题</span></div>
            <div><div class="tName">考前速背卡</div><div class="tSub">大白话口诀与易错点</div></div>
          </div>
        </div>
      </div>
    `;

    $("#btnQuick10").onclick = startQuick10;
    $("#tileWord").onclick = () => go("word");
    $("#tileWrong").onclick = () => go("wrong");
    $("#tileTopics").onclick = () => go("topics");
    $("#tileGuides").onclick = () => go("guides");
  }

  /* =========================================================
   * 2. 字词极速赛（规整分段 + 3列对手 + 4列对齐排行榜）
   * ========================================================= */
  let wordMode = "pk";
  let wordKind = "mix";

  function renderWordHub() {
    const lb = buildLeaderboard();
    const beatPct = lb.myRank ? Math.max(1, Math.round((1 - (lb.myRank - 1) / lb.totalUsers) * 100)) : 0;
    const visibleIdx = new Set();
    for (let i = 0; i < Math.min(8, lb.rows.length); i++) visibleIdx.add(i);
    if (lb.myRank && lb.myRank > 8) {
      for (let i = Math.max(8, lb.myRank - 2); i <= Math.min(lb.rows.length - 1, lb.myRank); i++) visibleIdx.add(i);
    }
    const sortedIdx = Array.from(visibleIdx).sort((a, b) => a - b);
    let boardHtml = "";
    sortedIdx.forEach((idx, pos) => {
      if (pos > 0 && idx - sortedIdx[pos - 1] > 1) boardHtml += `<div class="rankDots">• • •</div>`;
      const r = lb.rows[idx];
      const dTag = r.isMe ? `<span class="deltaTag nw">我</span>` : (r.delta > 0 ? `<span class="deltaTag up">↑${r.delta}</span>` : (r.delta < 0 ? `<span class="deltaTag dn">↓${Math.abs(r.delta)}</span>` : ""));
      boardHtml += `
        <div class="rankRow ${r.isMe ? "me" : ""}">
          <span class="rankNo ${idx < 3 ? "top1" : ""}">${idx + 1}</span>
          <div>
            <div class="rankAcc">${esc(r.name)}${dTag}</div>
            <div class="rankMeta">${esc(r.city)} · ${esc(r.activeTxt || "")}</div>
          </div>
          <div class="rankPct">${r.right}/${r.total} 对</div>
          <div class="rankTime">${r.sec.toFixed(1)}s</div>
        </div>
      `;
    });

    $("#sc-word").innerHTML = `
      <div class="wordSplit">
        <div class="panel" style="padding:18px 16px">
          <button class="btnPrimary" id="btnStartWord" style="height:54px;font-size:17px;margin-bottom:14px">
            ${wordMode === "pk" ? "⚔️ 匹配对手 · 字词 PK（10 题）" : "⏱️ 开始字词极速冲榜（10 题）"}
          </button>

          <div class="seg" style="margin-bottom:10px">
            <button class="${wordMode === "pk" ? "on" : ""}" data-wm="pk">⚔️ 在线 PK</button>
            <button class="${wordMode === "time" ? "on" : ""}" data-wm="time">⏱️ 极速冲榜</button>
          </div>

          <div class="seg col4" style="margin-bottom:10px">
            <button class="${wordKind === "mix" ? "on" : ""}" data-wk="mix">混合</button>
            <button class="${wordKind === "p2w" ? "on" : ""}" data-wk="p2w">看音选词</button>
            <button class="${wordKind === "w2p" ? "on" : ""}" data-wk="w2p">看词选音</button>
            <button class="${wordKind === "spell" ? "on" : ""}" data-wk="spell">✍️拼字</button>
          </div>

          <p style="font-size:12.5px;color:var(--ink-2);line-height:1.55">
            ${wordKind === "spell" ? "6 个形近字块点选拼词（不弹键盘防联想剧透），专治考试看会写错偏旁！" : (wordMode === "pk" ? `已匹配对战 ${V2.pkStats.total} 场（胜 ${V2.pkStats.win} 场），自动匹配同年级在线同学！` : "10 道校内高频字词极速冲刺，成绩自动排入同年级总榜！")}
          </p>
        </div>

        <div class="panel">
          <div class="panelHead"><h3>🏆 四上字词同年级日榜</h3><span>${lb.dayLabel}更新 · ${lb.onlineCnt}人在线 · ${lb.totalUsers}人在榜</span></div>
          <div class="myRankCard">
            <div>
              <b>${lb.myRank ? `🏅 我的排名：第 ${lb.myRank} 名` : "🏅 暂未上榜"}</b>
              <small>${lb.myRank ? `超越 ${beatPct}% 的同学 · 最佳 ${lb.myBest.right}/${lb.myBest.total} (${lb.myBest.sec.toFixed(1)}s)` : "完成一轮「极速冲榜」立即解锁排名"}</small>
            </div>
          </div>
          <div class="rankScroll">${boardHtml}</div>
        </div>
      </div>
    `;

    $("#sc-word").querySelectorAll("[data-wm]").forEach(b => b.onclick = () => { wordMode = b.dataset.wm; renderWordHub(); });
    $("#sc-word").querySelectorAll("[data-wk]").forEach(b => b.onclick = () => { wordKind = b.dataset.wk; renderWordHub(); });
    $("#btnStartWord").onclick = startWordSession;
  }

  function buildWordDeck(kind, count) {
    if (kind === "p2w") return shuffle(DATA.WORD_PK_P2W).slice(0, count).map(x => makeWordQuestion("p2w", x));
    if (kind === "w2p") return shuffle(DATA.WORD_PK_W2P).slice(0, count).map(x => makeWordQuestion("w2p", x));
    const p = shuffle(DATA.WORD_PK_P2W).slice(0, Math.ceil(count / 2)).map(x => makeWordQuestion("p2w", x));
    const w = shuffle(DATA.WORD_PK_W2P).slice(0, Math.floor(count / 2)).map(x => makeWordQuestion("w2p", x));
    return shuffle(p.concat(w));
  }

  function startWordSession() {
    if (wordKind === "spell") {
      const deck = shuffle(DATA.SPELL_BANK || []).slice(0, 8).map(item => ({
        id: item.id, cat: "word", kind: "spell", unit: item.unit,
        q: item.py, ansWord: item.ans, tiles: shuffle(item.tiles),
        promptTag: `✍️ 拆字拼词防错 · ${item.unit}`,
        tip: `${item.ans}（${item.py}）：${item.note}`
      }));
      startPlay({ mode: "spell", title: "✍️ 易错词拆字拼写", deck });
      return;
    }
    const deck = buildWordDeck(wordKind, 10);
    const kindLabel = wordKind === "mix" ? "混合出题" : wordKind === "p2w" ? "看音选词" : "看词选音";
    if (wordMode === "pk") {
      const rival = pickMatchedPeer();
      startPlay({ mode: "pk", title: "字词在线 PK", deck, rival, kindLabel });
    } else {
      startPlay({ mode: "time", title: `极速冲榜 · ${kindLabel}`, deck, kindLabel });
    }
  }

  /* =========================================================
   * 3. 我的错题本（四态分明：🔴依旧错了 / 🟡还没练过 / 🟢答对1次 / ✅彻底消灭）
   * ========================================================= */
  let wrongTab = "still"; // "still" | "untried" | "once" | "mastered"
  let wrongCat = "all";
  const CAT_SHORT = { word: "字词", classics: "古诗", grammar: "句式", reading: "阅读" };

  function renderWrongBook() {
    const all = getAllWrongItems();
    const groups = {
      still: all.filter(x => x.status === "still"),
      untried: all.filter(x => x.status === "untried"),
      once: all.filter(x => x.status === "once"),
      mastered: all.filter(x => x.status === "mastered")
    };
    // 如果当前选的标签为空且还没手动切，智能落到有题的优先级标签（依旧错了 → 还没练过 → 答对1次）
    if (!groups[wrongTab].length) {
      if (groups.still.length) wrongTab = "still";
      else if (groups.untried.length) wrongTab = "untried";
      else if (groups.once.length) wrongTab = "once";
    }

    const baseList = groups[wrongTab] || [];
    const shown = wrongCat === "all" ? baseList : baseList.filter(x => x.cat === wrongCat);
    const pct = all.length ? Math.round(groups.mastered.length / all.length * 100) : 0;

    const ctaMap = {
      still:    { txt: `🔥 专攻「依旧错了」的题（${Math.min(10, shown.length)} 题）`, empty: "太棒了！没有重复做错的顽固题 🎉" },
      untried:  { txt: `🚀 开始练「还没练过」的错题（${Math.min(10, shown.length)} 题）`, empty: "所有试卷错题都已经练过一遍啦 👍" },
      once:     { txt: `🎯 再答对 1 次就彻底消灭（${Math.min(10, shown.length)} 题）`, empty: "还没有「答对 1 次」的题，去练几道吧" },
      mastered: { txt: `🔄 抽查复习「已消灭」的题（${Math.min(10, shown.length)} 题）`, empty: "同一道错题连续答对 2 次，就会进入这里" }
    };
    const cta = ctaMap[wrongTab];

    $("#sc-wrong").innerHTML = `
      <div class="panel hero">
        <div class="panelHead" style="margin-bottom:4px">
          <h3>错题状态一眼分明（共 ${all.length} 题）</h3>
          <button class="btnMini ghost" id="btnPrintWrong" type="button">🖨️ 导出错题纸</button>
        </div>
        <div class="wrongSumBar">
          <button class="wStatBtn red ${wrongTab === "still" ? "on" : ""}" data-wt="still"><b>${groups.still.length}</b><span>🔴 依旧错了</span></button>
          <button class="wStatBtn amber ${wrongTab === "untried" ? "on" : ""}" data-wt="untried"><b>${groups.untried.length}</b><span>🟡 还没练过</span></button>
          <button class="wStatBtn green ${wrongTab === "once" ? "on" : ""}" data-wt="once"><b>${groups.once.length}</b><span>🟢 答对1次</span></button>
          <button class="wStatBtn green ${wrongTab === "mastered" ? "on" : ""}" data-wt="mastered"><b>${groups.mastered.length}</b><span>✅ 彻底消灭</span></button>
        </div>
        <button class="btnPrimary" id="btnDrillWrong" ${shown.length ? "" : "disabled"}>${cta.txt}</button>
      </div>

      <div class="seg col5">
        <button class="${wrongCat === "all" ? "on" : ""}" data-wc="all">全部</button>
        ${Object.keys(CAT_SHORT).map(id => `<button class="${wrongCat === id ? "on" : ""}" data-wc="${id}">${CAT_SHORT[id]}</button>`).join("")}
      </div>

      ${shown.length ? `<div class="cardGrid2">${shown.map(item => {
        const badgeHtml = item.status === "still"
          ? `<span class="pill red">🔴 依旧错了${item.wrongCount > 1 ? ` ×${item.wrongCount}` : ""}</span>`
          : item.status === "once"
            ? `<span class="pill green">🟢 已答对 1/2</span>`
            : item.status === "mastered"
              ? `<span class="pill green">✅ 彻底消灭</span>`
              : `<span class="pill amber">🟡 还没练过</span>`;
        const cardCls = item.status === "still" ? "still" : (item.status === "once" ? "once" : (item.status === "mastered" ? "done" : ""));
        return `
          <div class="wCard ${cardCls}">
            <div class="wTop">
              <div class="wTags">
                <span class="pill">${esc(item.exam)}</span>
                <span class="pill">${CAT_SHORT[item.cat] || "综合"}</span>
              </div>
              ${badgeHtml}
            </div>
            <div class="wQ">${esc(item.q)}</div>
            ${item.mistake ? `<div class="wNote">⚠️ ${esc(item.mistake)}</div>` : ""}
            <div class="wFoot">
              <div class="wTip">💡 ${esc(item.tip || "")}</div>
              <button class="btnMini ${item.mastered ? "ghost" : ""}" data-redo="${item.id}">${item.status === "still" ? "立刻攻克" : (item.mastered ? "再练" : "重做")}</button>
            </div>
          </div>
        `;
      }).join("")}</div>` : `<div class="panel" style="text-align:center;color:var(--ink-3);font-size:13px;padding:24px 12px">${cta.empty}</div>`}
    `;

    $("#sc-wrong").querySelectorAll("[data-wt]").forEach(b => b.onclick = () => { wrongTab = b.dataset.wt; renderWrongBook(); });
    $("#sc-wrong").querySelectorAll("[data-wc]").forEach(b => b.onclick = () => { wrongCat = b.dataset.wc; renderWrongBook(); });
    $("#btnDrillWrong").onclick = () => {
      const deck = shuffle(shown).slice(0, 10).map(prepareQuestion);
      if (deck.length) startPlay({ mode: "wrong", title: wrongTab === "still" ? "专攻依旧错的题" : "错题消灭专练", deck });
    };
    $("#sc-wrong").querySelectorAll("[data-redo]").forEach(b => b.onclick = () => {
      const found = all.find(x => x.id === b.dataset.redo);
      if (found) startPlay({ mode: "wrong", title: "单题重做", deck: [prepareQuestion(found)] });
    });
    $("#btnPrintWrong").onclick = () => openPrintSheet(groups.still.length ? groups.still : all.filter(x => !x.mastered), groups.still.length ? "🔴 顽固错题（依旧错了）速扫纸" : "📕 待攻克试卷错题速扫纸");
  }

  function openPrintSheet(items, title) {
    const list = (items || []).slice(0, 20);
    $("#printSheet").innerHTML = `
      <div class="printHead">
        <div>
          <h3 style="font-size:16px;font-weight:800">${esc(title)}</h3>
          <div style="font-size:11.5px;color:#666;margin-top:2px">日期：${todayStr()} · 共 ${list.length} 题（考前早读 3 分钟扫一遍）</div>
        </div>
        <div class="noPrint" style="display:flex;gap:8px">
          <button class="btnMini" id="doPrintBtn">🖨️ 打印</button>
          <button class="btnMini ghost" id="closePrintBtn">关闭</button>
        </div>
      </div>
      ${list.length ? list.map((it, idx) => `
        <div class="printItem">
          <div><b>${idx + 1}. 【${esc(it.exam)}】</b>${esc(it.q)}</div>
          <div style="color:#2b7a36;font-weight:700;margin-top:2px">✓ 正确答案：${esc(it.opts ? it.opts[it.ans] : "")}</div>
          <div style="color:#666;font-size:12px">💡 口诀：${esc(it.tip || "")}</div>
        </div>
      `).join("") : `<div style="text-align:center;padding:24px;color:#888">太棒了，目前没有未消灭的顽固错题！</div>`}
    `;
    $("#printMask").classList.add("on");
    $("#closePrintBtn").onclick = () => $("#printMask").classList.remove("on");
    $("#doPrintBtn").onclick = () => { try { window.print(); } catch (_) {} };
  }

  /* =========================================================
   * 4. 考点提分舱（3大专项）
   * ========================================================= */
  function startAntiTrapMock() {
    // 15 题综合防坑卷：优先抽取反向审题（不正确/有误/不能/没有）+ 错题 + 三大专项混考
    const allTopics = DATA.TOPIC_PACKS.reduce((a, p) => a.concat(p.items.map(x => ({ ...x, cat: p.cat, exam: p.title }))), []);
    const allPool = DATA.WRONG_BANK.concat(allTopics);
    const reverseTrap = allPool.filter(x => /不正确|有误|不能|没有|不恰当|不相符|错误|不适合/.test(x.q));
    const normalPool = allPool.filter(x => !/不正确|有误|不能|没有|不恰当|不相符|错误|不适合/.test(x.q));
    const picked = [];
    const seen = new Set();
    const pushUnique = arr => {
      for (const item of shuffle(arr)) {
        if (picked.length >= 15) break;
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        picked.push(prepareQuestion(item));
      }
    };
    pushUnique(reverseTrap.slice(0, 20));
    if (picked.length > 6) picked.length = 6; // 保留 6 道高危反向审题
    pushUnique(normalPool);
    startPlay({ mode: "mock", title: "📝 15 题综合防坑模拟卷", deck: shuffle(picked) });
  }

  function renderTopics() {
    $("#sc-topics").innerHTML = `
      <div class="panel hero">
        <div class="panelHead" style="margin-bottom:6px"><h3>📝 15 分钟综合防坑模拟卷</h3><span class="pill red">专治大考滑坡</span></div>
        <p style="font-size:12.5px;color:var(--ink-2);line-height:1.5;margin-bottom:12px">混编 6 道反向审题（选不正确/不是比喻）+ 9 道字词古诗阅读真题，交卷直接给百分制估分！</p>
        <button class="btnPrimary" id="btnStartMock">🚀 开始综合防坑模拟卷（15 题）</button>
      </div>
      <div class="packRow" id="goSpellDirect">
        <div class="pIco">✍️</div>
        <div class="pBody">
          <b>易错词拆字拼写防错（32 词）</b>
          <small>6 个形近字块点选组词，专治看拼音写词语偏旁写错</small>
        </div>
        <span class="pill">去练 →</span>
      </div>
      ${DATA.TOPIC_PACKS.map(p => {
        const st = V2.topicStats[p.cat] || { doneIds: {}, right: 0, total: 0 };
        const doneCnt = p.items.filter(x => st.doneIds && st.doneIds[x.id]).length;
        const pct = Math.round(doneCnt / p.items.length * 100);
        return `
          <div class="packRow" data-pack="${p.id}">
            <div class="pIco">${p.icon}</div>
            <div class="pBody">
              <b>${p.title}</b>
              <small>已掌握 ${doneCnt}/${p.items.length} 题${st.total ? ` · 正确率 ${Math.round(st.right / st.total * 100)}%` : ""}</small>
              <div class="barTrack" style="margin-top:7px"><div class="barFill ${pct >= 80 ? "green" : ""}" style="width:${pct}%"></div></div>
            </div>
            <span class="pill">去练 →</span>
          </div>
        `;
      }).join("")}
    `;

    $("#btnStartMock").onclick = startAntiTrapMock;
    $("#goSpellDirect").onclick = () => { wordKind = "spell"; startWordSession(); };
    $("#sc-topics").querySelectorAll("[data-pack]").forEach(el => el.onclick = () => {
      const pack = DATA.TOPIC_PACKS.find(p => p.id === el.dataset.pack);
      if (!pack) return;
      const st = V2.topicStats[pack.cat] || { doneIds: {} };
      const undone = pack.items.filter(x => !(st.doneIds && st.doneIds[x.id]));
      const chosen = shuffle(undone).concat(shuffle(pack.items.filter(x => st.doneIds && st.doneIds[x.id]))).slice(0, 8);
      const deck = chosen.map(x => prepareQuestion({ ...x, cat: pack.cat, exam: pack.title }));
      startPlay({ mode: "topic", title: pack.title, deck, cat: pack.cat });
    });
  }

  function startQuick10() {
    const pending = shuffle(getAllWrongItems().filter(x => !x.mastered)).slice(0, 4).map(prepareQuestion);
    const words = buildWordDeck("mix", 3);
    const dims = computeDimensions().filter(d => d.id !== "word").sort((a, b) => a.score - b.score);
    const weakPack = DATA.TOPIC_PACKS.find(p => p.cat === dims[0].id) || DATA.TOPIC_PACKS[0];
    const topics = shuffle(weakPack.items).slice(0, 10 - pending.length - words.length)
      .map(x => prepareQuestion({ ...x, cat: weakPack.cat, exam: weakPack.title }));
    startPlay({ mode: "quick", title: "10 分钟提分专练", deck: pending.concat(words, topics) });
  }

  /* =========================================================
   * 5. 统一答题舞台
   * ========================================================= */
  function launchPlayNow(cfg) {
    playState = {
      ...cfg, idx: 0, right: 0, streak: 0, maxStreak: 0,
      myScore: 0, rivalScore: 0, rivalAnswered: false, rivalRight: false, rivalChoice: 0,
      locked: false, startAt: Date.now(), tickTimer: null, rivalTimer: null, nextTimer: null,
      masteredNow: 0, records: []
    };
    renderPlayQuestion();
    if (playState.mode === "time" || playState.mode === "pk") {
      playState.tickTimer = setInterval(() => {
        const el = $("#liveTimer");
        if (el && playState) el.textContent = ((Date.now() - playState.startAt) / 1000).toFixed(1) + "s";
      }, 100);
    }
  }

  function startPlay(cfg) {
    clearPlayTimers();
    go("play", cfg.title);
    if (cfg.mode !== "pk") {
      launchPlayNow(cfg);
      return;
    }

    // 真实感在线匹配对手动画
    const rival = cfg.rival || pickMatchedPeer();
    cfg.rival = rival;
    $("#sc-play").innerHTML = `
      <div class="matchWrap">
        <div class="matchStatus" id="matchStatus">🔍 正在寻找四年级在线对手…</div>
        <div class="matchRow">
          <div>
            <div class="matchAvatar">👧</div>
            <div class="matchName">我</div>
            <div class="matchSub">准备就绪</div>
          </div>
          <div class="matchVs">VS</div>
          <div>
            <div class="matchAvatar rival pulse" id="mAva">❓</div>
            <div class="matchName" id="mName">匹配中…</div>
            <div class="matchSub" id="mSub">搜索同年级同学</div>
          </div>
        </div>
      </div>
    `;
    let spinIdx = 0;
    matchSpin = setInterval(() => {
      const p = ONLINE_PEERS[spinIdx++ % ONLINE_PEERS.length];
      const a = $("#mAva"), n = $("#mName"), s = $("#mSub");
      if (a) a.textContent = p.avatar;
      if (n) n.textContent = p.name;
      if (s) s.textContent = `${p.city} · Lv.${p.lv}`;
    }, 110);

    matchTimer = setTimeout(() => {
      if (matchSpin) { clearInterval(matchSpin); matchSpin = null; }
      const st = $("#matchStatus"), a = $("#mAva"), n = $("#mName"), s = $("#mSub");
      if (st) st.textContent = `⚡ 匹配成功！即将开始对战`;
      if (a) { a.textContent = rival.avatar; a.classList.remove("pulse"); }
      if (n) n.textContent = rival.name;
      if (s) s.textContent = `${rival.city} · Lv.${rival.lv}`;
      matchTimer = setTimeout(() => {
        launchPlayNow(cfg);
      }, 550);
    }, 1100);
  }

  function renderPlayQuestion() {
    const ps = playState;
    if (!ps || ps.idx >= ps.deck.length) { renderPlayDone(); return; }
    const q = ps.deck[ps.idx];
    ps.locked = false;
    ps.rivalAnswered = false;
    if (ps.rivalTimer) { clearTimeout(ps.rivalTimer); ps.rivalTimer = null; }

    const isShortWord = q.kind === "p2w" || q.kind === "w2p";
    const isSpell = q.kind === "spell";
    const pct = Math.round((ps.idx / ps.deck.length) * 100);
    const promptHtml = q.kind === "w2p"
      ? esc(q.q).replace(/【([^】]+)】/g, '<span class="hl">$1</span>')
      : esc(q.q);

    if (isSpell) {
      ps.pickedIdx = [];
      $("#sc-play").innerHTML = `
        <div class="progTrack"><div class="progFill" style="width:${pct}%"></div></div>
        <div class="hudBar">
          <div class="hudPlayer"><b>拼字进度</b><strong>${ps.idx + 1}/${ps.deck.length}</strong></div>
          <div class="hudMid"><div class="tClock">✍️ 拆字防错</div><div class="tStep">点下方字块拼词</div></div>
          <div class="hudPlayer right"><b>已答对</b><strong>${ps.right}</strong></div>
        </div>
        <div class="promptCard">
          <div class="promptTag">${esc(q.promptTag)}</div>
          <div class="promptMain">${esc(q.q)}</div>
        </div>
        <div class="spellSlots" id="spellSlots">
          ${Array.from({ length: q.ansWord.length }, (_, i) => `<button class="spellSlot" data-slot="${i}"></button>`).join("")}
        </div>
        <div class="spellGrid" id="spellGrid">
          ${q.tiles.map((ch, i) => `<button class="spellTile" data-ti="${i}">${esc(ch)}</button>`).join("")}
        </div>
        <div class="fbBox" id="fbBox"></div>
        <button class="btnPrimary" id="btnNext" style="display:none;margin-top:12px">${ps.idx + 1 < ps.deck.length ? "下一词 →" : "查看本轮战绩 →"}</button>
      `;
      const paintSlots = () => {
        $("#spellSlots").querySelectorAll(".spellSlot").forEach((s, i) => {
          const ti = ps.pickedIdx[i];
          s.textContent = ti != null ? q.tiles[ti] : "";
          s.classList.toggle("filled", ti != null);
        });
        $("#spellGrid").querySelectorAll(".spellTile").forEach((b, i) => b.classList.toggle("used", ps.pickedIdx.includes(i)));
      };
      $("#spellSlots").querySelectorAll(".spellSlot").forEach(s => s.onclick = () => {
        if (ps.locked) return;
        const pos = Number(s.dataset.slot);
        if (ps.pickedIdx[pos] != null) { ps.pickedIdx.splice(pos, 1); paintSlots(); }
      });
      $("#spellGrid").querySelectorAll(".spellTile").forEach(b => b.onclick = () => {
        if (ps.locked) return;
        const ti = Number(b.dataset.ti);
        if (ps.pickedIdx.includes(ti) || ps.pickedIdx.length >= q.ansWord.length) return;
        ps.pickedIdx.push(ti);
        paintSlots();
        if (ps.pickedIdx.length === q.ansWord.length) {
          ps.locked = true;
          const built = ps.pickedIdx.map(i => q.tiles[i]).join("");
          const ok = built === q.ansWord;
          ps.records.push({ q: { ...q, opts: [q.ansWord, built], ans: 0 }, choice: ok ? 0 : 1, ok });
          recordCatStat("word", ok, q.id);
          if (ok) { ps.right++; ps.streak++; ps.maxStreak = Math.max(ps.maxStreak, ps.streak); }
          else { ps.streak = 0; }
          $("#spellSlots").querySelectorAll(".spellSlot").forEach(s => s.classList.add(ok ? "ok" : "no"));
          const fb = $("#fbBox");
          fb.className = `fbBox show ${ok ? "ok" : "no"}`;
          fb.innerHTML = `<b>${ok ? "✓ 拼对啦！" : `✕ 正确写法：${esc(q.ansWord)}`}</b>${esc(q.tip || "")}`;
          $("#btnNext").style.display = "flex";
        }
      });
      $("#btnNext").onclick = () => { ps.idx++; renderPlayQuestion(); };
      return;
    }

    const myPct = Math.min(100, Math.round((ps.myScore / 160) * 100));
    const rvPct = Math.min(100, Math.round((ps.rivalScore / 160) * 100));

    $("#sc-play").innerHTML = `
      <div class="progTrack"><div class="progFill" style="width:${pct}%"></div></div>
      ${ps.mode === "pk" ? `
        <div class="hudBar" style="padding:8px 14px;margin-bottom:10px">
          <div class="hudPlayer"><b>👧 我</b></div>
          <div class="hudMid"><div class="tClock" id="liveTimer">${((Date.now() - ps.startAt) / 1000).toFixed(1)}s</div><div class="tStep">${ps.idx + 1} / ${ps.deck.length}</div></div>
          <div class="hudPlayer right"><b>${ps.rival.avatar} ${ps.rival.name}</b><div id="rvState" style="font-size:10.5px;color:var(--ink-3)">思考中…</div></div>
        </div>
      ` : `
        <div class="hudBar">
          <div class="hudPlayer"><b>题目进度</b><strong>${ps.idx + 1}/${ps.deck.length}</strong></div>
          <div class="hudMid"><div class="tClock" id="liveTimer">${ps.mode === "time" ? ((Date.now() - ps.startAt) / 1000).toFixed(1) + "s" : `🔥 ${ps.streak}`}</div><div class="tStep">${ps.mode === "time" ? "用时" : "连击"}</div></div>
          <div class="hudPlayer right"><b>已答对</b><strong>${ps.right}</strong></div>
        </div>
      `}

      <div class="pkArena ${ps.mode === "pk" ? "" : (isShortWord ? "solo fill" : "solo")}">
        ${ps.mode === "pk" ? `
          <div class="meterCol me">
            <div class="meterNum" id="myScore">${ps.myScore}</div>
            <div class="meterTrack"><div class="meterFill" id="myBar" style="height:${myPct}%"></div></div>
            <div class="meterTag">我</div>
          </div>
        ` : ""}

        <div class="pkCenterCol">
          <div class="promptCard">
            <div class="promptTag">${esc(q.promptTag || (q.exam ? `出自：${q.exam}` : "精准提分题"))}</div>
            <div class="promptMain ${isShortWord ? "" : "long"}">${promptHtml}</div>
          </div>

          <div class="optGrid ${isShortWord ? "" : "col1"}" id="optWrap">
            ${q.opts.map((opt, i) => isShortWord
              ? `<button class="optBtn" data-i="${i}">${esc(opt)}</button>`
              : `<button class="optBtn" data-i="${i}"><span class="optIdx">${"ABCD"[i]}</span><span>${esc(opt)}</span></button>`
            ).join("")}
          </div>
          <div class="fbBox" id="fbBox"></div>
          <button class="btnPrimary" id="btnNext" style="display:none;margin-top:12px">${ps.idx + 1 < ps.deck.length ? "下一题 →" : "查看本轮战绩 →"}</button>
        </div>

        ${ps.mode === "pk" ? `
          <div class="meterCol rival">
            <div class="meterNum" id="rvScore">${ps.rivalScore}</div>
            <div class="meterTrack"><div class="meterFill" id="rvBar" style="height:${rvPct}%"></div></div>
            <div class="meterTag">敌</div>
          </div>
        ` : ""}
      </div>
    `;

    if (ps.mode === "pk") {
      const rv = ps.rival;
      const delay = rv.minMs + Math.random() * (rv.maxMs - rv.minMs);
      ps.rivalRight = Math.random() < rv.acc;
      if (ps.rivalRight) {
        ps.rivalChoice = q.ans;
      } else {
        const wrongIdx = [0, 1, 2, 3].filter(i => i !== q.ans);
        ps.rivalChoice = wrongIdx[Math.floor(Math.random() * wrongIdx.length)];
      }
      ps.rivalTimer = setTimeout(() => {
        if (!playState || playState.idx !== ps.idx) return;
        ps.rivalAnswered = true;
        const st = $("#rvState");
        if (st) st.textContent = "已作答 ⚡";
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
    ps.records.push({ q, choice, ok });

    $("#optWrap").querySelectorAll(".optBtn").forEach((b, i) => {
      b.disabled = true;
      if (i === q.ans) b.classList.add("right");
      else if (i === choice && !ok) b.classList.add("wrong");
    });

    recordCatStat(q.cat || "word", ok, q.id);
    if (ok) {
      ps.right++; ps.streak++; ps.maxStreak = Math.max(ps.maxStreak, ps.streak);
      if (V2.wrongState[q.id] && !V2.wrongState[q.id].mastered) {
        if (recordRightOnWrong(q.id)) ps.masteredNow++;
      }
    } else {
      ps.streak = 0; recordWrongFromQuiz(q);
    }

    let gained = 0;
    if (ps.mode === "pk") {
      if (ok) { gained = ps.rivalAnswered ? 12 : 16; ps.myScore += gained; }
      if (ps.rivalRight) ps.rivalScore += ps.rivalAnswered ? 16 : 12;
      const ms = $("#myScore"), rs = $("#rvScore"), mb = $("#myBar"), rb = $("#rvBar"), st = $("#rvState");
      if (ms) ms.textContent = ps.myScore;
      if (rs) rs.textContent = ps.rivalScore;
      if (mb) { mb.style.height = `${Math.min(100, Math.round((ps.myScore / 160) * 100))}%`; if (ok) mb.classList.add("pulse"); }
      if (rb) { rb.style.height = `${Math.min(100, Math.round((ps.rivalScore / 160) * 100))}%`; if (ps.rivalRight) rb.classList.add("pulse"); }
      if (st) st.textContent = ps.rivalRight ? "答对了 ✓" : "答错了 ✕";

      // 亮出对手所选答案（贴在对应按钮右下角，真实联机感）
      const rvBtn = $("#optWrap").querySelector(`[data-i="${ps.rivalChoice}"]`);
      if (rvBtn) {
        if (!ps.rivalRight) rvBtn.classList.add("rvMark");
        const tag = document.createElement("span");
        tag.className = `rvPick ${ps.rivalRight ? "ok" : "no"}`;
        tag.textContent = `${ps.rival.avatar} ${ps.rivalRight ? "✓" : "✕"}`;
        rvBtn.appendChild(tag);
      }
    } else if (ps.mode === "time" && ok) {
      gained = 10;
    }

    const fb = $("#fbBox");
    const nextBtn = $("#btnNext");

    // 字词对战（PK / 计时赛）：答对在按钮右上侧大号上升渐隐（不挡文字），完整走完动画自动下一题
    if (ps.mode === "pk" || ps.mode === "time") {
      if (ok && gained > 0) {
        const rightBtn = $("#optWrap").querySelector(`[data-i="${choice}"]`);
        if (rightBtn) {
          const pop = document.createElement("span");
          pop.className = "popScore";
          pop.textContent = `+${gained}`;
          rightBtn.appendChild(pop);
        }
      }
      fb.className = "fbBox";
      nextBtn.style.display = "none";
      ps.nextTimer = setTimeout(() => {
        if (!playState || playState.idx !== ps.idx) return;
        ps.idx++;
        renderPlayQuestion();
      }, ok ? 820 : 950);
      return;
    }

    fb.className = `fbBox show ${ok ? "ok" : "no"}`;
    fb.innerHTML = `<b>${ok ? "✓ 回答正确" : "✕ 答错了，已记入错题本"}</b>${esc(q.tip || q.note || "")}`;
    nextBtn.style.display = "flex";
  }

  function renderPlayDone() {
    clearPlayTimers();
    const ps = playState;
    const elapsed = (Date.now() - ps.startAt) / 1000;
    const total = ps.deck.length;
    const acc = Math.round(ps.right / total * 100);

    V2.summary.rounds++;
    if (!V2.todayLog || V2.todayLog.date !== todayStr()) V2.todayLog = { date: todayStr(), total: 0, right: 0, rounds: 0 };
    V2.todayLog.rounds++;
    V2.todayLog.total += total;
    V2.todayLog.right += ps.right;

    const wrongQs = (ps.records || []).filter(r => !r.ok).map(r => `${r.q.q} → ${r.q.opts[r.q.ans]}`).slice(0, 5);
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    V2.recentSessions.unshift({
      date: todayStr(), time: hm, title: ps.title || ps.mode,
      right: ps.right, total, acc, sec: Number(elapsed.toFixed(1)), wrongs: wrongQs
    });
    V2.recentSessions = V2.recentSessions.slice(0, 15);

    ROOT.daily.date = todayStr();
    if (ps.mode === "pk" || ps.mode === "time" || ps.mode === "spell") ROOT.daily.hanzi = (ROOT.daily.hanzi || 0) + 1;
    else if (ps.mode === "quick" || ps.mode === "mock") {
      ROOT.daily.mock = (ROOT.daily.mock || 0) + 1;
      if (ps.mode === "mock") V2.summary.mocks = (V2.summary.mocks || 0) + 1;
    }
    else ROOT.daily.quests = (ROOT.daily.quests || 0) + 1;

    let coins = Math.max(4, ps.right * 2), tickets = 0;
    let headline = ps.mode === "mock" ? `模拟估分：${acc} 分` : (acc >= 80 ? "表现很棒" : "继续加油");

    if (ps.mode === "pk") {
      V2.pkStats.total++;
      if (ps.myScore >= ps.rivalScore) {
        V2.pkStats.win++; V2.pkStats.loseStreak = 0; coins = 20; if (acc >= 80) tickets = 1;
        headline = `战胜了 ${ps.rival.name}`;
      } else {
        V2.pkStats.loseStreak = (V2.pkStats.loseStreak || 0) + 1; coins = 10;
        headline = `惜败给 ${ps.rival.name}`;
      }
      V2.pkStats.bestScore = Math.max(V2.pkStats.bestScore, ps.myScore);
    } else if (ps.mode === "time") {
      V2.wordRanks.push({ sec: Number(elapsed.toFixed(1)), right: ps.right, total, kindLabel: ps.kindLabel, date: todayStr() });
      V2.wordRanks.sort((a, b) => (b.right / b.total) - (a.right / a.total) || a.sec - b.sec);
      V2.wordRanks = V2.wordRanks.slice(0, 10);
      if (acc >= 90) tickets = 1;
      headline = `冲刺完成 · ${elapsed.toFixed(1)}s`;
    } else if (acc >= 80 && total >= 8) {
      tickets = 1;
    }

    saveRoot();
    addReward(coins, tickets);
    checkRankUp();
    pushCloudSync();

    const reviewHtml = (ps.records && ps.records.length) ? (() => {
      const wrongRecs = ps.records.filter(r => !r.ok);
      const rightRecs = ps.records.filter(r => r.ok);
      const isWordMode = ps.mode === "pk" || ps.mode === "time";
      const renderRec = (r, isWrong) => `
        <div class="wCard ${isWrong ? "still" : "done"}" style="padding:11px 12px;margin-bottom:8px;text-align:left">
          <div class="wTop" style="margin-bottom:4px">
            <span class="pill ${isWrong ? "red" : "green"}">${isWrong ? "🔴 依旧错了（留待再练）" : "🟢 这次答对了"}</span>
            <span class="pill">${esc(r.q.exam || r.q.unit || "高频考点")}</span>
          </div>
          <div class="wQ" style="margin-bottom:4px">${esc(r.q.q)} → <b style="color:var(--ok)">${esc(r.q.opts[r.q.ans])}</b>${isWrong ? ` <span style="color:var(--err);font-size:12px">（你选了：${esc(r.q.opts[r.choice])}）</span>` : ""}</div>
          <div style="font-size:12px;color:var(--ink-2);line-height:1.5">💡 ${esc(r.q.tip || r.q.note || "")}</div>
        </div>
      `;
      return `
        <div class="panel" style="text-align:left">
          <div class="panelHead"><h3>${isWordMode ? "📝 本轮字词复盘与解析" : "📝 本轮练习明细（分清对错）"}</h3><span>🔴 依旧错 ${wrongRecs.length} · 🟢 答对 ${rightRecs.length}</span></div>
          ${wrongRecs.length ? wrongRecs.map(r => renderRec(r, true)).join("") : `<div style="text-align:center;color:var(--ok);font-size:13px;font-weight:800;padding:4px 0 8px">🎉 全部答对，零失误！</div>`}
          ${rightRecs.length ? `<details ${wrongRecs.length ? "" : "open"} style="margin-top:6px"><summary style="cursor:pointer;font-size:13px;font-weight:700;color:var(--ink-2);padding:4px 0">展开这次答对的 ${rightRecs.length} 题 ▾</summary><div style="margin-top:8px">${rightRecs.map(r => renderRec(r, false)).join("")}</div></details>` : ""}
        </div>
      `;
    })() : "";

    $("#sc-play").innerHTML = `
      <div class="panel hero" style="text-align:center">
        <div style="font-size:36px;margin-bottom:4px">${acc >= 80 ? "🏆" : "🌟"}</div>
        <h2 style="font-size:19px;font-weight:800;color:var(--ink)">${headline}</h2>
        <p style="font-size:13px;color:var(--ink-2);margin-top:4px">
          ${ps.mode === "pk" ? `最终比分：我 ${ps.myScore} 分 vs ${ps.rival.name} ${ps.rivalScore} 分` : `用时 ${elapsed.toFixed(1)} 秒 · 最高连击 ${ps.maxStreak}`}
        </p>
        <div class="kpiGrid">
          <div class="kpi"><b>${ps.right}/${total}</b><span>答对题数</span></div>
          <div class="kpi"><b>${acc}%</b><span>正确率</span></div>
          <div class="kpi"><b>+${coins}🪙</b><span>获得金币</span></div>
        </div>
        ${ps.masteredNow ? `<div class="pill green" style="margin-bottom:12px">🎯 本轮攻克 ${ps.masteredNow} 道历史错题</div>` : ""}
        <div class="btnRow">
          <button class="btnGhost" id="btnBackHub">返回</button>
          <button class="btnPrimary" id="btnReplay">再来一轮</button>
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
   * 6. 独立模块：基础讲义馆（纯精华讲解，与学校冲刺资料完全分离）
   * ========================================================= */
  let guideTab = "quick"; // "quick" | "4a" | "4b"

  function renderGuides() {
    const G = window.CN_GUIDES || { QUICK_SHEET: [], GUIDES_4A: [], GUIDES_4B: [] };
    const allLessons = G.GUIDES_4A.concat(G.GUIDES_4B);
    const readCount = allLessons.filter(x => V2.readGuides[x.id]).length;

    let bodyHtml = "";
    if (guideTab === "quick") {
      bodyHtml = `
        <div class="panel hero">
          <div class="panelHead" style="margin-bottom:4px"><h3>⭐ 考前 1 页纸速背口诀卡</h3><span>早读 3 分钟</span></div>
          <p style="font-size:12.5px;color:var(--ink-2);line-height:1.5">独立整理的基础方法与口诀（不含习题），吃透概念后再去刷学校真卷提分更快。</p>
        </div>
        <div class="cardGrid2">
          ${G.QUICK_SHEET.map(item => `
            <div class="qCard">
              <div><span class="qNo">${item.no}</span><b style="font-size:14.5px;color:var(--ink)">${esc(item.title)}</b></div>
              <div class="qChant">${esc(item.chant)}</div>
              <div class="qEx">例：${esc(item.ex)}</div>
            </div>
          `).join("")}
        </div>
      `;
    } else {
      const list = guideTab === "4a" ? G.GUIDES_4A : G.GUIDES_4B;
      bodyHtml = `<div class="cardGrid2">` + list.map((g, idx) => {
        const isRead = !!V2.readGuides[g.id];
        return `
          <div class="gCard ${isRead ? "read" : ""}" data-gid="${g.id}">
            <div class="gHead">
              <div class="wTags"><span class="pill">${String(idx + 1).padStart(2, "0")}</span><span class="pill">${esc(g.tag)}</span></div>
              <span class="pill ${isRead ? "green" : ""}">${isRead ? "✓ 已读懂" : "去阅读 →"}</span>
            </div>
            <div class="gTitle">${esc(g.title)}</div>
            <div class="gGoal" style="margin-top:4px">${esc(g.goal)}</div>
          </div>
        `;
      }).join("") + `</div>`;
    }

    $("#sc-guides").innerHTML = `
      <div class="seg col3">
        <button class="${guideTab === "quick" ? "on" : ""}" data-gt="quick">考前速背</button>
        <button class="${guideTab === "4a" ? "on" : ""}" data-gt="4a">四上 (${G.GUIDES_4A.length}讲)</button>
        <button class="${guideTab === "4b" ? "on" : ""}" data-gt="4b">四下 (${G.GUIDES_4B.length}讲)</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;padding:0 2px 10px;font-size:12px;color:var(--ink-2)">
        <span>独立基础讲义（不与学校资料混合）</span>
        <span>已读懂 ${readCount}/${allLessons.length} 讲</span>
      </div>
      ${bodyHtml}
    `;

    $("#sc-guides").querySelectorAll("[data-gt]").forEach(b => b.onclick = () => { guideTab = b.dataset.gt; renderGuides(); });
    $("#sc-guides").querySelectorAll("[data-gid]").forEach(c => c.onclick = () => openGuideDetail(c.dataset.gid));
  }

  function openGuideDetail(id) {
    const G = window.CN_GUIDES || { GUIDES_4A: [], GUIDES_4B: [] };
    const g = G.GUIDES_4A.concat(G.GUIDES_4B).find(x => x.id === id);
    if (!g) return;
    go("guideDetail", g.title);
    const isRead = !!V2.readGuides[g.id];
    $("#sc-guideDetail").innerHTML = `
      <div class="panel hero">
        <div class="wTags" style="margin-bottom:8px"><span class="pill">${esc(g.tag)}</span><span class="pill green">纯讲解 · 无习题</span></div>
        <h2 style="font-size:18px;font-weight:800;color:var(--ink);margin-bottom:6px">${esc(g.title)}</h2>
        <p style="font-size:13px;color:var(--ink-2);line-height:1.55">🎯 核心目标：${esc(g.goal)}</p>
      </div>

      <div class="panel">
        <div class="panelHead"><h3>💡 大白话讲解卡</h3><span>逐条吃透</span></div>
        ${g.points.map(p => `
          <div class="gPoint">
            <b>${esc(p.k)}</b>
            <p>${esc(p.v)}</p>
          </div>
        `).join("")}
        ${g.example ? `<div class="gBox ex"><b>🔍 手把手示范</b>\n${esc(g.example)}</div>` : ""}
        ${g.pitfall ? `<div class="gBox pit"><b>⚠️ 易错大坑提醒</b>\n${esc(g.pitfall)}</div>` : ""}
      </div>

      <button class="btnPrimary" id="btnMarkRead">${isRead ? "✅ 已标记读懂（返回目录）" : "✅ 我读懂了，打卡标记"}</button>
    `;
    $("#btnMarkRead").onclick = () => {
      if (!V2.readGuides[g.id]) {
        V2.readGuides[g.id] = true;
        saveRoot();
        addReward(4, 0);
        pushCloudSync();
        showToast("已标记读懂，奖励 +4 金币！");
      }
      go("guides");
    };
  }

  /* =========================================================
   * 7. 学情分析
   * ========================================================= */
  let parentUnlocked = false;
  let statsTab = "live"; // live | exams | sync

  function buildExamSvg() {
    const exams = DATA.EXAM_HISTORY;
    const W = 440, H = 160, padL = 26, padR = 22, padT = 24, padB = 30;
    const stepX = (W - padL - padR) / (exams.length - 1);
    const yOf = pct => padT + (100 - pct) / 50 * (H - padT - padB);
    const pts = exams.map((e, i) => ({ x: padL + i * stepX, y: Math.min(H - padB, Math.max(padT, yOf(e.pct))), ...e }));
    const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const grid = [90, 80, 70, 60].map(v => {
      const y = yOf(v);
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#eadbc0" stroke-dasharray="3,3"/>
              <text x="2" y="${y + 4}" font-size="10" fill="#a38e6d">${v}</text>`;
    }).join("");
    const nodes = pts.map(p => {
      const isLow = p.pct < 78;
      return `
        <circle cx="${p.x}" cy="${p.y}" r="${isLow ? 5 : 4}" fill="${isLow ? "#c94a48" : "#c78626"}" stroke="#fffcf5" stroke-width="2"/>
        <text x="${p.x}" y="${p.y - 8}" text-anchor="middle" font-size="10" font-weight="800" fill="${isLow ? "#c94a48" : "#7a541e"}">${p.score}${p.full === 120 ? "/120" : ""}</text>
        <text x="${p.x}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#8b7352">${p.short}</text>
      `;
    }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${grid}<polyline fill="none" stroke="#d9a441" stroke-width="2.5" stroke-linejoin="round" points="${poly}"/>${nodes}</svg>`;
  }

  function renderStats() {
    const dims = computeDimensions();
    const sorted = dims.slice().sort((a, b) => a.score - b.score);
    const wrongs = getAllWrongItems();
    const mastered = wrongs.filter(x => x.mastered).length;
    const clearRate = wrongs.length ? Math.round(mastered / wrongs.length * 100) : 0;
    const accAll = V2.summary.total ? Math.round(V2.summary.right / V2.summary.total * 100) : null;
    const bestRank = V2.wordRanks[0];
    const td = V2.todayLog && V2.todayLog.date === todayStr() ? V2.todayLog : { total: 0, right: 0 };
    const tdAcc = td.total ? Math.round(td.right / td.total * 100) + "%" : "--";
    const recs = (V2.recentSessions || []).slice(0, 8);

    let bodyHtml = "";
    if (statsTab === "live") {
      bodyHtml = `
        <div class="panel hero">
          <div class="panelHead" style="margin-bottom:8px"><h3>📊 今日与累计概况</h3><span>实时统计</span></div>
          <div class="kpiGrid col2">
            <div class="kpi"><b>${td.total} 题</b><span>今日刷题 · 正确率 ${tdAcc}</span></div>
            <div class="kpi"><b>${mastered}/${wrongs.length}</b><span>错题攻克 (${clearRate}%)</span></div>
            <div class="kpi"><b>${V2.summary.total} 题</b><span>累计刷题${accAll !== null ? ` · ${accAll}%` : ""}</span></div>
            <div class="kpi"><b>${bestRank ? bestRank.sec.toFixed(1) + "s" : "--"}</b><span>字词最快纪录</span></div>
          </div>
        </div>

        <div class="panel">
          <div class="panelHead"><h3>🎯 四大考点掌握度</h3><span>点右侧直接补弱</span></div>
          ${dims.map(d => `
            <div class="dimRow">
              <div class="dimHead">
                <span>${d.icon} ${d.name} · ${d.score}%</span>
                <button class="btnMini ghost" style="height:24px;padding:0 9px;font-size:11px" data-rx="${d.id}">去补强</button>
              </div>
              <div class="barTrack"><div class="barFill ${d.score >= 82 ? "green" : ""}" style="width:${d.score}%"></div></div>
              <div class="dimSub">剩 ${d.pending} 道错题 · 已练 ${d.practiced} 题${d.acc !== null ? ` · 正确率 ${d.acc}%` : ""}</div>
            </div>
          `).join("")}
        </div>

        <div class="panel">
          <div class="panelHead"><h3>📋 最近练习记录</h3><span>最近 ${recs.length} 轮</span></div>
          ${recs.length ? recs.map(r => `
            <div style="padding:10px 12px;border-radius:12px;background:var(--surface-soft);margin-bottom:8px;font-size:12.5px">
              <div style="display:flex;justify-content:space-between;font-weight:800;color:var(--ink)">
                <span>${esc(r.title)}</span>
                <span style="color:${r.acc >= 80 ? "var(--ok)" : "var(--err)"}">${r.right}/${r.total} (${r.acc}%)</span>
              </div>
              <div style="font-size:11.5px;color:var(--ink-3);margin-top:2px">${esc(r.date)} ${esc(r.time)} · 用时 ${r.sec}s</div>
              ${r.wrongs && r.wrongs.length ? `<div style="color:var(--err);font-size:12px;margin-top:4px;line-height:1.45">错题：${r.wrongs.map(esc).join("；")}</div>` : ""}
            </div>
          `).join("") : `<div style="text-align:center;color:var(--ink-3);font-size:13px;padding:14px 0">完成一轮练习后，明细会自动记录在这里</div>`}
        </div>
      `;
    } else if (statsTab === "exams") {
      bodyHtml = `
        <div class="panel">
          <div class="panelHead"><h3>📈 校内 9 套真卷走势</h3><span>百分制对齐</span></div>
          ${buildExamSvg()}
          <p style="font-size:12px;color:var(--ink-2);line-height:1.55;margin-top:8px">
            平时单元卷稳定在 81~88 分，但综合大考（期中 78/120、期末监测 79 分）容易失分，集中在字音字形细节、审题反向词（不正确）、古诗默写错字与课文原句精准理解。
          </p>
        </div>

        <div class="panel">
          <div class="panelHead"><h3>🩺 动态提分处方</h3><span>优先攻克最弱项</span></div>
          ${sorted.slice(0, 2).map((w, idx) => `
            <div class="rxBox">
              <b>优先级 ${idx + 1}：${w.icon} ${w.name}（${w.score}%）</b>
              <p>${w.desc}。还剩 ${w.pending} 道错题待清零。</p>
              <button class="btnMini" style="margin-top:8px" data-rx="${w.id}">立刻去补强 →</button>
            </div>
          `).join("")}
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="panel hero">
          <div class="panelHead" style="margin-bottom:6px"><h3>☁️ 跨设备云端同步</h3><span class="pill green">家庭码 ${esc(getSyncCode())}</span></div>
          <p style="font-size:12.5px;color:var(--ink-2);line-height:1.55;margin-bottom:12px">孩子每练完一轮会自动上传到云端；家长在自己设备上点下方按钮，可直接查看孩子最新做题情况。</p>
          <button class="btnPrimary" id="btnCloudPull" style="height:44px;font-size:14.5px">🔄 拉取孩子最新做题记录</button>
          <div id="cloudBox" style="margin-top:10px"></div>
        </div>

        <div class="panel">
          <div class="panelHead"><h3>🔐 家长备份与归档</h3><span>密码 223826</span></div>
          ${parentUnlocked ? `
            <p style="font-size:12px;color:var(--ink-2);line-height:1.6;margin-bottom:10px">
              原版全部模块已封存在本地 <code>_archive_v1/</code> 与远端标签 <code>archive-v1-20261230</code>，随时可按需恢复。
            </p>
            <div class="btnRow">
              <button class="btnMini" id="btnExport">导出进度文件</button>
              <button class="btnMini ghost" id="btnResetWrong">重置真卷错题</button>
            </div>
          ` : `
            <input id="pinBox" class="pinInput" type="password" inputmode="numeric" maxlength="6" placeholder="••••••">
            <button class="btnGhost" id="btnPinOk">解锁家长工具</button>
          `}
        </div>
      `;
    }

    $("#sc-stats").innerHTML = `
      <div class="seg col3">
        <button class="${statsTab === "live" ? "on" : ""}" data-st="live">实时数据</button>
        <button class="${statsTab === "exams" ? "on" : ""}" data-st="exams">校内9卷</button>
        <button class="${statsTab === "sync" ? "on" : ""}" data-st="sync">云端与设置</button>
      </div>
      ${bodyHtml}
    `;

    $("#sc-stats").querySelectorAll("[data-st]").forEach(b => b.onclick = () => { statsTab = b.dataset.st; renderStats(); });
    $("#sc-stats").querySelectorAll("[data-rx]").forEach(b => b.onclick = () => {
      const id = b.dataset.rx;
      if (id === "word") go("word");
      else { wrongCat = id; wrongTab = "still"; go("wrong"); }
    });

    const pullBtn = $("#btnCloudPull");
    if (pullBtn) {
      pullBtn.onclick = async () => {
        const box = $("#cloudBox");
        box.innerHTML = `<div style="font-size:12.5px;color:var(--ink-2);text-align:center;padding:8px">正在同步云端记录…</div>`;
        const row = await fetchCloudCn();
        if (!row || !row.payload) {
          box.innerHTML = `<div style="font-size:12.5px;color:var(--ink-3);text-align:center;padding:8px">云端暂无记录（孩子完成任意一轮练习后会自动同步）</div>`;
          return;
        }
        const p = row.payload, ctd = p.today || {}, isToday = ctd.date === todayStr();
        const upStr = row.updated_at ? new Date(row.updated_at).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
        const crecs = (p.recentSessions || []).slice(0, 6);
        box.innerHTML = `
          <div class="kpiGrid" style="margin:6px 0 10px">
            <div class="kpi"><b>${isToday ? `${ctd.total || 0}题` : "0题"}</b><span>今日刷题</span></div>
            <div class="kpi"><b>${isToday && ctd.total ? Math.round((ctd.right || 0) / ctd.total * 100) + "%" : "--"}</b><span>今日正确率</span></div>
            <div class="kpi"><b>${p.wrongMastered || 0}/${p.wrongTotal || 36}</b><span>错题攻克</span></div>
          </div>
          <div style="font-size:11.5px;color:var(--ink-3);margin-bottom:6px">更新于 ${esc(upStr)} · 累计 ${p.summary ? p.summary.total : 0} 题</div>
          ${crecs.map(r => `
            <div style="padding:8px 10px;border-radius:10px;background:#fff;border:1px solid var(--line);margin-bottom:6px;font-size:12px">
              <div style="display:flex;justify-content:space-between;font-weight:800;color:var(--ink)"><span>${esc(r.title)}</span><span style="color:${r.acc >= 80 ? "var(--ok)" : "var(--err)"}">${r.right}/${r.total} (${r.acc}%)</span></div>
              <div style="color:var(--ink-3);margin-top:2px">${esc(r.date)} ${esc(r.time)} · 用时 ${r.sec}s</div>
              ${r.wrongs && r.wrongs.length ? `<div style="color:var(--err);margin-top:4px;line-height:1.45">错题：${r.wrongs.map(esc).join("；")}</div>` : ""}
            </div>
          `).join("")}
        `;
      };
    }

    const expBtn = $("#btnExport"), rstBtn = $("#btnResetWrong"), pinBtn = $("#btnPinOk");
    if (expBtn) expBtn.onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(ROOT, null, 2)], { type: "application/json" }));
      a.download = `语文提分营进度-${todayStr()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      showToast("进度文件已导出");
    };
    if (rstBtn) rstBtn.onclick = () => {
      DATA.WRONG_BANK.forEach(item => { V2.wrongState[item.id] = { streak: 0, mastered: false, fromExam: true }; });
      saveRoot();
      showToast("已重置 36 道真卷错题");
      renderStats();
    };
    if (pinBtn) pinBtn.onclick = () => {
      if ($("#pinBox").value === PARENT_PIN) { parentUnlocked = true; renderStats(); }
      else showToast("密码不对");
    };
  }

  document.querySelectorAll("#tabbar .tab").forEach(b => b.onclick = () => go(b.dataset.tab));
  $("#backBtn").onclick = () => go(prevScreen || "home");
  $("#printMask").onclick = e => { if (e.target.id === "printMask") $("#printMask").classList.remove("on"); };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flushTime();
    else { screenEnterAt = Date.now(); paintWallet(); }
  });
  window.addEventListener("storage", paintWallet);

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

  window.__cnV2 = { go, startQuick10, startWordSession, startAntiTrapMock, getRankInfo, computeDimensions, getAllWrongItems, loadWallet, ROOT };
  paintWallet();
  renderHome();
})();
