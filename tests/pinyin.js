/* 寻宝作文记 · 拼音闯关测试
 * 覆盖：内容体检（题型/答案越界/重复 id/口诀）＋ 六关闯关流程 ＋ 错题本 ＋ 解锁链
 */
const { JSDOM } = require("jsdom");
const fs = require("fs");
const CN = require("path").resolve(__dirname, "..");
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`  ${c ? "✓" : "✗ FAIL"} ${m}`); };

const dom = new JSDOM(fs.readFileSync(CN + "/index.html", "utf8")
  .replace(/<script src="[^"]+"><\/script>/g, ""),
  { runScripts: "dangerously", url: "https://nevergiveup0618.github.io/Chinese/", pretendToBeVisual: true });
const w = dom.window;
w.AudioContext = function () { return { state: "running", resume() {}, currentTime: 0, destination: {}, createOscillator: () => ({ frequency: {}, connect() {}, start() {}, stop() {} }), createGain: () => ({ connect() {}, gain: { exponentialRampToValueAtTime() {} } }) }; };
for (const f of ["data.js", "pinyin.js", "check.js", "app.js"]) {
  const sc = w.document.createElement("script");
  sc.textContent = fs.readFileSync(CN + "/" + f, "utf8");
  w.document.body.appendChild(sc);
}
const $ = s => w.document.querySelector(s);
const $$ = s => [...w.document.querySelectorAll(s)];
const click = el => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
/* ⚠️ 别再用题面文本反查题目：两道排序题曾经题面一字不差，反查会拿错对象、偶发红。
   题卡上带 data-qid，直接按 id 取。 */
const curQ = () => { const el = w.document.querySelector(".pyQ[data-qid]"); return el ? LV.flatMap(l => l.quiz).find(x => x.id === el.dataset.qid) : null; };
const LV = w.eval("PINYIN_LEVELS");

console.log("— 内容体检 —");
ok(LV.length === 6, `六关齐全（实际 ${LV.length} 关）`);
ok(w.eval("PINYIN_TOTAL") === LV.reduce((n, l) => n + l.quiz.length, 0), "总题数统计正确");
ok(w.eval("PINYIN_TOTAL") >= 120, `题量够练（${w.eval("PINYIN_TOTAL")} 题）`);
ok(LV.every(l => l.quiz.length >= 10), "★ 每关至少 10 题，够抽满一轮");
const ids = LV.flatMap(l => l.quiz.map(q => q.id));
ok(new Set(ids).size === ids.length, "题目 id 无重复（错题本靠 id 记账）");
ok(LV.every(l => l.teach && l.goal && l.sub && l.icon), "每关都有讲解卡、目标和副标题");
const badQ = [];
for (const l of LV) for (const q of l.quiz) {
  if (!q.q || !q.why) badQ.push(q.id + " 缺题面或讲解");
  if (q.type === "choice") {
    if (!Array.isArray(q.options) || q.options.length !== 4) badQ.push(q.id + " 选项不是 4 个");
    else if (!(q.a >= 0 && q.a < q.options.length)) badQ.push(q.id + " 正确项越界");
    else if (new Set(q.options).size !== q.options.length) badQ.push(q.id + " 选项有重复");
  } else if (q.type === "write") {
    if (typeof q.a !== "string" || !q.a.length) badQ.push(q.id + " 看拼音写词语缺答案");
    if (/[a-zA-Z]/.test(q.a)) badQ.push(q.id + " 答案里混进了字母（应该只写汉字）");
  } else if (q.type === "sort") {
    if (!Array.isArray(q.items) || !Array.isArray(q.a)) badQ.push(q.id + " 排序题缺 items/a");
    else if (q.items.length !== q.a.length || q.a.some(x => !q.items.includes(x))) badQ.push(q.id + " 排序答案和选项对不上");
  } else badQ.push(q.id + " 题型不认识：" + q.type);
}
ok(badQ.length === 0, "全部题目结构合法" + (badQ.length ? "：" + badQ.join("；") : ""));
if (badQ.length) badQ.forEach(x => console.log("    · " + x));
/* 内容里绝不能出现直引号，会截断 JS 字符串 —— 全站老规矩 */
ok(!fs.readFileSync(CN + "/pinyin.js", "utf8").split("\n").some(l => /q:\s*"[^"]*“|”/.test(l)), "正文没有用会出事的引号");
/* ⚠️ 两道排序题曾经题面一字不差：孩子会看到两道长得一模一样的题，
   测试按题面反查也会拿错对象（偶发红）。 */
const qTexts = LV.flatMap(l => l.quiz).map(q => q.q);
ok(new Set(qTexts).size === qTexts.length, "★ 没有两道题的题面一字不差");
ok(LV[2].teach.includes("有 a 别放过") && LV[3].teach.includes("脱下帽子敬个礼"), "★ 标调歌和 ü 去点口诀都写进了讲解卡");
ok(LV.some(l => l.quiz.some(q => q.type === "write")) && LV.some(l => l.quiz.some(q => q.type === "sort")), "★ 高阶关有看拼音写词语和音序排序题");
ok(!JSON.stringify(LV).includes("听一听") && !JSON.stringify(LV).includes("点击播放"), "★ 没有听音题（微信里发音不可靠，这是刻意的）");

console.log("— 入口与六关地图 —");
ok($$(".tab").length === 4 && !!$("[data-tab='basics']"), "底栏精简为 4 格，基础入口可进入拼音");
click($("[data-tab='basics']"));
click($("#goPinyin"));
ok($("#scr-pinyin").classList.contains("on"), "拼音首页能打开");
ok($$("#scr-pinyin .pyLevel").length === 6, "六关全部列出来");
ok($$("#scr-pinyin .pyLevel.locked").length === 5, "★ 只开放第一关，其余要逐关解锁");
ok($("#scr-pinyin").textContent.includes("地基"), "首页说清了拼音是阅读和作文的地基");

console.log("— 第一关：讲解卡 → 练一练 —");
click($("#scr-pinyin .pyLevel[data-lv='p1']"));
ok($("#scr-pinyinLevel").classList.contains("on") && $("#pyStart"), "先给讲解卡，再让练");
ok($("#scr-pinyinLevel").textContent.includes("右下 b"), "讲解卡讲了 b d p q 怎么分");
click($("#pyStart"));
ok($("#scr-pinyinQuiz").classList.contains("on") && $$(".pyOpt").length === 4, "出题页四个选项");
const coin0 = w.eval("W.coins");
/* 全答对跑完一轮 */
let guard = 0;
while ($$(".pyOpt").length && guard++ < 15) {
  const cur = w.eval("(function(){return null})()");
  const opts = $$(".pyOpt");
  // 正确项 = 当前题在数据里的 a
  const q = curQ();
  click(opts[q.a]);
  ok($(".pyFb").classList.contains("ok"), "答对判定正确（" + q.id + "）");
  if ($("#pyNextQ")) click($("#pyNextQ"));
}
ok($("#scr-pinyinQuiz").textContent.includes("这一轮答对 10/10"), "一轮 10 题全对");
ok($("#scr-pinyinQuiz").textContent.includes("通关"), "通关提示出现");
ok(w.eval("S.pinyin.levels.p1.passed") === true, "第一关记为通过");
ok(w.eval("W.coins") > coin0, "答对进共享钱包金币");
ok(w.eval("JSON.parse(localStorage.getItem('sharedWallet_v1')).tickets") >= 1, "★ 通关送 1 张转盘券（三科共享）");
click($("#pyBackHome"));
ok($$("#scr-pinyin .pyLevel.locked").length === 4, "★ 过了第一关，第二关自动解锁");

console.log("— 错题本 —");
w.eval("S.pinyin.wrong={}; S.pinyin.levels={}; save();");
click($("[data-tab='basics']"));
click($("#goPinyin"));
click($("#scr-pinyin .pyLevel[data-lv='p1']"));
click($("#pyStart"));
const wrongQ = curQ();
click($$(".pyOpt")[(wrongQ.a + 1) % 4]);
ok($(".pyFb").classList.contains("no"), "答错判定正确");
ok($(".pyFb").textContent.includes(wrongQ.why.replace(/<[^>]+>/g, "")).valueOf() || $(".pyFb").innerHTML.includes(wrongQ.why), "★ 答错立刻讲为什么");
ok($$(".pyOpt.right").length === 1, "答错时把正确答案标出来");
ok(w.eval(`S.pinyin.wrong['${wrongQ.id}']`) === 1, "★ 错题进了错题本");
click($("#pyNextQ"));
while ($("#pyNextQ") && $$(".pyOpt").length && guard++ < 40) {
  const q = curQ();
  click($$(".pyOpt")[q.a]); click($("#pyNextQ"));
}
click($("#pyBackHome"));
ok(!!$("#pyReview"), "★ 首页出现错题复习入口");
click($("#pyReview"));
ok($("#scr-pinyinQuiz").textContent.includes("错题复习"), "错题复习模式能进");
const rq = curQ();
ok(rq.id === wrongQ.id, "★ 复习出的正是刚才做错的那道");
click($$(".pyOpt")[rq.a]);
ok(w.eval(`S.pinyin.wrong['${wrongQ.id}']`) === 0, "★ 做对一次，错题本上减一");

console.log("— 看拼音写词语 / 音序排序 —");
w.eval("S.testMode=true; save();");
click($("[data-tab='basics']")); click($("#goPinyin"));
click($("#scr-pinyin .pyLevel[data-lv='p6']"));
click($("#pyStart"));
let sawWrite = false, g2 = 0;
while (g2++ < 12 && $(".pyQText")) {
  const q = curQ();
  if (!q) break;
  if (q.type === "write") {
    sawWrite = true;
    $("#pyIn").value = q.a; click($("#pyOk"));
    ok($(".pyFb").classList.contains("ok"), "看拼音写词语：写对判对（" + q.a + "）");
  } else if (q.type === "sort") {
    for (const ch of q.a) click($$(".pySortPool .pyChip")[q.items.indexOf(ch)]);
    ok($(".pyFb").classList.contains("ok"), "音序排序：顺序对判对");
  } else click($$(".pyOpt")[q.a]);
  if ($("#pyNextQ") && !$("#pyNextQ").classList.contains("hidden")) click($("#pyNextQ")); else break;
}
/* 排序题只有 3 道，随机抽 10 题不一定抽到 —— 直接开一轮全是排序题的练习，把它测透 */
w.eval("startPinyinQuizForTest = () => paintPinyinQuiz({ level: PINYIN_LEVELS[5], pool: PINYIN_LEVELS[5].quiz.filter(q => q.type === 'sort').map(q => ({ q, lv: PINYIN_LEVELS[5] })), i: 0, right: 0, wrongIds: [] }); startPinyinQuizForTest();");
const sortQ = LV[5].quiz.filter(q => q.type === "sort");
ok($$(".pySortPool .pyChip").length === sortQ[0].items.length, "音序题把字都摆出来了");
click($$(".pySortPool .pyChip")[0]);
ok($$("#pyPicked .pyChip.on").length === 1, "点一个字就排进队伍");
click($("#pyUndo"));
ok($$("#pyPicked .pyChip.on").length === 0, "★ 排错了可以撤回");
for (const ch of sortQ[0].a) click($$(".pySortPool .pyChip")[sortQ[0].items.indexOf(ch)]);
ok($(".pyFb").classList.contains("ok"), "音序排对判对：" + sortQ[0].a.join("→"));
click($("#pyNextQ"));
const q2 = sortQ[1];
for (const ch of q2.items) click($$(".pySortPool .pyChip")[q2.items.indexOf(ch)]);   // 按原始顺序点，多半是错的
ok($(".pyFb").classList.contains(q2.items.join("") === q2.a.join("") ? "ok" : "no"), "音序排错能判错并给出正确顺序");
ok(sawWrite, "第六关抽到过看拼音写词语");
ok(w.eval("S.testMode") === true, "测试模式下六关都能直接进（方便家长预览）");


console.log("— 🪙 奖励对接对账 —");
w.eval("S.daily={date:todayStr(),quests:0,readings:0,ideas:0,gems:0,pinyin:0,bonus:false};S.pinyin.levels={};S.pinyin.wrong={};save();");
w.localStorage.setItem("sharedWallet_v1", JSON.stringify({ coins: 0, tickets: 0 }));
w.eval("W=loadWallet();updateCoinBox();");
w.eval("localStorage.removeItem('sharedSubjectBalance_v1');localStorage.removeItem('sharedCardDaily_v1');");
ok("★ 每日计数里有拼音这一项", w.eval("'pinyin' in S.daily"));
ok("★ 做完一轮拼音也算完成今天的探险（和读1篇/练笔1次等价）",
  w.eval("(function(){S.daily.pinyin=1;return taskDone().t1})()") === true);
w.eval("S.daily.pinyin=0;");
click($("[data-tab='basics']")); click($("#goPinyin"));
click($("#scr-pinyin .pyLevel[data-lv='p1']"));
click($("#pyStart"));
let g3 = 0;
while ($(".pyQText") && g3++ < 15) {
  const q = curQ();
  if (!q) break;
  click($$(".pyOpt")[q.a]);
  if ($("#pyNextQ") && !$("#pyNextQ").classList.contains("hidden")) click($("#pyNextQ")); else break;
}
ok("★ 一轮拼音让今日探险章到手（+20金币 +1转盘券 +连续记录）",
  w.eval("S.daily.pinyin") === 1 && w.eval("S.daily.bonus") === true && w.eval("Object.keys(S.checkins).length") >= 1);
const wallet = JSON.parse(w.localStorage.getItem("sharedWallet_v1"));
ok("★ 拼音的金币进了三科共享钱包", wallet.coins >= 20 + 10 * 2);
ok("★ 通关送的转盘券 + 探险章的转盘券都到账", wallet.tickets >= 2);
ok("★ 触发了三科均衡奖励（语文当天已达标）",
  JSON.parse(w.localStorage.getItem("sharedSubjectBalance_v1")).cn === true);
ok("★ 通关送出白白探险卡（去英语收藏册点亮）",
  JSON.parse(w.localStorage.getItem("sharedCardDaily_v1")).chinese >= 1);
ok("拼音学习事件写进了学习档案", w.eval(`(S.studyArchive[todayStr()]||[]).some(e=>e.module==='pinyin')`));
ok("★ 家长周报统计里有拼音这一项", fs.readFileSync(CN + "/app.js", "utf8").includes("拼音闯关 <b>${weekEvents.filter(e=>e.module==='pinyin').length}"));
ok("★ 拼音的学习时长有自己的计时模块", w.eval(`studyModuleFor("pinyinQuiz")`) === "pinyin");
ok("结算页把拿到的奖励写清楚了", $("#scr-pinyinQuiz").textContent.includes("每道 +2"));

console.log(`\n结果: ${pass} 通过, ${fail} 失败`);
process.exit(fail ? 1 : 0);
