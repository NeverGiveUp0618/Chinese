/* ============================================================
 * 测试：四上生字过关（含 SRS 错字复习）+ 修辞道场 + 考场精读与回看原文 + 奖励对账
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

console.log("① 生字过关内容体检");
const units = w.eval("HANZI_UNITS");
const hzAll = units.flatMap(u => u.quiz);
ok(units.length === 8, "部编版四上 8 个单元齐全");
ok(hzAll.length === 112, `生字题库共 ${hzAll.length} 题`);
ok(new Set(hzAll.map(q => q.id)).size === hzAll.length, "全部生字题 id 唯一");
ok(hzAll.every(q => q.why && q.why.length >= 6), "每道生字题都有清晰解析");
ok(hzAll.every(q => q.kind === "write" ? (typeof q.ans === "string" && q.ans.length >= 2 && Array.isArray(q.pool) && q.pool.length === 6 && [...q.ans].every(c => q.pool.includes(c))) : (Array.isArray(q.o) && q.o.length === 4 && q.a >= 0 && q.a < 4 && new Set(q.o).size === 4)), "生字题型、点选字池与四选项全部合法");
ok(!fs.readFileSync(CN + "/hanzi.js", "utf8").includes("Audio("), "生字模块不依赖听音，微信稳定可用");

console.log("\n② 生字闯关流程 + SRS 错字复习 + 奖励对账");
$("#goBasics").click();
ok(!!$("#goHanzi"), "基础提分页有生字过关入口");
$("#goHanzi").click();
ok($("#scr-hanzi").classList.contains("on"), "进入生字过关页");
$$("#scr-hanzi [data-hz-unit]")[0].click();
ok($("#scr-hanziUnit").classList.contains("on"), "进入第一单元易错字精讲卡");
$("#hzStart").click();
ok($("#scr-hanziQuiz").classList.contains("on"), "进入生字答题页");

// 故意答错第 1 题，其余 9 题答对，验证错字进 SRS + 9/10 通关拿转盘券 + 今日任务完成
let wrongId = "";
for (let i = 0; i < 10; i++) {
  const qid = $("#scr-hanziQuiz .card").dataset.qid;
  const q = hzAll.find(x => x.id === qid);
  const wantRight = i !== 0;
  if (!wantRight) wrongId = qid;
  if (q.kind === "write") {
    ok(!$("#scr-hanziQuiz input"), "拼词语题不弹手机键盘，采用点选字块");
    const tileEls = $$("#hzTiles .hzTile");
    if (wantRight) {
      for (const ch of [...q.ans]) tileEls.find(el => el.dataset.ch === ch).click();
    } else {
      const wrongTiles = tileEls.filter(el => !q.ans.includes(el.dataset.ch));
      wrongTiles[0].click(); wrongTiles[1].click();
    }
    $("#hzWriteOk").click();
  } else {
    const idx = wantRight ? q.a : (q.a + 1) % 4;
    $$("#scr-hanziQuiz .hzOpt")[idx].click();
  }
  $("#hzNextQ").click();
}
ok($("#scr-hanziQuiz").textContent.includes("答对 9/10"), "生字一轮结算正确显示 9/10");
ok(w.eval(`S.hanzi.units.u1.passed === true`), "第一单元 9/10 通关");
ok(w.eval(`(S.hanzi.wrong["${wrongId}"] || 0) >= 1 && S.hanzi.srs["${wrongId}"].lv === 1`), "答错的生字自动进入 SRS 错字本");
ok(w.eval("S.daily.hanzi === 1 && taskDone().t1 === true"), "★ 生字过关对接 bump + 今日探险任务完成");
ok(w.eval("studyModuleFor('hanziQuiz') === 'hanzi'"), "★ 生字视图已接入有效学习时长映射");

console.log("\n③ 修辞道场内容体检与闯关流程");
const rhLevels = w.eval("RHETORIC_LEVELS");
const rhAll = rhLevels.flatMap(l => l.quiz);
ok(rhLevels.length === 7, "修辞道场 7 大关齐全");
ok(rhAll.length === 98, `修辞题库共 ${rhAll.length} 题`);
ok(new Set(rhAll.map(q => q.id)).size === rhAll.length, "全部修辞题 id 唯一");
ok(new Set(rhAll.map(q => q.q)).size === rhAll.length, "全部修辞题面无重复");
ok(rhAll.every(q => Array.isArray(q.o) && q.o.length === 4 && q.a >= 0 && q.a < 4 && new Set(q.o).size === 4 && q.why), "修辞题选项与解析全部合法");

w.eval("goTab(renderBasics, 'basics')");
ok(!!$("#goRhetoric"), "基础提分页有修辞道场入口");
$("#goRhetoric").click();
ok($("#scr-rhetoric").classList.contains("on"), "进入修辞道场页");
$$("#scr-rhetoric [data-rh-lv]")[0].click();
ok($("#scr-rhetoricLevel").textContent.includes("考场答题公式"), "展示修辞考场答题公式卡");
$("#rhStart").click();
for (let i = 0; i < 10; i++) {
  const qid = $("#scr-rhetoricQuiz .card").dataset.qid;
  const q = rhAll.find(x => x.id === qid);
  $$("#scr-rhetoricQuiz .rhOpt")[q.a].click();
  $("#rhNextQ").click();
}
ok($("#scr-rhetoricQuiz").textContent.includes("答对 10/10"), "修辞一轮结算正确显示 10/10");
ok(w.eval("S.rhetoric.levels.metaphor.passed === true && S.daily.rhetoric === 1"), "★ 修辞通关并计入今日进度");
ok(w.eval("studyModuleFor('rhetoricQuiz') === 'rhetoric'"), "★ 修辞视图已接入有效学习时长映射");

console.log("\n④ 四上考场精读专练 + 回看原文找依据");
const exList = w.eval("EXAM_READINGS");
ok(exList.length === 8, "四上考场精读专练 8 篇齐全");
ok(exList.every(r => r.qs.length === 4 && r.paras.length >= 4), "每篇精读均含 4 段正文与 4 道考场题");
w.eval("goTab(renderReading, 'reading')");
ok($$("#scr-reading [data-exam-reading]").length === 8, "阅读页顶部展示 8 篇考场精读入口");
$$("#scr-reading [data-exam-reading]")[0].click();
for (let p = 0; p < exList[0].paras.length; p++) $("#readNext").click();
ok(!!$("#toggleOrigBtn") && $("#readOrigBox").hidden === true, "答题页默认折叠「展开原文找依据」按钮");
$("#toggleOrigBtn").click();
ok($("#readOrigBox").hidden === false && $$(".readOrigPara").length === exList[0].paras.length, "点击可展开带段落编号的原文核对");
for (let qi = 0; qi < exList[0].qs.length; qi++) {
  const q = exList[0].qs[qi];
  $$("#scr-reader [data-opt]")[q.a].click();
  ok($("#readFeedback").textContent.includes("考场得分点"), `精读第 ${qi + 1} 题展示考场得分点拆解`);
  $("#readQNext").click();
}
$$("[data-treasure]")[0].click();
$("#saveTreasure").click();
ok(w.eval(`S.readings["${exList[0].id}"].done === true`), "精读完成计入阅读记录");

console.log("\n⑤ 家长学习报告统计对账");
w.eval("renderReport()");
const rep = $("#scr-report").textContent;
ok(rep.includes("生字过关") && rep.includes("1/8"), "家长报告展示生字过关进度");
ok(rep.includes("修辞道场") && rep.includes("1/7"), "家长报告展示修辞道场进度");
ok(rep.includes("联系上下文解词") && rep.includes("修辞手法赏析"), "家长报告阅读维度包含解词与修辞赏析");

console.log(`\n结果: ${pass} 通过, ${fail} 失败`);
process.exit(fail ? 1 : 0);
