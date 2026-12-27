/* ============================================================
 * 寻宝作文记 · 主逻辑
 *
 * 最重要的一条：她拒绝单向灌输（录播课「不是直播就不看」）。
 * 所以每一次她敲下的字，白白都必须立刻回应——这是整个产品的命门。
 * ============================================================ */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function todayStr() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function yesterdayStr() { const d = new Date(Date.now() - 864e5); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function dateAdd(n) { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

/* ---------------- 存档 ---------------- */
const LS_KEY = "treasureWriting_v1";
const JOURNEY_KEY = "sharedLearningJourney_v1";
/* 和英语App共享的钱包：同一个域，localStorage 互通 —— 两个学科，一只宠物 */
const WALLET_KEY = "sharedWallet_v1";
const SHARED_PET_KEY = "sharedPet_v1"; // 英语衣橱保存的白白最新造型
const CARD_DAILY_KEY = "sharedCardDaily_v1";
/* DeepSeek 只通过腾讯云函数安全中转；家长访问口令仅存 sessionStorage，绝不进仓库或备份 */
const AI_REVIEW_URL = "https://1454399073-kdjvn8zqkf.ap-guangzhou.tencentscf.com/";
const AI_TOKEN_KEY = "twAiReviewToken_v1";
const AI_DEVICE_TOKEN_KEY = "twAiDeviceToken_v1";

function defState() {
  return {
    streak: 0, lastDay: "",
    daily: { date: todayStr(), quests: 0, readings: 0, ideas: 0, gems: 0, pinyin: 0, hanzi: 0, rhetoric: 0, sentence: 0, classics: 0, mock: 0, bonus: false },
    stops: {},      // stopId -> {read:bool, done:[questIdx], stars:{questIdx:n}}
    tools: {},      // toolId -> {learned:bool, used:n, best:0}
    gems: [],       // 宝库：{txt, tool, from, d}
    remixes: [],    // 宝物变身记录：{from,tool,d,hit}，只记是否用了技巧，不评好坏
    readings: {},   // readingId -> 阅读完成、答题和仿写记录
    readingBook: [],// 从原创短文收下的原文句子，与孩子原创分开保存
    readingStats: {}, // detail/infer/main -> {tries,right}
    timeLog: {},      // date -> {reading,writing,essay} 有效前台学习秒数
    studyArchive: {}, // date -> [{module,type,title}] 每日学习档案
    gear: { head: "", hand: "", back: "" }, // 白白的语文探险装备：只解锁，不磨损、不降级
    essays: {},     // essayId -> {paras:[], done:bool, score:0}
    modelReads: {}, // 原创作文库：essayId -> 阅读次数
    modelDrafts: {},// 挖空改写保存的个人版本
    aiReviews: {},  // AI 结果缓存（家长完整参考 + 孩子即时灵感；不含访问口令）
    checkins: {},
    pinyin: { levels: {}, right: {}, wrong: {}, rounds: 0 },  // 🔤 拼音闯关：每关最好成绩 + 错题本
    hanzi: { units: {}, srs: {}, right: {}, wrong: {}, rounds: 0 }, // 📝 四上生字过关 + SRS 错字复习
    rhetoric: { levels: {}, right: {}, wrong: {}, rounds: 0 }, // ✨ 修辞道场
    sentence: { levels: {}, right: {}, wrong: {}, rounds: 0 }, // 🛠️ 句式工坊
    classics: { levels: {}, right: {}, wrong: {}, rounds: 0 }, // 📜 古诗积累馆
    mocks: [], // ⚡ 今晚10分钟模考记录
    grade: "4a", // 当前选中年级学期：4a(四上)/4b(四下)/5a(五上)/5b(五下)/6a(六上)/6b(六下)
    testMode: false // 家长测试模式：全部解锁，给孩子用前记得关掉
  };
}
let S = defState();
try { const raw = localStorage.getItem(LS_KEY); if (raw) S = Object.assign(defState(), JSON.parse(raw)); } catch (e) {}
const GRADE_LIST = [
  { code: "4a", short: "四上", label: "四年级上册" },
  { code: "4b", short: "四下", label: "四年级下册" },
  { code: "5a", short: "五上", label: "五年级上册" },
  { code: "5b", short: "五下", label: "五年级下册" },
  { code: "6a", short: "六上", label: "六年级上册" },
  { code: "6b", short: "六下", label: "六年级下册" }
];
if (!GRADE_LIST.some(g => g.code === S.grade)) S.grade = "4a";
function curGradeCode() { return S.grade || "4a"; }
function curGrade() { return GRADE_LIST.find(g => g.code === curGradeCode()) || GRADE_LIST[0]; }
function curPack() {
  const code = curGradeCode();
  if (code !== "4a" && typeof GRADE_PACKS !== "undefined" && GRADE_PACKS[code]) return GRADE_PACKS[code];
  return null;
}
function curHanzi() { const p = curPack(); return p && p.hanzi ? p.hanzi : (typeof HANZI_UNITS !== "undefined" ? HANZI_UNITS : []); }
function curHanziTotal() { return curHanzi().reduce((s, u) => s + u.quiz.length, 0); }
function curSentence() { const p = curPack(); return p && p.sentence ? p.sentence : (typeof SENTENCE_LEVELS !== "undefined" ? SENTENCE_LEVELS : []); }
function curSentenceTotal() { return curSentence().reduce((s, l) => s + l.quiz.length, 0); }
function curRhetoric() { const p = curPack(); return p && p.rhetoric ? p.rhetoric : (typeof RHETORIC_LEVELS !== "undefined" ? RHETORIC_LEVELS : []); }
function curRhetoricTotal() { return curRhetoric().reduce((s, l) => s + l.quiz.length, 0); }
function curClassics() { const p = curPack(); return p && p.classics ? p.classics : (typeof CLASSICS_LEVELS !== "undefined" ? CLASSICS_LEVELS : []); }
function curClassicsTotal() { return curClassics().reduce((s, l) => s + l.quiz.length, 0); }
function curExamReadings() { const p = curPack(); return p && p.examReadings ? p.examReadings : (typeof EXAM_READINGS !== "undefined" ? EXAM_READINGS : []); }
function curEssays() { const p = curPack(); return p && p.essays ? p.essays : (typeof ESSAYS !== "undefined" ? ESSAYS : []); }
function curModels() { const p = curPack(); return p && p.modelEssays ? p.modelEssays : (typeof MODEL_ESSAYS !== "undefined" ? MODEL_ESSAYS : []); }
function allEssaysAcrossGrades() {
  const out = (typeof ESSAYS !== "undefined" ? ESSAYS.slice() : []);
  if (typeof GRADE_PACKS !== "undefined") Object.values(GRADE_PACKS).forEach(p => { if (p && p.essays) out.push(...p.essays); });
  return out;
}
function allModelsAcrossGrades() {
  const out = (typeof MODEL_ESSAYS !== "undefined" ? MODEL_ESSAYS.slice() : []);
  if (typeof GRADE_PACKS !== "undefined") Object.values(GRADE_PACKS).forEach(p => { if (p && p.modelEssays) out.push(...p.modelEssays); });
  return out;
}
function setGrade(code) {
  if (!GRADE_LIST.some(g => g.code === code) || S.grade === code) return;
  S.grade = code;
  modelCategory = "all"; modelTask = "all"; modelQuery = "";
  save();
  toast(`📚 已切换到 ${curGrade().label}`, 1800);
  renderHome();
}
S.gear = Object.assign(defState().gear, S.gear || {});
S.aiReviews = S.aiReviews || {};
S.readings = S.readings || {};
S.readingBook = Array.isArray(S.readingBook) ? S.readingBook : [];
S.readingStats = S.readingStats || {};
S.timeLog = S.timeLog || {};
S.studyArchive = S.studyArchive || {};
S.modelReads = S.modelReads || {};
S.modelDrafts = S.modelDrafts || {};
S.pinyin = Object.assign({ levels: {}, right: {}, wrong: {}, rounds: 0 }, S.pinyin || {});
S.hanzi = Object.assign({ units: {}, srs: {}, right: {}, wrong: {}, rounds: 0 }, S.hanzi || {});
S.rhetoric = Object.assign({ levels: {}, right: {}, wrong: {}, rounds: 0 }, S.rhetoric || {});
S.sentence = Object.assign({ levels: {}, right: {}, wrong: {}, rounds: 0 }, S.sentence || {});
S.classics = Object.assign({ levels: {}, right: {}, wrong: {}, rounds: 0 }, S.classics || {});
S.mocks = Array.isArray(S.mocks) ? S.mocks : [];
S.daily = Object.assign(defState().daily, S.daily || {});
if (S.daily.date !== todayStr()) S.daily = defState().daily;
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {} }
function isAiGem(g) { return !!g && g.kind === "ai-example"; }
function ownGems() { return S.gems.filter(g => !isAiGem(g) && g.kept !== false); }
function logStudyEvent(module, type, title) {
  const k=todayStr(), a=S.studyArchive[k]||(S.studyArchive[k]=[]);
  if (!a.some(x=>x.module===module&&x.type===type&&x.title===title)) a.push({module,type,title});
  save();
}
function timeFor(date) { return Object.assign({reading:0,writing:0,essay:0,pinyin:0,hanzi:0,rhetoric:0,sentence:0,classics:0,mock:0},S.timeLog[date]||{}); }
function fmtTime(sec) { const m=Math.round((Number(sec)||0)/60); return m<1?"不足1分钟":m+"分钟"; }

/* ---------------- 共享钱包（跨科目） ---------------- */
function loadWallet() {
  try {
    const w = JSON.parse(localStorage.getItem(WALLET_KEY) || "null");
    if (w && typeof w.coins === "number") return w;
  } catch (e) {}
  return { coins: 0, tickets: 0 };
}
function saveWallet(w) { try { localStorage.setItem(WALLET_KEY, JSON.stringify(w)); } catch (e) {} }
function loadSharedPet() {
  try {
    const p = JSON.parse(localStorage.getItem(SHARED_PET_KEY) || "null");
    if (p && Array.isArray(p.items)) return p;
  } catch (e) {}
  return { v: 1, name: "白白", items: [] };
}
function sharedPetBody() {
  const p=loadSharedPet(), body=String(p.body||"");
  return /^https:\/\/nevergiveup0618\.github\.io\/English\/assets\/(?:baibai-base\.png|poses\/pose-\d{2}\.webp)$/.test(body) || (body.startsWith("data:image/png;base64,") && body.length<1500000) ? body : "assets/baibai-base.png";
}
function sharedPetName(){return String(loadSharedPet().name||"白白").replace(/[<>]/g,"").slice(0,8)||"白白";}
function chineseCardDaily() {
  let d=null; try { d=JSON.parse(localStorage.getItem(CARD_DAILY_KEY)||"null"); } catch(e) {}
  if (!d || d.date!==todayStr()) d={date:todayStr(),english:0,chinese:0,math:0,pendingChinese:0,pendingMath:0};
  ["english","chinese","math","pendingChinese","pendingMath"].forEach(k=>d[k]=Math.max(0,Number(d[k])||0));
  return d;
}
function grantChineseCard() {
  const d=chineseCardDaily(); if (d.chinese>=5) return false;
  d.chinese++; d.pendingChinese++;
  try { localStorage.setItem(CARD_DAILY_KEY,JSON.stringify(d)); } catch(e) {}
  setTimeout(()=>toast("🐾 白白收好一张语文探险卡！今天 "+d.chinese+"/5，去英语收藏册会自动点亮",2800),500);
  return true;
}
const SUBJECT_BALANCE_KEY="sharedSubjectBalance_v1";
function markBalancedSubject(subject){let d=null;try{d=JSON.parse(localStorage.getItem(SUBJECT_BALANCE_KEY)||"null")}catch(e){}if(!d||d.date!==todayStr())d={date:todayStr(),en:false,cn:false,ma:false,two:false,three:false};const first=!d[subject];d[subject]=true;const count=[d.en,d.cn,d.ma].filter(Boolean).length,two=count>=2&&!d.two,three=count===3&&!d.three;if(two)d.two=true;if(three)d.three=true;try{localStorage.setItem(SUBJECT_BALANCE_KEY,JSON.stringify(d))}catch(e){}return{first,two,three,count}}
function queueBalancedCard(){const d=chineseCardDaily();d.pendingBalance=Math.max(0,Number(d.pendingBalance)||0)+1;try{localStorage.setItem(CARD_DAILY_KEY,JSON.stringify(d))}catch(e){}}
function rewardBalancedChinese(){const r=markBalancedSubject("cn");if(!r.first)return;addCoins(20);toast("📖 今天首次完成语文核心任务，+20金币",2400);if(r.two)addTicket(1,"今天已探索两个学科");if(r.three){queueBalancedCard();setTimeout(()=>toast("🌟 三科探索完成！限定白白卡已送往英语收藏册",3000),1200)}}
function safePetNum(v, fallback, min, max) {
  v = Number(v); return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
}
function sharedPetLayers(size, backLayer) {
  return loadSharedPet().items.slice(0, 30).filter(it => {
    /* 新披风有透明胸口开口和完整领圈，和其他装扮一样盖在白白前面才像穿上。 */
    return !backLayer;
  }).map(it => {
    const x = safePetNum(it.x, 50, 0, 100), y = safePetNum(it.y, 50, 0, 100);
    const s = safePetNum(it.s, 1, .3, 3), r = safePetNum(it.r, 0, -360, 360);
    const base = safePetNum(it.base, .3, .2, 1.2);
    const hue = safePetNum(it.hue, 0, 0, 360);
    const allowedFx = [
      "saturate(0) brightness(1.28)", "hue-rotate(285deg) saturate(.82) brightness(1.18)",
      "hue-rotate(145deg) saturate(1.22) brightness(.92)", "hue-rotate(230deg) saturate(.92) brightness(1.12)",
      "hue-rotate(315deg) saturate(1.18) brightness(1.08)", "none",
      "hue-rotate(165deg) saturate(.92) brightness(1.12)"
    ];
    const fx = allowedFx.includes(String(it.fx || "")) ? String(it.fx) : "";
    const art = String(it.art || "");
    /* 只接受英语项目内置的透明装扮图，拒绝存档里任意外链或 HTML。 */
    const safeArt = /^https:\/\/nevergiveup0618\.github\.io\/English\/assets\/outfits\/[a-z0-9-]+\.(?:svg|webp)$/.test(art) || (art.startsWith("data:image/svg+xml;charset=utf-8,") && art.length<8000);
    const sizeStyle = safeArt ? `width:${Math.round(size * base * s)}px` : `font-size:${Math.round(size * .3 * s)}px`;
    const filter = fx && fx !== "none" ? fx : hue ? `hue-rotate(${hue}deg)` : "";
    return `<span class="buddyShared ${backLayer ? "back" : ""}" style="left:${x}%;top:${y}%;${sizeStyle};transform:translate(-50%,-50%) rotate(${r}deg)">${safeArt ? `<img src="${art}" alt=""${filter ? ` style="filter:${filter}"` : ""}>` : esc(it.e || "")}</span>`;
  }).join("");
}
let W = loadWallet();
function updateCoinBox() { $("#coinNum").textContent = W.coins; }
function addCoins(n) {
  if (n <= 0) return;
  W = loadWallet();            // 英语App可能刚改过，先重读
  W.coins += n; saveWallet(W);
  updateCoinBox(); coinFly(n); sndCoin();
}
function addTicket(n, why) {
  W = loadWallet();
  W.tickets = (W.tickets || 0) + n; saveWallet(W);
  setTimeout(() => toast("🎟️ 获得转盘券 ×" + n + "（" + why + "）", 2600), 700);
}

/* ---------------- 音效 ---------------- */
let AC = null;
function tone(f, d, type, when, vol) {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || "sine"; o.frequency.value = f;
    g.gain.value = vol || 0.12;
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + (when || 0) + d);
    o.connect(g); g.connect(AC.destination);
    o.start(AC.currentTime + (when || 0)); o.stop(AC.currentTime + (when || 0) + d);
  } catch (e) {}
}
function sndGood() { tone(660, .12); tone(880, .18, "sine", .1); }
function sndCoin() { tone(988, .1, "square", 0, .05); tone(1319, .18, "square", .08, .05); }
function sndWin() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, "sine", i * .12)); }
function sndSoft() { tone(520, .12, "sine", 0, .08); }

/* 白白说汉语：优先使用设备里的中文童声；没有童声时用轻快高音调模拟小奶狗。
   只在孩子点击或完成动作后开口，不在输入过程中打断。 */
let zhBuddyVoice = null;
let baibaiAudio = null;
const baibaiAudioPool = {};
function preloadBaibaiAudio() {
  if (typeof BAIBAI_AUDIO === "undefined" || !window.Audio) return;
  [...new Set(Object.values(BAIBAI_AUDIO))].forEach(src => {
    try {
      const a = new Audio(); a.preload = "auto"; a.src = src;
      if (a.load) a.load(); baibaiAudioPool[src] = a;
    } catch (e) {}
  });
}
function chooseBuddyVoice() {
  if (!window.speechSynthesis) return null;
  const voices = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
  const zh = voices.filter(v => /^zh/i.test(v.lang || "") || /Chinese|中文|普通话|Mandarin/i.test(v.name || ""));
  zhBuddyVoice = zh.find(v => /xiaoxiao|xiaoyi|yunxia|tingting|meijia|hanhan|child|kid|童|晓|小艺|婷婷/i.test(v.name || ""))
    || zh.find(v => /female|女|xia|ting|mei|hui|yao|晓|婷|美|慧|瑶/i.test(v.name || "")) || zh[0] || null;
  return zhBuddyVoice;
}
function baibaiSpeak(text) {
  const clean = String(text).replace(/^白白[：:]?\s*/, "").replace(/[“”「」]/g, "").trim();
  if (!clean) return;
  /* 固定台词播放同一份神经网络录音：不再受手机自带机器音影响。 */
  if (typeof BAIBAI_AUDIO !== "undefined" && BAIBAI_AUDIO[clean] && window.Audio) {
    try {
      if (baibaiAudio) { baibaiAudio.pause(); baibaiAudio.currentTime = 0; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      const src = BAIBAI_AUDIO[clean];
      baibaiAudio = baibaiAudioPool[src] || new Audio(src); baibaiAudio.volume = .92; baibaiAudio.currentTime = 0;
      const p = baibaiAudio.play(); if (p && p.catch) p.catch(() => {});
      return;
    } catch (e) {}
  }
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = "zh-CN"; u.rate = .96; u.pitch = 1.12; u.volume = .9;
    u.voice = zhBuddyVoice || chooseBuddyVoice();
    speechSynthesis.speak(u);
  } catch (e) {}
}
preloadBaibaiAudio();
chooseBuddyVoice();
if (window.speechSynthesis && "onvoiceschanged" in speechSynthesis) speechSynthesis.onvoiceschanged = chooseBuddyVoice;

/* ---------------- 反馈 ---------------- */
let toastT = null;
function toast(msg, ms) {
  const t = $("#toast"); t.innerHTML = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), ms || 1800);
}
function confetti(n) {
  const ems = ["🎉", "⭐", "💎", "✨", "🏆"];
  for (let i = 0; i < (n || 20); i++) {
    const d = document.createElement("div");
    d.className = "confetti"; d.textContent = ems[i % ems.length];
    d.style.left = Math.random() * 100 + "vw";
    d.style.animationDuration = (1.5 + Math.random() * 1.4) + "s";
    d.style.animationDelay = Math.random() * .4 + "s";
    document.body.appendChild(d); setTimeout(() => d.remove(), 3400);
  }
}
function coinFly(n) {
  const b = $("#coinBox").getBoundingClientRect();
  const d = document.createElement("div");
  d.className = "coinFly"; d.textContent = "+" + n + " 🪙";
  d.style.left = (b.left - 10) + "px"; d.style.top = (b.bottom + 6) + "px";
  document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
}

/* ---------------- 导航 ---------------- */
let navStack = [];
let navTabs = [];
let navScrolls = [];
let pendingScroll = null;
let currentScreenId = "";
let activeTab = "home";
let activeStudyModule="", studyActiveUntil=0, studyTickAt=Date.now();
let journeyScreen="",journeyAt=Date.now();
function flushJourney(){if(!journeyScreen)return;const seconds=Math.min(1800,Math.round((Date.now()-journeyAt)/1000));if(seconds<2)return;try{const rows=JSON.parse(localStorage.getItem(JOURNEY_KEY)||"[]");rows.push({subject:"cn",screen:journeyScreen,day:todayStr(),seconds,at:Date.now()});localStorage.setItem(JOURNEY_KEY,JSON.stringify(rows.slice(-500)));}catch(e){}journeyAt=Date.now();}
function journeyView(id){if(id===journeyScreen)return;flushJourney();journeyScreen=id;journeyAt=Date.now();}
function studyModuleFor(id) {
  if (["reading","reader","models","modelDetail"].includes(id)) return "reading";
  if (["pinyin","pinyinLevel","pinyinQuiz"].includes(id)) return "pinyin";
  if (["hanzi","hanziUnit","hanziQuiz"].includes(id)) return "hanzi";
  if (["rhetoric","rhetoricLevel","rhetoricQuiz"].includes(id)) return "rhetoric";
  if (["sentence","sentenceLevel","sentenceQuiz"].includes(id)) return "sentence";
  if (["classics","classicsLevel","classicsQuiz"].includes(id)) return "classics";
  if (id === "mock") return "mock";
  if (["map","stop","cards","write","idea","tools","teach","gems","remix","done"].includes(id)) return "writing";
  if (["essay","essayWrite"].includes(id)) return "essay";
  return "";
}
function touchStudy() { if (activeStudyModule) studyActiveUntil=Date.now()+60000; }
function flushStudyTime(force) {
  const now=Date.now(), sec=Math.min(15,Math.max(0,(now-studyTickAt)/1000)); studyTickAt=now;
  if (!activeStudyModule || (!force && document.hidden) || now>studyActiveUntil || !sec) return;
  const d=S.timeLog[todayStr()]||(S.timeLog[todayStr()]={reading:0,writing:0,essay:0,pinyin:0,hanzi:0,rhetoric:0,sentence:0,classics:0,mock:0}); if(d[activeStudyModule]===undefined)d[activeStudyModule]=0; d[activeStudyModule]+=sec;
  try { localStorage.setItem(LS_KEY,JSON.stringify(S)); } catch(e) {}
}
const ROOT_TABS = { home: "home", basics: "basics", reading: "reading", writingHub: "writing" };
function restoreScreenScroll(top){top=Math.max(0,Number(top)||0);const el=$("#screens"),restore=()=>{el.scrollTop=top},raf=typeof requestAnimationFrame==="function"?requestAnimationFrame:(fn)=>fn();restore();raf(()=>{restore();raf(restore)});}
function setActiveTab(tab) {
  if (!tab) return;
  activeTab = tab;
  $$(".tab").forEach(x => x.classList.toggle("on", x.dataset.tab === tab));
}
function show(id, title) {
  journeyView(id);
  flushStudyTime();
  const isRoot=!!ROOT_TABS[id];
  if (isRoot) setActiveTab(ROOT_TABS[id]);
  $$(".screen").forEach(s => s.classList.remove("on"));
  $("#scr-" + id).classList.add("on");
  $("#barTitle").textContent = title;
  $("#hubLink").style.display = isRoot ? "inline-flex" : "none";
  $("#backBtn").style.visibility = isRoot ? "hidden" : "visible";
  if(navScrolls.length!==navStack.length) navScrolls=navStack.map(()=>0);
  if(pendingScroll!==null){const top=pendingScroll;pendingScroll=null;restoreScreenScroll(top);}
  else if(currentScreenId&&currentScreenId!==id) restoreScreenScroll(0);
  currentScreenId=id;
  if (navStack.length === 1) navTabs = [activeTab];
  activeStudyModule=studyModuleFor(id); studyTickAt=Date.now(); touchStudy();
}
function rememberScroll(){if(navStack.length)navScrolls[navStack.length-1]=$("#screens").scrollTop;}
function go(fn, tab) { rememberScroll();navStack.push(fn);navTabs.push(tab||activeTab);navScrolls.push(0);pendingScroll=0;if(tab)setActiveTab(tab);fn(); }
function goTab(fn, tab) { navStack=[fn];navTabs=[tab||activeTab];navScrolls=[0];pendingScroll=0;if(tab)setActiveTab(tab);fn(); }
function rootRender(){return({home:renderHome,basics:renderBasics,reading:renderReading,writing:renderWritingHub})[activeTab]||renderHome;}
function goBack() {
  if (navStack.length <= 1) {goTab(rootRender(),activeTab);return;}
  navStack.pop(); navTabs.pop();
  navScrolls.pop();pendingScroll=navScrolls[navScrolls.length-1]||0;
  setActiveTab(navTabs[navTabs.length - 1] || "home");
  navStack[navStack.length - 1]();
}
$("#backBtn").onclick = goBack;
$$(".tab").forEach(t => {
  t.onclick = () => {
    ({ home: () => goTab(renderHome, "home"), basics: () => goTab(renderBasics, "basics"), reading: () => goTab(renderReading, "reading"), writing: () => goTab(renderWritingHub, "writing") })[t.dataset.tab]();
  };
});
/* 只统计前台且最近有交互的有效学习时间；页面放着不动一分钟后自动停表。 */
["pointerdown","keydown","input","touchstart"].forEach(ev=>document.addEventListener(ev,touchStudy,{passive:true}));
setInterval(flushStudyTime,15000);
document.addEventListener("visibilitychange",()=>{ if(document.hidden){flushStudyTime(true);flushJourney();} else {studyTickAt=Date.now();journeyAt=Date.now();touchStudy();} });

/* ---------------- 进度 ---------------- */
function stopS(id) { if (!S.stops[id]) S.stops[id] = { read: false, done: [], stars: {} }; return S.stops[id]; }
function toolS(id) { if (!S.tools[id]) S.tools[id] = { learned: false, used: 0, best: 0 }; return S.tools[id]; }
const ROUTES = [
  { id:"wonder",icon:"⛰️",name:"山河奇境线",sub:"山水、海岛和自然奇观",stops:["guilin","sanya","dali"] },
  { id:"coast",icon:"⛵",name:"海风古港线",sub:"沿海而行，寻找港口故事",stops:["xiamen","qingdao","quanzhou"] },
  { id:"southwest",icon:"🐼",name:"西南云山线",sub:"从盆地走向高原",stops:["chengdu","chongqing","lhasa"] },
  { id:"history",icon:"🏯",name:"古都时光线",sub:"穿过城墙，和古人碰面",stops:["beijing","xian","nanjing"] },
  { id:"central",icon:"🗿",name:"中原石刻线",sub:"读懂古城、石窟与旧都",stops:["luoyang","kaifeng","datong"] },
  { id:"craft",icon:"🎨",name:"匠心风物线",sub:"瓷器、园林和江南手艺",stops:["jingdezhen","suzhou","hangzhou"] },
  { id:"river",icon:"🌉",name:"江河烟火线",sub:"顺着水路读城市生活",stops:["wuhan","changsha","yangzhou"] },
  { id:"north",icon:"❄️",name:"北方城景线",sub:"桥梁、园林和冰雪城市",stops:["tianjin","chengde","shenyang"] },
  { id:"frontier",icon:"🐫",name:"丝路边城线",sub:"从壁画走向多彩街巷",stops:["dunhuang","kashgar","harbin"] },
  { id:"city",icon:"🌃",name:"城市文脉线",sub:"现代街景里也藏着旧故事",stops:["shanghai","guangzhou","shaoxing"] }
];
function routeOf(stopId) { return ROUTES.find(r => r.stops.includes(stopId)); }
function stopUnlocked(i) {
  if (S.testMode) return true;                // 测试模式：全部解锁
  const stop = STOPS[i], route = routeOf(stop.id);
  if (!route) return i === 0;
  const ri = route.stops.indexOf(stop.id);
  if (ri === 0) return true;                  // 十条路线都能自己选，不强迫走唯一顺序
  const prev = STOPS.find(s => s.id === route.stops[ri - 1]);
  return stopS(prev.id).done.length >= 2;     // 上一站做完 2 个任务就开下一站
}
function totalQuests() { return STOPS.reduce((a, s) => a + s.quests.length, 0); }
function doneQuests() { return STOPS.reduce((a, s) => a + stopS(s.id).done.length, 0); }
function hasStamp(stopId) { return stopS(stopId).done.length >= 2; }
function stampCount() { return STOPS.filter(s => hasStamp(s.id)).length; }
function hasRouteMedal(route) { return route.stops.every(id => hasStamp(id)); }
function medalCount() { return ROUTES.filter(hasRouteMedal).length; }
const GEARS = [
  { id: "compass", slot: "hand", icon: "🧭", name: "小指南针", need: 1, say: "获得 1 枚城市章" },
  { id: "backpack", slot: "back", icon: "🎒", name: "寻宝背包", need: 2, say: "获得 2 枚城市章" },
  { id: "hat", slot: "head", icon: "🤠", name: "探险帽", need: 3, say: "获得 3 枚城市章" },
  { id: "camera", slot: "hand", icon: "📷", name: "旅行相机", need: 5, say: "获得 5 枚城市章" },
  { id: "crown", slot: "head", icon: "👑", name: "寻宝队长冠", need: 10, say: "获得 10 枚城市章" },
  { id: "tent", slot: "back", icon: "⛺", name: "星空帐篷", medals: 1, say: "集齐 1 条路线勋章" }
];
function gearOpen(g) { return g.medals ? medalCount() >= g.medals : stampCount() >= g.need; }
function buddyAvatar(id, size, withGear) {
  const sz = size || 116;
  const gear = S.gear || {}, head = GEARS.find(g => g.id === gear.head), hand = GEARS.find(g => g.id === gear.hand), back = GEARS.find(g => g.id === gear.back);
  const showGear = withGear !== false;
  return `<span class="buddyAvatar" ${id ? `id="${id}"` : ""} style="width:${sz}px;height:${sz}px">${showGear && back ? `<span class="buddyGear back">${back.icon}</span>` : ""}${sharedPetLayers(sz, true)}<img class="buddyBodyImg" src="${sharedPetBody()}" alt="${esc(sharedPetName())}">${sharedPetLayers(sz, false)}${showGear && head ? `<span class="buddyGear head">${head.icon}</span>` : ""}${showGear && hand ? `<span class="buddyGear hand">${hand.icon}</span>` : ""}</span>`;
}
function buddyMark(size) { return buddyAvatar("", size || 42, false); }
function buddyCompanion(text, mood, id) {
  return `<div class="card buddyCompanion ${mood || ""}"${id ? ` id="${id}"` : ""}>
    ${buddyAvatar("", 58)}<div class="buddyTalk"><b>${esc(sharedPetName())}陪你一起</b><small>${esc(text)}</small></div><span class="buddyTap">点我 🐾</span>
  </div>`;
}
function bindBuddyCompanion(id, lines) {
  const el = $("#" + id); if (!el) return;
  el.onclick = () => {
    const small = el.querySelector("small"), avatar = el.querySelector(".buddyAvatar");
    const line = pick(lines); if (small) small.textContent = line;
    if (avatar) { avatar.classList.remove("bounce"); void avatar.offsetWidth; avatar.classList.add("bounce"); }
    sndSoft(); baibaiSpeak(line);
  };
}
function writingBuddyLine(n) {
  if (!n) return "我趴在旁边等你。想到第一个词，再点输入框就好。";
  if (n < 8) return "开头已经出现啦，我听着呢，再说一点点。";
  if (n < 20) return "我脑子里开始有画面了，继续继续！";
  if (n < 40) return "这件宝物越来越完整了，我帮你看着字数。";
  return "写了这么多！先把想说的说完，再一起检查法宝。";
}
function updateWritingBuddy(host, n) {
  const box = $(host); if (!box) return;
  const small = box.querySelector("small");
  if (small && small.textContent !== writingBuddyLine(n)) {
    small.textContent = writingBuddyLine(n); box.classList.remove("changed"); void box.offsetWidth; box.classList.add("changed");
  }
}

/* ---------------- 每日任务 ---------------- */
function taskDone() {
  const readingDay = dayNumber(todayStr()) % 2 === 0;
  /* 拼音闯关是第三块内容，做完一轮（10题）和「读 1 篇」「练笔 1 次」等价，
     否则只做拼音的那天首页永远显示任务没完成，也拿不到探险章。 */
  const focused = (readingDay ? S.daily.readings >= 1 : (S.daily.quests >= 1 || S.daily.ideas >= 1)) || S.daily.pinyin >= 1 || S.daily.hanzi >= 1 || S.daily.rhetoric >= 1 || S.daily.sentence >= 1 || S.daily.classics >= 1 || S.daily.mock >= 1;
  return {
    t1: focused, t2: focused, t3: focused
  };
}
function dayNumber(s) { return Math.floor(new Date(s + "T12:00:00").getTime() / 86400000); }
function dailyPlan() {
  const reading = dayNumber(todayStr()) % 2 === 0;
  return reading
    ? { reading:true, icon:"📖", title:"阅读侦探日", action:"读 1 篇短文，找出 3 条依据", detail:"分段读 → 找依据 → 收一句原文宝物，约15分钟" }
    : { reading:false, icon:"✍️", title:"写作寻宝日", action:"完成 1 次寻宝练笔或脑洞", detail:"选一个有话说的题目 → 写 → 看即时回应，约15分钟" };
}
function checkTasks() {
  const d = taskDone();
  if (d.t1 && d.t2 && d.t3 && !S.daily.bonus) {
    S.daily.bonus = true;
    S.streak = (S.lastDay === yesterdayStr()) ? S.streak + 1 : 1;
    S.lastDay = todayStr();
    S.checkins[todayStr()] = 1;
    save();
    addCoins(20); confetti(); sndWin();
    setTimeout(() => toast("🔥 今天的探险完成！累计探索 " + Object.keys(S.checkins).length + " 天！", 2800), 300);
    addTicket(1, "完成今日探险");
  }
  save();
}
function bump(k) {
  if (S.daily.date !== todayStr()) S.daily = defState().daily;
  S.daily[k]++; checkTasks();
  if(taskDone().t1)rewardBalancedChinese();
  if (k === "gems") grantChineseCard();
}

/* ================= 🏠 首页（极简一屏：10分钟提分 + 4大入口） ================= */
function totalWrongCount() {
  return hzDueList().length + stWrongList().length + rhWrongList().length + clWrongList().length + pyWrongList().length;
}

function renderHome() {
  const d = taskDone();
  const g = curGrade();
  const wrongTotal = totalWrongCount();
  const baseDone = stMastered() + rhMastered() + clMastered() + hzMastered() + pyMastered();
  const baseTotal = curSentence().length + curRhetoric().length + curClassics().length + curHanzi().length + PINYIN_LEVELS.length;
  $("#scr-home").innerHTML = `
    ${S.testMode ? `<div class="card" id="testBanner" style="background:#fff3d6;text-align:center;padding:10px;font-size:13px;font-weight:700;color:#c07a2c">🧪 测试模式开启中（全部城市已解锁）· 点我关闭</div>` : ""}
    <div class="gradeBar" id="gradeBar" role="tablist" aria-label="选择年级">
      ${GRADE_LIST.map(x => `<button type="button" class="gradeBtn ${x.code === g.code ? "on" : ""}" data-grade="${x.code}">${x.short}</button>`).join("")}
    </div>
    <div class="card buddySlim" id="buddyCard">
      ${buddyAvatar("buddyE", 66)}
      <div class="bsInfo">
        <div class="bsTop">
          <b style="font-size:14.5px;color:#7a5a2a">${BUDDY.name}陪你学${g.short}语文</b>
          <span class="bsDays">📔 累计 ${Object.keys(S.checkins || {}).length} 天</span>
        </div>
        <div id="buddySay">${esc(pick([
          "每晚 10 分钟，稳稳把基础分拿满！",
          "把错题清掉一道，考试就多拿一分。",
          "不贪多，今晚攻透一小块就超棒！"
        ]))}</div>
        <button class="wardrobeBridge" id="goEnglishWardrobe">🪙 ${W.coins} 金币 · 去英语给白白换装 →</button>
      </div>
    </div>

    <div class="card sprintCard">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <h3 style="margin:0">⚡ ${g.short} 10 分钟高效提分</h3>
        <span style="font-size:11.5px;font-weight:700;color:${d.t1 ? "#5a8f3d" : "#c07a2c"}">${d.t1 ? "✓ 今日已达标" : "约 10 分钟"}</span>
      </div>
      <p>12 题智能组卷（${g.short}生字 + 句式 + 修辞 + 古诗积累），错题优先，交卷一眼看清薄弱点。</p>
      <button class="btn" id="goMock">⚡ 开始${g.short} 10 分钟模考 →</button>
    </div>

    <div class="homeQuad">
      <div class="card" id="goBasics"><div class="hIcon">🎯</div><div class="hName">基础提分</div><div class="hSub">${g.short}句式·修辞·古诗·生字<br>已通 ${baseDone}/${baseTotal} 关</div></div>
      <div class="card" id="goReading"><div class="hIcon">📖</div><div class="hName">考场阅读</div><div class="hSub">${g.short}精读 ${curExamReadings().length} 篇 + 200篇<br>回原文找依据</div></div>
      <div class="card" id="goWritingHub"><div class="hIcon">✍️</div><div class="hName">写作训练</div><div class="hSub">${g.short}作文·范文·寻宝<br>宝库 ${ownGems().length} 句</div></div>
      <div class="card ${wrongTotal ? "hasWrong" : ""}" id="goWrongHub"><div class="hIcon">🔁</div><div class="hName">错题清零</div><div class="hSub">${wrongTotal ? `<b style="color:#c2410c">${wrongTotal} 道待清</b><br>点我集中攻克` : "全部清空 ✨<br>状态很稳"}</div></div>
    </div>

    <div style="height:8px"></div>
    <div style="text-align:center;font-size:11px;color:#b0997a;padding:6px" id="parentLink">家长设置</div>`;

  $$("#gradeBar [data-grade]").forEach(b => { b.onclick = () => setGrade(b.dataset.grade); });
  $("#buddyE").onclick = () => {
    const e = $("#buddyE"); e.classList.remove("bounce"); void e.offsetWidth; e.classList.add("bounce");
    const line = pick(BUDDY.praise.concat(BUDDY.push));
    $("#buddySay").textContent = line;
    sndSoft(); baibaiSpeak(line);
  };
  $("#goEnglishWardrobe").onclick = ev => {
    ev.stopPropagation();
    location.href = "https://nevergiveup0618.github.io/English/";
  };
  $("#goMock").onclick = () => go(startMockExam, "home");
  $("#goBasics").onclick = () => goTab(renderBasics, "basics");
  $("#goReading").onclick = () => goTab(renderReading, "reading");
  $("#goWritingHub").onclick = () => goTab(renderWritingHub, "writing");
  $("#goWrongHub").onclick = () => go(renderWrongHub, "home");
  $("#parentLink").onclick = () => go(renderParent);
  if (S.testMode) $("#testBanner").onclick = () => {
    S.testMode = false; save(); toast("✅ 测试模式已关闭，恢复正常闯关", 2200); renderHome();
  };
  show("home", "🏠 寻宝语文");
  updateCoinBox();
}

/* ================= 🎯 基础提分聚合页（5 大基础专项一屏整齐列表） ================= */
function renderBasics() {
  const g = curGrade();
  const rows = [
    { id: "goSentence", icon: "🛠️", name: `${g.short}句式工坊`, sub: `${g.label}必考句式与标点改错 · 口诀卡 + 纯点选`, meta: `已过 ${stMastered()}/${curSentence().length} 关${stWrongList().length?` · 错题 ${stWrongList().length}`:""}`, fn: () => go(renderSentence, "basics") },
    { id: "goRhetoric", icon: "✨", name: `${g.short}修辞道场`, sub: `${g.label}核心修辞与表达手法 + 考场赏析公式`, meta: `已过 ${rhMastered()}/${curRhetoric().length} 关${rhWrongList().length?` · 错题 ${rhWrongList().length}`:""}`, fn: () => go(renderRhetoric, "basics") },
    { id: "goClassics", icon: "📜", name: `${g.short}古诗积累馆`, sub: `${g.label}必背古诗词 · 日积月累 · 小古文`, meta: `已过 ${clMastered()}/${curClassics().length} 关${clWrongList().length?` · 错题 ${clWrongList().length}`:""}`, fn: () => go(renderClassics, "basics") },
    { id: "goHanzi", icon: "📝", name: `${g.short}生字过关`, sub: `${g.label}高频易错字 · 手机点选组词 · SRS错字复习`, meta: `已过 ${hzMastered()}/${curHanzi().length} 单元${hzDueList().length?` · 待复习 ${hzDueList().length}`:""}`, fn: () => go(renderHanzi, "basics") },
    { id: "goPinyin", icon: "🔤", name: "拼音闯关（通用）", sub: "声母韵母 · 标调规则 · 平翘舌 · 多音字 · 音序查字典", meta: `已过 ${pyMastered()}/${PINYIN_LEVELS.length} 关${pyWrongList().length?` · 错题 ${pyWrongList().length}`:""}`, fn: () => go(renderPinyin, "basics") }
  ];
  $("#scr-basics").innerHTML = `
    <div style="font-size:12.5px;color:#8a7250;margin:2px 4px 10px">当前年级：<b>${g.label}</b>（可在首页切换）。每关先看口诀卡，再纯点选闯关。</div>
    ${rows.map(r => `<div class="card hubRow" id="${r.id}"><span class="hrIco">${r.icon}</span><div class="hrBody"><b>${r.name}</b><small>${r.sub}</small><div class="hrMeta">${r.meta}</div></div><span class="hrArr">▶</span></div>`).join("")}`;
  rows.forEach(r => { $("#" + r.id).onclick = r.fn; });
  show("basics", `🎯 ${g.short}基础提分`);
}

/* ================= ✍️ 写作训练聚合页（所有作文与宝库功能收纳于此） ================= */
function renderWritingHub() {
  const learned = TOOLS.filter(t => toolS(t.id).learned).length;
  const ownCount = ownGems().length, aiCount = S.gems.filter(isAiGem).length;
  const nextStop = STOPS.find((s, i) => stopUnlocked(i) && stopS(s.id).done.length < s.quests.length) || STOPS[0];
  const nextStamp = STOPS.find((s, i) => stopUnlocked(i) && !hasStamp(s.id));
  const stampTarget = nextStamp ? `${nextStamp.icon} ${nextStamp.name}还差 ${2 - stopS(nextStamp.id).done.length} 题得章` : "城市章已全部集齐！";
  $("#scr-writingHub").innerHTML = `
    <button class="btn" id="goNext" style="margin-bottom:12px">🗺️ 继续寻宝练笔：${nextStop.icon} ${nextStop.name} →</button>
    <div class="homeGrid">
      <div class="card ${S.gems.length >= 2 ? "transferReady" : ""}" id="goEssay"><div class="hIcon">✍️</div><div class="hName">${curGrade().short}周末作文</div><div class="hSub">${curEssays().length} 篇单元习作 · 四段脚手架</div></div>
      <div class="card" id="goModels"><div class="hIcon">📚</div><div class="hName">${curGrade().short}原创作文库</div><div class="hSub">${curModels().length}篇 · 看思路 · 填空改写</div></div>
      <div class="card" id="goIdea"><div class="hIcon">💡</div><div class="hName">脑洞任务</div><div class="hSub">随便写，没有对错</div></div>
      <div class="card" id="goGems"><div class="hIcon">💎</div><div class="hName">我的宝库</div><div class="hSub">${ownCount} 件原创${aiCount ? ` · ${aiCount} 条灵感` : ""}</div></div>
      <div class="card" id="goTools"><div class="hIcon">🧰</div><div class="hName">六件法宝</div><div class="hSub">已学会 ${learned}/6</div></div>
      <div class="card" id="goPassport"><div class="hIcon">📔</div><div class="hName">探险护照</div><div class="hSub">${stampTarget}</div></div>
    </div>`;
  $("#goNext").onclick = () => go(() => renderStop(nextStop), "writing");
  $("#goEssay").onclick = () => go(renderEssayList, "writing");
  $("#goModels").onclick = () => go(renderModelLibrary, "writing");
  $("#goIdea").onclick = () => go(renderIdea, "writing");
  $("#goGems").onclick = () => go(renderGems, "writing");
  $("#goTools").onclick = () => go(renderTools, "writing");
  $("#goPassport").onclick = () => go(renderPassport, "writing");
  show("writingHub", "✍️ 写作训练");
}

/* ================= 🔁 错题清零中心（全站错题一站汇总） ================= */
function renderWrongHub() {
  const items = [
    { id: "wrSentence", icon: "🛠️", name: "句式工坊错题", n: stWrongList().length, fn: () => go(() => startSentenceQuiz(null), "basics") },
    { id: "wrRhetoric", icon: "✨", name: "修辞道场错题", n: rhWrongList().length, fn: () => go(() => startRhetoricQuiz(null), "basics") },
    { id: "wrClassics", icon: "📜", name: "古诗积累错题", n: clWrongList().length, fn: () => go(() => startClassicsQuiz(null), "basics") },
    { id: "wrHanzi", icon: "📝", name: "生字待复习（SRS）", n: hzDueList().length, fn: () => go(() => startHanziQuiz(null), "basics") },
    { id: "wrPinyin", icon: "🔤", name: "拼音闯关错题", n: pyWrongList().length, fn: () => go(() => startPinyinQuiz(null), "basics") }
  ];
  const total = items.reduce((a, x) => a + x.n, 0);
  $("#scr-wrongHub").innerHTML = `
    <div class="card" style="text-align:center;background:linear-gradient(135deg,#fffaf0,#fff2e6)">
      <div style="font-size:32px">${total ? "🔁" : "🎉"}</div>
      <div style="font-size:17px;font-weight:800;color:#8a4f1b;margin-top:4px">${total ? `共有 ${total} 道错题待清零` : "太棒了！全站错题已清空"}</div>
      <div style="font-size:12px;color:#8a7250;margin-top:4px">${total ? "点下面任意一项，做对一次就会自动减少！" : "今晚可以做一套 10 分钟模考保持手感！"}</div>
    </div>
    ${items.map(x => `<div class="card hubRow" id="${x.id}" style="${x.n ? "" : "opacity:.55"}"><span class="hrIco">${x.icon}</span><div class="hrBody"><b>${x.name}</b><small>${x.n ? `还有 ${x.n} 道，点我立刻清零` : "已清空 ✓"}</small></div><span class="hrArr">${x.n ? "去清 ›" : "✓"}</span></div>`).join("")}
    ${!total ? `<button class="btn" id="wrGoMock">⚡ 做一套 10 分钟模考 →</button>` : ""}`;
  items.forEach(x => { if (x.n) $("#" + x.id).onclick = x.fn; });
  if ($("#wrGoMock")) $("#wrGoMock").onclick = () => go(startMockExam, "home");
  show("wrongHub", "🔁 错题清零");
}

/* ================= 原创作文库：范文 → 逻辑 → 挖空改写 ================= */
const MODEL_WRITING_TASKS=[
  {id:"person",icon:"👤",name:"写一个人",hint:"家人、老师、同学",cats:["people"]},
  {id:"event",icon:"🌟",name:"写难忘的事",hint:"成长、温暖、第一次",cats:["events","family"]},
  {id:"activity",icon:"🎉",name:"写一次活动",hint:"校园、劳动、节日",cats:["school","work","culture"]},
  {id:"nature",icon:"🌿",name:"写景物或动植物",hint:"景色、物品、观察",cats:["scenery","objects","observation"]},
  {id:"imagine",icon:"🚀",name:"写想象作文",hint:"未来、魔法、童话",cats:["imagination"]},
  {id:"assigned",icon:"✏️",name:"老师给了题目",hint:"输入题目关键词来找",cats:null}
];
const MODEL_QUERY_HINTS=[
  [/人|老师|同学|朋友|家人|长辈/,["people"]],
  [/事|经历|难忘|第一次|成长|温暖/,["events","family"]],
  [/活动|比赛|运动会|校园|课堂|劳动/,["school","work"]],
  [/景|风光|公园|校园一角|四季/,["scenery"]],
  [/动物|植物|物品|观察|实验|日记/,["objects","observation"]],
  [/想象|未来|假如|童话|科幻|梦/,["imagination"]],
  [/传统|节日|春节|端午|中秋|文化/,["culture"]]
];
let modelCategory="all",modelQuery="",modelTask="all";
function modelQueryMatch(e,q){
  if(!q)return true;
  const hay=e.title+e.categoryName;
  if(hay.includes(q))return true;
  const compact=q.replace(/[，。！？、：:\s]/g,"");
  const pairs=[];for(let i=0;i<compact.length-1;i++)pairs.push(compact.slice(i,i+2));
  const useful=pairs.filter(x=>!["请写","写一","一篇","作文","一个","一件","一次","我的","为题","题目","关于","有关"].includes(x));
  if(useful.some(x=>hay.includes(x)))return true;
  return MODEL_QUERY_HINTS.some(([pattern,cats])=>pattern.test(q)&&cats.includes(e.category));
}
function renderModelLibrary(){
  const g=curGrade(), pool=curModels();
  const q=modelQuery.trim();
  const task=MODEL_WRITING_TASKS.find(x=>x.id===modelTask);
  const list=pool.filter(e=>(!task||!task.cats||task.cats.includes(e.category))&&(modelCategory==="all"||e.category===modelCategory)&&modelQueryMatch(e,q));
  const cats=MODEL_ESSAY_CATEGORIES.map(c=>Object.assign({},c,{count:pool.filter(e=>e.category===c.id).length})).filter(c=>c.count>0);
  $("#scr-models").innerHTML=`
    <div class="card modelHero"><b>📚 ${g.label}原创作文库</b><span>${pool.length} 篇对应年级完整范文，全部按常见题材分类。<br>先看一篇怎样搭起来，再把真实的人和事换进去。</span></div>
    <div class="modelTaskTitle">我今天想写什么？<small>点一下，马上缩小范围</small></div>
    <div class="modelTasks">${MODEL_WRITING_TASKS.map(x=>`<button class="modelTask ${modelTask===x.id?"on":""}" data-model-task="${x.id}"><b>${x.icon} ${x.name}</b><span>${x.hint}</span></button>`).join("")}</div>
    <input class="modelSearch" id="modelSearch" value="${esc(modelQuery)}" placeholder="${modelTask==="assigned"?"输入老师给的题目，如：难忘的一天":"搜索题目，如：妈妈、校园、第一次"}" autocomplete="off">
    ${modelTask==="assigned"?`<div style="font-size:10px;color:#9f8a69;margin:5px 4px 2px">不用完整照抄题目，输入“熟悉的人”“运动会”“植物观察”等关键词就可以。</div>`:""}
    <div class="modelCats"><button class="modelCat ${modelCategory==="all"?"on":""}" data-model-cat="all">全部 ${pool.length}</button>${cats.map(c=>`<button class="modelCat ${modelCategory===c.id?"on":""}" data-model-cat="${c.id}">${c.icon} ${c.name} ${c.count}</button>`).join("")}</div>
    <div style="font-size:11px;color:#a18b68;margin:0 2px 8px">${task&&task.id!=="assigned"?`“${task.name}”找到 `:"找到 "}${list.length} 篇</div>
    <div class="modelList">${list.map(e=>`<button class="modelItem" data-model-id="${e.id}"><b>${e.icon} ${esc(e.title)}</b><small>${e.categoryName} · ${e.grade} · ${e.count}字</small><em>${S.modelDrafts[e.id]?"继续我的改写 →":S.modelReads[e.id]?"再看一次 →":"看范文和写作思路 →"}</em></button>`).join("")}${list.length?"":`<div class="card" style="grid-column:1/-1;text-align:center;color:#9b8769;font-size:13px">暂时没找到完全相同的题目，试试只输入最重要的两个字。</div>`}</div>`;
  $("#modelSearch").oninput=e=>{modelQuery=e.target.value;renderModelLibrary();const s=$("#modelSearch");s.focus();s.setSelectionRange(s.value.length,s.value.length)};
  $$("#scr-models [data-model-task]").forEach(b=>b.onclick=()=>{modelTask=b.dataset.modelTask;modelCategory="all";modelQuery="";renderModelLibrary();if(modelTask==="assigned")$("#modelSearch").focus()});
  $$("#scr-models [data-model-cat]").forEach(b=>b.onclick=()=>{modelTask="all";modelCategory=b.dataset.modelCat;renderModelLibrary()});
  $$("#scr-models [data-model-id]").forEach(b=>{b.onclick=()=>{const e=pool.find(x=>x.id===b.dataset.modelId);go(()=>renderModelDetail(e))}});
  show("models",`📚 ${g.short}作文库`);
}
function modelValues(e){
  const saved=S.modelDrafts[e.id]&&S.modelDrafts[e.id].values||{};
  return Object.fromEntries(e.fields.map(f=>[f.key,String(saved[f.key]||"")]));
}
function filledModelParagraph(p,values,e){
  const labels=Object.fromEntries(e.fields.map(f=>[f.key,f.label]));
  let out="",last=0;
  p.replace(/{{(\w+)}}/g,(m,key,at)=>{out+=esc(p.slice(last,at));out+=values[key]?`<b>${esc(values[key])}</b>`:`<span class="blank">${esc(labels[key]||"请填写")}</span>`;last=at+m.length;return m});
  return out+esc(p.slice(last));
}
function plainModelEssay(e,values){
  const labels=Object.fromEntries(e.fields.map(f=>[f.key,f.label]));
  return e.cloze.map(p=>p.replace(/{{(\w+)}}/g,(m,k)=>values[k]||`【${labels[k]||"请填写"}】`)).join("\n\n");
}
function renderModelDetail(e){
  if(!e)return renderModelLibrary();
  S.modelReads[e.id]=(S.modelReads[e.id]||0)+1;save();
  const values=modelValues(e);
  $("#scr-modelDetail").innerHTML=`
    <div class="card modelEssayTitle"><div class="icon">${e.icon}</div><h2>${esc(e.title)}</h2><small>${e.categoryName} · ${e.grade} · ${e.count}字</small></div>
    <div class="card modelText"><div class="sectionTitle" style="margin-top:0">📖 完整范文</div>${e.paras.map(p=>`<p>${esc(p)}</p>`).join("")}<div style="font-size:11px;color:#a18b68;text-indent:0;margin-top:8px">这篇用来学习结构和表达；改写时请换成自己真正见过、做过或想象过的内容。</div></div>
    <div class="card modelPart"><h3>第一部分：本篇作文的逻辑梳理</h3><div class="partIntro">先只看四步思路。合上范文后，照着这条路线讲一遍自己的故事，就能开始写。</div>${e.logic.map((x,i)=>`<div class="logicStep"><i>${i+1}</i><span>${esc(x)}</span></div>`).join("")}<div style="font-size:12px;font-weight:800;color:#80663e;margin:12px 0 5px">我想直接按思路写自己的：</div><textarea class="writingField" id="modelOwnWrite" rows="8" placeholder="点击这里，从自己的真实人物、事情或想象开始写……">${esc(S.modelDrafts[e.id]&&S.modelDrafts[e.id].ownText||"")}</textarea><button class="btn ghost wide" id="saveOwnModel" style="margin-top:8px">保存这篇完全由我写的作文</button></div>
    <div class="card modelPart green"><h3>第二部分：挖空填一填，生成我的版本</h3><div class="partIntro">把下面五处换成自己的真实内容。相同内容会自动放进文章对应位置，不用反复输入。</div><div class="clozeFields">${e.fields.map(f=>`<div class="clozeField"><label>${esc(f.label)}<span style="font-weight:400;color:#b09b7b">　范文原来写：${esc(f.value)}</span></label><input data-model-field="${f.key}" value="${esc(values[f.key])}" placeholder="点击后填写自己的内容" autocomplete="off"></div>`).join("")}</div><div class="myEssayPreview" id="myEssayPreview"></div><div class="modelActions"><button class="btn ghost" id="copyModel">复制我的版本</button><button class="btn" id="saveModel">保存我的改写</button></div></div>`;
  const paint=()=>{$("#myEssayPreview").innerHTML=e.cloze.map(p=>`<p>${filledModelParagraph(p,values,e)}</p>`).join("")};
  $$("[data-model-field]").forEach(input=>input.oninput=()=>{values[input.dataset.modelField]=input.value.trim();paint()});
  $("#saveOwnModel").onclick=()=>{const text=$("#modelOwnWrite").value.trim();if([...text].length<80){toast("已经开头啦，再写到 80 字以上就能保存");return}const old=S.modelDrafts[e.id]||{};S.modelDrafts[e.id]=Object.assign({},old,{ownText:text,d:todayStr()});save();logStudyEvent("essay","按逻辑原创",e.title);sndWin();toast("💾 我的原创作文已经保存",1800)};
  $("#saveModel").onclick=()=>{const filled=Object.values(values).filter(Boolean).length;if(filled<3){toast("先填写至少 3 处自己的内容，再保存吧～");return}const old=S.modelDrafts[e.id]||{};S.modelDrafts[e.id]=Object.assign({},old,{values:Object.assign({},values),text:plainModelEssay(e,values),d:todayStr()});save();logStudyEvent("essay","范文改写",e.title);sndWin();toast("💾 我的改写已经保存",1800)};
  $("#copyModel").onclick=()=>{const text=plainModelEssay(e,values);if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>toast("✅ 已复制我的版本")).catch(()=>toast("复制失败，请先保存后再试"));else toast("当前浏览器不支持一键复制")};
  paint();show("modelDetail",e.title);
}

/* ================= 阅读探险：读 → 找依据 → 收好句 → 自愿仿写 ================= */
let readingSeries = "story";
function readingS(id) {
  if (!S.readings[id]) S.readings[id] = { done:false, answers:0, collected:"", imitated:false, date:"" };
  return S.readings[id];
}
function renderReading() {
  const done = READINGS.filter(r => readingS(r.id).done).length;
  const imitated = READINGS.filter(r => readingS(r.id).imitated).length;
  const g = curGrade();
  const examList = curExamReadings();
  const examDone = examList.filter(r => readingS(r.id).done).length;
  const visible = READINGS.filter(r => r.series === readingSeries);
  const recommended = READINGS.find(r=>!readingS(r.id).done) || READINGS[(new Date()).getDate()%READINGS.length];
  $("#scr-reading").innerHTML = `
    <div class="card readingHero">
      <div style="display:flex;align-items:center;gap:12px">${buddyAvatar("",74)}<div><b style="font-size:18px;color:#627c4d">白白阅读探险队</b><div style="font-size:12px;color:#7c8d6c;line-height:1.6">当前年级：<b>${g.label}</b> · 每道题都回到原文，找到证据再出发。</div></div></div>
      <div class="readingStats"><span><b>${done}/${READINGS.length}</b>读完短文</span><span><b>${S.readingBook.length}</b>原文宝物</span><span><b>${imitated}</b>次仿写</span></div>
    </div>
    ${examList.length ? `<div class="sectionTitle">🎯 ${g.short}考场精读专练（${examDone}/${examList.length}篇 · 解词/找依据/修辞赏析/主旨）</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">${examList.map(r => { const s=readingS(r.id); return `<div class="card readingItem ${s.done?'done':''}" data-exam-reading="${r.id}" style="margin:0;padding:11px;cursor:pointer">
      <div style="font-size:22px">${r.icon} <span style="float:right;font-size:14px;color:${s.done?'#6da253':'#c5a360'}">${s.done?'✓':'▶'}</span></div>
      <b style="font-size:13px;color:#6f572f;display:block;margin-top:4px">${esc(r.title)}</b>
      <small style="font-size:10px;color:#9a835f;display:block;margin-top:2px">${esc(r.tag)}</small>
    </div>`; }).join("")}</div>` : ""}
    <div class="card nextPrize" id="recommendedReading"><div class="nextPrizeIcon">${recommended.icon}</div><div style="flex:1"><b>白白今天推荐：《${recommended.title}》</b><small>${recommended.skill} · ${TOOLS.find(t=>t.id===recommended.tool).icon}${TOOLS.find(t=>t.id===recommended.tool).short} · 约${recommended.minutes}分钟</small></div><span>▶</span></div>
    <div class="readingSeries">${READING_SERIES.map(x => `<button class="${readingSeries===x.id?'on':''}" data-series="${x.id}">${x.icon} ${x.name}</button>`).join("")}</div>
    <div style="font-size:11px;color:#927e60;line-height:1.6;margin:0 3px 10px">${READING_SERIES.find(x=>x.id===readingSeries).sub} · 全部文章均为本站原创</div>
    ${visible.map(r => { const s=readingS(r.id); return `<div class="card readingItem ${s.done?'done':''}" data-reading="${r.id}">
      <div style="display:flex;align-items:center;gap:11px"><span style="font-size:34px">${r.icon}</span><div style="flex:1"><b style="font-size:15px;color:#6f572f">${r.title}</b><div class="readingMeta"><span>${r.level}</span><span>约${r.minutes}分钟</span><span>🎯${r.skill}</span><span>${TOOLS.find(t=>t.id===r.tool).icon}${TOOLS.find(t=>t.id===r.tool).short}</span></div></div><span style="font-size:18px;color:${s.done?'#6da253':'#c5a360'}">${s.done?'✓':'▶'}</span></div>
    </div>`; }).join("")}
    ${S.readingBook.length ? `<div class="sectionTitle">📜 我的原文宝物架</div><div class="card readingShelf">${S.readingBook.slice(0,6).map(x=>`<div style="padding:8px 2px;border-bottom:1px dashed #e1cfa7;font-size:12px;line-height:1.7;color:#705b39">“${esc(x.text)}”<small style="display:block;color:#a08b67">《${esc(x.title)}》</small></div>`).join("")}</div>`:""}`;
  $$("#scr-reading [data-series]").forEach(b => b.onclick=()=>{readingSeries=b.dataset.series;renderReading();});
  $("#recommendedReading").onclick=()=>go(()=>startReading(recommended),"reading");
  $$("#scr-reading [data-reading]").forEach(c => c.onclick=()=>{const r=READINGS.find(x=>x.id===c.dataset.reading);go(()=>startReading(r),"reading");});
  $$("#scr-reading [data-exam-reading]").forEach(c => c.onclick=()=>{const r=examList.find(x=>x.id===c.dataset.examReading);if(r)go(()=>startReading(r),"reading");});
  show("reading","📖 阅读探险");
}

function startReading(r) {
  let para=0, qi=0, chosen="";
  const rec=readingS(r.id);
  function drawParagraph() {
    $("#scr-reader").innerHTML = `
      ${buddyCompanion(para ? "这一段又给了新线索，慢慢读，我不催你。" : "先读一小段。读完点一下，我马上陪你找下一条线索。","thinking","readingBuddy")}
      <div class="card"><div style="font-size:12px;color:#9a835f">${r.icon}《${r.title}》 · 第 ${para+1}/${r.paras.length} 段</div><div class="readProgress"><i style="width:${(para+1)/r.paras.length*100}%"></i></div><div class="readPara reveal">${esc(r.paras[para])}</div></div>
      <button class="btn" id="readNext">${para+1<r.paras.length?'我读完这段了，继续 →':'全文读完，开始找线索 →'}</button>`;
    bindBuddyCompanion("readingBuddy",["不用读得快，找到一句你觉得重要的就很厉害。","如果哪里没懂，等会儿的问题会带我们回来看。"]);
    $("#readNext").onclick=()=>{sndSoft(); if (++para<r.paras.length) drawParagraph(); else drawQuestion();};
    show("reader","📖 "+r.title);
  }
  function drawQuestion(feedback) {
    const q=r.qs[qi];
    const qTypeLabel={vocab:"联系上下文解词",detail:"回原文找依据",infer:"原因推断",rhetoric:"修辞手法赏析",main:"中心思想理解"}[q.type]||"阅读理解";
    $("#scr-reader").innerHTML = `${buddyCompanion("答案不藏在脑子里，它就藏在刚读过的文字里。可以随时点开原文核对！","thinking","questionBuddy")}
      <div class="card"><div style="font-size:11px;color:#9b845f;margin-bottom:6px">🔍 线索 ${qi+1}/${r.qs.length} · <b style="color:#6d4aa0">${qTypeLabel}</b></div>
      <button type="button" class="readOrigToggle" id="toggleOrigBtn">📖 展开原文找依据（共 ${r.paras.length} 段）▾</button>
      <div class="readOrigBox" id="readOrigBox" hidden>${r.paras.map((p,idx)=>`<div class="readOrigPara" data-para="${idx}"><b>第${idx+1}段：</b>${esc(p)}</div>`).join("")}</div>
      <div class="readingQuestion">${esc(q.q)}</div>
      ${q.o.map((x,i)=>`<button class="readOpt" data-opt="${i}">${String.fromCharCode(65+i)}. ${esc(x)}</button>`).join("")}
      <div id="readFeedback">${feedback||""}</div></div>`;
    bindBuddyCompanion("questionBuddy",["不确定也可以点开原文对照，找到依据再选最稳。","先找题目里的关键词，再回文章里找相同或相近的意思。"]);
    $("#toggleOrigBtn").onclick=()=>{
      const box=$("#readOrigBox"); box.hidden=!box.hidden;
      $("#toggleOrigBtn").textContent=box.hidden?`📖 展开原文找依据（共 ${r.paras.length} 段）▾`:`📖 收起原文 ▴`;
    };
    $$("#scr-reader [data-opt]").forEach(b=>b.onclick=()=>{
      const stat=S.readingStats[q.type]||(S.readingStats[q.type]={tries:0,right:0}); stat.tries++;
      if (+b.dataset.opt!==q.a) {
        b.classList.add("try"); sndSoft();
        const hintPara = typeof q.paraIdx === "number" ? `可以点开原文，重点看看第 ${q.paraIdx + 1} 段哦。` : "可以点开上面「展开原文找依据」再核对一下。";
        $("#readFeedback").innerHTML=`<div class="evidenceBox" style="background:#fff5df;color:#8a6b37">白白：这个想法有可能，不过证据还没对上。${hintPara}</div>`;
        return;
      }
      stat.right++; save();
      $$("#scr-reader [data-opt]").forEach(x=>x.disabled=true); b.classList.add("right"); sndGood(); confetti(5);
      if (typeof q.paraIdx === "number") {
        const box=$("#readOrigBox"), pEl=box.querySelector(`[data-para="${q.paraIdx}"]`);
        if (pEl) pEl.classList.add("hit");
      }
      rec.answers=Math.max(rec.answers||0,qi+1); save();
      $("#readFeedback").innerHTML=`<div class="evidenceBox"><b>✅ 找到依据了</b><br>${esc(q.e)}${q.tip?`<div class="examTipBox">💡 <b>考场得分点：</b>${esc(q.tip)}</div>`:""}</div><button class="btn" id="readQNext" style="margin-top:10px">${qi+1<r.qs.length?'带着依据继续 →':'把一句宝物带走 →'}</button>`;
      $("#readQNext").onclick=()=>{if(++qi<r.qs.length) drawQuestion(); else drawTreasure();};
    });
    show("reader","🔍 回原文找依据");
  }
  function drawTreasure() {
    $("#scr-reader").innerHTML=`${buddyCompanion("没有标准的“最好一句”。挑你自己最想记住的，就是你的阅读眼光。","excited","treasureBuddy")}
      <div class="card"><div class="sectionTitle" style="margin-top:0">📜 从原文收一句宝物</div><div style="font-size:12px;color:#917b5b;line-height:1.6;margin-bottom:8px">原文句子只放进阅读宝物架，不冒充你的原创。仿写的新句子才进入作文宝库。</div>
      ${r.treasures.map((x,i)=>`<button class="treasureChoice" data-treasure="${i}">“${esc(x)}”</button>`).join("")}</div>
      <button class="btn" id="saveTreasure" disabled>收好这句，完成阅读</button>`;
    bindBuddyCompanion("treasureBuddy",["你选中的句子，以后写作文时还能回来看看。","喜欢画面、喜欢声音、喜欢它的意思，都算理由。"]);
    $$("[data-treasure]").forEach(b=>b.onclick=()=>{chosen=r.treasures[+b.dataset.treasure];$$("[data-treasure]").forEach(x=>x.classList.toggle("on",x===b));$("#saveTreasure").disabled=false;sndSoft();});
    $("#saveTreasure").onclick=()=>finishReading();
    show("reader","📜 收一句原文宝物");
  }
  function finishReading() {
    if (!S.readingBook.some(x=>x.readingId===r.id&&x.text===chosen)) S.readingBook.unshift({readingId:r.id,title:r.title,text:chosen,d:todayStr()});
    rec.collected=chosen;
    if (!rec.done) { rec.done=true; rec.date=todayStr(); bump("readings"); addCoins(10); grantChineseCard(); logStudyEvent("reading","完成阅读",r.title); }
    save(); sndWin(); confetti(10);
    drawFinish();
  }
  function drawFinish(showWrite) {
    $("#scr-reader").innerHTML=`<div class="card" style="text-align:center">${buddyAvatar("",92)}<div style="font-size:20px;font-weight:800;color:#6b8f50">阅读探险完成！</div><div style="font-size:12px;color:#8a795e;margin-top:5px">找到3条依据 · 原文宝物已收好${rec.done?' · 首次奖励已记录':''}</div></div>
      <div class="card"><div class="sectionTitle" style="margin-top:0">✍️ 阅读接上作文：${TOOLS.find(t=>t.id===r.tool).icon} ${TOOLS.find(t=>t.id===r.tool).name}</div><div style="font-size:13px;color:#725f42;line-height:1.75">${esc(r.imitate)}</div>${showWrite?`<textarea id="readingImitate" class="writingField" rows="4" placeholder="点击这里再开始写，不会自动弹出键盘"></textarea><div id="readingCount" style="font-size:11px;color:#a18b68;text-align:right">0 字</div><button class="btn" id="saveImitate" style="margin-top:8px">把我的新句子收进宝库</button>`:`<button class="btn ghost" id="openImitate" style="margin-top:10px">我想用这件法宝仿写一句</button>`}</div>
      <button class="btn ghost" id="backReading">先回阅读书架</button>`;
    if (showWrite) {
      const ta=$("#readingImitate"); ta.oninput=()=>$("#readingCount").textContent=[...ta.value.trim()].length+" 字";
      $("#saveImitate").onclick=()=>{const txt=ta.value.trim();if([...txt].length<8){toast("已经开头啦，再写到8个字就能收进宝库");return;}if(!rec.imitated){S.gems.unshift({txt,tool:r.tool,from:"阅读仿写·"+r.title,d:todayStr(),kind:"reading",prompt:r.imitate,sourceTxt:chosen});rec.imitated=true;S.daily.gems++;checkTasks();addCoins(5);logStudyEvent("writing","阅读仿写",r.title);save();}sndWin();confetti(8);toast("💎 这是你自己的新句子，已收进作文宝库！",2600);drawFinish(false);};
    } else $("#openImitate").onclick=()=>drawFinish(true);
    $("#backReading").onclick=()=>{navStack=[renderReading];navTabs=["reading"];renderReading();};
    show("reader","🎉 阅读完成");
  }
  drawParagraph();
}

/* ================= 探险护照：打卡、城市章、路线勋章、装备 ================= */
function renderPassport() {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const cells = Array(first).fill("").concat(Array.from({ length: days }, (_, i) => i + 1));
  const totalDays = Object.keys(S.checkins || {}).length;
  $("#scr-passport").innerHTML = `
    <div class="card passportHero">
      <div style="font-size:40px">📔</div><div><b>白白探险护照</b><small>写过的每一天都算数，漏一天也不会扣掉任何成果</small></div>
    </div>
    <div class="passportStats"><div><b>${totalDays}</b><small>累计探险日</small></div><div><b>${stampCount()}/16</b><small>城市纪念章</small></div><div><b>${medalCount()}/3</b><small>路线勋章</small></div></div>

    <div class="sectionTitle">🗓️ ${y} 年 ${m + 1} 月探险记录</div>
    <div class="card calendar">
      ${["日","一","二","三","四","五","六"].map(x => `<span class="week">${x}</span>`).join("")}
      ${cells.map(day => {
        if (!day) return `<span></span>`;
        const key = `${y}-${String(m + 1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
        return `<span class="day ${S.checkins[key] ? "checked" : ""} ${key === todayStr() ? "today" : ""}">${day}${S.checkins[key] ? "<i>🔥</i>" : ""}</span>`;
      }).join("")}
    </div>

    <div class="sectionTitle">🏅 城市纪念章</div>
    <div class="stampGrid">${STOPS.map(s => `<div class="stamp ${hasStamp(s.id) ? "earned" : ""}"><span>${hasStamp(s.id) ? s.icon : "◌"}</span><b>${s.name}</b><small>${hasStamp(s.id) ? "完成 2 题 · 已盖章" : `${stopS(s.id).done.length}/2 题`}</small></div>`).join("")}</div>

    <div class="sectionTitle">🗺️ 路线勋章</div>
    <div class="medalRow">${ROUTES.map(r => `<div class="routeMedal ${hasRouteMedal(r) ? "earned" : ""}"><span>${hasRouteMedal(r) ? r.icon : "🔒"}</span><b>${r.name}</b><small>${r.stops.filter(hasStamp).length}/${r.stops.length} 城市章</small></div>`).join("")}</div>

    <div class="sectionTitle">🎒 给白白换探险装备</div>
    <div class="card outfitPreview">${buddyAvatar("passportBuddy")}<div><b>${BUDDY.name}准备出发！</b><small>装备一旦解锁就永久保留，不会损坏，也不会因为没打卡而消失。</small></div></div>
    <div class="gearGrid">${GEARS.map(g => {
      const open = gearOpen(g), on = S.gear[g.slot] === g.id;
      return `<button class="gearItem ${open ? "open" : "locked"} ${on ? "on" : ""}" data-gear="${g.id}"><span>${open ? g.icon : "🔒"}</span><b>${g.name}</b><small>${on ? "使用中 · 点按取下" : open ? "已解锁 · 点按装备" : g.say}</small></button>`;
    }).join("")}</div>`;
  $$("#scr-passport .gearItem").forEach(b => b.onclick = () => {
    const g = GEARS.find(x => x.id === b.dataset.gear);
    if (!gearOpen(g)) { toast(`再探索一下：${g.say}就能解锁～`, 2200); return; }
    S.gear[g.slot] = S.gear[g.slot] === g.id ? "" : g.id;
    save(); sndGood(); renderPassport();
  });
  show("passport", "📔 探险护照");
}

function routeMapBackdrop(route) {
  const common = `<div class="mapCompass" aria-label="北方在上"><span>↑</span><b>北</b></div>`;
  if (route.id === "wonder") return `${common}<div class="wonderWash"></div>
    <svg class="comicRoad wonderRoad" viewBox="0 0 100 500" preserveAspectRatio="none" aria-hidden="true"><path d="M54 220 C70 207 78 205 86 211 C68 174 48 119 37 104 C28 91 18 91 11 102 C31 186 49 331 58 421 C62 385 62 340 62 318"/></svg>
    <div class="wonderDecor snow">🏔️</div><div class="wonderDecor panda">🐼</div><div class="wonderDecor river">〰️</div><div class="wonderDecor palms">🌴</div><div class="wonderDecor sea">🌊🐚</div><div class="wonderDecor cloud">☁️</div>`;
  if (route.id === "craft") return `${common}<div class="craftWash"></div>
    <svg class="comicRoad craftRoad" viewBox="0 0 100 470" preserveAspectRatio="none" aria-hidden="true"><path d="M13 191 C42 184 71 226 87 240 C80 278 74 326 69 365 C73 233 84 96 89 63 C89 129 79 211 70 250"/></svg>
    <div class="craftDecor desert">🏜️</div><div class="craftDecor ice">❄️🏰</div><div class="craftDecor garden">🌸</div><div class="craftDecor canal">🛶〰️</div><div class="craftDecor brush">🖌️</div>`;
  return `${common}<div class="historyWash"></div>
    <svg class="comicRoad historyRoad" viewBox="0 0 100 470" preserveAspectRatio="none" aria-hidden="true"><path d="M80 62 C67 113 35 175 17 234 C28 235 39 230 49 226 C60 222 71 219 80 218 C86 262 90 325 87 378"/></svg>
    <div class="historyDecor gate">🏯<small>穿过城门</small></div><div class="historyDecor tower">🗼</div>
    <div class="historyDecor scroll">📜</div><div class="historyDecor river">〰️〰️</div>
    <div class="historyDecor school">🏛️<small>古城书院</small></div><div class="historyCloud">☁️</div>`;
}

/* ================= 寻宝地图 ================= */
function renderMap() {
  const scout = STOPS.find((s, i) => stopUnlocked(i) && stopS(s.id).done.length < s.quests.length) || STOPS[0];
  $("#scr-map").innerHTML = `
    <div class="card" style="text-align:center;padding:12px">
      <div style="font-size:15px;font-weight:800;color:#8a6a2a">🧭 中华寻宝 · 卡通探险路线</div>
      <div style="font-size:12px;color:#b0997a;margin-top:2px">已完成 ${doneQuests()}/${totalQuests()} 个寻宝任务</div>
      <div style="font-size:10px;color:#b9aa94;margin-top:4px">游戏路线图 · 非地理比例地图</div>
    </div>
    <div style="font-size:12px;color:#8a6a2a;text-align:center;margin:4px 0 10px">十条路线任选一条，今天想去哪儿由你决定</div>
    ${ROUTES.map(route => `<div class="routeChapter" data-route="${route.id}">
      <div class="routeTitle"><span>${route.icon}</span><span>${route.name}<small>${route.sub}</small></span></div>
      <div class="adventureMap comicMap ${route.id}Map ${["wonder","craft","history"].includes(route.id) ? "" : "compactMap"}">
      ${routeMapBackdrop(route)}
      ${route.stops.map((id, ri) => {
      const i = STOPS.findIndex(x => x.id === id), s = STOPS[i];
      const st = stopS(s.id), open = stopUnlocked(i);
      const n = st.done.length, tot = s.quests.length;
      return `<div class="routeStop comicStop ${route.id}Stop step-${ri} ${ri % 2 ? "right" : "left"} ${open ? "" : "locked"} ${n === tot ? "done" : ""}">
        ${s.id === scout.id ? `<span class="buddyMapPin">${buddyMark(38)}</span>` : ""}
        <span class="routeDot"></span>
        <div class="card stopCard ${open ? "" : "locked"}" data-i="${i}">
          <div class="stopIcon">${open ? s.icon : "🔒"}</div>
          <div class="stopInfo">
            <div class="stopName">${s.name}<span style="font-size:11px;color:#b0997a;font-weight:400">　${s.region}</span></div>
            <div class="stopSub">${open ? (n === tot ? "✅ 全部完成" : "寻宝任务 " + n + "/" + tot) : "上一站完成 2 题解锁"}</div>
            <div class="stopStars">${"★".repeat(n)}${"☆".repeat(tot - n)}</div>
          </div>
        </div>
      </div>`;
    }).join("")}
      <div class="mapLegend">方位关系参考真实方向 · 城市位置与距离为游戏化呈现</div>
    </div></div>`).join("")}`;
  $$("#scr-map .stopCard").forEach(c => {
    c.onclick = () => {
      const i = +c.dataset.i;
      if (!stopUnlocked(i)) { toast("先在这条路线的上一站完成 2 个寻宝任务～"); return; }
      go(() => renderStop(STOPS[i]));
    };
  });
  show("map", "🗺️ 寻宝地图");
}

/* ================= 一站：知识卡 + 任务 ================= */
function renderStop(stop) {
  const st = stopS(stop.id);
  $("#scr-stop").innerHTML = `
    <div class="card" style="text-align:center">
      <div style="font-size:46px">${stop.icon}</div>
      <div style="font-size:20px;font-weight:800;color:#7a5a2a">${stop.name}</div>
      <div style="font-size:13px;color:#b0997a">${stop.region}</div>
      <div style="font-size:13px;color:#6a5a42;margin-top:8px;background:#f7ecd5;border-radius:12px;padding:8px 10px;line-height:1.6;display:flex;align-items:center;gap:8px">${buddyMark(38)} <span>${esc(stop.intro)}</span></div>
    </div>
    ${buddyCompanion(stopS(stop.id).read ? "线索已经在我们的背包里了。你挑一个最想写的任务吧！" : "我先陪你翻线索卡，找到能写进句子里的秘密。", "excited", "stopBuddy")}

    <div class="card toolCard" id="readCards">
      <span class="toolIcon">📚</span>
      <span class="toolName">这里的秘密（${stop.cards.length} 张知识卡）<span class="toolSub">${st.read ? "已经看过了，可以再看" : "先看看，写的时候用得上！"}</span></span>
      <span style="font-size:20px;color:#d9a441">▶</span>
    </div>

    <div class="sectionTitle">🔍 寻宝任务</div>
    ${stop.quests.map((q, i) => {
      const tool = TOOLS.find(t => t.id === q.tool);
      const done = st.done.includes(i);
      const stars = st.stars[i] || 0;
      const gName = { 景: "写景", 物: "状物", 人: "写人", 事: "写事", 食: "美食" }[q.genre] || "";
      return `<div class="card toolCard" data-q="${i}">
        <span class="toolIcon">${tool.icon}</span>
        <span class="toolName">
          <span class="genreTag g-${q.genre}">${gName}</span>${tool.name}
          <span class="toolSub">${done ? "已完成，可以再写一次" : "用「" + tool.short + "」写一句"}</span>
        </span>
        <span class="toolLv">${done ? "★".repeat(stars) + "☆".repeat(3 - stars) : "去写"}</span>
      </div>`;
    }).join("")}`;

  $("#readCards").onclick = () => go(() => renderCards(stop));
  $$("#scr-stop [data-q]").forEach(c => {
    c.onclick = () => go(() => renderWrite(stop, +c.dataset.q));
  });
  bindBuddyCompanion("stopBuddy", ["你选哪一题，我就陪你写哪一题。", "不会也没关系，我们先写第一句话。", "线索忘了，随时回去再翻一遍。"]);
  show("stop", stop.name);
}

/* 知识卡：一张一张看，马上找关键线索。不是看完一大页才回应。 */
function cardClue(card) {
  const m = card.d.match(/<b>([\s\S]*?)<\/b>/);
  return (m ? m[1] : card.d).replace(/<[^>]+>/g, "");
}
function renderCards(stop) {
  const st = stopS(stop.id);
  let ci = 0, hits = 0;
  function shell(body) {
    $("#scr-cards").innerHTML = `
      <div class="card" style="text-align:center;padding:12px">
        <div style="font-size:15px;font-weight:800;color:#8a6a2a">${stop.icon} ${stop.name}的秘密</div>
        <div style="font-size:12px;color:#b0997a;margin-top:2px">读一张，马上找线索 · ${Math.min(ci + 1, stop.cards.length)}/${stop.cards.length}</div>
      </div>${body}`;
  }
  function cover() {
    if (ci >= stop.cards.length) return finish();
    const c = stop.cards[ci];
    shell(`<div class="kcard clueCover" style="text-align:center;padding:24px 16px">
      <div style="font-size:52px">${c.e}</div>
      <div class="kt" style="font-size:18px;margin-top:8px">${esc(c.t)}</div>
      <div style="font-size:12px;color:#b0997a;margin:6px 0 14px">白白找到一张线索卡，翻开看看！</div>
      <button class="btn" id="cardOpen">翻开线索 👀</button>
    </div>`);
    $("#cardOpen").onclick = reveal;
  }
  function reveal() {
    const c = stop.cards[ci];
    shell(`<div class="kcard clueOpen">
      <span class="ke">${c.e}</span><div class="kt">${esc(c.t)}</div><div class="kd">${c.d}</div>
    </div><button class="btn" id="clueReady">我找到关键线索了 →</button>`);
    $("#clueReady").onclick = quiz;
  }
  function quiz() {
    const c = stop.cards[ci], answer = cardClue(c);
    const others = shuffle(stop.cards.filter(x => x !== c).map(cardClue)).slice(0, 2);
    const opts = shuffle([answer].concat(others));
    shell(`<div class="card" style="text-align:center;padding:14px">
      <div style="font-size:30px">🕵️</div>
      <div style="font-size:15px;font-weight:800;color:#7a5a2a">刚才最关键的线索是哪一句？</div>
      <div style="font-size:12px;color:#b0997a;margin-top:3px">选错也没关系，白白会马上告诉你</div>
    </div><div class="clueOpts">${opts.map((o, i) => `<button class="clueOpt" data-i="${i}">${esc(o)}</button>`).join("")}</div>`);
    let locked = false;
    $$("#scr-cards .clueOpt").forEach(b => b.onclick = () => {
      if (locked) return; locked = true;
      const picked = opts[+b.dataset.i];
      if (picked === answer) { b.classList.add("right"); hits++; sndCoin(); toast("🔎 找到了！这就是关键线索", 1200); }
      else {
        b.classList.add("wrong");
        $$("#scr-cards .clueOpt").forEach(x => { if (opts[+x.dataset.i] === answer) x.classList.add("right"); });
        toast("没关系，亮起来的那句就是线索～", 1400);
      }
      baibaiSpeak(picked === answer ? "找到了！这就是关键线索。" : "没关系，亮起来的那句就是线索。");
      setTimeout(() => { ci++; cover(); }, 900);
    });
  }
  function finish() {
    st.read = true; save(); sndWin();
    shell(`<div class="card" style="text-align:center;padding:24px 16px">
      ${buddyAvatar("", 108)}
      <div style="font-size:19px;font-weight:800;color:#6a9a4a">4 条线索装进背包啦！</div>
      <div style="font-size:13px;color:#6a5a42;margin:7px 0 16px">白白和你一起找对了 ${hits}/${stop.cards.length} 条。写的时候想不起来，我们随时回来翻卡。</div>
      <button class="btn" id="cardsGo">🔍 带着线索去写</button>
      <div style="height:8px"></div><button class="btn ghost" id="cardsAgain">再翻一遍 🔁</button>
    </div>`);
    $("#cardsGo").onclick = goBack;
    $("#cardsAgain").onclick = () => { ci = 0; hits = 0; cover(); };
  }
  cover();
  show("cards", "📚 " + stop.name);
}

/* ================= 写作区（核心） ================= */
function renderWrite(stop, qi) {
  const q = stop.quests[qi];
  const tool = TOOLS.find(t => t.id === q.tool);
  const ts = toolS(tool.id);
  let judged = null;

  $("#scr-write").innerHTML = `
    <div class="questBox">
      <div class="questTool">${tool.icon} ${tool.name}</div>
      <div class="questAsk">${q.ask}</div>
    </div>
    ${buddyCompanion(writingBuddyLine(0), "thinking", "writingBuddy")}
    ${!ts.learned ? `<div class="card" style="padding:12px">
      <div style="font-size:13px;color:#8a6a2a;font-weight:700;margin-bottom:6px">🧰 先看看怎么用这件法宝</div>
      <div style="font-size:13.5px;line-height:1.8;color:#5a4a34">${tool.teach}</div>
    </div>` : ""}
    <div id="micTip">💡 不想打字？用手机键盘上的<b>麦克风按钮</b>说出来，它会自动变成文字。<b>说，比写容易多了。</b></div>
    <textarea id="writeArea" placeholder="在这里写下你的句子……"></textarea>
    <div id="writeMeta"><span id="wCount">0 字</span><span>写完点下面的按钮，${BUDDY.name}马上看</span></div>
    <button class="btn" id="wGo">${buddyMark(28)} 让${BUDDY.name}看看</button>
    <div style="height:12px"></div>
    <div id="judgeBox"></div>`;

  const ta = $("#writeArea");
  ta.oninput = () => {
    const n = [...ta.value.trim()].length;
    $("#wCount").textContent = n + " 字";
    updateWritingBuddy("#writingBuddy", n);
  };
  bindBuddyCompanion("writingBuddy", ["你说，我听着呢。", "先写脑子里最先跳出来的那句话。", "不用一次写完，我们一句一句来。"]);

  $("#wGo").onclick = () => {
    const text = ta.value.trim();
    const r = judge(text, tool.id);
    judged = r;
    renderJudge(r, text, tool, q, stop, qi);
  };
  show("write", tool.name);
}

/* 白白的即时回应——这个项目的灵魂 */
function renderJudge(r, text, tool, q, stop, qi) {
  const box = $("#judgeBox");
  if (r.tooShort) {
    box.innerHTML = `<div class="jCard"><div class="jTop"><span class="jBuddy">${buddyMark(44)}</span>
      <div><div class="jTitle">${r.title}</div><div style="font-size:13px;color:#8a7a5a">${r.msg}</div></div></div></div>`;
    sndSoft();
    return;
  }
  const say = r.hit ? pick(BUDDY.praise) : pick(BUDDY.push);
  box.innerHTML = `
    <div class="jCard">
      <div class="jTop">
        <span class="jBuddy">${buddyMark(48)}</span>
        <div style="flex:1">
          <div class="jTitle">${r.title}</div>
          <div class="jStars">${"⭐".repeat(r.stars)}${"☆".repeat(3 - r.stars)}</div>
        </div>
      </div>
      <div class="jSay">「${esc(say)}」</div>
      ${r.detail ? `<div class="jDetail">✅ ${esc(r.detail)}</div>` : ""}
      ${r.tips.map(t => `<div class="jTip ${t.type}">${t.type === "todo" ? "🎯 " : t.type === "up" ? "⬆️ " : "⚠️ "}${esc(t.text)}</div>`).join("")}
      <div class="demoBox">
        <div class="dt">📖 看看别人怎么写的（不用一样，参考就好）</div>
        ${esc(q.demo)}
      </div>
      <div id="childAiLive"></div>
      <div style="height:12px"></div>
      ${r.hit ? `<button class="btn" id="jSave">💎 完成并收藏进宝库</button>
                 <div style="height:8px"></div>
                 <button class="btn ghost" id="jArchive">📔 只保存练习，不进宝库</button>
                 <div style="height:8px"></div><button class="btn ghost" id="jAgain">✏️ 我再改改</button>`
              : `<button class="btn" id="jAgain">✏️ 我再加一句试试</button>
                 <div style="height:8px"></div>
                 <button class="btn ghost" id="jSkip">📔 先这样，不进宝库</button>`}
    </div>`;

  if (r.hit) { sndGood(); if (r.stars === 3) confetti(12); } else sndSoft();
  baibaiSpeak(say);

  requestChildAiIdeas({
    kind: "quest", id: `${stop.id}-${qi}`, title: `${stop.name}寻宝练笔`,
    prompt: String(q.ask || "").replace(/<[^>]+>/g, ""), text, target: tool.short
  }, $("#childAiLive"));

  const finish = (keep) => {
    const st = stopS(stop.id);
    const route = routeOf(stop.id), hadStamp = hasStamp(stop.id), hadMedal = route ? hasRouteMedal(route) : false;
    const first = !st.done.includes(qi);
    if (first) st.done.push(qi);
    st.stars[qi] = Math.max(st.stars[qi] || 0, r.stars);
    const ts = toolS(tool.id);
    ts.learned = true; ts.used++; ts.best = Math.max(ts.best, r.stars);
    S.gems.unshift({
      txt: text, tool: tool.id, from: stop.name, d: todayStr(), stars: r.stars,
      kind: "quest", stopId: stop.id, questIndex: qi, genre: q.genre,
      prompt: String(q.ask || "").replace(/<[^>]+>/g, ""), kept: keep
    });
    save();
    if (first) bump("quests");
    if (first) logStudyEvent("writing","寻宝练笔",stop.name+"·"+(q.genre||"练笔"));
    if (keep) bump("gems");
    addCoins(r.stars * 5 + (first ? 5 : 0));
    renderDone(r, tool, stop, !hadStamp && hasStamp(stop.id), route && !hadMedal && hasRouteMedal(route), keep);
  };
  if (r.hit) {
    $("#jSave").onclick = () => finish(true);
    $("#jArchive").onclick = () => finish(false);
    $("#jAgain").onclick = () => { $("#judgeBox").innerHTML = ""; };
  } else {
    $("#jAgain").onclick = () => { $("#judgeBox").innerHTML = ""; };
    $("#jSkip").onclick = () => finish(false); // 写了就完成，但不强迫收入宝库
  }
}

function renderDone(r, tool, stop, newStamp, newMedal, kept = true) {
  const doneSay = r.hit ? pick(BUDDY.praise) : pick(BUDDY.push);
  $("#scr-done").innerHTML = `
    <div id="doneStars">${"⭐".repeat(r.stars) || "💪"}</div>
    <div id="doneTitle">${r.hit ? "宝物到手！" : "写出来就是胜利！"}</div>
    <div class="doneBuddyHero">${buddyAvatar("", 128)}</div>
    <div id="doneMsg">白白：「${esc(doneSay)}」<br>
      ${kept ? "这句已经收藏进<b>宝库</b>，写作文时可以直接拿来用。" : "这次练习已经存进<b>学习档案</b>，没有放进宝库。想收藏时以后也能再加入。"}
      ${newStamp ? `<div class="newAward">${stop.icon} ${stop.name}城市纪念章到手！</div>` : ""}
      ${newMedal ? `<div class="newAward">🏅 ${routeOf(stop.id).name}勋章集齐！</div>` : ""}</div>
    <div id="doneCoins">+${r.stars * 5 + 5} 🪙</div>
    <button class="btn" id="dNext">继续寻宝 →</button>
    <div style="height:10px"></div>
    <button class="btn ghost" id="dGems">${kept ? "💎 看看我的宝库" : "📔 已保存，回去继续探险"}</button>`;
  if (newStamp || newMedal) { confetti(20); sndWin(); }
  baibaiSpeak(doneSay);
  $("#dNext").onclick = () => { navStack = [() => renderStop(stop)]; renderStop(stop); };
  $("#dGems").onclick = () => go(renderGems);
  show("done", "🎉 收获");
}

/* ================= 脑洞任务（破抗拒） ================= */
function renderIdea() {
  const idea = IDEAS[Math.floor(Math.random() * IDEAS.length)];
  $("#scr-idea").innerHTML = `
    <div class="card" style="text-align:center;padding:14px">
      <div style="font-size:40px">${idea.e}</div>
      <div style="font-size:16px;font-weight:800;color:#7a5a2a;line-height:1.6;margin-top:6px">${esc(idea.q)}</div>
      <div style="font-size:12px;color:#b0997a;margin-top:6px">随便写！<b>没有对错，没人给你挑毛病。</b></div>
    </div>
    ${buddyCompanion("这个脑洞归你管！我只负责听，不挑毛病。", "excited", "ideaBuddy")}
    <button class="btn" id="iStart">✏️ 想到什么就写什么</button>
    <div style="height:8px"></div>
    <button class="btn ghost" id="iSwap">🔄 换一个脑洞</button>
    <div id="ideaEditor"></div>`;
  $("#iSwap").onclick = () => renderIdea();
  bindBuddyCompanion("ideaBuddy", ["越奇怪越有意思，我准备好听啦！", "没有标准答案，你想到什么都算。", "你负责开脑洞，我负责守住宝箱。"]);
  $("#iStart").onclick = () => {
    $("#iStart").remove();
    $("#iSwap").remove();
    $("#ideaEditor").innerHTML = `
      <div id="micTip">💡 懒得打字就用键盘的<b>麦克风</b>说出来，说完自动变文字。</div>
      <textarea id="writeArea" placeholder="想到什么就写什么……"></textarea>
      ${buddyCompanion(writingBuddyLine(0), "thinking", "ideaWritingBuddy")}
      <div id="writeMeta"><span id="wCount">0 字</span><button class="btn ghost small" id="iSwap">🔄 换一个题目</button></div>
      <button class="btn" id="iGo">${buddyMark(28)} 写完啦</button>
      <div style="height:12px"></div><div id="judgeBox"></div>`;
    const ta = $("#scr-idea #writeArea");
    ta.oninput = () => { const n = [...ta.value.trim()].length; $("#scr-idea #wCount").textContent = n + " 字"; updateWritingBuddy("#ideaWritingBuddy", n); };
    bindBuddyCompanion("ideaWritingBuddy", ["这个想法有点意思，接着说！", "我不会打断你，先把脑洞倒出来。", "再来一句，我们的宝物就更完整啦。"]);
    $("#scr-idea #iSwap").onclick = () => renderIdea();
    $("#scr-idea #iGo").onclick = () => {
      const text = ta.value.trim();
      const r = judgeIdea(text);
      if (r.tooShort) {
        $("#scr-idea #judgeBox").innerHTML = `<div class="jCard"><div class="jTop"><span class="jBuddy">${buddyMark(44)}</span>
          <div><div class="jTitle">${r.title}</div><div style="font-size:13px;color:#8a7a5a">${r.msg}</div></div></div></div>`;
        sndSoft(); baibaiSpeak(r.msg); return;
      }
      $("#scr-idea #judgeBox").innerHTML = `
        <div class="jCard">
          <div class="jTop"><span class="jBuddy">${buddyMark(48)}</span>
            <div style="flex:1"><div class="jTitle">${r.title}</div><div class="jStars">${"⭐".repeat(r.stars)}${"☆".repeat(3 - r.stars)}</div></div>
          </div>
          <div class="jSay">「${esc(pick(BUDDY.praise))}」</div>
          <div class="jDetail">✅ 写了 ${r.len} 个字。<b>脑洞题不挑毛病</b>——敢写，就是最大的本事。</div>
          <div style="height:12px"></div>
          <button class="btn" id="iSave">💎 完成并收藏进宝库</button>
          <div style="height:8px"></div><button class="btn ghost" id="iArchive">📔 只保存练习，不进宝库</button>
        </div>`;
      sndGood(); if (r.stars === 3) confetti(12);
      baibaiSpeak("这个脑洞真有意思！敢写，就是最大的本事。");
      const finishIdea = (keep) => {
        S.gems.unshift({
          txt: text, tool: "idea", from: "脑洞", d: todayStr(), stars: r.stars,
          kind: "idea", prompt: idea.q, kept: keep
        });
        save(); bump("ideas"); if (keep) bump("gems"); logStudyEvent("writing","脑洞",idea.q.slice(0,18));
        addCoins(r.stars * 5 + 5);
        toast(keep ? "💎 收进宝库啦！" : "📔 已存进学习档案，没有放进宝库", 1800);
        renderIdea();
      };
      $("#scr-idea #iSave").onclick = () => finishIdea(true);
      $("#scr-idea #iArchive").onclick = () => finishIdea(false);
    };
  };
  show("idea", "💡 脑洞任务");
}

/* ================= 六件法宝 ================= */
function renderTools() {
  $("#scr-tools").innerHTML = `
    <div class="card" style="text-align:center;padding:12px">
      <div style="font-size:15px;font-weight:800;color:#8a6a2a">🧰 六件法宝</div>
      <div style="font-size:12px;color:#b0997a;margin-top:2px">每件法宝就是一个写作技巧。集齐它们，你的句子会脱胎换骨。</div>
    </div>
    ${TOOLS.map((t, i) => {
      const ts = toolS(t.id);
      return `<div class="card toolCard" data-i="${i}">
        <span class="toolIcon" style="${ts.learned ? "" : "filter:grayscale(1);opacity:.5"}">${t.icon}</span>
        <span class="toolName">${t.name}<span class="toolSub">${t.desc}</span></span>
        <span class="toolLv">${ts.learned ? "用过 " + ts.used + " 次" : "未解锁"}</span>
      </div>`;
    }).join("")}`;
  $$("#scr-tools .toolCard").forEach(c => c.onclick = () => go(() => renderTeach(TOOLS[+c.dataset.i])));
  show("tools", "🧰 六件法宝");
}
function renderTeach(t) {
  const ts = toolS(t.id);
  $("#scr-teach").innerHTML = `
    <div class="card" style="text-align:center">
      <div style="font-size:44px">${t.icon}</div>
      <div style="font-size:20px;font-weight:800;color:#7a5a2a">${t.name}</div>
      <div style="font-size:13px;color:#b0997a">${t.desc}</div>
    </div>
    <div class="teachBox">${t.teach}</div>
    <div style="height:12px"></div>
    <div class="card" style="font-size:13px;color:#8a7a5a">
      ${ts.used ? `你已经用它写过 <b>${ts.used}</b> 次，最好成绩 ${"⭐".repeat(ts.best)}。` : "还没用过这件法宝——去寻宝地图上找一个带这个图标的任务吧！"}
    </div>`;
  show("teach", t.name);
}

/* ================= 宝库 ================= */
function renderGems() {
  const gs = S.gems.filter(g => isAiGem(g) || g.kept !== false);
  const archived = S.gems.map((g, i) => ({g, i})).filter(x => !isAiGem(x.g) && x.g.kept === false);
  const ownCount = ownGems().length, aiCount = gs.filter(isAiGem).length;
  $("#scr-gems").innerHTML = `
    <div class="card" style="text-align:center;padding:12px">
      <div style="font-size:15px;font-weight:800;color:#8a6a2a">💎 我的宝库（${ownCount} 件原创${aiCount ? ` · ${aiCount} 条灵感` : ""}）</div>
      <div style="font-size:12px;color:#b0997a;margin-top:2px">原创宝物是<b>你自己写的</b>；AI 参考会单独标出来，拿灵感后记得换成自己的说法。</div>
    </div>
    ${buddyCompanion(ownCount ? `我们已经一起找到 ${ownCount} 件原创宝物，每一句都有来历。` : "我们的宝库还空着，第一件宝物就从一句话开始。", "excited", "gemsBuddy")}
    ${ownCount ? `<div class="card remixCall" id="goRemix">
      <span style="font-size:34px">🔄</span><span style="flex:1"><b>宝物变身挑战</b><small>选一句自己写的，换一种法宝再写一次</small></span><span>▶</span>
    </div>` : ""}
    ${gs.length ? gs.map((g, i) => {
      const t = TOOLS.find(x => x.id === g.tool);
      return `<div class="gem">
        <div class="gemTxt">${esc(g.txt)}</div>
        <div class="gemMeta">
          <span><span class="gemTag ${isAiGem(g) ? "ai" : ""}">${isAiGem(g) ? "✨ AI 参考·非原创" : t ? t.icon + " " + t.short : "💡 脑洞"}</span>　${esc(g.from)}</span>
          <span>${isAiGem(g) ? "灵感收藏" : "⭐".repeat(g.stars || 1)}　${g.d}</span>
        </div>
        ${!isAiGem(g) ? `<button class="btn small ghost gemUnkeep" data-index="${S.gems.indexOf(g)}" style="margin-top:8px">📔 暂不收藏（练习记录仍保留）</button>` : ""}
      </div>`;
    }).join("") : `<div class="card" style="text-align:center;color:#b0997a;font-size:14px;padding:26px">宝库只收藏你自己想留下的句子。<br>写完练习，不收藏也完全可以。 💎</div>`}
    ${archived.length ? `<div class="card"><div style="font-weight:800;color:#7a5a2a">📔 练习档案里还有 ${archived.length} 句</div><div style="font-size:12px;color:#9a8668;margin:5px 0 10px">它们不占宝库，需要时可以再挑回来。</div>${archived.slice(0,6).map(x=>`<div style="border-top:1px solid #f0e4ce;padding:9px 0"><div style="font-size:13px;line-height:1.6">${esc(x.g.txt)}</div><button class="btn small ghost archiveKeep" data-index="${x.i}" style="margin-top:6px">💎 这句我想收藏</button></div>`).join("")}</div>` : ""}`;
  if ($("#goRemix")) $("#goRemix").onclick = () => go(renderRemix);
  $$(".gemUnkeep").forEach(b => b.onclick = () => { S.gems[+b.dataset.index].kept = false; save(); toast("📔 已暂不收藏，练习记录仍然保留"); renderGems(); });
  $$(".archiveKeep").forEach(b => b.onclick = () => { S.gems[+b.dataset.index].kept = true; bump("gems"); save(); toast("💎 已经收藏进宝库"); renderGems(); });
  bindBuddyCompanion("gemsBuddy", ["这些都是你写出来的，我一件都没忘。", "挑一句去变身，旧宝物也会好好留着。", "以后写作文，我们就来这里搬宝物。"]);
  show("gems", "💎 我的宝库");
}

/* 宝物变身：练“迁移和修改”，仍然只判有没有使用目标技巧。 */
function renderRemix() {
  const sources = ownGems().slice(0, 6);
  if (!sources.length) { toast("先写一句放进宝库，就能玩变身挑战～"); goBack(); return; }
  let source = null, target = null, saved = false;
  $("#scr-remix").innerHTML = `
    <div class="card" style="text-align:center;padding:13px">
      <div style="font-size:38px">💎🔄✨</div><div style="font-size:17px;font-weight:800;color:#7a5a2a">宝物变身挑战</div>
      <div style="font-size:12px;color:#b0997a;line-height:1.6;margin-top:3px">不是把原句改“好”，而是试着<b>换一种写法</b>。你自己选句子、自己选法宝。</div>
    </div>
    <div class="sectionTitle">① 选一句自己的宝物</div>
    <div id="remixSources">${sources.map((g, i) => `<button class="remixSource" data-i="${i}">${esc(g.txt)}</button>`).join("")}</div>
    <div class="sectionTitle">② 这次想用哪件法宝？</div>
    <div id="remixTools">${TOOLS.map(t => `<button class="remixTool" data-tool="${t.id}">${t.icon} ${t.short}</button>`).join("")}</div>
    <div class="sectionTitle">③ 保留原来的意思，换一种写法</div>
    <textarea id="remixArea" placeholder="先选上面的句子和法宝，再在这里写……"></textarea>
    <button class="btn" id="remixGo">${buddyMark(28)} 变身完成！</button>
    <div style="height:12px"></div><div id="remixFeedback"></div>`;
  $$("#remixSources .remixSource").forEach(b => b.onclick = () => {
    source = sources[+b.dataset.i];
    $$("#remixSources .remixSource").forEach(x => x.classList.toggle("sel", x === b));
    $("#remixArea").value = source.txt; sndSoft();
  });
  $$("#remixTools .remixTool").forEach(b => b.onclick = () => {
    target = b.dataset.tool;
    $$("#remixTools .remixTool").forEach(x => x.classList.toggle("sel", x === b)); sndSoft();
  });
  $("#remixGo").onclick = () => {
    if (!source) { toast("先选一句你自己的宝物～"); return; }
    if (!target) { toast("再选一件想用的法宝～"); return; }
    const text = $("#remixArea").value.trim(), tool = TOOLS.find(t => t.id === target), r = judge(text, target);
    if (r.tooShort) { $("#remixFeedback").innerHTML = `<div class="jCard"><div class="jTitle">已经开始变啦！</div><div class="jSay">再多写几个字，让新法宝有地方施展～</div></div>`; sndSoft(); return; }
    $("#remixFeedback").innerHTML = `<div class="jCard">
      <div class="jTop"><span class="jBuddy">${buddyMark(48)}</span><div><div class="jTitle">${r.hit ? "变身成功！" : "换了一种写法！"}</div><div class="jStars">${r.hit ? "✨✨✨" : "✨"}</div></div></div>
      <div class="jSay">${r.hit ? `检测到了「${tool.short}」！` : `这次还没检测到「${tool.short}」，但你已经真的动手改写了。`}</div>
      ${r.detail ? `<div class="jDetail">✅ ${esc(r.detail)}</div>` : ""}
      ${r.tips.map(t => `<div class="jTip ${t.type}">🎯 ${esc(t.text)}</div>`).join("")}
      <div style="height:10px"></div><button class="btn" id="remixSave">💎 收下这颗新宝物</button>
    </div>`;
    r.hit ? sndGood() : sndSoft();
    $("#remixSave").onclick = () => {
      if (saved) return; saved = true;
      S.gems.unshift({
        txt: text, tool: target, from: "宝物变身·" + source.from, d: todayStr(), stars: r.hit ? 3 : 1,
        kind: "remix", prompt: `把原句换成「${tool.short}」写法`, sourceTxt: source.txt
      });
      S.remixes.unshift({ from: source.from, tool: target, d: todayStr(), hit: r.hit });
      save(); bump("gems"); addCoins(r.hit ? 15 : 8); logStudyEvent("writing","宝物变身",tool.short);
      if (r.hit) confetti(12);
      toast("💎 新写法已经收进宝库！", 1800);
      setTimeout(() => { navStack = [renderGems]; renderGems(); }, 500);
    };
  };
  show("remix", "🔄 宝物变身");
}

/* ================= 周末作文（脚手架） ================= */
function renderEssayList() {
  const g = curGrade(), list = curEssays();
  $("#scr-essay").innerHTML = `
    <div class="card" style="text-align:center;padding:12px">
      <div style="font-size:15px;font-weight:800;color:#8a6a2a">✍️ ${g.label}周末作文</div>
      <div style="font-size:12px;color:#b0997a;margin-top:2px">一段一段来，每段只回答一个问题——<b>流水账就是这样治好的</b>。</div>
    </div>
    ${buddyCompanion("不用一口气写完。我陪你一段一段拼成完整作文。", "thinking", "essayBuddy")}
    ${list.map((e, i) => {
      const es = S.essays[e.id];
      const n = es ? (es.paras || []).filter(x => x && x.trim()).length : 0;
      const badge = es && es.reviewed ? "💌 " + "⭐".repeat(es.score || 0) : es && es.done ? "⏳ 等家长看" : "";
      return `<div class="card toolCard" data-i="${i}">
        <span class="toolIcon">${e.icon}</span>
        <span class="toolName">${e.title}<span class="toolSub">${e.term} · ${n ? "已写 " + n + "/" + e.outline.length + " 段" : e.hook}${badge ? "　" + badge : ""}</span></span>
        <span style="font-size:20px;color:#d9a441">▶</span>
      </div>`;
    }).join("")}`;
  $$("#scr-essay .toolCard").forEach(c => c.onclick = () => go(() => renderEssayWrite(list[+c.dataset.i])));
  bindBuddyCompanion("essayBuddy", ["先选一个最有话说的题目。", "宝库里的句子都能带进作文。", "写累了就保存草稿，下次我还在这里等你。"]);
  show("essay", `✍️ ${g.short}周末作文`);
}

function renderEssayWrite(e) {
  if (!S.essays[e.id]) S.essays[e.id] = { paras: e.outline.map(() => ""), done: false, score: 0, reviewed: false, comment: "" };
  const es = S.essays[e.id];
  const targetTools = new Set((e.check||[]).flatMap(x => {
    const s=String(x); return [s.includes("比喻")&&"simile",s.includes("五感")&&"sense",(s.includes("动作")||s.includes("过程"))&&"action",(s.includes("心理")||s.includes("心情")||s.includes("想法"))&&"heart",(s.includes("环境")||s.includes("画面")||s.includes("变化"))&&"scene",s.includes("对话")&&"dialogue"].filter(Boolean);
  }));
  const gemPool = S.gems.map((g,i)=>({g,i,match:targetTools.has(g.tool)})).sort((a,b)=>(b.match-a.match)-(isAiGem(a.g)-isAiGem(b.g))).slice(0,6);
  $("#scr-essayWrite").innerHTML = `
    <div class="card" style="text-align:center;padding:12px">
      <div style="font-size:34px">${e.icon}</div>
      <div style="font-size:17px;font-weight:800;color:#7a5a2a">${e.title}</div>
      <div style="font-size:12px;color:#b0997a;margin-top:3px">${esc(e.hook)}</div>
    </div>
    ${buddyCompanion("我陪你守着草稿。每写完一段，我们就前进一步。", "thinking", "essayWriteBuddy")}
    ${es.reviewed && es.comment ? `<div class="cmtCard">
      <div class="ct">💌 爸爸妈妈的评语　${"⭐".repeat(es.score || 0)}</div>
      <div class="cb">${esc(es.comment)}</div>
    </div>` : es.done ? `<div class="cmtCard" style="background:#f7ecd5;border-color:#e5d2ae">
      <div class="ct" style="color:#a08a6a">⏳ 已交稿，等爸爸妈妈看</div>
      <div class="cb" style="font-size:13px">拿给他们看一眼吧——他们读完给你写评语，你还能再拿 2 张转盘券。</div>
    </div>` : ""}
    ${gemPool.length ? `<div class="card" style="padding:12px">
      <div style="font-size:13px;font-weight:700;color:#8a6a2a;margin-bottom:3px">💎 从你的宝库里挑素材：白白优先选了更合适的</div>
      <div style="font-size:11px;color:#a18b68;margin-bottom:7px">优先匹配这篇作文要用的法宝；点一下，再选择放进哪一段。</div>
      ${gemPool.map(({g}, i) => `<div class="gem" style="margin-bottom:6px;padding:8px 10px;cursor:pointer" data-g="${i}">
        <div class="gemTxt" style="font-size:13px">${targetTools.has(g.tool)?`<span class="gemTag">🐾 适合这篇</span> `:""}${isAiGem(g) ? `<span class="gemTag ai">✨ AI 参考·非原创</span><br>` : ""}${esc(g.txt.slice(0, 40))}${g.txt.length > 40 ? "…" : ""}</div>
      </div>`).join("")}
    </div>` : ""}
    ${e.outline.map((o, i) => `
      <div class="card" style="padding:13px">
        <div style="font-size:14px;font-weight:800;color:#8a5a2a">${i + 1}. ${o.s}</div>
        <div style="font-size:13px;color:#6a5a42;margin:4px 0 6px;line-height:1.6">${esc(o.ask)}</div>
        ${o.tip ? `<div style="font-size:12px;color:#8a9a6a;background:#f0f6e8;border-radius:8px;padding:5px 8px;margin-bottom:6px">💡 ${esc(o.tip)}</div>` : ""}
        <textarea class="eArea" data-i="${i}" placeholder="写这一段……" style="width:100%;min-height:70px;border:2px solid #e5d2ae;border-radius:12px;padding:10px;font-size:15px;line-height:1.7;font-family:inherit;resize:none;outline:none;background:#fffdf7;color:#4a3c28;user-select:text;-webkit-user-select:text">${esc(es.paras[i] || "")}</textarea>
      </div>`).join("")}
    <div class="card" style="padding:13px">
      <div style="font-size:14px;font-weight:800;color:#8a5a2a;margin-bottom:6px">✅ 交稿前自己检查一遍</div>
      ${e.check.map(c => `<div style="font-size:13px;color:#6a5a42;padding:3px 0">☐ ${esc(c)}</div>`).join("")}
    </div>
    <button class="btn" id="eSave">💾 保存草稿</button>
    <div style="height:8px"></div>
    <button class="btn ghost" id="eDone">📄 写完了，交给爸爸妈妈看</button>`;

  $$("#scr-essayWrite .eArea").forEach(t => {
    t.oninput = () => { es.paras[+t.dataset.i] = t.value; save(); const done = es.paras.filter(x => x && x.trim()).length; const small = $("#essayWriteBuddy small"); if (small) small.textContent = done ? `已经点亮 ${done}/${e.outline.length} 段，我一直陪着你。` : "我陪你守着草稿。每写完一段，我们就前进一步。"; };
  });
  bindBuddyCompanion("essayWriteBuddy", ["先写眼前这一段，后面的等会儿再想。", "写累了就点保存，草稿不会跑掉。", "需要素材时，去上面搬一件自己的宝物。"]);
  $$("#scr-essayWrite [data-g]").forEach(c => {
    c.onclick = () => {
      const txt = gemPool[+c.dataset.g].g.txt;
      const areas = $$("#scr-essayWrite .eArea");
      const target = areas.find(a => document.activeElement === a) || areas.find(a => !a.value.trim()) || areas[0];
      target.value = (target.value ? target.value + "\n" : "") + txt;
      target.dispatchEvent(new Event("input"));
      sndCoin(); toast("💎 宝物已放进段落里", 1400);
    };
  });
  $("#eSave").onclick = () => { save(); sndCoin(); toast("💾 草稿已保存", 1500); baibaiSpeak("草稿保存好啦，下次回来我还陪你接着写。"); };
  $("#eDone").onclick = () => {
    const written = es.paras.filter(x => x && x.trim()).length;
    if (written < e.outline.length) { toast("还有 " + (e.outline.length - written) + " 段没写完哦～"); return; }
    const full = es.paras.join("\n");
    const len = [...full].length;
    es.done = true; save(); logStudyEvent("essay","完成作文",e.title);
    confetti(); sndWin();
    addCoins(30);
    addTicket(2, "写完一篇作文");
    const essaySay = pick(BUDDY.praise);
    $("#scr-done").innerHTML = `
      <div id="doneStars">🏆</div>
      <div id="doneTitle">一整篇作文，写完了！</div>
      <div class="doneBuddyHero">${buddyAvatar("", 128)}</div>
      <div id="doneMsg">白白：「${esc(essaySay)}」<br>
        一共 <b>${len}</b> 个字，${e.outline.length} 段。<br><br>
        <b>把手机拿给爸爸妈妈看</b>，请他们读一遍——<br>然后你会拿到 <b>2 张转盘券</b> 🎟️</div>
      <div id="doneCoins">+30 🪙　+2 🎟️</div>
      <button class="btn" id="dBack">回营地</button>`;
    $("#dBack").onclick = () => { navStack = [renderHome]; renderHome(); $$(".tab").forEach(t => t.classList.toggle("on", t.dataset.tab === "home")); };
    baibaiSpeak(essaySay + " 一整篇作文写完啦！");
    show("done", "🏆 完成");
  };
  show("essayWrite", e.title);
}

/* ================= 家长后台 =================
 * 语文后台和英语最大的不同：必须有「作文批阅台」。
 * 系统只能判「用没用技巧」，「写得好不好」只有人能给——
 * 所以家长的评语不是可选项，是这个产品闭环的最后一环。
 */
const PARENT_PIN = "223826";
const PARENT_AUTH_KEY = "learningParentAuth_v1";
let parentOK = sessionStorage.getItem(PARENT_AUTH_KEY) === "1";

/* 题材统计：写人/写景/状物/写事/美食 各练了多少次 */
const GENRES = [["景", "写景"], ["物", "状物"], ["人", "写人"], ["事", "写事"], ["食", "美食"]];
function genreCount(g) {
  let n = 0;
  STOPS.forEach(s => {
    const st = stopS(s.id);
    s.quests.forEach((q, i) => { if (q.genre === g && st.done.includes(i)) n++; });
  });
  return n;
}
function genreTotal(g) {
  return STOPS.reduce((a, s) => a + s.quests.filter(q => q.genre === g).length, 0);
}

function renderParent() {
  const parentBack = `<a class="parentBackHub" href="https://nevergiveup0618.github.io/learning/?parent=1">← 返回统一家长中心</a>`;
  if (!parentOK) {
    $("#scr-parent").innerHTML = `
      ${parentBack}
      <div class="card" style="text-align:center;padding:24px 16px">
        <div style="font-size:32px">🔐</div>
        <div style="font-size:15px;font-weight:800;color:#8a6a2a;margin:8px 0">家长验证</div>
        <input id="pGate" type="password" inputmode="numeric" placeholder="● ● ● ● ● ●" maxlength="12"
          style="text-align:center;max-width:200px;letter-spacing:4px;font-size:18px;border:2px solid #e5d2ae;border-radius:14px;padding:10px;background:#fffdf7;color:#4a3c28;outline:none;user-select:text;-webkit-user-select:text">
        <div style="height:12px"></div>
        <button class="btn small" id="pGo">进入</button>
        <div id="pMsg" style="font-size:12px;color:#b0997a;margin-top:10px">这里是爸爸妈妈的地方，小朋友先去寻宝吧～</div>
      </div>`;
    const tryIn = () => {
      if ($("#pGate").value.trim() === PARENT_PIN) { parentOK = true; sessionStorage.setItem(PARENT_AUTH_KEY,"1"); sndCoin(); renderParent(); }
      else { $("#pMsg").textContent = "密码不对哦～"; $("#pGate").value = ""; }
    };
    $("#pGo").onclick = tryIn;
    $("#pGate").onkeydown = e => { if (e.key === "Enter") tryIn(); };
    show("parent", "🔐 家长设置");
    return;
  }
  const w = loadWallet();
  const tot = ownGems().length;
  const days = Object.keys(S.checkins).length;
  const pending = allEssaysAcrossGrades().filter(e => { const es = S.essays[e.id]; return es && es.done && !es.reviewed; }).length;
  $("#scr-parent").innerHTML = `
    ${parentBack}
    ${pending ? `<div class="card" style="background:#fff3d6;text-align:center;padding:12px" id="pendBanner">
      <div style="font-size:15px;font-weight:800;color:#c07a2c">✍️ 有 ${pending} 篇作文等你批阅！</div>
      <div style="font-size:12px;color:#a08a6a;margin-top:2px">她写完了，正等着你的评语——点我去看</div>
    </div>` : ""}

    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">📊 训练总览</div>
      <div class="parentStats">
        <div><b>${tot}</b><small>原创句子</small></div>
        <div><b>${Object.keys(S.essays).filter(id => (S.essays[id].paras || []).some(p => p && p.trim())).length}</b><small>作文</small></div>
        <div><b>${pending}</b><small>待批阅</small></div>
      </div>
      <div style="font-size:10px;color:#b0997a;text-align:center;margin-top:7px">寻宝 ${doneQuests()}/${totalQuests()} · 累计探险 ${days} 天</div>
      <div style="font-size:10px;color:#7b8f62;text-align:center;margin-top:4px">作文库已读 ${Object.keys(S.modelReads).length}/200 · 已保存挖空改写 ${Object.keys(S.modelDrafts).length} 篇</div>
    </div>

    <div class="card actRow" id="pReview">
      <span style="font-size:26px">🗂️</span>
      <span style="flex:1;font-size:15px;font-weight:800;color:#7a5a2a">孩子作品与批阅
        <span style="display:block;font-size:12px;color:#b0997a;font-weight:400">作文、阅读仿写、寻宝练笔和脑洞集中查看</span>
      </span>
      ${pending ? `<span style="background:#e8842d;color:#fff;border-radius:10px;padding:2px 8px;font-size:12px;font-weight:700">${pending}</span>` : `<span style="font-size:20px;color:#d9a441">▶</span>`}
    </div>

    <div class="card actRow" id="pReport">
      <span style="font-size:26px">📊</span>
      <span style="flex:1;font-size:15px;font-weight:800;color:#7a5a2a">学习报告
        <span style="display:block;font-size:12px;color:#b0997a;font-weight:400">阅读理解 · 五大题材 · 六件法宝 · 7天趋势</span>
      </span><span style="font-size:20px;color:#d9a441">▶</span>
    </div>

    <div class="card actRow" id="pGems">
      <span style="font-size:26px">💎</span>
      <span style="flex:1;font-size:15px;font-weight:800;color:#7a5a2a">宝库全览 / 导出
        <span style="display:block;font-size:12px;color:#b0997a;font-weight:400">${tot} 句她自己写的话，可以导出留存</span>
      </span><span style="font-size:20px;color:#d9a441">▶</span>
    </div>

    <div class="card actRow" id="pReward">
      <span style="font-size:26px">🎁</span>
      <span style="flex:1;font-size:15px;font-weight:800;color:#7a5a2a">奖励与钱包
        <span style="display:block;font-size:12px;color:#b0997a;font-weight:400">金币 ${w.coins} · 转盘券 ${w.tickets || 0}（与英语App互通）</span>
      </span><span style="font-size:20px;color:#d9a441">▶</span>
    </div>

    <div class="card actRow" id="pBackup">
      <span style="font-size:26px">💾</span>
      <span style="flex:1;font-size:15px;font-weight:800;color:#7a5a2a">备份与恢复
        <span style="display:block;font-size:12px;color:#b0997a;font-weight:400">她写的东西只存在这台手机里，务必备份</span>
      </span><span style="font-size:20px;color:#d9a441">▶</span>
    </div>

    <div class="card actRow" id="pTestMode" style="${S.testMode ? "background:#fff3d6" : ""}">
      <span style="font-size:26px">🧪</span>
      <span style="flex:1;font-size:15px;font-weight:800;color:#7a5a2a">测试模式
        <span style="display:block;font-size:12px;color:#b0997a;font-weight:400">${S.testMode ? "开启中：全部城市已解锁" : "你自己试玩用（解锁全部城市 + 造数据）"}</span>
      </span><span style="font-size:20px;color:#d9a441">▶</span>
    </div>

    <div class="card" style="font-size:12.5px;color:#6a5a42;line-height:1.9">
      <b style="color:#8a6a2a">这个后台最重要的一件事：</b><br>
      系统只能判断她<b>用没用某个技巧</b>（比喻、五感、动作分解……），<b>但「写得好不好」判不了，也不该判</b>。<br>
      但作文<b>写得好不好，只有人能给判断</b>。所以家长批阅仍是完整作文的<b>最后一环</b>：由你读、你打分、你写评语。AI 只在你手动点击后生成参考，不打星，也不会自动修改或提交。
    </div>`;

  if (pending) $("#pendBanner").onclick = () => go(renderReview);
  $("#pReview").onclick = () => go(renderReview);
  $("#pReport").onclick = () => go(renderReport);
  $("#pGems").onclick = () => go(renderGemsAdmin);
  $("#pReward").onclick = () => go(renderReward);
  $("#pBackup").onclick = () => go(renderBackup);
  $("#pTestMode").onclick = () => go(renderTestMode);
  show("parent", "🔐 家长后台");
}

/* ---------------- 🧪 测试模式 ----------------
 * 你得能造出任意状态才能验收：全部解锁、有金币、有待批阅的作文……
 */
function renderTestMode() {
  const w = loadWallet();
  $("#scr-test").innerHTML = `
    <div class="card" style="${S.testMode ? "background:#fff3d6" : ""}">
      <div class="actRow">
        <span style="font-size:26px">🧪</span>
        <span style="flex:1;font-size:15px;font-weight:800;color:#7a5a2a">测试模式
          <span style="display:block;font-size:12px;color:#b0997a;font-weight:400">${S.testMode ? `开启中：${STOPS.length} 座城市全部解锁` : "打开后可直接试玩全部内容，不受解锁限制"}</span>
        </span>
        <button class="btn small ${S.testMode ? "" : "ghost"}" id="tToggle">${S.testMode ? "已开启" : "已关闭"}</button>
      </div>
    </div>

    ${S.testMode ? `
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">工具箱</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn small ghost" id="tCoin">🪙 +1000 金币</button>
        <button class="btn small ghost" id="tTicket">🎟️ +5 转盘券</button>
        <button class="btn small ghost" id="tDaily">🔄 重置今日探险</button>
        <button class="btn small ghost" id="tEssay">✍️ 造一篇待批阅作文</button>
        <button class="btn small ghost" id="tGems">💎 造 5 件宝物</button>
        <button class="btn small ghost" id="tReset" style="color:#c04a4a">🗑️ 清空全部进度</button>
      </div>
      <div style="font-size:11px;color:#b0997a;margin-top:10px;line-height:1.7">
        「造一篇待批阅作文」会自动填好一篇，让你立刻验收<b>作文批阅台</b>的完整流程。<br>
        试玩完记得：先「清空全部进度」，再关掉测试模式。
      </div>
    </div>` : ""}

    <div class="card" style="font-size:12.5px;color:#6a5a42;line-height:1.9">
      <b style="color:#8a6a2a">现在的解锁规则（关掉测试模式后）：</b><br>
      三条路线的首站都开放 → <b>在一站完成 2 个写作任务，就解锁本路线下一座城</b>。<br>
      <span style="color:#b0997a">没有任何东西是用金币锁着的——金币只用来在英语App里扭蛋、买皮肤、喂宠物。</span>
    </div>`;

  $("#tToggle").onclick = () => {
    S.testMode = !S.testMode; save(); sndCoin();
    toast(S.testMode ? `🧪 测试模式已开启，${STOPS.length} 座城市全部解锁` : "✅ 已关闭，恢复正常闯关", 2200);
    renderTestMode();
  };
  if (S.testMode) {
    $("#tCoin").onclick = () => { addCoins(1000); toast("已加 1000 金币"); renderTestMode(); };
    $("#tTicket").onclick = () => { addTicket(5, "测试"); toast("已加 5 张转盘券"); renderTestMode(); };
    $("#tDaily").onclick = () => {
      S.daily = defState().daily; save();
      toast("🔄 今日探险已重置，可以重新做一遍", 2200); renderTestMode();
    };
    $("#tEssay").onclick = () => {
      const e = ESSAYS[0];
      S.essays[e.id] = {
        paras: [
          "如果你想看见会走路的山，那就去桂林。",
          "桂林的山像一个个绿色的大馒头，一个挨着一个，一直排到天边。江水绿得像一块翡翠。",
          "桂林米粉更绝。卤水浇上去「滋啦」一声，酸笋的香味直往鼻子里钻，我吸溜一大口，米粉滑得像要从舌头上逃走。",
          "来吧，我在漓江边等你。记得带上肚子。"
        ],
        done: true, score: 0, reviewed: false, comment: ""
      };
      save(); sndWin();
      toast("✍️ 已造一篇作文，去「作文批阅台」验收吧", 2600);
      renderTestMode();
    };
    $("#tGems").onclick = () => {
      ["桂林的山像一个个绿色的大馒头。", "卤水滋啦一声，香味直往鼻子里钻。", "我蹲下身，拨开草，把石头捏了起来。",
       "我的心怦怦直跳，手心全是汗。", "天灰蒙蒙的，风把头发吹得乱飞。"].forEach((t, i) => {
        S.gems.unshift({ txt: t, tool: ["simile", "sense", "action", "heart", "scene"][i], from: "测试", d: todayStr(), stars: 3 });
      });
      save(); toast("💎 已造 5 件宝物"); renderTestMode();
    };
    let armed = false;
    $("#tReset").onclick = () => {
      if (!armed) { armed = true; $("#tReset").textContent = "⚠️ 再点一次确认清空"; return; }
      const keep = S.testMode;
      S = defState(); S.testMode = keep; save();
      updateCoinBox(); sndWin();
      toast("已清空全部进度", 2000);
      renderTestMode();
    };
  }
  show("test", "🧪 测试模式");
}

/* ---------------- 🗂️ 孩子作品与批阅（家长统一工作台） ---------------- */
function gemKind(g) {
  if (g.kind) return g.kind;
  if (g.tool === "idea" || g.from === "脑洞") return "idea";
  if (String(g.from || "").startsWith("宝物变身")) return "remix";
  return "quest";
}
function gemKindName(k) { return ({ quest: "寻宝练笔", idea: "脑洞", remix: "宝物变身", reading: "阅读仿写" })[k] || "日常练笔"; }
function oldGemPrompt(g, k) {
  if (g.prompt) return g.prompt;
  if (k === "idea") return "脑洞题（早期记录未保存原题）";
  if (k === "remix") return "把旧句换一种写法（早期记录未保存原句）";
  if (k === "reading") return "读完短文后，模仿作者的一种表达方法";
  const t = TOOLS.find(x => x.id === g.tool);
  return `${g.from || "城市"}练笔 · ${t ? "练习「" + t.short + "」" : "原题未保存"}`;
}
let aiContexts = {};
function aiHash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
function deviceAiToken() { try { return localStorage.getItem(AI_DEVICE_TOKEN_KEY) || ""; } catch (e) { return ""; } }
function aiToken() {
  try { return sessionStorage.getItem(AI_TOKEN_KEY) || deviceAiToken(); } catch (e) { return deviceAiToken(); }
}
function aiList(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.map(x => typeof x === "string" ? x : (x.text || x.content || JSON.stringify(x))).filter(Boolean);
  return [String(v)];
}
function aiExamples(v) {
  if (!Array.isArray(v)) return [];
  return v.map((item, i) => {
    if (typeof item === "string") return { label: `参考写法 ${i + 1}`, text: item };
    item = item || {};
    return {
      label: String(item.label || item.focus || item.title || `参考写法 ${i + 1}`),
      text: String(item.text || item.suggestion || item.suggested || item.rewrite || item.content || "")
    };
  }).filter(x => x.text).slice(0, 3);
}
function normalizeAiReview(raw) {
  let x = raw;
  for (let i = 0; i < 3 && x && typeof x === "object"; i++) {
    const nested = x.review || x.result || x.data;
    if (!nested || nested === x) break;
    x = nested;
  }
  if (typeof x === "string") { try { x = JSON.parse(x); } catch (e) { x = { summary: x }; } }
  x = x || {};
  const rwRaw = x.rewrite || x.exampleRewrite || x.example || x["示范修改"] || {};
  const rw = typeof rwRaw === "string" ? { suggested: rwRaw } : rwRaw;
  const highlight = x.highlight && typeof x.highlight === "object" ? x.highlight : null;
  const highlights = highlight
    ? [`${highlight.quote ? `“${highlight.quote}”` : "原文亮点"}${highlight.reason ? `——${highlight.reason}` : ""}`]
    : aiList(x.highlights || x.strengths || x.goodPoints || x["亮点"] || x["写得好的地方"]);
  const rawChecks = x.checks || x.issues || x.possibleIssues || x["疑似需检查"] || x["需要检查"];
  const checks = Array.isArray(rawChecks)
    ? rawChecks.map(item => typeof item === "string" ? item : `${item.quote ? `“${item.quote}”` : "疑似问题"}${item.issue ? `——${item.issue}` : item.text || item.content || ""}`).filter(Boolean)
    : aiList(rawChecks);
  const rewrite = String(rw.suggestion || rw.suggested || rw.after || rw.rewrite || x.rewritten || x["建议句"] || "");
  const examples = aiExamples(x.examples || x.exampleSentences || x.rewriteExamples || rw.examples || rw.variants || x["参考例句"]);
  if (!examples.length && rewrite) examples.push({ label: "参考写法 1", text: rewrite });
  const out = {
    highlights,
    checks,
    suggestion: String(x.priorityTip || x.suggestion || x.prioritySuggestion || x.improvement || x["优先建议"] || x["修改建议"] || ""),
    original: String(rw.original || rw.before || x.original || x["原句"] || ""),
    rewrite,
    examples,
    summary: String(x.summary || x.content || x.message || x["总体参考"] || ""),
    commentDraft: String(x.parentCommentDraft || x.commentDraft || x.parentComment || x["家长评语草稿"] || "")
  };
  return out;
}
function aiResultHasContent(r) {
  return r && (r.highlights.length || r.checks.length || r.suggestion || r.rewrite || r.examples.length || r.summary || r.commentDraft);
}
function aiResultHtml(r) {
  return `<div class="aiResult">
    ${r.highlights.length ? `<div class="aiPart good"><b>🌟 原文亮点</b>${r.highlights.map(x => `<p>${esc(x)}</p>`).join("")}</div>` : ""}
    ${r.checks.length ? `<div class="aiPart check"><b>🔎 疑似需要检查</b>${r.checks.map(x => `<p>${esc(x)}</p>`).join("")}</div>` : ""}
    ${r.summary ? `<div class="aiPart"><b>💬 其他参考</b><p>${esc(r.summary)}</p></div>` : ""}
  </div>`;
}
function aiReviewKey(ctx) { return `${ctx.kind}:${ctx.id || "item"}:${aiHash(ctx.text)}`; }
function aiExampleInGems(key, text) {
  return S.gems.some(g => isAiGem(g) && g.aiReviewKey === key && g.txt === text);
}
function renderChildAiCoach(ctx) {
  const key = aiReviewKey(ctx), raw = S.aiReviews[key] && S.aiReviews[key].data, saved = raw ? normalizeAiReview(raw) : null;
  if (!saved || (!saved.suggestion && !saved.examples.length)) return "";
  return `<div class="card childAiCoach" data-child-ai-key="${key}">
    <div class="childAiHead"><span>${buddyMark(42)}</span><div><b>白白带回了 AI 灵感</b><small>没有分数，也不是标准答案</small></div></div>
    ${saved.suggestion ? `<div class="childAiTip"><b>🎯 这次只试一个小变化</b><p>${esc(saved.suggestion)}</p></div>` : ""}
    ${saved.examples.length ? `<div class="childAiExamples"><b>🌈 同一句话，可以有不同写法</b>${saved.examples.slice(0, 3).map((x, i) => {
      const inGems = aiExampleInGems(key, x.text);
      return `<div class="childAiExample"><span class="childAiNum">${i + 1}</span><div><small>${esc(x.label || `参考写法 ${i + 1}`)}</small><p>${esc(x.text)}</p></div><button class="btn small ghost childAiSave" data-ai-example="${i}" ${inGems ? "disabled" : ""}>${inGems ? "已收藏" : "💎 收进宝库"}</button></div>`;
    }).join("")}</div>` : ""}
    <div class="childAiNote">这些是 AI 灵感，不是你的原创。喜欢哪一种想法，可以收藏，再换成自己的说法。</div>
  </div>`;
}
function paintChildAiCoach(ctx, host) {
  if (!host || !host.isConnected) return;
  host.innerHTML = renderChildAiCoach(ctx);
  bindChildAiCoach(() => paintChildAiCoach(ctx, host));
}
function requestChildAiIdeas(ctx, host) {
  if (!host) return;
  const key = aiReviewKey(ctx), old = S.aiReviews[key] && S.aiReviews[key].data;
  if (old) {
    const ready = normalizeAiReview(old);
    if (ready.suggestion || ready.examples.length) { paintChildAiCoach(ctx, host); return; }
  }
  const token = deviceAiToken();
  if (!token) return;
  host.innerHTML = `<div class="childAiLoading">${buddyMark(32)} 白白正在找三种新灵感…</div>`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 85000);
  const payload = {
    reviewToken: token, type: ctx.kind, grade: "小学" + curGrade().label.slice(0, 3), title: ctx.title,
    prompt: ctx.prompt, text: ctx.text, content: ctx.text, essay: ctx.text,
    targetTechnique: ctx.target || "",
    requirements: "只给孩子一个不评价好坏、可以马上尝试的建议，并针对原句给三条不同参考写法。不打分，不挑错，不重写全文。"
  };
  const fail = (message, auth) => {
    clearTimeout(timer);
    if (auth) { try { localStorage.removeItem(AI_DEVICE_TOKEN_KEY); } catch (e) {} }
    if (!host.isConnected) return;
    host.innerHTML = `<div class="childAiOffline">${auth ? "AI 灵感需要爸爸妈妈在家长设置里重新开启。" : "AI 灵感暂时没赶上，前面白白的反馈照样有效。<button class=\"childAiRetry\">再找一次</button>"}</div>`;
    const retry = host.querySelector(".childAiRetry");
    if (retry) retry.onclick = () => requestChildAiIdeas(ctx, host);
  };
  fetch(AI_REVIEW_URL, {
    method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify(payload), credentials: "omit", signal: controller.signal
  }).then(async response => {
    let body;
    try { body = await response.json(); }
    catch (e) { fail("服务器返回内容无法读取", false); return; }
    if (!response.ok || body.ok === false) { fail(body.error || "服务暂时不可用", response.status === 401 || responseIsAuthError(body.error)); return; }
    clearTimeout(timer);
    const data = normalizeAiReview(body);
    if (!data.suggestion && !data.examples.length) { fail("AI 返回格式异常", false); return; }
    S.aiReviews[key] = { at: todayStr(), data }; save(); paintChildAiCoach(ctx, host);
  }).catch(error => fail(error && error.name === "AbortError" ? "请求超时" : "无法连接", false));
}
function bindChildAiCoach(refresh) {
  $$(".childAiCoach .childAiSave").forEach(button => button.onclick = () => {
    const box = button.closest(".childAiCoach"), key = box.dataset.childAiKey;
    const raw = S.aiReviews[key] && S.aiReviews[key].data, saved = raw ? normalizeAiReview(raw) : null;
    const example = saved && saved.examples[+button.dataset.aiExample];
    if (!example || aiExampleInGems(key, example.text)) { toast("这条灵感已经在宝库里啦"); return; }
    S.gems.unshift({
      txt: example.text, tool: "ai", from: "AI 灵感参考", d: todayStr(), stars: 0,
      kind: "ai-example", aiReviewKey: key, exampleIndex: +button.dataset.aiExample
    });
    save(); sndCoin(); toast("💎 已收藏为 AI 参考，不计原创任务", 2200); refresh();
  });
}
function aiCommentDraft(r) {
  if (r.commentDraft) return r.commentDraft;
  const a = r.highlights[0] ? `我很喜欢你写的这处：${r.highlights[0]}` : "我认真读完了你的作文，看见你把自己的想法写完整了。";
  return r.suggestion ? `${a}\n下次可以试试：${r.suggestion}` : a;
}
function renderAiPanel(ctx) {
  const key = aiReviewKey(ctx);
  aiContexts[key] = ctx;
  const raw = S.aiReviews[key] && S.aiReviews[key].data, saved = raw ? normalizeAiReview(raw) : null;
  const tokenReady = !!aiToken();
  const deviceReady = !!deviceAiToken();
  const tokenForm = `<div class="aiStatus">${saved ? "访问口令已过期，请重新输入。" : "第一次使用，请输入你设置的<b>家长访问口令</b>。"}它不会进入学习存档或备份。</div><input class="aiTokenInput" type="password" autocomplete="off" placeholder="48 位家长访问口令"><label class="aiRemember"><input class="aiRememberDevice" type="checkbox" checked> 在这台家庭设备开启“白白 AI 即时灵感”</label><button class="btn small aiSaveToken" data-ai-key="${key}" style="margin-top:9px">确认使用</button>`;
  const savedActions = `<div class="aiActions"><button class="btn small ghost aiGenerate" data-ai-key="${key}">重新生成</button>${ctx.allowComment ? `<button class="btn small ghost aiUseComment" data-ai-key="${key}">放入家长评语</button>` : ""}<button class="aiChangeToken" data-ai-key="${key}">更换访问口令</button></div>`;
  return `<div class="card aiRef" data-ai-card="${key}">
    <div class="aiTitle">✨ AI 批阅参考 <span>仅家长可见</span></div>
    ${saved ? `${aiResultHtml(saved)}${tokenReady ? savedActions : tokenForm}` : tokenReady ? `<div class="aiStatus">准备好后手动生成。只会发送本页的题目和原文，不发送姓名、学校、钱包或其他学习记录。</div><button class="btn small aiGenerate" data-ai-key="${key}" style="margin-top:9px">生成 AI 批阅参考</button><button class="aiChangeToken" data-ai-key="${key}">更换访问口令</button>` : tokenForm}
    ${deviceReady ? `<div class="aiChildState on">✅ 这台设备已开启：孩子点“让白白看看”会直接收到 AI 建议和三条例句。</div>` : tokenReady ? `<button class="btn small ghost aiEnableChild" style="margin-top:8px">在这台设备开启“白白 AI 即时灵感”</button>` : ""}
    <div class="aiSafe">🔒 DeepSeek API Key 始终保存在腾讯云函数。家长端只看亮点和疑似检查；优化建议与三条例句只在孩子点“让白白看看”后出现。孩子看不到口令、评分、疑似问题或家长评语草稿。</div>
  </div>`;
}
function requestAiReview(key, button, refresh) {
  const ctx = aiContexts[key], token = aiToken();
  if (!ctx || !token) { refresh(); return; }
  const pendingComment = $("#cmtArea") ? $("#cmtArea").value : null;
  const refreshView = () => {
    refresh();
    if (pendingComment !== null && $("#cmtArea")) $("#cmtArea").value = pendingComment;
  };
  const card = button.closest(".aiRef"), status = card.querySelector(".aiStatus");
  button.disabled = true; button.textContent = "正在认真阅读…";
  if (status) status.textContent = "正在通过安全中转生成参考，请稍等。";
  const payload = {
    reviewToken: token,
    type: ctx.kind, grade: "小学" + curGrade().label.slice(0, 3), title: ctx.title || "日常练笔",
    prompt: ctx.prompt || "", text: ctx.text, content: ctx.text, essay: ctx.text,
    targetTechnique: ctx.target || "", sourceText: ctx.sourceText || "",
    requirements: "给家长完整批阅参考；孩子端只展示一个不评价好坏的优化建议和三条不同参考写法。三条例句只改同一句，不重写全文；不打总分，不覆盖原文。"
  };
  const controller = new AbortController();
  let finished = false;
  const cleanup = () => {
    clearTimeout(timer);
  };
  const fail = (msg, code = 0) => {
    if (finished) return; finished = true;
    if (code === 401 || responseIsAuthError(msg)) { try { sessionStorage.removeItem(AI_TOKEN_KEY); localStorage.removeItem(AI_DEVICE_TOKEN_KEY); } catch (e) {} }
    cleanup(); toast("AI 批阅失败：" + msg, 3200);
    if (code === 401 || responseIsAuthError(msg)) refreshView();
    else { button.disabled = false; button.textContent = "重新尝试"; if (status) status.textContent = msg; }
  };
  const receive = body => {
    if (body.ok === false) { fail(body.error || "服务暂时不可用", body.httpStatus || 0); return; }
    const data = normalizeAiReview(body);
    if (!aiResultHasContent(data)) { fail("AI 返回了内容，但格式暂时无法识别"); return; }
    finished = true; cleanup(); S.aiReviews[key] = { at: todayStr(), data }; save(); refreshView();
  };
  const timer = setTimeout(() => controller.abort(), 85000);
  fetch(AI_REVIEW_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify(payload),
    credentials: "omit",
    signal: controller.signal
  }).then(async response => {
    let body;
    try { body = await response.json(); }
    catch (e) { fail("服务器返回内容无法读取", response.status); return; }
    if (!response.ok || body.ok === false) {
      fail(body.error || `服务暂时不可用（${response.status}）`, response.status);
      return;
    }
    receive(body);
  }).catch(error => {
    fail(error && error.name === "AbortError" ? "请求超时，请稍后再试" : "无法连接 AI 服务器，请检查网络后重试");
  });
}
function responseIsAuthError(msg) { return String(msg).includes("口令") || String(msg).includes("401"); }
function bindAiPanels(refresh) {
  $$(".aiSaveToken").forEach(b => b.onclick = () => {
    const card = b.closest(".aiRef"), input = card.querySelector(".aiTokenInput"), v = input.value.trim();
    if (!v) { toast("先输入家长访问口令"); return; }
    const pendingComment = $("#cmtArea") ? $("#cmtArea").value : null;
    try { sessionStorage.setItem(AI_TOKEN_KEY, v); } catch (e) {}
    if (card.querySelector(".aiRememberDevice") && card.querySelector(".aiRememberDevice").checked) {
      try { localStorage.setItem(AI_DEVICE_TOKEN_KEY, v); } catch (e) {}
    }
    refresh();
    if (pendingComment !== null && $("#cmtArea")) $("#cmtArea").value = pendingComment;
  });
  $$(".aiEnableChild").forEach(b => b.onclick = () => {
    const v = aiToken();
    if (!v) { toast("请先输入家长访问口令"); return; }
    try { localStorage.setItem(AI_DEVICE_TOKEN_KEY, v); } catch (e) {}
    const pendingComment = $("#cmtArea") ? $("#cmtArea").value : null;
    refresh(); if (pendingComment !== null && $("#cmtArea")) $("#cmtArea").value = pendingComment;
    toast("✅ 这台设备已开启白白 AI 即时灵感", 2200);
  });
  $$(".aiChangeToken").forEach(b => b.onclick = () => {
    const pendingComment = $("#cmtArea") ? $("#cmtArea").value : null;
    try { sessionStorage.removeItem(AI_TOKEN_KEY); localStorage.removeItem(AI_DEVICE_TOKEN_KEY); } catch (e) {}
    refresh();
    if (pendingComment !== null && $("#cmtArea")) $("#cmtArea").value = pendingComment;
  });
  $$(".aiGenerate").forEach(b => b.onclick = () => requestAiReview(b.dataset.aiKey, b, refresh));
  $$(".aiUseComment").forEach(b => b.onclick = () => {
    const raw = S.aiReviews[b.dataset.aiKey] && S.aiReviews[b.dataset.aiKey].data;
    const saved = raw ? normalizeAiReview(raw) : null, area = $("#cmtArea");
    if (!saved || !area) return;
    const draft = aiCommentDraft(saved);
    area.value = area.value.trim() ? area.value.trim() + "\n" + draft : draft;
    toast("已放入评语框，请读一遍再提交", 2200);
  });
}
function renderReview(filter = "all") {
  const written = allEssaysAcrossGrades().filter(e => { const es = S.essays[e.id]; return es && (es.paras || []).some(p => p && p.trim()); });
  const pending = written.filter(e => S.essays[e.id].done && !S.essays[e.id].reviewed);
  const gems = S.gems.map((g, i) => ({ g, i, k: gemKind(g) })).filter(x => !isAiGem(x.g));
  const filteredEssays = filter === "pending" ? pending : (filter === "all" || filter === "essay" ? written : []);
  const filteredGems = filter === "all" ? gems : gems.filter(x => x.k === filter);
  const modelWorks=Object.entries(S.modelDrafts).map(([id,d])=>({e:allModelsAcrossGrades().find(x=>x.id===id),d})).filter(x=>x.e);
  const filteredModels=filter==="all"||filter==="model"?modelWorks:[];
  const tabs = [
    ["all", "全部", written.length + gems.length + modelWorks.length], ["pending", "待批作文", pending.length],
    ["essay", "作文", written.length], ["quest", "寻宝练笔", gems.filter(x => x.k === "quest").length],
    ["reading", "阅读仿写", gems.filter(x => x.k === "reading").length], ["idea", "脑洞", gems.filter(x => x.k === "idea").length], ["remix", "宝物变身", gems.filter(x => x.k === "remix").length],["model","范文改写",modelWorks.length]
  ];
  $("#scr-review").innerHTML = `
    <div class="card" style="padding:12px;font-size:12.5px;color:#6a5a42;line-height:1.8">
      <b style="color:#8a6a2a">所有训练结果都在这里。</b>点开可看当时的题目、孩子原文、技巧检测和批阅区域。批作文时仍然是：先说一句真心喜欢的，再提一个可以改进的地方，<b>只提一个。</b>
    </div>
    <div class="workTabs">${tabs.map(t => `<button class="workTab ${filter === t[0] ? "on" : ""}" data-filter="${t[0]}">${t[1]} ${t[2]}</button>`).join("")}</div>
    ${filteredEssays.map(e => {
      const es = S.essays[e.id];
      const len = [...(es.paras || []).join("")].length;
      const st = es.reviewed ? "已批阅" : es.done ? "⏳ 等你批阅" : "草稿中";
      return `<div class="card actRow" data-e="${e.id}">
        <span style="font-size:26px">${e.icon}</span>
        <span style="flex:1;font-size:15px;font-weight:700;color:#7a5a2a">${e.title}
          <span style="display:block;font-size:12px;color:#b0997a;font-weight:400">${len} 字 · ${st}${es.reviewed ? "　" + "⭐".repeat(es.score || 0) : ""}</span>
        </span>
        <span style="font-size:20px;color:${es.done && !es.reviewed ? "#e8842d" : "#d9a441"}">▶</span>
      </div>`;
    }).join("")}
    ${filteredGems.map(({ g, i, k }) => {
      const t = TOOLS.find(x => x.id === g.tool);
      return `<div class="card workItem" data-g="${i}">
        <div class="workTop"><span class="workType ${k}">${gemKindName(k)}</span><b style="font-size:13px;color:#7a5a2a">${esc(g.from || "练笔")}</b><span class="workDate">${esc(g.d || "")}</span></div>
        <div class="workPrompt">题目：${esc(oldGemPrompt(g, k))}</div>
        <div class="workText">${esc(g.txt)}</div>
        <div class="workMeta">${t ? t.icon + " 目标法宝：" + t.short : "自由表达"}　·　点开查看完整记录和批阅区</div>
      </div>`;
    }).join("")}
    ${filteredModels.map(({e,d})=>{const text=d.ownText||d.text||"",kind=d.ownText?"按逻辑原创":"范文改写";return `<div class="card workItem" data-model-work="${e.id}"><div class="workTop"><span class="workType reading">${kind}</span><b style="font-size:13px;color:#7a5a2a">${esc(e.title)}</b><span class="workDate">${esc(d.d||"")}</span></div><div class="workPrompt">${d.ownText?"只参考了四步逻辑，正文由孩子自己写":"参考了作文库的结构，替换成自己的内容"}</div><div class="workText">${esc(text.slice(0,120))}${text.length>120?"…":""}</div><div class="workMeta">${[...text].length} 字 · 点开查看完整内容</div></div>`}).join("")}
    ${!filteredEssays.length && !filteredGems.length && !filteredModels.length ? `<div class="card" style="text-align:center;color:#b0997a;font-size:14px;padding:26px">这个分类还没有作品</div>` : ""}`;
  $$("#scr-review .workTab").forEach(b => b.onclick = () => renderReview(b.dataset.filter));
  $$("#scr-review .actRow").forEach(c => c.onclick = () => go(() => renderReviewOne(c.dataset.e)));
  $$("#scr-review .workItem").forEach(c => c.onclick = () => go(() => renderTrainingOne(+c.dataset.g)));
  $$("#scr-review [data-model-work]").forEach(c=>c.onclick=()=>go(()=>renderModelWork(c.dataset.modelWork)));
  show("review", "🗂️ 孩子作品与批阅");
}
function renderModelWork(id){
  const e=allModelsAcrossGrades().find(x=>x.id===id),d=S.modelDrafts[id];
  if(!e||!d){toast("这篇改写找不到了");goBack();return}
  $("#scr-reviewOne").innerHTML=`<div class="card"><div class="workTop"><span class="workType reading">${d.ownText?"按逻辑原创":"范文改写"}</span><b style="font-size:15px;color:#7a5a2a">${esc(e.title)}</b><span class="workDate">${esc(d.d||"")}</span></div><div class="sectionTitle">孩子保存的完整版本</div><div class="workText">${esc(d.ownText||d.text||"")}</div></div><div class="card" style="font-size:12px;line-height:1.8;color:#7a6b53"><b>查看时建议：</b>先找一处属于孩子自己的真实细节，再看哪些句子还保留了范文痕迹。一次只请她改一处，不要求整篇重写。</div>`;
  show("reviewOne","📚 范文改写");
}

function renderTrainingOne(index) {
  const g = S.gems[index];
  if (!g) { toast("这条记录找不到了"); goBack(); return; }
  const k = gemKind(g), t = TOOLS.find(x => x.id === g.tool);
  const result = t ? judge(g.txt, t.id) : null;
  $("#scr-reviewOne").innerHTML = `
    <div class="card" style="padding:14px">
      <div class="workTop"><span class="workType ${k}">${gemKindName(k)}</span><b style="font-size:15px;color:#7a5a2a">${esc(g.from || "练笔")}</b><span class="workDate">${esc(g.d || "")}</span></div>
      <div class="sectionTitle" style="margin:8px 0 5px">🎯 当时的题目</div>
      <div style="font-size:13px;line-height:1.75;color:#6a5a42;background:#f7ecd5;border-radius:11px;padding:10px">${esc(oldGemPrompt(g, k))}</div>
      ${g.sourceTxt ? `<div class="sectionTitle" style="margin:12px 0 5px">原来的句子</div><div style="font-size:13px;line-height:1.75;color:#8a765a">${esc(g.sourceTxt)}</div>` : ""}
    </div>
    <div class="card" style="padding:14px">
      <div class="sectionTitle" style="margin:0 0 6px">📄 孩子的原文</div>
      <div style="font-size:16px;line-height:1.95;color:#4a3c28;white-space:pre-wrap">${esc(g.txt)}</div>
      <div style="font-size:11px;color:#b0997a;margin-top:8px">${[...g.txt].length} 字 · ${t ? t.icon + " " + t.short : "自由表达"}</div>
    </div>
    <div class="card" style="padding:12px">
      <div class="sectionTitle" style="margin:0 0 6px">🔍 训练结果</div>
      ${k === "idea" ? `<div style="font-size:13px;color:#6a5a42;line-height:1.8">脑洞只记录“愿意写出来”，不检查技巧，也不挑毛病。</div>` : `<div style="font-size:13px;color:#6a5a42;line-height:1.8">目标：${t ? t.name : "自由表达"}<br>${result && result.hit ? "✅ 检测到目标技巧" : "○ 当时未检测到目标技巧，但原文仍被完整保留"}</div>`}
      <div style="font-size:10px;color:#b0997a;margin-top:6px">这里只记录训练事实，不代表写得好不好。</div>
    </div>
    ${renderAiPanel({ kind: k, id: `gem-${index}`, title: gemKindName(k), prompt: oldGemPrompt(g, k), text: g.txt, target: t ? t.short : "", sourceText: g.sourceTxt || "" })}`;
  bindAiPanels(() => renderTrainingOne(index));
  show("reviewOne", "🗂️ 训练详情");
}

function renderReviewOne(eid) {
  const e = allEssaysAcrossGrades().find(x => x.id === eid);
  const es = S.essays[eid];
  const full = (es.paras || []).join("\n");
  const len = [...full].length;
  /* 顺手告诉家长：系统检测到她用了哪些技巧（客观事实，供参考，不是评分） */
  const used = TOOLS.filter(t => judge(full, t.id).hit);

  $("#scr-reviewOne").innerHTML = `
    <div class="card" style="text-align:center;padding:12px">
      <div style="font-size:30px">${e.icon}</div>
      <div style="font-size:17px;font-weight:800;color:#7a5a2a">${e.title}</div>
      <div style="font-size:12px;color:#b0997a">${e.term} · ${len} 字 · ${(es.paras || []).filter(p => p && p.trim()).length} 段</div>
    </div>

    <div class="card" style="padding:14px">
      <div class="sectionTitle" style="margin:0 0 8px">📄 全文</div>
      ${(es.paras || []).map((p, i) => `
        <div style="margin-bottom:10px">
          <div style="font-size:12px;color:#b0997a;font-weight:700">${i + 1}. ${e.outline[i] ? e.outline[i].s : ""}</div>
          <div style="font-size:14.5px;line-height:1.9;color:#4a3c28;background:#fffdf7;border-radius:10px;padding:9px 11px;margin-top:3px;white-space:pre-wrap">${esc(p || "（这段空着）")}</div>
        </div>`).join("")}
    </div>

    <div class="card" style="padding:12px">
      <div class="sectionTitle" style="margin:0 0 6px">🔍 系统检测到的技巧（客观事实，仅供参考）</div>
      <div style="font-size:13px;color:#6a5a42;line-height:1.9">
        ${used.length ? used.map(t => `<span class="gemTag">${t.icon} ${t.short}</span>`).join(" ") : "<span style='color:#b0997a'>这篇里没检测到明显的技巧使用——可以在评语里点一个方向</span>"}
        <div style="font-size:11px;color:#b0997a;margin-top:6px">⚠️ 这只是「用没用」，不代表「写得好不好」。<b>好不好，只有你能判。</b></div>
      </div>
    </div>

    ${renderAiPanel({ kind: "essay", id: eid, title: e.title, prompt: e.outline.map(x => `${x.s}：${x.ask}`).join("；"), text: full, target: used.map(t => t.short).join("、"), allowComment: true })}

    <div class="card" style="padding:14px">
      <div class="sectionTitle" style="margin:0 0 8px">✍️ 你的批阅</div>
      <div style="font-size:12px;color:#b0997a;margin-bottom:6px">打个分（她会看到）</div>
      <div style="display:flex;gap:6px;margin-bottom:12px" id="scoreRow">
        ${[1, 2, 3, 4, 5].map(n => `<button class="btn small ${((es.score || 0) >= n) ? "" : "ghost"}" data-score="${n}" style="flex:1">⭐${n}</button>`).join("")}
      </div>
      <div style="font-size:12px;color:#b0997a;margin-bottom:4px">评语（她会在作文页看到你写的话）</div>
      <textarea id="cmtArea" placeholder="先说一句你真心喜欢的地方……再提一个可以改进的点，只提一个。"
        style="width:100%;min-height:100px;border:2px solid #e5d2ae;border-radius:12px;padding:10px;font-size:14px;line-height:1.8;font-family:inherit;resize:none;outline:none;background:#fffdf7;color:#4a3c28;user-select:text;-webkit-user-select:text">${esc(es.comment || "")}</textarea>
      <div style="height:10px"></div>
      <button class="btn" id="cmtSave">✅ 提交批阅（+ 发 2 张转盘券给她）</button>
    </div>`;

  bindAiPanels(() => renderReviewOne(eid));
  let score = es.score || 0;
  const paint = () => {
    $$("#scoreRow [data-score]").forEach(b => b.classList.toggle("ghost", +b.dataset.score > score));
  };
  $$("#scoreRow [data-score]").forEach(b => b.onclick = () => { score = +b.dataset.score; sndCoin(); paint(); });

  $("#cmtSave").onclick = () => {
    const c = $("#cmtArea").value.trim();
    if (!score) { toast("先给个分吧（1~5 星）"); return; }
    if (!c) { toast("写两句评语——这比分数重要得多"); return; }
    const first = !es.reviewed;
    es.score = score; es.comment = c; es.reviewed = true; es.reviewedAt = todayStr();
    save();
    if (first) { addTicket(2, "作文批阅完成"); addCoins(20); }
    confetti(); sndWin();
    toast("✅ 批阅完成！她打开作文时会看到你的评语", 3000);
    navStack = [renderReview]; renderReview();
  };
  show("reviewOne", "✍️ 批阅");
}

/* ---------------- 📊 学习报告 ---------------- */
function weekReportData() {
  const now=new Date(), monday=new Date(now); monday.setHours(12,0,0,0); monday.setDate(now.getDate()-((now.getDay()+6)%7));
  const keys=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");});
  const times=keys.map(k=>({k,t:timeFor(k),events:S.studyArchive[k]||[]}));
  const total=times.reduce((a,x)=>{a.reading+=x.t.reading;a.writing+=x.t.writing;a.essay+=x.t.essay;return a;},{reading:0,writing:0,essay:0});
  return { keys, times, total, events:times.flatMap(x=>x.events.map(e=>Object.assign({date:x.k},e))) };
}
function growthReportImage() {
  const d=weekReportData(), W=1080, H=1760, c=document.createElement("canvas"); c.width=W;c.height=H;
  const x=c.getContext("2d"), ink="#604a32", soft="#927b61", gold="#c68a34";
  const round=(a,b,w,h,r,fill)=>{x.beginPath();x.moveTo(a+r,b);x.lineTo(a+w-r,b);x.quadraticCurveTo(a+w,b,a+w,b+r);x.lineTo(a+w,b+h-r);x.quadraticCurveTo(a+w,b+h,a+w-r,b+h);x.lineTo(a+r,b+h);x.quadraticCurveTo(a,b+h,a,b+h-r);x.lineTo(a,b+r);x.quadraticCurveTo(a,b,a+r,b);x.closePath();x.fillStyle=fill;x.fill();};
  const txt=(s,a,b,size=30,color=ink,weight=500)=>{x.font=`${weight} ${size}px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif`;x.fillStyle=color;x.fillText(s,a,b);};
  const wrap=(s,a,b,max,size=27,color=ink,lh=42,weight=500)=>{x.font=`${weight} ${size}px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif`;x.fillStyle=color;let line="",y=b;for(const ch of String(s)){if(x.measureText(line+ch).width>max){x.fillText(line,a,y);line=ch;y+=lh;}else line+=ch;}if(line)x.fillText(line,a,y);return y;};
  const grad=x.createLinearGradient(0,0,W,H);grad.addColorStop(0,"#fff8e8");grad.addColorStop(.55,"#f8f0dc");grad.addColorStop(1,"#eee5ff");x.fillStyle=grad;x.fillRect(0,0,W,H);
  txt("白白陪伴的语文成长周报",70,110,54,"#76532f",800);txt(`${d.keys[0]}  —  ${d.keys[6]}`,72,162,27,soft,500);
  round(60,205,960,260,34,"rgba(255,255,255,.88)");txt("本周有效学习时长",96,260,34,gold,800);
  const boxes=[["📖 阅读",d.total.reading],["✏️ 写作训练",d.total.writing],["📝 完整作文",d.total.essay]];
  boxes.forEach((v,i)=>{const a=90+i*315;round(a,292,275,130,24,"#fff9ee");txt(v[0],a+24,337,27,soft,700);txt(fmtTime(v[1]),a+24,390,40,"#8b6333",800);});
  txt(`本周合计  ${fmtTime(d.total.reading+d.total.writing+d.total.essay)}`,745,447,27,gold,800);
  round(60,500,960,570,34,"rgba(255,255,255,.88)");txt("每日学习档案",96,558,34,gold,800);
  d.times.forEach((v,i)=>{const y=610+i*62,total=v.t.reading+v.t.writing+v.t.essay;txt(v.k.slice(5),96,y,25,ink,700);txt(`阅读 ${fmtTime(v.t.reading)} · 写作 ${fmtTime(v.t.writing)} · 作文 ${fmtTime(v.t.essay)}`,220,y,23,soft,500);txt(fmtTime(total),890,y,23,gold,700);if(v.events.length)wrap(v.events.map(e=>e.type+"《"+e.title+"》").join(" · "),220,y+30,700,20,"#76634e",28,500);});
  round(60,1110,960,460,34,"rgba(255,255,255,.88)");txt("这一周的成长",96,1170,34,gold,800);
  const finished=READINGS.filter(r=>readingS(r.id).done).length, imitated=READINGS.filter(r=>readingS(r.id).imitated).length;
  txt(`读完原创短文  ${finished}/${READINGS.length} 篇`,96,1230,29,ink,700);txt(`阅读仿写  ${imitated} 次`,570,1230,29,ink,700);
  txt(`写作法宝使用  ${TOOLS.filter(t=>toolS(t.id).used).length}/6 种`,96,1290,29,ink,700);txt(`原创宝库  ${ownGems().length} 句`,570,1290,29,ink,700);
  txt(`累计探险  ${Object.keys(S.checkins||{}).length} 天`,96,1350,29,ink,700);txt(`城市纪念章  ${stampCount()}/16`,570,1350,29,ink,700);
  const recent=d.events.slice(-5).reverse();txt("本周完成",96,1415,26,soft,700);wrap(recent.length?recent.map(e=>`${e.date.slice(5)} ${e.type}《${e.title}》`).join("　"):`这一周还没有完成记录，慢慢来就好。`,96,1460,850,24,ink,36,500);
  txt("记录成长，不排名，也不和别人比较。",70,1660,27,"#8b779f",700);txt("寻宝作文记 · 白白陪你慢慢写",70,1712,23,soft,500);
  return c.toDataURL("image/png");
}
function renderReport() {
  const byTool = TOOLS.map(t => ({ t, n: S.gems.filter(g => g.tool === t.id).length }));
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5);
    const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    days.push({ k, lb: "日一二三四五六"[d.getDay()], n: ownGems().filter(g => g.d === k).length });
  }
  const maxN = Math.max(3, ...days.map(d => d.n));
  const remixes = S.remixes || [], remixHits = remixes.filter(x => x.hit).length;
  const todayTime=timeFor(todayStr());
  const now=new Date(), monday=new Date(now); monday.setDate(now.getDate()-((now.getDay()+6)%7));
  const weekKeys=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");});
  const weekTime=weekKeys.reduce((a,k)=>{const t=timeFor(k);a.reading+=t.reading;a.writing+=t.writing;a.essay+=t.essay;a.pinyin+=t.pinyin||0;a.hanzi+=t.hanzi||0;a.rhetoric+=t.rhetoric||0;a.sentence+=t.sentence||0;a.classics+=t.classics||0;a.mock+=t.mock||0;return a;},{reading:0,writing:0,essay:0,pinyin:0,hanzi:0,rhetoric:0,sentence:0,classics:0,mock:0});
  const weekEvents=weekKeys.flatMap(k=>(S.studyArchive[k]||[]).map(e=>Object.assign({date:k},e)));
  const recentArchive=Array.from({length:7},(_,i)=>{const d=new Date(Date.now()-i*864e5),k=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");return{k,time:timeFor(k),events:S.studyArchive[k]||[]};});
  const skillNames={detail:"信息提取",infer:"原因推断",vocab:"联系上下文解词",rhetoric:"修辞手法赏析",main:"中心理解"};
  $("#scr-report").innerHTML = `
    <div class="card" style="text-align:center">
      <div class="sectionTitle" style="margin:0 0 6px">🖼️ 留住这一周的进步</div>
      <div style="font-size:11px;color:#9a8667;line-height:1.6;margin-bottom:9px">生成图片后直接长按保存到相册，适合发微信，不上传任何学习数据。</div>
      <button class="btn" id="makeWeekImage">生成本周成长图片</button>
      <div id="weekImageBox"></div>
    </div>
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">⏱️ 有效学习时长</div>
      <div style="font-size:11px;color:#9a8667;line-height:1.6;margin-bottom:8px">只统计页面在前台且最近有点击、答题或输入的时间；放着不动不会一直计时。</div>
      <div class="passportStats"><div><b>${fmtTime(todayTime.reading)}</b><small>今日阅读</small></div><div><b>${fmtTime(todayTime.writing)}</b><small>今日写作训练</small></div><div><b>${fmtTime(todayTime.essay)}</b><small>今日完整作文</small></div></div>
      <div class="sectionTitle" style="font-size:12px;margin-top:10px">本周各模块时长</div>
      ${[["⚡","10分钟模考",weekTime.mock],["🛠️","句式工坊",weekTime.sentence],["📜","古诗积累",weekTime.classics],["📝","生字过关",weekTime.hanzi],["✨","修辞道场",weekTime.rhetoric],["📖","阅读探险",weekTime.reading],["🔤","拼音闯关",weekTime.pinyin],["✏️","写作训练",weekTime.writing],["📝","完整作文",weekTime.essay]].map(x=>`<div class="taskRow"><span class="tIcon">${x[0]}</span><span class="tName">${x[1]}</span><span class="tProg">${fmtTime(x[2])}</span></div>`).join("")}
      <div style="text-align:right;font-size:12px;color:#7a5a2a;margin-top:8px"><b>本周合计：${fmtTime(weekTime.mock+weekTime.sentence+weekTime.classics+weekTime.reading+weekTime.hanzi+weekTime.rhetoric+weekTime.pinyin+weekTime.writing+weekTime.essay)}</b></div>
      <div style="font-size:12px;color:#7a5a2a;margin-top:6px">🛠️ ${curGrade().short}句式工坊：已通过 <b>${stMastered()}/${curSentence().length}</b> 关 · 错题本还剩 <b>${stWrongList().length}</b> 道</div>
      <div style="font-size:12px;color:#7a5a2a;margin-top:4px">📜 ${curGrade().short}古诗积累：已通过 <b>${clMastered()}/${curClassics().length}</b> 关 · 错题本还剩 <b>${clWrongList().length}</b> 道</div>
      <div style="font-size:12px;color:#7a5a2a;margin-top:4px">⚡ 10分钟模考：累计完成 <b>${(S.mocks||[]).length}</b> 次${(S.mocks||[]).length?` · 最近 <b>${S.mocks[S.mocks.length-1].score}/${S.mocks[S.mocks.length-1].total}</b>`:""}</div>
      <div style="font-size:12px;color:#7a5a2a;margin-top:4px">📝 ${curGrade().short}生字过关：已通过 <b>${hzMastered()}/${curHanzi().length}</b> 单元 · 待复习生字 <b>${hzDueList().length}</b> 个</div>
      <div style="font-size:12px;color:#7a5a2a;margin-top:4px">✨ ${curGrade().short}修辞道场：已通过 <b>${rhMastered()}/${curRhetoric().length}</b> 关 · 错题本还剩 <b>${rhWrongList().length}</b> 道</div>
      <div style="font-size:12px;color:#7a5a2a;margin-top:4px">🔤 拼音闯关：已通过 <b>${pyMastered()}/${PINYIN_LEVELS.length}</b> 关 · 错题本还剩 <b>${pyWrongList().length}</b> 道</div>
    </div>
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">🗓️ 每日学习档案（最近7天）</div>
      ${recentArchive.map(x=>{const total=(x.time.mock||0)+(x.time.sentence||0)+(x.time.classics||0)+x.time.reading+x.time.hanzi+x.time.rhetoric+x.time.pinyin+x.time.writing+x.time.essay;return `<div style="padding:9px 0;border-bottom:1px dashed #eadcc3"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:12px;color:#795c32">${x.k}${x.k===todayStr()?" · 今天":""}</b><span style="font-size:11px;color:#a08a68">${fmtTime(total)}</span></div><div style="font-size:10px;color:#9a8667;margin-top:3px">模考 ${fmtTime(x.time.mock||0)} · 句式 ${fmtTime(x.time.sentence||0)} · 古诗 ${fmtTime(x.time.classics||0)} · 阅读 ${fmtTime(x.time.reading)} · 生字 ${fmtTime(x.time.hanzi)} · 修辞 ${fmtTime(x.time.rhetoric)} · 拼音 ${fmtTime(x.time.pinyin)} · 写作 ${fmtTime(x.time.writing)} · 作文 ${fmtTime(x.time.essay)}</div><div style="font-size:11px;color:#6d5b40;line-height:1.6;margin-top:3px">${x.events.length?x.events.map(e=>`${e.type}《${esc(e.title)}》`).join(" · "):"这天还没有完成记录"}</div></div>`;}).join("")}
    </div>
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">📅 本周学习档案</div>
      <div style="font-size:13px;color:#6a5a42;line-height:1.9">模考 <b>${weekEvents.filter(e=>e.module==='mock').length}</b> 次 · 句式工坊 <b>${weekEvents.filter(e=>e.module==='sentence').length}</b> 轮 · 古诗积累 <b>${weekEvents.filter(e=>e.module==='classics').length}</b> 轮 · 阅读 <b>${weekEvents.filter(e=>e.module==='reading').length}</b> 篇 · 生字 <b>${weekEvents.filter(e=>e.module==='hanzi').length}</b> 轮 · 修辞 <b>${weekEvents.filter(e=>e.module==='rhetoric').length}</b> 轮 · 拼音 <b>${weekEvents.filter(e=>e.module==='pinyin').length}</b> 轮 · 写作 <b>${weekEvents.filter(e=>e.module==='writing').length}</b> 次 · 作文 <b>${weekEvents.filter(e=>e.module==='essay').length}</b> 篇</div>
      <div style="margin-top:7px">${weekEvents.length?weekEvents.slice(-10).reverse().map(e=>`<div style="font-size:11px;color:#715e41;padding:5px 0;border-top:1px dashed #eadcc3">${e.date.slice(5)} · ${e.type}《${esc(e.title)}》</div>`).join(""):"<div style='font-size:11px;color:#a08a68'>本周还没有完成记录</div>"}</div>
      <div style="font-size:11px;color:#9a8667;margin-top:5px">档案记录完成过什么，不按时长或数量排名；用于家长了解孩子这一周把时间花在了哪里。</div>
    </div>
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">📖 阅读理解</div>
      <div style="font-size:13px;color:#6a5a42;line-height:1.9">完成原创短文 <b>${READINGS.filter(r=>readingS(r.id).done).length}/${READINGS.length}</b> 篇 · 回原文找依据 <b>${READINGS.reduce((n,r)=>n+(readingS(r.id).answers||0),0)}</b> 次 · 阅读仿写 <b>${READINGS.filter(r=>readingS(r.id).imitated).length}</b> 次</div>
      ${["detail","infer","vocab","rhetoric","main"].map(k=>{const s=S.readingStats[k]||{tries:0,right:0};return `<div class="taskRow"><span class="tName">${skillNames[k]}</span><span class="tProg">${s.tries?Math.round(s.right/s.tries*100)+"%":"还没记录"}</span></div>`;}).join("")}
      <div style="font-size:11px;color:#b0997a;margin-top:4px">阅读题只记录是否找到了文本依据，不按速度排名，也不评价孩子读得“好不好”。</div>
    </div>
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">📚 五大题材（小学作文就考这几类）</div>
      ${GENRES.map(([g, n]) => {
        const c = genreCount(g), t = genreTotal(g);
        return `<div class="careRow" style="display:flex;align-items:center;gap:8px;margin:6px 0">
          <span style="font-size:12px;color:#7a5a2a;font-weight:700;width:44px">${n}</span>
          <span style="flex:1;height:10px;background:#f0e6d4;border-radius:6px;overflow:hidden">
            <span style="display:block;height:100%;width:${t ? c / t * 100 : 0}%;background:linear-gradient(90deg,#ffd166,#e8a33d);border-radius:6px"></span>
          </span>
          <span style="font-size:11px;color:#b0997a;width:34px;text-align:right">${c}/${t}</span>
        </div>`;
      }).join("")}
      <div style="font-size:11px;color:#b0997a;margin-top:6px;line-height:1.6">每座城市都覆盖了这五类题材——<b>每走完一座城，五类题材都练一遍</b>。</div>
    </div>

    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">🧰 六件法宝（写作技巧）</div>
      ${byTool.map(x => `<div class="taskRow"><span class="tIcon">${x.t.icon}</span><span class="tName">${x.t.name}<span style="font-size:11px;color:#b0997a">　${x.t.short}</span></span><span class="tProg">${x.n ? "用过 " + x.n + " 次" : "还没用"}</span></div>`).join("")}
    </div>

    <div class="card">
      <div class="sectionTitle" style="margin:0 0 6px">📔 探险成长</div>
      <div style="font-size:13px;color:#6a5a42;line-height:1.8">累计探险 <b>${Object.keys(S.checkins || {}).length}</b> 天 · 城市纪念章 <b>${stampCount()}/16</b> · 路线勋章 <b>${medalCount()}/3</b></div>
      <div style="font-size:11px;color:#b0997a;margin-top:4px">不设断签惩罚；过去写下的每一天、每枚章和每件装备都永久保留。</div>
    </div>

    <div class="card">
      <div class="sectionTitle" style="margin:0 0 6px">🔄 迁移练习</div>
      <div style="font-size:13px;color:#6a5a42;line-height:1.8">把旧句换一种写法 <b>${remixes.length}</b> 次，其中 <b>${remixHits}</b> 次检测到了目标技巧。</div>
      <div style="font-size:11px;color:#b0997a;margin-top:4px">这里只统计“有没有使用技巧”，不评价改写得好不好。</div>
    </div>

    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">📈 最近 7 天写了多少句</div>
      <div style="display:flex;align-items:flex-end;gap:6px;height:96px">
        ${days.map(d => `<div style="flex:1;text-align:center">
          <div style="font-size:10px;color:#b0997a">${d.n || ""}</div>
          <div style="height:${Math.max(3, d.n / maxN * 66)}px;border-radius:6px 6px 0 0;background:${d.n ? "linear-gradient(180deg,#ffd166,#e8a33d)" : "#f0e6d4"}"></div>
          <div style="font-size:11px;color:#b0997a;margin-top:3px">${d.lb}</div>
        </div>`).join("")}
      </div>
    </div>

    <div class="card" style="font-size:12.5px;color:#6a5a42;line-height:1.9">
      <b style="color:#8a6a2a">怎么看这些数字：</b><br>
      ① <b>「写了多少句」比「写得多好」重要</b>——她抗拒写作，先看她愿不愿意动笔。<br>
      ② 哪个法宝「还没用」，就带她去做那个城市的对应任务。<br>
      ③ 题材条最短的那一类，就是她最不擅长的——但<b>别急着补短板</b>，先把她喜欢的写透。
    </div>`;
  $("#makeWeekImage").onclick=()=>{try{const src=growthReportImage();$("#weekImageBox").innerHTML=`<div style="font-size:12px;color:#7a5a2a;margin:12px 0 7px"><b>图片生成好了：</b>长按下图保存到相册或转发微信</div><img id="weekReportImage" src="${src}" alt="本周语文成长报告" style="width:100%;border-radius:16px;box-shadow:0 5px 18px rgba(91,65,34,.16)">`;toast("🖼️ 周报图片生成好了，长按保存");}catch(e){toast("图片生成失败，请换系统浏览器再试");}};
  show("report", "📊 学习报告");
}

/* ---------------- 💎 宝库全览 / 导出 ---------------- */
function renderGemsAdmin() {
  const gs = ownGems();
  $("#scr-gemsAdmin").innerHTML = `
    <div class="card" style="padding:12px;font-size:12.5px;color:#6a5a42;line-height:1.8">
      这 ${gs.length} 句话<b>全是她自己写的</b>。这是她的成长档案——<b>偶尔翻出来念给她听，比任何表扬都管用。</b>
    </div>
    <button class="btn" id="gExport">📋 全部复制（可以存到微信收藏）</button>
    <div style="height:12px"></div>
    ${gs.length ? gs.map(g => {
      const t = TOOLS.find(x => x.id === g.tool);
      return `<div class="gem">
        <div class="gemTxt">${esc(g.txt)}</div>
        <div class="gemMeta">
          <span><span class="gemTag">${t ? t.icon + " " + t.short : "💡 脑洞"}</span>　${esc(g.from)}</span>
          <span>${"⭐".repeat(g.stars || 1)}　${g.d}</span>
        </div>
      </div>`;
    }).join("") : `<div class="card" style="text-align:center;color:#b0997a;padding:26px">还没有宝物</div>`}`;
  $("#gExport").onclick = () => {
    const txt = gs.map(g => `【${g.from}】${g.txt}　（${g.d}）`).join("\n\n");
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast("✅ 已复制 " + gs.length + " 句")).catch(() => toast("复制失败，长按下面的文字手动复制"));
    else toast("这个浏览器不支持一键复制");
  };
  show("gemsAdmin", "💎 宝库全览");
}

/* ---------------- 🎁 奖励与钱包 ---------------- */
function renderReward() {
  const w = loadWallet();
  $("#scr-reward").innerHTML = `
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">🪙 共享钱包</div>
      <div style="display:flex;text-align:center">
        <div style="flex:1"><div style="font-size:24px;font-weight:800;color:#c08a2a">${w.coins}</div><div style="font-size:11px;color:#b0997a">金币</div></div>
        <div style="flex:1"><div style="font-size:24px;font-weight:800;color:#e8842d">${w.tickets || 0}</div><div style="font-size:11px;color:#b0997a">转盘券</div></div>
      </div>
      <div style="font-size:12px;color:#b0997a;margin-top:8px;line-height:1.7">
        <b>语文和英语共用同一份金币和转盘券</b>，喂同一只宠物。转盘在英语App的奖励屋里，一天只能转一次（要先完成当天的学习和复习）。
      </div>
    </div>
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 8px">🎁 手动发奖励</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn small ghost" id="rT1">🎟️ 发 1 张转盘券</button>
        <button class="btn small ghost" id="rC50">🪙 发 50 金币</button>
      </div>
      <div style="font-size:11px;color:#b0997a;margin-top:8px">她表现特别好的时候，可以手动奖励。</div>
    </div>
    <div class="card" style="font-size:12.5px;color:#6a5a42;line-height:1.9">
      <b style="color:#8a6a2a">语文这边她怎么赚奖励：</b><br>
      · 完成一个寻宝任务：金币（按星级）<br>
      · 写一个脑洞：金币（只看敢不敢写，不挑毛病）<br>
      · 完成今日探险（三件事）：20 金币 + 1 张转盘券<br>
      · <b>当天首次完成语文核心任务：额外 20 金币</b><br>
      · 任意两科达标：额外 1 张转盘券；三科达标：限定白白卡<br>
      · <b>写完一整篇作文：30 金币 + 2 张转盘券</b><br>
      · <b>你批阅完一篇作文：再 + 2 张转盘券</b>（所以她会催你看）
    </div>`;
  $("#rT1").onclick = () => { addTicket(1, "爸爸妈妈的奖励"); toast("已发 1 张转盘券"); renderReward(); };
  $("#rC50").onclick = () => { addCoins(50); toast("已发 50 金币"); renderReward(); };
  show("reward", "🎁 奖励与钱包");
}

/* ---------------- 💾 备份与恢复 ---------------- */
function exportCode() {
  try { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); } catch (e) { return ""; }
}
function importCode(code) {
  try {
    const obj = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!obj || !obj.gems) return false;
    S = Object.assign(defState(), obj);
    save(); return true;
  } catch (e) { return false; }
}
function renderBackup() {
  const code = exportCode();
  $("#scr-backup").innerHTML = `
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 6px">💾 备份</div>
      <div style="font-size:12px;color:#b0997a;margin-bottom:8px">
        她写的<b>每一句话</b>都只存在这台手机里。清缓存、换手机就全没了——<b>那是她的作品，丢了很伤人。</b>复制下面这串码存到微信收藏。
      </div>
      <textarea id="bkOut" readonly style="width:100%;height:80px;border:2px solid #e5d2ae;border-radius:12px;padding:8px;font-size:11px;background:#fffdf7;color:#6a5a42;resize:none">${esc(code)}</textarea>
      <div style="height:8px"></div>
      <button class="btn small" id="bkCopy">📋 复制备份码</button>
      <span style="font-size:11px;color:#b0997a;margin-left:8px">${(code.length / 1024).toFixed(1)} KB</span>
    </div>
    <div class="card">
      <div class="sectionTitle" style="margin:0 0 6px">📥 恢复</div>
      <div style="font-size:12px;color:#b0997a;margin-bottom:8px">粘贴备份码，会<b style="color:#c04a4a">覆盖</b>当前进度。</div>
      <textarea id="bkIn" placeholder="粘贴备份码……" style="width:100%;height:80px;border:2px solid #e5d2ae;border-radius:12px;padding:8px;font-size:11px;background:#fffdf7;color:#6a5a42;resize:none;user-select:text;-webkit-user-select:text"></textarea>
      <div style="height:8px"></div>
      <button class="btn small ghost" id="bkGo">📥 恢复</button>
    </div>`;
  $("#bkCopy").onclick = () => {
    const t = $("#bkOut"); t.select();
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => toast("✅ 已复制")).catch(() => toast("长按文字手动复制"));
  };
  let armed = false;
  $("#bkGo").onclick = () => {
    const v = $("#bkIn").value.trim();
    if (!v) { toast("先粘贴备份码"); return; }
    if (!armed) { armed = true; $("#bkGo").textContent = "⚠️ 会覆盖当前进度，再点确认"; return; }
    if (importCode(v)) { confetti(); sndWin(); toast("🎉 已恢复"); navStack = [renderHome]; renderHome(); }
    else { toast("备份码不对"); armed = false; $("#bkGo").textContent = "📥 恢复"; }
  };
  show("backup", "💾 备份与恢复");
}


/* ================= 🔤 拼音闯关（2026-09-02 新增） =================
 * 阅读和作文的地基。六关从「认声母」一路到「看拼音写词语 + 音序查字典」。
 * 刻意不做听音题：她主要在微信里打开，语音合成在国产安卓上不可靠，
 * 所以每道题都能只看不听地做出来。
 * =============================================================== */
const PY_ROUND = 10;            // 一轮 10 题
const PY_PASS = 8;              // 答对 8 题点亮这一关
function pyS(id) { if (!S.pinyin.levels[id]) S.pinyin.levels[id] = { best: 0, plays: 0, passed: false }; return S.pinyin.levels[id]; }
function pyUnlocked(i) {
  if (S.testMode || i === 0) return true;
  return pyS(PINYIN_LEVELS[i - 1].id).passed;    // 逐关解锁：地基没打牢就先别往上盖
}
function pyMastered() { return PINYIN_LEVELS.filter(l => pyS(l.id).passed).length; }
function pyWrongList() {
  return PINYIN_LEVELS.flatMap(l => l.quiz.filter(q => (S.pinyin.wrong[q.id] || 0) > 0).map(q => ({ q, lv: l })));
}

function renderPinyin() {
  const done = pyMastered(), wrong = pyWrongList();
  const nextLv = PINYIN_LEVELS.find((l, i) => pyUnlocked(i) && !pyS(l.id).passed) || PINYIN_LEVELS[0];
  $("#scr-pinyin").innerHTML = `
    <div class="card pyHero">
      <div style="display:flex;align-items:center;gap:12px">${buddyAvatar("", 74)}<div>
        <b style="font-size:18px;color:#7a5a2a">白白的拼音闯关</b>
        <div style="font-size:12px;color:#8d7a5c;line-height:1.6">拼音是阅读和作文的地基。六关从认声母，一直练到看拼音写词语、查字典。</div></div></div>
      <div class="readingStats"><span><b>${done}/${PINYIN_LEVELS.length}</b>关已过</span><span><b>${PINYIN_TOTAL}</b>道题</span><span><b>${wrong.length}</b>道错题待复习</span></div>
    </div>
    ${wrong.length ? `<div class="card nextPrize" id="pyReview"><div class="nextPrizeIcon">🔁</div><div style="flex:1"><b>先复习 ${Math.min(PY_ROUND, wrong.length)} 道错题</b><small>做错过的题会再来找你，直到做对为止</small></div><span>▶</span></div>` : ""}
    <div class="card nextPrize" id="pyNext"><div class="nextPrizeIcon">${nextLv.icon}</div><div style="flex:1"><b>接着闯：${nextLv.name}</b><small>${nextLv.sub}</small></div><span>▶</span></div>
    <div class="sectionTitle">📚 六关地图（从基础到高阶）</div>
    ${PINYIN_LEVELS.map((l, i) => {
      const st = pyS(l.id), open = pyUnlocked(i);
      return `<div class="card pyLevel ${open ? "" : "locked"} ${st.passed ? "passed" : ""}" ${open ? `data-lv="${l.id}"` : ""}>
        <div class="pyIco">${open ? l.icon : "🔒"}</div>
        <div style="flex:1;min-width:0">
          <b>第 ${i + 1} 关 · ${l.name}</b>
          <div class="pyLvSub">${esc(l.sub)}</div>
          <div class="pyLvMeta">${l.quiz.length} 题${st.plays ? ` · 练过 ${st.plays} 轮 · 最好 ${st.best}/${PY_ROUND}` : ""}${open ? "" : " · 先过上一关"}</div>
        </div>
        <span class="pyState">${st.passed ? "✓" : open ? "▶" : ""}</span></div>`;
    }).join("")}
    <div class="card" style="font-size:12px;color:#8d7a5c;line-height:1.7">
      💡 每一关先看一张「学一学」讲解卡，再练 ${PY_ROUND} 道题，答对 ${PY_PASS} 道就通关。<br>
      做错的题会自动进错题本，之后多出现几次 —— 不用专门去背。</div>`;
  $$("#scr-pinyin [data-lv]").forEach(c => c.onclick = () => {
    const l = PINYIN_LEVELS.find(x => x.id === c.dataset.lv);
    go(() => renderPinyinLevel(l), "pinyin");
  });
  $("#pyNext").onclick = () => go(() => renderPinyinLevel(nextLv), "pinyin");
  if ($("#pyReview")) $("#pyReview").onclick = () => go(() => startPinyinQuiz(null), "pinyin");
  show("pinyin", "🔤 拼音闯关");
}

function renderPinyinLevel(l) {
  const st = pyS(l.id);
  $("#scr-pinyinLevel").innerHTML = `
    <div class="card pyTeach">
      <div class="pyTeachHead"><span>${l.icon}</span><div><b>${esc(l.name)}</b><small>${esc(l.goal)}</small></div></div>
      <div class="pyTeachBody">${l.teach}</div>
    </div>
    <button class="btn" id="pyStart">✏️ 练一练（${PY_ROUND} 题）</button>
    <div style="height:10px"></div>
    <div class="card" style="font-size:12px;color:#8d7a5c;line-height:1.7">
      ${st.passed ? "这一关已经通过啦 ✓ 再练一轮也可以，答错的题会回到错题本。" : `答对 ${PY_PASS} 道就通关，通关后会解锁下一关。`}
      <br>想不起来随时点上面的讲解卡再看一遍 —— 看着答不算作弊。</div>`;
  $("#pyStart").onclick = () => go(() => startPinyinQuiz(l), "pinyin");
  show("pinyinLevel", l.icon + " " + l.name);
}

/* level 传 null 表示「错题复习模式」 */
function startPinyinQuiz(level) {
  const wrongPool = pyWrongList();
  let pool;
  if (!level) pool = shuffle(wrongPool).slice(0, PY_ROUND);
  else {
    const mine = level.quiz.slice();
    const bad = shuffle(mine.filter(q => (S.pinyin.wrong[q.id] || 0) > 0));   // 错过的先上
    const rest = shuffle(mine.filter(q => !(S.pinyin.wrong[q.id] > 0)));
    pool = bad.concat(rest).slice(0, PY_ROUND).map(q => ({ q, lv: level }));
  }
  if (!pool.length) { toast("这里暂时没有题"); return renderPinyin(); }
  const sess = { level, pool, i: 0, right: 0, wrongIds: [] };
  paintPinyinQuiz(sess);
}

function paintPinyinQuiz(sess) {
  if (sess.i >= sess.pool.length) return pinyinQuizDone(sess);
  const item = sess.pool[sess.i], q = item.q;
  let body = "";
  if (q.type === "choice") {
    body = `<div class="pyOpts">${q.options.map((o, i) => `<button class="pyOpt" data-i="${i}">${o}</button>`).join("")}</div>`;
  } else if (q.type === "write") {
    body = `<div class="pyWrite"><input id="pyIn" type="text" autocomplete="off" placeholder="在这里写汉字"><button class="btn" id="pyOk" style="width:auto;padding:12px 20px">确定</button></div>`;
  } else {
    body = `<div class="pySortPicked" id="pyPicked"><span class="pyPh">按顺序点下面的字</span></div>
      <div class="pySortPool">${q.items.map((x, i) => `<button class="pyChip" data-i="${i}">${esc(x)}</button>`).join("")}</div>
      <button class="btn ghost" id="pyUndo">↩️ 撤回一个</button>`;
  }
  $("#scr-pinyinQuiz").innerHTML = `
    <div class="pyBar"><i style="width:${sess.i / sess.pool.length * 100}%"></i></div>
    <div class="card pyQ" data-qid="${q.id}">
      <div class="pyQMeta"><span>${sess.level ? sess.level.icon + " " + esc(sess.level.name) : "🔁 错题复习"}</span><span>第 ${sess.i + 1}/${sess.pool.length} 题</span></div>
      <div class="pyQText">${q.q}</div>
      ${body}
      <div class="pyFb" id="pyFb"></div>
    </div>
    <button class="btn ghost hidden" id="pyNextQ">下一题 ›</button>`;
  show("pinyinQuiz", "✏️ 拼音练习");

  let answered = false, picked = [];
  const finish = (ok, mine) => {
    if (answered) return; answered = true;
    S.pinyin.rounds = (S.pinyin.rounds || 0) + 1;
    if (ok) {
      sess.right++;
      S.pinyin.right[q.id] = (S.pinyin.right[q.id] || 0) + 1;
      if (S.pinyin.wrong[q.id]) S.pinyin.wrong[q.id]--;   // 做对一次，错题本上减一
      addCoins(2);
    } else {
      sess.wrongIds.push(q.id);
      S.pinyin.wrong[q.id] = Math.min(3, (S.pinyin.wrong[q.id] || 0) + 1);
    }
    save();
    const fb = $("#pyFb");
    fb.className = `pyFb show ${ok ? "ok" : "no"}`;
    fb.innerHTML = `<b>${ok ? "答对了 🎉 +2 🪙" : "再看看 —— " + esc(mine)}</b><div class="pyWhy">${q.why}</div>`;
    $("#pyNextQ").classList.remove("hidden");
    $("#pyNextQ").onclick = () => { sess.i++; paintPinyinQuiz(sess); };
  };

  if (q.type === "choice") {
    $$("#scr-pinyinQuiz .pyOpt").forEach(b => b.onclick = () => {
      if (answered) return;
      const i = Number(b.dataset.i), ok = i === q.a;
      b.classList.add(ok ? "right" : "wrong");
      if (!ok) $$("#scr-pinyinQuiz .pyOpt")[q.a].classList.add("right");
      finish(ok, `正确答案是「${String(q.options[q.a]).replace(/<[^>]+>/g, "")}」`);
    });
  } else if (q.type === "write") {
    const submit = () => {
      if (answered) return;
      const v = $("#pyIn").value.trim().replace(/\s/g, "");
      if (!v) return;
      const ok = v === q.a;
      $("#pyIn").disabled = true; $("#pyOk").classList.add("hidden");
      finish(ok, `应该写「${q.a}」`);
    };
    $("#pyOk").onclick = submit;
    $("#pyIn").onkeydown = e => { if (e.key === "Enter") submit(); };
  } else {
    const paintPicked = () => {
      $("#pyPicked").innerHTML = picked.length ? picked.map(i => `<span class="pyChip on">${esc(q.items[i])}</span>`).join("") : '<span class="pyPh">按顺序点下面的字</span>';
      $$("#scr-pinyinQuiz .pySortPool .pyChip").forEach((c, i) => c.classList.toggle("used", picked.includes(i)));
    };
    $$("#scr-pinyinQuiz .pySortPool .pyChip").forEach(c => c.onclick = () => {
      if (answered) return;
      const i = Number(c.dataset.i);
      if (picked.includes(i)) return;
      picked.push(i); paintPicked();
      if (picked.length === q.items.length) {
        const mine = picked.map(k => q.items[k]);
        finish(mine.join("") === q.a.join(""), `正确顺序是 ${q.a.join(" → ")}`);
      }
    });
    $("#pyUndo").onclick = () => { if (answered) return; picked.pop(); paintPicked(); };
  }
}

function pinyinQuizDone(sess) {
  const total = sess.pool.length, right = sess.right;
  const passed = !!sess.level && right >= PY_PASS;
  let newlyPassed = false;
  if (sess.level) {
    const st = pyS(sess.level.id);
    st.plays++; st.best = Math.max(st.best || 0, right);
    if (passed && !st.passed) { st.passed = true; newlyPassed = true; }
  }
  save();
  if (newlyPassed) { addTicket(1, "拼音闯关通过一关"); grantChineseCard(); confetti(); sndWin(); }
  /* 走站内统一的每日闭环：计数 → 今日探险章（+20金币+1转盘券+连续记录）→ 三科均衡奖励 */
  bump("pinyin");
  logStudyEvent("pinyin", sess.level ? "闯关" : "错题复习", sess.level ? sess.level.name : "错题复习");
  const idx = sess.level ? PINYIN_LEVELS.indexOf(sess.level) : -1;
  const next = idx >= 0 ? PINYIN_LEVELS[idx + 1] : null;
  $("#scr-pinyinQuiz").innerHTML = `
    <div class="card" style="text-align:center">
      <div style="font-size:52px">${right >= PY_PASS ? "🏆" : "💪"}</div>
      <div style="font-size:20px;font-weight:800;color:#7a5a2a;margin:6px 0">这一轮答对 ${right}/${total}</div>
      <div style="font-size:13px;color:#8d7a5c;line-height:1.75">
        ${newlyPassed ? `<b>「${esc(sess.level.name)}」通关！</b>+1 🎡 转盘券${next ? `，下一关「${esc(next.name)}」已经解锁。` : "，六关全部走完啦，真厉害。"}`
          : right >= PY_PASS ? "又稳稳过了一轮 ✓" : `答对 ${PY_PASS} 道就能通关，再来一轮就好 —— 错的题白白都记下了。`}
        ${sess.wrongIds.length ? `<br>这一轮有 ${sess.wrongIds.length} 道进了错题本，下次会再见到它们。` : ""}
        <br><span style="color:#a08b67">做对 ${right} 道 · 每道 +2 🪙${newlyPassed ? " · 通关 +1 🎡" : ""}${S.daily.bonus ? " · 今日探险章已到手" : ""}</span>
      </div>
      <div style="height:14px"></div>
      <button class="btn" id="pyAgain">再练一轮</button>
      <div style="height:8px"></div>
      ${next && newlyPassed ? `<button class="btn ghost" id="pyGoNext">去第 ${idx + 2} 关：${esc(next.name)} ›</button><div style="height:8px"></div>` : ""}
      <button class="btn ghost" id="pyBackHome">返回拼音闯关</button>
    </div>`;
  show("pinyinQuiz", "🎉 这一轮结束");
  $("#pyAgain").onclick = () => startPinyinQuiz(sess.level);
  if ($("#pyGoNext")) $("#pyGoNext").onclick = () => { goTab(renderPinyin, "pinyin"); go(() => renderPinyinLevel(next), "pinyin"); };
  $("#pyBackHome").onclick = () => goTab(renderPinyin, "pinyin");
}

/* ================= 📝 生字过关（四上 8 单元 + SRS 错字复习） ================= */
const HZ_SRS_STEPS = [1, 2, 4, 7, 15, 30];
function hzAddDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function hzS(id) { if (!S.hanzi.units[id]) S.hanzi.units[id] = { best: 0, plays: 0, passed: false }; return S.hanzi.units[id]; }
function hzMastered() { return curHanzi().filter(u => hzS(u.id).passed).length; }
function hzAllQuiz() { return curHanzi().flatMap(u => u.quiz.map(q => ({ q, unit: u }))); }
function hzDueList() {
  const today = todayStr();
  return hzAllQuiz().filter(({ q }) => {
    const rec = S.hanzi.srs[q.id];
    const hasWrong = (S.hanzi.wrong[q.id] || 0) > 0;
    return hasWrong || (rec && rec.due <= today);
  });
}
function hzSrsGrade(qid, ok) {
  const today = todayStr(), cur = S.hanzi.srs[qid];
  if (!ok) {
    S.hanzi.srs[qid] = { lv: 1, due: today };
    S.hanzi.wrong[qid] = Math.min(3, (S.hanzi.wrong[qid] || 0) + 1);
    return;
  }
  S.hanzi.right[qid] = (S.hanzi.right[qid] || 0) + 1;
  if (S.hanzi.wrong[qid]) S.hanzi.wrong[qid]--;
  if (cur && cur.due > today) return; // 防刷：未到期不升级
  const lv = cur ? Math.min(HZ_SRS_STEPS.length, cur.lv + 1) : 1;
  S.hanzi.srs[qid] = { lv, due: hzAddDays(HZ_SRS_STEPS[lv - 1]) };
}

function renderHanzi() {
  const units = curHanzi(), g = curGrade();
  if (!units.length) return;
  const done = hzMastered(), due = hzDueList();
  const nextU = units.find(u => !hzS(u.id).passed) || units[0];
  $("#scr-hanzi").innerHTML = `
    <div class="card readingHero" style="background:linear-gradient(135deg,#fff6ec,#f6efff)">
      <div style="display:flex;align-items:center;gap:12px">${buddyAvatar("",70)}<div><b style="font-size:18px;color:#7a4f8a">${g.short}生字过关</b><div style="font-size:12px;color:#8e7999;line-height:1.6">紧扣部编版${g.label}：看拼音拼词语、形近字、找错别字、多音字，错字自动进复习本！</div></div></div>
      <div class="readingStats"><span><b>${done}/${units.length}</b>单元已过</span><span><b>${curHanziTotal()}</b>道题</span><span><b>${due.length}</b>个待复习</span></div>
    </div>
    ${due.length ? `<div class="card nextPrize" id="hzReview" style="background:#fff4df"><div class="nextPrizeIcon">🔁</div><div style="flex:1"><b>生字错字复习本（${due.length} 题到期）</b><small>按记忆曲线把错过的字彻底拿下，不靠死抄</small></div><span>▶</span></div>` : ""}
    <div class="card nextPrize" id="hzNext"><div class="nextPrizeIcon">${nextU.icon}</div><div style="flex:1"><b>${done < units.length ? `继续攻克：${nextU.unit} · ${nextU.name}` : "全部单元全通啦，随时挑一单元练手"}</b><small>${esc(nextU.lessons)}</small></div><span>▶</span></div>
    ${units.map(u => {
      const st = hzS(u.id);
      const rLen = Math.min(10, u.quiz.length);
      return `<div class="card readingItem ${st.passed ? "done" : ""}" data-hz-unit="${u.id}" style="cursor:pointer">
        <div style="display:flex;align-items:center;gap:11px"><span style="font-size:32px">${u.icon}</span><div style="flex:1"><b style="font-size:15px;color:#6f572f">${u.unit} · ${esc(u.name)}</b><div style="font-size:11px;color:#9a835f;margin-top:2px">${esc(u.lessons)}</div><div class="readingMeta"><span>${u.quiz.length}题</span>${st.plays ? `<span>最好 ${st.best}/${rLen}</span>` : "<span>待挑战</span>"}</div></div><span style="font-size:18px;color:${st.passed ? "#6da253" : "#c5a360"}">${st.passed ? "✓" : "▶"}</span></div>
      </div>`;
    }).join("")}`;
  $$("#scr-hanzi [data-hz-unit]").forEach(c => c.onclick = () => {
    const u = units.find(x => x.id === c.dataset.hzUnit);
    if (u) go(() => renderHanziUnit(u), "home");
  });
  $("#hzNext").onclick = () => go(() => renderHanziUnit(nextU), "home");
  if ($("#hzReview")) $("#hzReview").onclick = () => go(() => startHanziQuiz(null), "home");
  show("hanzi", `📝 ${g.short}生字过关`);
}

function renderHanziUnit(u) {
  const st = hzS(u.id);
  $("#scr-hanziUnit").innerHTML = `
    <div class="card">
      <div style="font-size:12px;color:#9a835f">${u.unit} · ${esc(u.lessons)}</div>
      <div style="font-size:20px;font-weight:800;color:#6f572f;margin:4px 0 10px">${u.icon} ${esc(u.name)} · 易错字精讲</div>
      ${u.cards.map(c => `<div style="background:#fffaf0;border:1px solid #ead8b5;border-radius:12px;padding:10px 12px;margin-bottom:8px"><b style="font-size:14px;color:#7a5a2a;display:block;margin-bottom:4px">${esc(c.t)}</b><div style="font-size:13px;color:#5f4d35;line-height:1.7">${esc(c.b)}</div></div>`).join("")}
      <div style="font-size:12px;color:#9a835f;margin:8px 0 12px">一轮 10 题（写词/形近字/改错/多音字），答对 8 题即通关并送 🎟️ 1 张转盘券${st.plays ? ` · 历史最好 ${st.best}/10` : ""}</div>
      <button class="btn" id="hzStart">开始本单元闯关 →</button>
    </div>`;
  $("#hzStart").onclick = () => go(() => startHanziQuiz(u), "home");
  show("hanziUnit", `${u.icon} ${u.unit}`);
}

function startHanziQuiz(unit) {
  let pool;
  if (unit) {
    const bad = shuffle(unit.quiz.filter(q => (S.hanzi.wrong[q.id] || 0) > 0));
    const rest = shuffle(unit.quiz.filter(q => !(S.hanzi.wrong[q.id] > 0)));
    pool = bad.concat(rest).slice(0, 10);
  } else {
    pool = shuffle(hzDueList().map(x => x.q)).slice(0, 10);
    if (!pool.length) { toast("太棒了，生字复习本已经清空！"); return renderHanzi(); }
  }
  const sess = { unit, pool, i: 0, score: 0 };
  drawHanziQ(sess);
}

function drawHanziQ(sess) {
  if (sess.i >= sess.pool.length) return hanziQuizDone(sess);
  const q = sess.pool[sess.i];
  const kindLabel = { write: "看拼音拼词语", choice: "形近字辨析", typo: "火眼金睛找错字", poly: "多音字定音" }[q.kind] || "生字练习";
  const tiles = q.kind === "write" ? shuffle((q.pool && q.pool.length ? q.pool : [...q.ans]).slice()) : [];
  $("#scr-hanziQuiz").innerHTML = `
    <div class="card" data-qid="${q.id}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <span class="hzTag">${kindLabel}</span>
        <span style="font-size:12px;color:#9a835f">第 ${sess.i + 1}/${sess.pool.length} 题 · 已对 ${sess.score}</span>
      </div>
      <div class="readingQuestion">${esc(q.q)}</div>
      ${q.sub ? `<div style="font-size:12px;color:#9a835f;margin:-4px 0 10px">提示：${esc(q.sub)}</div>` : ""}
      ${q.kind === "write" ? `
        <div style="font-size:12px;color:#9a835f;text-align:center">点选下面正确的字拼成词语（点已选的字可撤回）：</div>
        <div class="hzSlots" id="hzSlots">${[...q.ans].map((_, i) => `<button type="button" class="hzSlot" data-slot="${i}"></button>`).join("")}</div>
        <div class="hzTileGrid" id="hzTiles">${tiles.map((ch, i) => `<button type="button" class="hzTile" data-tidx="${i}" data-ch="${esc(ch)}">${esc(ch)}</button>`).join("")}</div>
        <button class="btn" id="hzWriteOk" disabled>确认组词</button>
      ` : q.o.map((x, i) => `<button class="readOpt hzOpt" data-opt="${i}">${String.fromCharCode(65 + i)}. ${esc(x)}</button>`).join("")}
      <div id="hzFb"></div>
    </div>`;
  show("hanziQuiz", "📝 生字练习");

  function finish(ok, rightText) {
    S.hanzi.rounds = (S.hanzi.rounds || 0) + 1;
    hzSrsGrade(q.id, ok);
    if (ok) { sess.score++; sndGood(); confetti(4); } else { sndSoft(); }
    save();
    $("#hzFb").innerHTML = `
      <div class="evidenceBox" style="${ok ? "" : "background:#fff5df;color:#8a6b37"}">
        <b>${ok ? "✅ 答对啦！" : `💡 正确答案是：${esc(rightText)}（已加入生字复习本）`}</b><br>${esc(q.why)}
      </div>
      <button class="btn" id="hzNextQ" style="margin-top:10px">${sess.i + 1 < sess.pool.length ? "下一题 →" : "看本轮成绩 →"}</button>`;
    $("#hzNextQ").onclick = () => { sess.i++; drawHanziQ(sess); };
  }

  if (q.kind === "write") {
    const need = [...q.ans].length;
    const picked = []; // 存储 tiles 的下标
    let locked = false;
    function syncSlots() {
      $$("#hzSlots .hzSlot").forEach((el, i) => {
        const ti = picked[i];
        el.textContent = ti !== undefined ? tiles[ti] : "";
        el.classList.toggle("filled", ti !== undefined);
      });
      $$("#hzTiles .hzTile").forEach((el, i) => el.classList.toggle("used", picked.includes(i)));
      $("#hzWriteOk").disabled = locked || picked.length < need;
    }
    $$("#hzTiles .hzTile").forEach(btn => btn.onclick = () => {
      if (locked || picked.length >= need) return;
      const ti = +btn.dataset.tidx;
      if (picked.includes(ti)) return;
      picked.push(ti); sndSoft(); syncSlots();
    });
    $$("#hzSlots .hzSlot").forEach(slot => slot.onclick = () => {
      if (locked) return;
      const si = +slot.dataset.slot;
      if (si < picked.length) { picked.splice(si, 1); sndSoft(); syncSlots(); }
    });
    $("#hzWriteOk").onclick = () => {
      if (locked || picked.length < need) return;
      locked = true;
      const val = picked.map(i => tiles[i]).join("");
      const ok = val === q.ans;
      $$("#hzTiles .hzTile").forEach(x => x.disabled = true);
      $$("#hzSlots .hzSlot").forEach(x => { x.disabled = true; x.classList.add(ok ? "right" : "try"); });
      $("#hzWriteOk").disabled = true;
      finish(ok, q.ans);
    };
  } else {
    $$("#scr-hanziQuiz .hzOpt").forEach(b => b.onclick = () => {
      $$("#scr-hanziQuiz .hzOpt").forEach(x => x.disabled = true);
      const ok = +b.dataset.opt === q.a;
      b.classList.add(ok ? "right" : "try");
      if (!ok) $$("#scr-hanziQuiz .hzOpt")[q.a].classList.add("right");
      finish(ok, q.o[q.a]);
    });
  }
}

function hanziQuizDone(sess) {
  const total = sess.pool.length, pass = sess.score >= Math.ceil(total * 0.8);
  let newlyPassed = false;
  if (sess.unit) {
    const st = hzS(sess.unit.id);
    st.plays++; st.best = Math.max(st.best, sess.score);
    if (pass && !st.passed) { st.passed = true; newlyPassed = true; addTicket(1, "生字过关：" + sess.unit.unit); }
  }
  const coins = Math.max(5, sess.score * 2);
  addCoins(coins);
  bump("hanzi");
  logStudyEvent("hanzi", sess.unit ? "生字闯关" : "错字复习", sess.unit ? `${sess.unit.unit}·${sess.unit.name}` : "生字错字复习");
  save(); sndWin(); confetti(pass ? 12 : 6);
  const units = curHanzi(), idx = sess.unit ? units.indexOf(sess.unit) : -1;
  const next = idx >= 0 ? units[idx + 1] : null;
  $("#scr-hanziQuiz").innerHTML = `
    <div class="card" style="text-align:center">
      ${buddyAvatar("", 86)}
      <div style="font-size:21px;font-weight:800;color:#7a4f8a;margin-top:6px">${pass ? "太稳了！这一轮过关！" : "这一轮完成，错字都帮你记下来啦"}</div>
      <div style="font-size:15px;color:#6f572f;margin:8px 0">答对 <b>${sess.score}/${total}</b> 题 · 🪙 +${coins} 金币${newlyPassed ? " · 🎟️ +1 转盘券" : ""}</div>
      <button class="btn" id="hzAgain">再来一轮</button><div style="height:8px"></div>
      ${next && newlyPassed ? `<button class="btn ghost" id="hzGoNext">去 ${next.unit}：${esc(next.name)} ›</button><div style="height:8px"></div>` : ""}
      <button class="btn ghost" id="hzBackHome">返回生字过关</button>
    </div>`;
  show("hanziQuiz", "🎉 生字结算");
  $("#hzAgain").onclick = () => startHanziQuiz(sess.unit);
  if ($("#hzGoNext")) $("#hzGoNext").onclick = () => { go(renderHanzi, "home"); go(() => renderHanziUnit(next), "home"); };
  $("#hzBackHome").onclick = () => go(renderHanzi, "home");
}

/* ================= ✨ 修辞道场（7 关基础辨析 + 考场赏析模板） ================= */
function rhS(id) { if (!S.rhetoric.levels[id]) S.rhetoric.levels[id] = { best: 0, plays: 0, passed: false }; return S.rhetoric.levels[id]; }
function rhMastered() { return curRhetoric().filter(l => rhS(l.id).passed).length; }
function rhWrongList() { return curRhetoric().flatMap(l => l.quiz.filter(q => (S.rhetoric.wrong[q.id] || 0) > 0).map(q => ({ q, lv: l }))); }

function renderRhetoric() {
  const levels = curRhetoric(), g = curGrade();
  if (!levels.length) return;
  const done = rhMastered(), wrong = rhWrongList();
  const nextLv = levels.find(l => !rhS(l.id).passed) || levels[0];
  $("#scr-rhetoric").innerHTML = `
    <div class="card readingHero" style="background:linear-gradient(135deg,#fff5fb,#f0f5ff)">
      <div style="display:flex;align-items:center;gap:12px">${buddyAvatar("",70)}<div><b style="font-size:18px;color:#6d4aa0">${g.short}修辞道场</b><div style="font-size:12px;color:#7e7496;line-height:1.6">紧扣${g.label}高频修辞与表达手法 + 考场赏析满分公式，专治丢分点！</div></div></div>
      <div class="readingStats"><span><b>${done}/${levels.length}</b>关已过</span><span><b>${curRhetoricTotal()}</b>道题</span><span><b>${wrong.length}</b>道错题</span></div>
    </div>
    ${wrong.length ? `<div class="card nextPrize" id="rhReview" style="background:#fff4df"><div class="nextPrizeIcon">🔁</div><div style="flex:1"><b>修辞错题本（${wrong.length} 道待攻克）</b><small>专练易混坑题，做对一次自动减一</small></div><span>▶</span></div>` : ""}
    <div class="card nextPrize" id="rhNext"><div class="nextPrizeIcon">${nextLv.icon}</div><div style="flex:1"><b>${done < levels.length ? `推荐修炼：${nextLv.name}` : "本学期修辞全通啦，随时进考场实战"}</b><small>${esc(nextLv.sub)}</small></div><span>▶</span></div>
    ${levels.map(l => {
      const st = rhS(l.id), rLen = Math.min(10, l.quiz.length);
      return `<div class="card readingItem ${st.passed ? "done" : ""}" data-rh-lv="${l.id}" style="cursor:pointer">
        <div style="display:flex;align-items:center;gap:11px"><span style="font-size:32px">${l.icon}</span><div style="flex:1"><b style="font-size:15px;color:#6f572f">${esc(l.name)}</b><div style="font-size:11px;color:#9a835f;margin-top:2px">${esc(l.sub)}</div><div class="readingMeta"><span>${l.quiz.length}题</span>${st.plays ? `<span>最好 ${st.best}/${rLen}</span>` : "<span>待挑战</span>"}</div></div><span style="font-size:18px;color:${st.passed ? "#6da253" : "#c5a360"}">${st.passed ? "✓" : "▶"}</span></div>
      </div>`;
    }).join("")}`;
  $$("#scr-rhetoric [data-rh-lv]").forEach(c => c.onclick = () => {
    const l = levels.find(x => x.id === c.dataset.rhLv);
    if (l) go(() => renderRhetoricLevel(l), "home");
  });
  $("#rhNext").onclick = () => go(() => renderRhetoricLevel(nextLv), "home");
  if ($("#rhReview")) $("#rhReview").onclick = () => go(() => startRhetoricQuiz(null), "home");
  show("rhetoric", `✨ ${g.short}修辞道场`);
}

function renderRhetoricLevel(l) {
  const st = rhS(l.id);
  $("#scr-rhetoricLevel").innerHTML = `
    <div class="card">
      <div style="font-size:20px;font-weight:800;color:#6d4aa0;margin-bottom:8px">${l.icon} ${esc(l.name)}</div>
      <div class="rhFormulaBox"><b>🏆 考场答题公式：</b><br>${esc(l.formula)}</div>
      ${l.cards.map(c => `<div style="background:#fffaf0;border:1px solid #ead8b5;border-radius:12px;padding:10px 12px;margin-bottom:8px"><b style="font-size:14px;color:#7a5a2a;display:block;margin-bottom:4px">${esc(c.t)}</b><div style="font-size:13px;color:#5f4d35;line-height:1.7;white-space:pre-line">${esc(c.b)}</div></div>`).join("")}
      <div style="font-size:12px;color:#9a835f;margin:8px 0 12px">一轮 10 题，答对 8 题通关并送 🎟️ 1 张转盘券${st.plays ? ` · 历史最好 ${st.best}/10` : ""}</div>
      <button class="btn" id="rhStart">开始本关实战 →</button>
    </div>`;
  $("#rhStart").onclick = () => go(() => startRhetoricQuiz(l), "home");
  show("rhetoricLevel", l.icon + " " + l.name);
}

function startRhetoricQuiz(level) {
  let pool;
  if (level) {
    const bad = shuffle(level.quiz.filter(q => (S.rhetoric.wrong[q.id] || 0) > 0));
    const rest = shuffle(level.quiz.filter(q => !(S.rhetoric.wrong[q.id] > 0)));
    pool = bad.concat(rest).slice(0, 10);
  } else {
    pool = shuffle(rhWrongList().map(x => x.q)).slice(0, 10);
    if (!pool.length) { toast("太棒了，修辞错题本已经清空！"); return renderRhetoric(); }
  }
  const sess = { level, pool, i: 0, score: 0 };
  drawRhetoricQ(sess);
}

function drawRhetoricQ(sess) {
  if (sess.i >= sess.pool.length) return rhetoricQuizDone(sess);
  const q = sess.pool[sess.i];
  $("#scr-rhetoricQuiz").innerHTML = `
    <div class="card" data-qid="${q.id}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <span class="hzTag">✨ ${sess.level ? esc(sess.level.name) : "错题复测"}</span>
        <span style="font-size:12px;color:#9a835f">第 ${sess.i + 1}/${sess.pool.length} 题 · 已对 ${sess.score}</span>
      </div>
      <div class="readingQuestion">${esc(q.q)}</div>
      ${q.o.map((x, i) => `<button class="readOpt rhOpt" data-opt="${i}">${String.fromCharCode(65 + i)}. ${esc(x)}</button>`).join("")}
      <div id="rhFb"></div>
    </div>`;
  show("rhetoricQuiz", "✨ 修辞实战");
  $$("#scr-rhetoricQuiz .rhOpt").forEach(b => b.onclick = () => {
    $$("#scr-rhetoricQuiz .rhOpt").forEach(x => x.disabled = true);
    const ok = +b.dataset.opt === q.a;
    S.rhetoric.rounds = (S.rhetoric.rounds || 0) + 1;
    if (ok) {
      sess.score++;
      S.rhetoric.right[q.id] = (S.rhetoric.right[q.id] || 0) + 1;
      if (S.rhetoric.wrong[q.id]) S.rhetoric.wrong[q.id]--;
      b.classList.add("right"); sndGood(); confetti(4);
    } else {
      S.rhetoric.wrong[q.id] = Math.min(3, (S.rhetoric.wrong[q.id] || 0) + 1);
      b.classList.add("try");
      $$("#scr-rhetoricQuiz .rhOpt")[q.a].classList.add("right");
      sndSoft();
    }
    save();
    $("#rhFb").innerHTML = `
      <div class="evidenceBox" style="${ok ? "" : "background:#fff5df;color:#8a6b37"}">
        <b>${ok ? "✅ 判断精准！" : "💡 看解析，避开考场坑："}</b><br>${esc(q.why)}
      </div>
      <button class="btn" id="rhNextQ" style="margin-top:10px">${sess.i + 1 < sess.pool.length ? "下一题 →" : "看本轮成绩 →"}</button>`;
    $("#rhNextQ").onclick = () => { sess.i++; drawRhetoricQ(sess); };
  });
}

function rhetoricQuizDone(sess) {
  const total = sess.pool.length, pass = sess.score >= Math.ceil(total * 0.8);
  let newlyPassed = false;
  if (sess.level) {
    const st = rhS(sess.level.id);
    st.plays++; st.best = Math.max(st.best, sess.score);
    if (pass && !st.passed) { st.passed = true; newlyPassed = true; addTicket(1, "修辞通关：" + sess.level.name); }
  }
  const coins = Math.max(5, sess.score * 2);
  addCoins(coins);
  bump("rhetoric");
  logStudyEvent("rhetoric", sess.level ? "修辞闯关" : "错题复习", sess.level ? sess.level.name : "修辞错题复习");
  save(); sndWin(); confetti(pass ? 12 : 6);
  const levels = curRhetoric(), idx = sess.level ? levels.indexOf(sess.level) : -1;
  const next = idx >= 0 ? levels[idx + 1] : null;
  $("#scr-rhetoricQuiz").innerHTML = `
    <div class="card" style="text-align:center">
      ${buddyAvatar("", 86)}
      <div style="font-size:21px;font-weight:800;color:#6d4aa0;margin-top:6px">${pass ? "修辞高手！本关通过！" : "练完这一轮，眼力又涨了一截"}</div>
      <div style="font-size:15px;color:#6f572f;margin:8px 0">答对 <b>${sess.score}/${total}</b> 题 · 🪙 +${coins} 金币${newlyPassed ? " · 🎟️ +1 转盘券" : ""}</div>
      <button class="btn" id="rhAgain">再来一轮</button><div style="height:8px"></div>
      ${next && newlyPassed ? `<button class="btn ghost" id="rhGoNext">去下一关：${esc(next.name)} ›</button><div style="height:8px"></div>` : ""}
      <button class="btn ghost" id="rhBackHome">返回修辞道场</button>
    </div>`;
  show("rhetoricQuiz", "🎉 修辞结算");
  $("#rhAgain").onclick = () => startRhetoricQuiz(sess.level);
  if ($("#rhGoNext")) $("#rhGoNext").onclick = () => { go(renderRhetoric, "home"); go(() => renderRhetoricLevel(next), "home"); };
  $("#rhBackHome").onclick = () => go(renderRhetoric, "home");
}

/* ================= 🛠️ 句式工坊（四上期末 6 关 + 四下寒假 3 关） ================= */
function stS(id) { return S.sentence.levels[id] || (S.sentence.levels[id] = { best: 0, passed: false, plays: 0 }); }
function stMastered() { return curSentence().filter(l => stS(l.id).passed).length; }
function stWrongList() {
  const out = [];
  curSentence().forEach(l => l.quiz.forEach(q => { if ((S.sentence.wrong[q.id] || 0) > 0) out.push({ level: l, q }); }));
  return out;
}

function renderSentence() {
  const levels = curSentence(), g = curGrade();
  if (!levels.length) return;
  const done = stMastered(), wrong = stWrongList();
  const nextLv = levels.find(l => !stS(l.id).passed) || levels[0];
  $("#scr-sentence").innerHTML = `
    <div class="card readingHero" style="background:linear-gradient(135deg,#fff5f2,#f0faf8)">
      <div style="display:flex;align-items:center;gap:12px">${buddyAvatar("", 70)}<div><b style="font-size:18px;color:#b4432a">${g.short}句式工坊</b><div style="font-size:12px;color:#7a6352;line-height:1.6">紧扣${g.label}必考句式、标点与病句修改，口诀卡 + 纯点选，高效提分！</div></div></div>
      <div class="readingStats"><span><b>${done}/${levels.length}</b>关已过</span><span><b>${curSentenceTotal()}</b>道题</span><span><b>${wrong.length}</b>道错题</span></div>
    </div>
    ${wrong.length ? `<div class="card nextPrize" id="stReview" style="background:#fff4df"><div class="nextPrizeIcon">🔁</div><div style="flex:1"><b>句式错题本（${wrong.length} 道待攻克）</b><small>专练易错句式，做对一次自动减一</small></div><span>▶</span></div>` : ""}
    <div class="card nextPrize" id="stNext"><div class="nextPrizeIcon">${nextLv.icon}</div><div style="flex:1"><b>${done < levels.length ? `推荐修炼：${nextLv.name}` : "本学期句式全通啦，随时进考场实战"}</b><small>${esc(nextLv.sub)}</small></div><span>▶</span></div>
    ${levels.map(l => {
      const st = stS(l.id), rLen = Math.min(10, l.quiz.length);
      const isDown = (l.term || "").includes("预习");
      return `<div class="card readingItem ${st.passed ? "done" : ""}" data-st-lv="${l.id}" style="cursor:pointer">
        <div style="display:flex;align-items:center;gap:11px"><span style="font-size:30px">${l.icon}</span><div style="flex:1"><b style="font-size:15px;color:#6f572f">${esc(l.name)}</b><span class="termBadge ${isDown ? "down" : "up"}">${esc(l.term || g.short + "必考")}</span><div style="font-size:11px;color:#9a835f;margin-top:2px">${esc(l.sub)}</div><div class="readingMeta"><span>${l.quiz.length}题</span>${st.plays ? `<span>最好 ${st.best}/${rLen}</span>` : "<span>待挑战</span>"}</div></div><span style="font-size:18px;color:${st.passed ? "#6da253" : "#c5a360"}">${st.passed ? "✓" : "▶"}</span></div>
      </div>`;
    }).join("")}`;
  $$("#scr-sentence [data-st-lv]").forEach(c => c.onclick = () => {
    const l = levels.find(x => x.id === c.dataset.stLv);
    if (l) go(() => renderSentenceLevel(l), "home");
  });
  $("#stNext").onclick = () => go(() => renderSentenceLevel(nextLv), "home");
  if ($("#stReview")) $("#stReview").onclick = () => go(() => startSentenceQuiz(null), "home");
  show("sentence", `🛠️ ${g.short}句式工坊`);
}

function renderSentenceLevel(l) {
  const st = stS(l.id);
  $("#scr-sentenceLevel").innerHTML = `
    <div class="card">
      <div style="font-size:19px;font-weight:800;color:#b4432a;margin-bottom:8px">${l.icon} ${esc(l.name)}<span class="termBadge ${l.term.includes("四下") ? "down" : "up"}">${esc(l.term)}</span></div>
      <div class="rhFormulaBox"><b>🏆 速记口诀公式：</b><br>${esc(l.formula)}</div>
      ${l.cards.map(c => `<div style="background:#fffaf0;border:1px solid #ead8b5;border-radius:12px;padding:10px 12px;margin-bottom:8px"><b style="font-size:14px;color:#7a5a2a;display:block;margin-bottom:4px">${esc(c.t)}</b><div style="font-size:13px;color:#5f4d35;line-height:1.7;white-space:pre-line">${esc(c.b)}</div></div>`).join("")}
      <div style="font-size:12px;color:#9a835f;margin:8px 0 12px">一轮 10 题（80% 基础 + 20% 拔高），答对 8 题通关并送 🎟️ 1 张转盘券${st.plays ? ` · 历史最好 ${st.best}/10` : ""}</div>
      <button class="btn" id="stStart">开始本关实战 →</button>
    </div>`;
  $("#stStart").onclick = () => go(() => startSentenceQuiz(l), "home");
  show("sentenceLevel", l.icon + " " + l.name);
}

function startSentenceQuiz(level) {
  let pool;
  if (level) {
    const bad = shuffle(level.quiz.filter(q => (S.sentence.wrong[q.id] || 0) > 0));
    const rest = shuffle(level.quiz.filter(q => !(S.sentence.wrong[q.id] > 0)));
    pool = bad.concat(rest).slice(0, 10);
  } else {
    pool = shuffle(stWrongList().map(x => x.q)).slice(0, 10);
    if (!pool.length) { toast("太棒了，句式错题本已经清空！"); return renderSentence(); }
  }
  drawSentenceQ({ level, pool, i: 0, score: 0 });
}

function drawSentenceQ(sess) {
  if (sess.i >= sess.pool.length) return sentenceQuizDone(sess);
  const q = sess.pool[sess.i];
  $("#scr-sentenceQuiz").innerHTML = `
    <div class="card" data-qid="${q.id}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <div><span class="hzTag">🛠️ ${sess.level ? esc(sess.level.name) : "句式错题复测"}</span>${q.hard ? `<span class="hardBadge">🌟 拔高</span>` : ""}</div>
        <span style="font-size:12px;color:#9a835f">第 ${sess.i + 1}/${sess.pool.length} 题 · 已对 ${sess.score}</span>
      </div>
      <div class="readingQuestion">${esc(q.q)}</div>
      ${q.o.map((x, i) => `<button class="readOpt stOpt" data-opt="${i}">${String.fromCharCode(65 + i)}. ${esc(x)}</button>`).join("")}
      <div id="stFb"></div>
    </div>`;
  show("sentenceQuiz", "🛠️ 句式实战");
  $$("#scr-sentenceQuiz .stOpt").forEach(b => b.onclick = () => {
    $$("#scr-sentenceQuiz .stOpt").forEach(x => x.disabled = true);
    const ok = +b.dataset.opt === q.a;
    S.sentence.rounds = (S.sentence.rounds || 0) + 1;
    if (ok) {
      sess.score++;
      S.sentence.right[q.id] = (S.sentence.right[q.id] || 0) + 1;
      if (S.sentence.wrong[q.id]) S.sentence.wrong[q.id]--;
      b.classList.add("right"); sndGood(); confetti(4);
    } else {
      S.sentence.wrong[q.id] = Math.min(3, (S.sentence.wrong[q.id] || 0) + 1);
      b.classList.add("try");
      $$("#scr-sentenceQuiz .stOpt")[q.a].classList.add("right");
      sndSoft();
    }
    save();
    $("#stFb").innerHTML = `
      <div class="evidenceBox" style="${ok ? "" : "background:#fff5df;color:#8a6b37"}">
        <b>${ok ? "✅ 掌握得很稳！" : "💡 看解析，记住口诀不踩坑："}</b><br>${esc(q.why)}
      </div>
      <button class="btn" id="stNextQ" style="margin-top:10px">${sess.i + 1 < sess.pool.length ? "下一题 →" : "看本轮成绩 →"}</button>`;
    $("#stNextQ").onclick = () => { sess.i++; drawSentenceQ(sess); };
  });
}

function sentenceQuizDone(sess) {
  const total = sess.pool.length, pass = sess.score >= Math.ceil(total * 0.8);
  let newlyPassed = false;
  if (sess.level) {
    const st = stS(sess.level.id);
    st.plays++; st.best = Math.max(st.best, sess.score);
    if (pass && !st.passed) { st.passed = true; newlyPassed = true; addTicket(1, "句式通关：" + sess.level.name); }
  }
  const coins = Math.max(5, sess.score * 2);
  addCoins(coins);
  bump("sentence");
  logStudyEvent("sentence", sess.level ? "句式闯关" : "错题复习", sess.level ? sess.level.name : "句式错题复习");
  save(); sndWin(); confetti(pass ? 12 : 6);
  const levels = curSentence(), idx = sess.level ? levels.indexOf(sess.level) : -1;
  const next = idx >= 0 ? levels[idx + 1] : null;
  $("#scr-sentenceQuiz").innerHTML = `
    <div class="card" style="text-align:center">
      ${buddyAvatar("", 86)}
      <div style="font-size:21px;font-weight:800;color:#b4432a;margin-top:6px">${pass ? "句式达人！本关通过！" : "练完这一轮，句式更稳啦"}</div>
      <div style="font-size:15px;color:#6f572f;margin:8px 0">答对 <b>${sess.score}/${total}</b> 题 · 🪙 +${coins} 金币${newlyPassed ? " · 🎟️ +1 转盘券" : ""}</div>
      <button class="btn" id="stAgain">再来一轮</button><div style="height:8px"></div>
      ${next && newlyPassed ? `<button class="btn ghost" id="stGoNext">去下一关：${esc(next.name)} ›</button><div style="height:8px"></div>` : ""}
      <button class="btn ghost" id="stBackHome">返回句式工坊</button>
    </div>`;
  show("sentenceQuiz", "🎉 句式结算");
  $("#stAgain").onclick = () => startSentenceQuiz(sess.level);
  if ($("#stGoNext")) $("#stGoNext").onclick = () => { go(renderSentence, "home"); go(() => renderSentenceLevel(next), "home"); };
  $("#stBackHome").onclick = () => go(renderSentence, "home");
}

/* ================= 📜 古诗积累馆（古诗/日积月累/高频词/小古文/书信） ================= */
function clS(id) { return S.classics.levels[id] || (S.classics.levels[id] = { best: 0, passed: false, plays: 0 }); }
function clMastered() { return curClassics().filter(l => clS(l.id).passed).length; }
function clWrongList() {
  const out = [];
  curClassics().forEach(l => l.quiz.forEach(q => { if ((S.classics.wrong[q.id] || 0) > 0) out.push({ level: l, q }); }));
  return out;
}

function renderClassics() {
  const levels = curClassics(), g = curGrade();
  if (!levels.length) return;
  const done = clMastered(), wrong = clWrongList();
  const nextLv = levels.find(l => !clS(l.id).passed) || levels[0];
  $("#scr-classics").innerHTML = `
    <div class="card readingHero" style="background:linear-gradient(135deg,#fff8ec,#fdf2f6)">
      <div style="display:flex;align-items:center;gap:12px">${buddyAvatar("", 70)}<div><b style="font-size:18px;color:#8e3255">${g.short}古诗积累馆</b><div style="font-size:12px;color:#7a606c;line-height:1.6">紧扣${g.label}必背古诗词、日积月累与小古文，考试送分题全拿满！</div></div></div>
      <div class="readingStats"><span><b>${done}/${levels.length}</b>关已过</span><span><b>${curClassicsTotal()}</b>道题</span><span><b>${wrong.length}</b>道错题</span></div>
    </div>
    ${wrong.length ? `<div class="card nextPrize" id="clReview" style="background:#fff4df"><div class="nextPrizeIcon">🔁</div><div style="flex:1"><b>古诗积累错题本（${wrong.length} 道待攻克）</b><small>专练易错字和古今异义，做对自动减一</small></div><span>▶</span></div>` : ""}
    <div class="card nextPrize" id="clNext"><div class="nextPrizeIcon">${nextLv.icon}</div><div style="flex:1"><b>${done < levels.length ? `推荐背练：${nextLv.name}` : "本学期积累全通啦，考试稳稳拿分"}</b><small>${esc(nextLv.sub)}</small></div><span>▶</span></div>
    ${levels.map(l => {
      const st = clS(l.id), rLen = Math.min(10, l.quiz.length);
      return `<div class="card readingItem ${st.passed ? "done" : ""}" data-cl-lv="${l.id}" style="cursor:pointer">
        <div style="display:flex;align-items:center;gap:11px"><span style="font-size:30px">${l.icon}</span><div style="flex:1"><b style="font-size:15px;color:#6f572f">${esc(l.name)}</b><span class="termBadge up">${esc(l.term || g.short + "必考")}</span><div style="font-size:11px;color:#9a835f;margin-top:2px">${esc(l.sub)}</div><div class="readingMeta"><span>${l.quiz.length}题</span>${st.plays ? `<span>最好 ${st.best}/${rLen}</span>` : "<span>待挑战</span>"}</div></div><span style="font-size:18px;color:${st.passed ? "#6da253" : "#c5a360"}">${st.passed ? "✓" : "▶"}</span></div>
      </div>`;
    }).join("")}`;
  $$("#scr-classics [data-cl-lv]").forEach(c => c.onclick = () => {
    const l = levels.find(x => x.id === c.dataset.clLv);
    if (l) go(() => renderClassicsLevel(l), "home");
  });
  $("#clNext").onclick = () => go(() => renderClassicsLevel(nextLv), "home");
  if ($("#clReview")) $("#clReview").onclick = () => go(() => startClassicsQuiz(null), "home");
  show("classics", `📜 ${g.short}古诗积累馆`);
}

function renderClassicsLevel(l) {
  const st = clS(l.id);
  $("#scr-classicsLevel").innerHTML = `
    <div class="card">
      <div style="font-size:19px;font-weight:800;color:#8e3255;margin-bottom:8px">${l.icon} ${esc(l.name)}</div>
      <div class="rhFormulaBox"><b>🏆 抢分口诀：</b><br>${esc(l.formula)}</div>
      ${l.cards.map(c => `<div style="background:#fffaf0;border:1px solid #ead8b5;border-radius:12px;padding:10px 12px;margin-bottom:8px"><b style="font-size:14px;color:#7a5a2a;display:block;margin-bottom:4px">${esc(c.t)}</b><div style="font-size:13px;color:#5f4d35;line-height:1.75;white-space:pre-line">${esc(c.b)}</div></div>`).join("")}
      <div style="font-size:12px;color:#9a835f;margin:8px 0 12px">一轮 10 题，答对 8 题通关并送 🎟️ 1 张转盘券${st.plays ? ` · 历史最好 ${st.best}/10` : ""}</div>
      <button class="btn" id="clStart">开始本关检测 →</button>
    </div>`;
  $("#clStart").onclick = () => go(() => startClassicsQuiz(l), "home");
  show("classicsLevel", l.icon + " " + l.name);
}

function startClassicsQuiz(level) {
  let pool;
  if (level) {
    const bad = shuffle(level.quiz.filter(q => (S.classics.wrong[q.id] || 0) > 0));
    const rest = shuffle(level.quiz.filter(q => !(S.classics.wrong[q.id] > 0)));
    pool = bad.concat(rest).slice(0, 10);
  } else {
    pool = shuffle(clWrongList().map(x => x.q)).slice(0, 10);
    if (!pool.length) { toast("太棒了，古诗积累错题本已经清空！"); return renderClassics(); }
  }
  drawClassicsQ({ level, pool, i: 0, score: 0 });
}

function drawClassicsQ(sess) {
  if (sess.i >= sess.pool.length) return classicsQuizDone(sess);
  const q = sess.pool[sess.i];
  $("#scr-classicsQuiz").innerHTML = `
    <div class="card" data-qid="${q.id}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <div><span class="hzTag">📜 ${sess.level ? esc(sess.level.name) : "积累错题复测"}</span>${q.hard ? `<span class="hardBadge">🌟 拔高</span>` : ""}</div>
        <span style="font-size:12px;color:#9a835f">第 ${sess.i + 1}/${sess.pool.length} 题 · 已对 ${sess.score}</span>
      </div>
      <div class="readingQuestion">${esc(q.q)}</div>
      ${q.o.map((x, i) => `<button class="readOpt clOpt" data-opt="${i}">${String.fromCharCode(65 + i)}. ${esc(x)}</button>`).join("")}
      <div id="clFb"></div>
    </div>`;
  show("classicsQuiz", "📜 积累实战");
  $$("#scr-classicsQuiz .clOpt").forEach(b => b.onclick = () => {
    $$("#scr-classicsQuiz .clOpt").forEach(x => x.disabled = true);
    const ok = +b.dataset.opt === q.a;
    S.classics.rounds = (S.classics.rounds || 0) + 1;
    if (ok) {
      sess.score++;
      S.classics.right[q.id] = (S.classics.right[q.id] || 0) + 1;
      if (S.classics.wrong[q.id]) S.classics.wrong[q.id]--;
      b.classList.add("right"); sndGood(); confetti(4);
    } else {
      S.classics.wrong[q.id] = Math.min(3, (S.classics.wrong[q.id] || 0) + 1);
      b.classList.add("try");
      $$("#scr-classicsQuiz .clOpt")[q.a].classList.add("right");
      sndSoft();
    }
    save();
    $("#clFb").innerHTML = `
      <div class="evidenceBox" style="${ok ? "" : "background:#fff5df;color:#8a6b37"}">
        <b>${ok ? "✅ 记得真牢！" : "💡 看解析，记住易错字和字义："}</b><br>${esc(q.why)}
      </div>
      <button class="btn" id="clNextQ" style="margin-top:10px">${sess.i + 1 < sess.pool.length ? "下一题 →" : "看本轮成绩 →"}</button>`;
    $("#clNextQ").onclick = () => { sess.i++; drawClassicsQ(sess); };
  });
}

function classicsQuizDone(sess) {
  const total = sess.pool.length, pass = sess.score >= Math.ceil(total * 0.8);
  let newlyPassed = false;
  if (sess.level) {
    const st = clS(sess.level.id);
    st.plays++; st.best = Math.max(st.best, sess.score);
    if (pass && !st.passed) { st.passed = true; newlyPassed = true; addTicket(1, "积累通关：" + sess.level.name); }
  }
  const coins = Math.max(5, sess.score * 2);
  addCoins(coins);
  bump("classics");
  logStudyEvent("classics", sess.level ? "古诗积累" : "错题复习", sess.level ? sess.level.name : "积累错题复习");
  save(); sndWin(); confetti(pass ? 12 : 6);
  const levels = curClassics(), idx = sess.level ? levels.indexOf(sess.level) : -1;
  const next = idx >= 0 ? levels[idx + 1] : null;
  $("#scr-classicsQuiz").innerHTML = `
    <div class="card" style="text-align:center">
      ${buddyAvatar("", 86)}
      <div style="font-size:21px;font-weight:800;color:#8e3255;margin-top:6px">${pass ? "腹有诗书！本关通过！" : "练完这一轮，积累又厚了一层"}</div>
      <div style="font-size:15px;color:#6f572f;margin:8px 0">答对 <b>${sess.score}/${total}</b> 题 · 🪙 +${coins} 金币${newlyPassed ? " · 🎟️ +1 转盘券" : ""}</div>
      <button class="btn" id="clAgain">再来一轮</button><div style="height:8px"></div>
      ${next && newlyPassed ? `<button class="btn ghost" id="clGoNext">去下一关：${esc(next.name)} ›</button><div style="height:8px"></div>` : ""}
      <button class="btn ghost" id="clBackHome">返回古诗积累馆</button>
    </div>`;
  show("classicsQuiz", "🎉 积累结算");
  $("#clAgain").onclick = () => startClassicsQuiz(sess.level);
  if ($("#clGoNext")) $("#clGoNext").onclick = () => { go(renderClassics, "home"); go(() => renderClassicsLevel(next), "home"); };
  $("#clBackHome").onclick = () => go(renderClassics, "home");
}

/* ================= ⚡ 今晚 10 分钟高效提分模考（12 题智能组卷 + 诊断） ================= */
function pickMockSlice(items, wrongMap, n, dim, label) {
  const bad = shuffle(items.filter(q => (wrongMap[q.id] || 0) > 0));
  const rest = shuffle(items.filter(q => !(wrongMap[q.id] > 0)));
  return bad.concat(rest).slice(0, n).map(q => ({ dim, label, q }));
}

function startMockExam() {
  const hzChoice = curHanzi().flatMap(u => u.quiz.filter(q => q.kind !== "write"));
  const stPoolRaw = curSentence();
  const stUp = curGradeCode() === "4a" ? stPoolRaw.filter(l => (l.term || "").includes("四上")).flatMap(l => l.quiz) : stPoolRaw.flatMap(l => l.quiz);
  const rhAll = curRhetoric().flatMap(l => l.quiz);
  const clAll = curClassics().flatMap(l => l.quiz);
  const pool = []
    .concat(pickMockSlice(hzChoice, S.hanzi.wrong || {}, 3, "hanzi", "生字字词"))
    .concat(pickMockSlice(stUp, S.sentence.wrong || {}, 3, "sentence", "句式标点"))
    .concat(pickMockSlice(rhAll, S.rhetoric.wrong || {}, 3, "rhetoric", "修辞手法"))
    .concat(pickMockSlice(clAll, S.classics.wrong || {}, 3, "classics", "古诗积累"));
  const dims = {
    hanzi: { name: "生字字词", right: 0, total: 0, go: renderHanzi },
    sentence: { name: "句式标点", right: 0, total: 0, go: renderSentence },
    rhetoric: { name: "修辞手法", right: 0, total: 0, go: renderRhetoric },
    classics: { name: "古诗积累", right: 0, total: 0, go: renderClassics }
  };
  drawMockQ({ pool, i: 0, score: 0, dims });
}

function drawMockQ(sess) {
  if (sess.i >= sess.pool.length) return mockExamDone(sess);
  const item = sess.pool[sess.i], q = item.q;
  $("#scr-mock").innerHTML = `
    <div class="card" data-qid="${q.id}" data-dim="${item.dim}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <div><span class="hzTag">⚡ ${item.label}</span>${q.hard ? `<span class="hardBadge">🌟 拔高</span>` : ""}</div>
        <span style="font-size:12px;color:#9a835f">第 ${sess.i + 1}/${sess.pool.length} 题 · 已对 ${sess.score}</span>
      </div>
      <div class="readingQuestion">${esc(q.q)}</div>
      ${q.o.map((x, i) => `<button class="readOpt mkOpt" data-opt="${i}">${String.fromCharCode(65 + i)}. ${esc(x)}</button>`).join("")}
      <div id="mkFb"></div>
    </div>`;
  show("mock", "⚡ 10 分钟高效模考");
  $$("#scr-mock .mkOpt").forEach(b => b.onclick = () => {
    $$("#scr-mock .mkOpt").forEach(x => x.disabled = true);
    const ok = +b.dataset.opt === q.a;
    sess.dims[item.dim].total++;
    const store = S[item.dim];
    if (ok) {
      sess.score++;
      sess.dims[item.dim].right++;
      if (store && store.right) store.right[q.id] = (store.right[q.id] || 0) + 1;
      if (store && store.wrong && store.wrong[q.id]) store.wrong[q.id]--;
      b.classList.add("right"); sndGood(); confetti(4);
    } else {
      if (store && store.wrong) store.wrong[q.id] = Math.min(3, (store.wrong[q.id] || 0) + 1);
      b.classList.add("try");
      $$("#scr-mock .mkOpt")[q.a].classList.add("right");
      sndSoft();
    }
    save();
    $("#mkFb").innerHTML = `
      <div class="evidenceBox" style="${ok ? "" : "background:#fff5df;color:#8a6b37"}">
        <b>${ok ? "✅ 漂亮！拿下这一分" : "💡 已收入对应错题本，看解析："}</b><br>${esc(q.why)}
      </div>
      <button class="btn" id="mkNextQ" style="margin-top:10px">${sess.i + 1 < sess.pool.length ? "下一题 →" : "查看诊断报告 →"}</button>`;
    $("#mkNextQ").onclick = () => { sess.i++; drawMockQ(sess); };
  });
}

function mockExamDone(sess) {
  const total = sess.pool.length, pct = Math.round(sess.score / total * 100);
  const dimList = Object.entries(sess.dims).map(([k, v]) => ({ k, ...v, pct: v.total ? Math.round(v.right / v.total * 100) : 100 }));
  const weakest = dimList.slice().sort((a, b) => a.pct - b.pct)[0];
  S.mocks = (S.mocks || []).concat([{ d: todayStr(), score: sess.score, total, pct }]).slice(-20);
  const coins = Math.max(8, sess.score * 2);
  addCoins(coins);
  let gotTicket = false;
  if (sess.score >= 10) { addTicket(1, "10分钟模考高分"); gotTicket = true; }
  bump("mock");
  logStudyEvent("mock", "10分钟模考", `答对 ${sess.score}/${total}（${pct}%）`);
  save(); sndWin(); confetti(pct >= 80 ? 14 : 6);
  $("#scr-mock").innerHTML = `
    <div class="card" style="text-align:center">
      ${buddyAvatar("", 84)}
      <div style="font-size:21px;font-weight:800;color:#8a4f1b;margin-top:6px">${pct >= 85 ? "太稳了！期末冲刺状态拉满！" : "诊断完成！找到最该补的那一块"}</div>
      <div style="font-size:15px;color:#6f572f;margin:8px 0">本次得分 <b>${sess.score}/${total}</b>（${pct}%）· 🪙 +${coins} 金币${gotTicket ? " · 🎟️ +1 转盘券" : ""}</div>
      <div style="text-align:left;background:#fffaf0;border-radius:12px;padding:10px 12px;margin:10px 0">
        <div style="font-size:12px;font-weight:800;color:#8a5a2a;margin-bottom:6px">📊 四大模块诊断条</div>
        ${dimList.map(d => `<div class="diagRow"><span class="diagName">${d.name}</span><span class="diagBar ${d.pct < 70 ? "weak" : ""}"><i style="width:${d.pct}%"></i></span><span class="diagVal">${d.right}/${d.total}</span></div>`).join("")}
      </div>
      ${weakest && weakest.pct < 100 ? `<button class="btn" id="mkFixWeak">🎯 一键去补最弱项：${weakest.name} →</button><div style="height:8px"></div>` : ""}
      <button class="btn ghost" id="mkAgain">再来一套新题（12题）</button><div style="height:8px"></div>
      <button class="btn ghost" id="mkHome">返回营地</button>
    </div>`;
  show("mock", "📊 模考诊断报告");
  if ($("#mkFixWeak")) $("#mkFixWeak").onclick = () => go(weakest.go, "home");
  $("#mkAgain").onclick = () => startMockExam();
  $("#mkHome").onclick = () => goTab(renderHome, "home");
}

/* ================= 启动 ================= */
updateCoinBox();
if (new URLSearchParams(location.search).get("parent") === "1") { navStack=[renderHome,renderParent];navTabs=["home","home"];renderParent(); }
else { navStack = [renderHome]; navTabs = ["home"]; renderHome(); }
save();
/* 从英语衣橱回来时，立即换成刚保存的白白造型；金币也一起重读。 */
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    W = loadWallet(); updateCoinBox();
    if ($("#scr-home").classList.contains("on")) renderHome();
  }
});
window.addEventListener("storage", e => {
  if (e.key === SHARED_PET_KEY && $("#scr-home").classList.contains("on")) renderHome();
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
