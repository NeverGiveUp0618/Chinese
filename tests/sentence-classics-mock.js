/* ============================================================
 * 测试：句式工坊(9关108题) + 古诗积累馆(6关72题) + 今晚10分钟模考(12题诊断) + 奖励对账
 * ============================================================ */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const CN = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log("  ✓ " + m); } else { fail++; console.error("  ✗ " + m); } }

function boot() {
  const html = fs.readFileSync(CN + "/index.html", "utf8").replace(/<script[^>]*><\/script>/g, "");
  const dom = new JSDOM(html, { url: "https://nevergiveup0618.github.io/Chinese/", runScripts: "dangerously" });
  const w = dom.window;
  w.scrollTo = () => {};
  for (const f of ["audio/baibai/manifest.js", "data.js", "pinyin.js", "hanzi.js", "rhetoric.js", "sentence.js", "classics.js", "exam-reading.js", "check.js", "app.js"]) {
    const s = w.document.createElement("script");
    s.textContent = fs.readFileSync(CN + "/" + f, "utf8");
    w.document.body.appendChild(s);
  }
  return w;
}

const w = boot();
const $ = s => w.document.querySelector(s);
const $$ = s => [...w.document.querySelectorAll(s)];

console.log("① 句式工坊内容体检");
const stLevels = w.eval("SENTENCE_LEVELS");
const stAll = stLevels.flatMap(l => l.quiz);
ok(stLevels.length === 9, "句式工坊 9 大关齐全（四上6+四下3）");
ok(stAll.length === 108, `句式题库共 ${stAll.length} 题`);
ok(new Set(stAll.map(q => q.id)).size === stAll.length, "全部句式题 id 唯一");
ok(new Set(stAll.map(q => q.q)).size === stAll.length, "全部句式题面无重复");
ok(stAll.every(q => Array.isArray(q.o) && q.o.length === 4 && q.a >= 0 && q.a < 4 && new Set(q.o).size === 4 && q.why && q.why.length >= 6), "句式题选项与解析全部合法");
ok(!fs.readFileSync(CN + "/sentence.js", "utf8").includes("Audio("), "句式工坊纯文字不依赖听音");

console.log("\n② 古诗积累馆内容体检");
const clLevels = w.eval("CLASSICS_LEVELS");
const clAll = clLevels.flatMap(l => l.quiz);
ok(clLevels.length === 6, "古诗积累馆 6 大关齐全");
ok(clAll.length === 72, `古诗积累题库共 ${clAll.length} 题`);
ok(new Set(clAll.map(q => q.id)).size === clAll.length, "全部古诗积累题 id 唯一");
ok(new Set(clAll.map(q => q.q)).size === clAll.length, "全部古诗积累题面无重复");
ok(clAll.every(q => Array.isArray(q.o) && q.o.length === 4 && q.a >= 0 && q.a < 4 && new Set(q.o).size === 4 && q.why && q.why.length >= 6), "古诗积累题选项与解析全部合法");
ok(!fs.readFileSync(CN + "/classics.js", "utf8").includes("Audio("), "古诗积累馆纯文字不依赖听音");

console.log("\n③ 句式工坊闯关流程 + 错题本 + 奖励对账");
ok(!!$("#goMock") && !!$("#goBasics") && !!$("#goWrongHub"), "首页极简：10分钟模考 + 基础提分 + 错题清零");
$("#goBasics").click();
ok(!!$("#goSentence") && !!$("#goClassics"), "基础提分页具备句式工坊与古诗积累入口");
$("#goSentence").click();
ok($("#scr-sentence").classList.contains("on"), "进入句式工坊页");
$$("#scr-sentence [data-st-lv]")[0].click();
ok($("#scr-sentenceLevel").textContent.includes("速记口诀公式"), "展示句式速记口诀卡");
$("#stStart").click();
let wrongSt = "";
for (let i = 0; i < 10; i++) {
  const qid = $("#scr-sentenceQuiz .card").dataset.qid;
  const q = stAll.find(x => x.id === qid);
  const wantRight = i !== 0;
  if (!wantRight) wrongSt = qid;
  $$("#scr-sentenceQuiz .stOpt")[wantRight ? q.a : (q.a + 1) % 4].click();
  $("#stNextQ").click();
}
ok($("#scr-sentenceQuiz").textContent.includes("答对 9/10"), "句式一轮结算显示 9/10");
ok(w.eval(`S.sentence.levels.dedede.passed === true && (S.sentence.wrong["${wrongSt}"] || 0) >= 1`), "通关且错题进句式错题本");
ok(w.eval("S.daily.sentence === 1 && taskDone().t1 === true"), "★ 句式工坊对接 bump 与今日任务");
ok(w.eval("studyModuleFor('sentenceQuiz') === 'sentence'"), "★ 句式视图接入有效时长统计");

console.log("\n④ 古诗积累馆闯关流程 + 奖励对账");
w.eval("goTab(renderBasics, 'basics')");
$("#goClassics").click();
ok($("#scr-classics").classList.contains("on"), "进入古诗积累馆页");
$$("#scr-classics [data-cl-lv]")[0].click();
$("#clStart").click();
for (let i = 0; i < 10; i++) {
  const qid = $("#scr-classicsQuiz .card").dataset.qid;
  const q = clAll.find(x => x.id === qid);
  $$("#scr-classicsQuiz .clOpt")[q.a].click();
  $("#clNextQ").click();
}
ok($("#scr-classicsQuiz").textContent.includes("答对 10/10"), "古诗积累一轮结算显示 10/10");
ok(w.eval("S.classics.levels.poem1.passed === true && S.daily.classics === 1"), "★ 古诗积累通关并计入今日进度");
ok(w.eval("studyModuleFor('classicsQuiz') === 'classics'"), "★ 古诗积累视图接入有效时长统计");

console.log("\n⑤ 今晚 10 分钟高效模考（12 题智能组卷 + 四维诊断 + 错题回流）");
w.eval("goTab(renderHome, 'home')");
$("#goMock").click();
ok($("#scr-mock").classList.contains("on"), "一键进入 10 分钟高效模考");
const hzAll = w.eval("HANZI_UNITS").flatMap(u => u.quiz);
const rhAll = w.eval("RHETORIC_LEVELS").flatMap(l => l.quiz);
const allQ = hzAll.concat(stAll, rhAll, clAll);
for (let i = 0; i < 12; i++) {
  const card = $("#scr-mock .card");
  const q = allQ.find(x => x.id === card.dataset.qid);
  const wantRight = i !== 3; // 故意错 1 道句式题，验证诊断条和最弱项按钮
  $$("#scr-mock .mkOpt")[wantRight ? q.a : (q.a + 1) % 4].click();
  $("#mkNextQ").click();
}
ok($("#scr-mock").textContent.includes("本次得分 11/12"), "10分钟模考结算正确显示 11/12");
ok($("#scr-mock").textContent.includes("四大模块诊断条") && !!$("#mkFixWeak"), "展示四大模块诊断条与一键补弱按钮");
ok(w.eval("S.daily.mock === 1 && S.mocks.length === 1 && studyModuleFor('mock') === 'mock'"), "★ 模考记录、今日进度与时长映射齐全");

console.log("\n⑥ 家长报告完整展示新板块");
w.eval("renderReport()");
const rep = $("#scr-report").textContent;
ok(rep.includes("句式工坊") && rep.includes("古诗积累") && rep.includes("10分钟模考"), "家长报告包含句式、古诗积累、10分钟模考统计");

console.log(`\n共 ${pass} 项通过，${fail} 项失败`);
process.exit(fail ? 1 : 0);
