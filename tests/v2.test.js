const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const dataJs = fs.readFileSync(path.join(root, "v2-data.js"), "utf8");
const guidesJs = fs.readFileSync(path.join(root, "v2-guides.js"), "utf8");
const appJs = fs.readFileSync(path.join(root, "v2-app.js"), "utf8");
const swJs = fs.readFileSync(path.join(root, "sw.js"), "utf8");

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; }
  else { fail++; console.error("FAIL:", msg); }
}

// 1. 静态与版本一致性检查
ok(html.includes('v2-data.js?v=65') && html.includes('v2-guides.js?v=65') && html.includes('v2-app.js?v=65'), "index.html 引入带 ?v=65 的 v2 脚本与讲义模块");
ok(swJs.includes('chinese-boost-v65') && swJs.includes('./v2-data.js?v=65') && swJs.includes('./v2-guides.js?v=65') && swJs.includes('./v2-app.js?v=65'), "sw.js 版本与预缓存一致");
ok(swJs.includes("ignoreSearch: true"), "sw.js 离线回退含 ignoreSearch");
ok(html.includes("#f7ecd5") && html.includes("#d9a441"), "保留原版牛皮纸暖金主题色");
ok(!appJs.includes("speechSynthesis") && !appJs.includes("Audio("), "纯文字零听音依赖（微信可用）");

// 2. 启动 jsdom 真实运行环境
const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ""), {
  url: "https://nevergiveup0618.github.io/Chinese/",
  runScripts: "dangerously"
});
const { window } = dom;
const { document } = window;
// 预置旧存档字段，验证不被破坏
window.localStorage.setItem("treasureWriting_v1", JSON.stringify({ essays: { old1: { done: true } }, gems: ["好句1"] }));
window.localStorage.setItem("sharedWallet_v1", JSON.stringify({ coins: 50, tickets: 2 }));

window.eval(dataJs + "\n" + guidesJs + "\n" + appJs);

const D = window.CN_V2;
ok(D && D.WRONG_BANK.length === 36, `真卷错题本 36 题（实际 ${D && D.WRONG_BANK.length}）`);
ok(D.WORD_PK_P2W.length === 60, `看拼音点词语 60 题（实际 ${D.WORD_PK_P2W.length}）`);
ok(D.WORD_PK_W2P.length === 50, `看词语选拼音 50 题（实际 ${D.WORD_PK_W2P.length}）`);
ok(D.TOPIC_PACKS.length === 3, "考点提分舱 3 大专项");
const topicTotal = D.TOPIC_PACKS.reduce((a, p) => a + p.items.length, 0);
ok(topicTotal === 66, `三大专项共 66 题（实际 ${topicTotal}）`);

// 3. 题库体检（ID 唯一、4选项无重、答案合法）
const allIds = new Set();
function auditList(list, label, isWord) {
  list.forEach((x, idx) => {
    ok(x.id && !allIds.has(x.id), `${label}[${idx}] id 唯一: ${x.id}`);
    allIds.add(x.id);
    ok(Array.isArray(x.opts) && x.opts.length === 4, `${label}[${x.id}] 有4个选项`);
    ok(new Set(x.opts).size === 4, `${label}[${x.id}] 选项无重复`);
    if (isWord) {
      ok(x.opts.includes(x.ans), `${label}[${x.id}] ans 在 opts 中`);
    } else {
      ok(typeof x.ans === "number" && x.ans >= 0 && x.ans < 4, `${label}[${x.id}] ans 索引有效`);
    }
  });
}
auditList(D.WRONG_BANK, "WRONG_BANK", false);
auditList(D.WORD_PK_P2W, "WORD_PK_P2W", true);
auditList(D.WORD_PK_W2P, "WORD_PK_W2P", true);
D.TOPIC_PACKS.forEach(p => auditList(p.items, `TOPIC_${p.id}`, false));

// 4. 首页与钱包检查
ok(document.querySelector("#coinNum").textContent === "50", "正确读取共享钱包金币 50");
ok(document.querySelector("#sc-home").textContent.includes("今天先点这里开始练"), "首页大白话引导渲染正常");

// 4.5 独立「基础讲义馆」模块检查（纯讲解，与学校资料分离）
window.__cnV2.go("guides");
ok(document.querySelector("#sc-guides").textContent.includes("考前 1 页纸速背口诀卡"), "讲义馆考前速背渲染正常");
document.querySelector('[data-gt="4a"]').click();
ok(document.querySelectorAll(".gCard").length === 12, "四上讲解共 12 讲");
document.querySelector('[data-gid="g4a_01"]').click();
ok(document.querySelector("#sc-guideDetail").textContent.includes("大白话讲解卡"), "讲义详情页渲染正常");
document.querySelector("#btnMarkRead").click();
ok(window.__cnV2.loadWallet().coins === 54, "读懂打卡奖励 +4 金币");

// 5. 字词 PK 完整打完 10 题（在线匹配动画 + 双侧垂直得分柱 + 亮出对手答案 + 极速自动下一题 + 结算页解析）
const origSetTimeout = window.setTimeout;
let pendingAutoNext = null;
let matchQueue = [];
window.setTimeout = (fn, ms) => {
  if (ms === 820 || ms === 950) { pendingAutoNext = fn; return 999; }
  if (ms === 1100 || ms === 550) { matchQueue.push(fn); return 998; }
  return origSetTimeout(fn, ms);
};
window.__cnV2.go("word");
ok(document.querySelector("#sc-word").textContent.includes("在线 PK"), "字词赛入口渲染");
document.querySelector("#btnStartWord").click();
ok(document.querySelector("#sc-play").textContent.includes("正在寻找"), "字词 PK 启动在线匹配动画");
while (matchQueue.length) { const fn = matchQueue.shift(); fn(); }
for (let i = 0; i < 10; i++) {
  ok(!!document.querySelector("#myBar") && !!document.querySelector("#rvBar"), `PK 第 ${i + 1} 题存在左右双侧垂直得分柱`);
  const btns = document.querySelectorAll("#optWrap .optBtn");
  ok(btns.length === 4, `PK 第 ${i + 1} 题有4个选项`);
  pendingAutoNext = null;
  btns[0].click();
  ok(!!document.querySelector(".rvPick"), `PK 第 ${i + 1} 题答完立刻亮出对手所选答案`);
  ok(document.querySelector("#btnNext").style.display === "none", `PK 第 ${i + 1} 题隐藏手动下一题按钮`);
  ok(typeof pendingAutoNext === "function", `PK 第 ${i + 1} 题触发极速自动下一题定时器`);
  pendingAutoNext();
}
ok(document.querySelector("#sc-play").textContent.includes("最终比分"), "PK 结束结算页显示比分");
ok(document.querySelector("#sc-play").textContent.includes("本轮字词复盘与解析"), "PK 结算页集中显示本轮解析");
const walletAfterPk = window.__cnV2.loadWallet();
ok(walletAfterPk.coins > 54, "PK 完成后共享钱包金币增加");

// 6. 字词计时榜完整打完 10 题（验证 29 人排行榜与个人排位）
window.__cnV2.go("word");
document.querySelector('[data-wm="time"]').click();
document.querySelector("#btnStartWord").click();
for (let i = 0; i < 10; i++) {
  pendingAutoNext = null;
  document.querySelectorAll("#optWrap .optBtn")[0].click();
  ok(typeof pendingAutoNext === "function", `计时赛第 ${i + 1} 题触发自动下一题`);
  pendingAutoNext();
}
window.setTimeout = origSetTimeout;
ok(document.querySelector("#sc-play").textContent.includes("冲刺完成"), "计时赛结算正常");
ok(document.querySelector("#sc-play").textContent.includes("本轮字词复盘与解析"), "计时赛结算页集中显示本轮解析");
window.__cnV2.go("word");
ok(document.querySelector("#sc-word").textContent.includes("29人在榜"), "排行榜含 28 位同学+自己共 29 人");
ok(document.querySelector("#sc-word").textContent.includes("人在线"), "排行榜展示当日在线人数与每日更新");
ok(document.querySelector("#sc-word").textContent.includes("我的排名：第"), "排行榜高亮显示我的排名位置");

// 7. 错题本四态流转：还没练过(untried) → 答错进「依旧错了(still)」 → 答对1次进「答对1次(once)」 → 连对2次进「彻底消灭(mastered)」
window.__cnV2.go("wrong");
const firstRedoId = D.WRONG_BANK[0].id;
const correctText = D.WRONG_BANK[0].opts[D.WRONG_BANK[0].ans];
ok(document.querySelector("#sc-wrong").textContent.includes("依旧错了") && document.querySelector("#sc-wrong").textContent.includes("答对1次"), "错题本展示四态清晰分栏");
// 切到「还没练过」并故意答错一次，应归入「依旧错了」
document.querySelector('[data-wt="untried"]').click();
document.querySelector(`[data-redo="${firstRedoId}"]`).click();
const wrongBtn = Array.from(document.querySelectorAll("#optWrap .optBtn")).find(b => !b.textContent.includes(correctText));
wrongBtn.click();
document.querySelector("#btnNext").click();
let stNow = window.__cnV2.getAllWrongItems().find(x => x.id === firstRedoId);
ok(stNow && stNow.status === "still", "错题练完仍错时归入「🔴 依旧错了」");
ok(document.querySelector("#sc-play").textContent.includes("依旧错了"), "错题结算页清晰标出「依旧错了」");
// 再连续答对 2 次：第 1 次进 once，第 2 次进 mastered
for (let round = 0; round < 2; round++) {
  window.__cnV2.go("wrong");
  const tabTarget = round === 0 ? "still" : "once";
  document.querySelector(`[data-wt="${tabTarget}"]`).click();
  const btn = document.querySelector(`[data-redo="${firstRedoId}"]`);
  ok(!!btn, `错题 ${firstRedoId} 在 ${tabTarget} 栏中找到重做按钮 (第${round + 1}轮)`);
  btn.click();
  const rightBtn = Array.from(document.querySelectorAll("#optWrap .optBtn")).find(b => b.textContent.includes(correctText));
  ok(!!rightBtn, `找到正确选项按钮 (第${round + 1}轮)`);
  rightBtn.click();
  document.querySelector("#btnNext").click();
  stNow = window.__cnV2.getAllWrongItems().find(x => x.id === firstRedoId);
  if (round === 0) ok(stNow && stNow.status === "once", "错题答对 1 次后进入「🟢 答对1次」");
}
ok(stNow && stNow.mastered === true && stNow.status === "mastered", "错题连续答对 2 次自动标记「✅ 彻底消灭」");

// 8. 考点提分舱、15题综合防坑卷、32词拆字拼写、错题打印纸与段位系统
window.__cnV2.go("topics");
ok(document.querySelectorAll("[data-pack]").length === 3, "考点提分舱渲染 3 大专项");
document.querySelector("#btnStartMock").click();
ok(document.querySelector("#sc-play").textContent.includes("1/15"), "15题综合防坑模拟卷正常启动");

// 32词拆字拼写防错（6字块点选与撤回）
ok(D.SPELL_BANK && D.SPELL_BANK.length === 32, "拼字防错题库 32 词完整");
window.__cnV2.go("word");
document.querySelector('[data-wk="spell"]').click();
document.querySelector("#btnStartWord").click();
ok(document.querySelectorAll("#spellGrid .spellTile").length === 6, "拆字拼词展示 6 个字块");
document.querySelectorAll("#spellGrid .spellTile")[0].click();
ok(document.querySelectorAll("#spellSlots .spellSlot")[0].textContent.length === 1, "点击字块填入第 1 格");
document.querySelectorAll("#spellSlots .spellSlot")[0].click();
ok(document.querySelectorAll("#spellSlots .spellSlot")[0].textContent === "", "点击已填格可撤回");

// 顽固错题纸弹窗
window.__cnV2.go("wrong");
document.querySelector("#btnPrintWrong").click();
ok(document.querySelector("#printMask").classList.contains("on"), "一键导出顽固错题纸弹窗打开");
document.querySelector("#closePrintBtn").click();

// 段位系统
const rk = window.__cnV2.getRankInfo();
ok(rk && rk.cur && rk.cur.name, `段位系统正常（当前 ${rk && rk.cur && rk.cur.name}）`);

window.__cnV2.go("topics");
document.querySelector('[data-pack="reading"]').click();
ok(document.querySelector("#sc-play").textContent.includes("1/8"), "阅读专项进入 8 题模式");

window.__cnV2.startQuick10();
ok(document.querySelector("#sc-play").textContent.includes("1/10"), "10分钟专练进入 10 题模式");

// 9. 学情分析页（3分段Tab）与旧存档保留校验
window.__cnV2.go("stats");
ok(document.querySelector("#sc-stats").textContent.includes("今日与累计概况"), "学情实时数据 Tab 渲染正常");
document.querySelector('[data-st="exams"]').click();
ok(document.querySelector("#sc-stats svg polyline") !== null, "校内8卷 Tab 渲染 8 套真卷 SVG 走势图");
ok(document.querySelector("#sc-stats").textContent.includes("动态提分处方"), "校内8卷 Tab 渲染提分处方");
const savedRoot = JSON.parse(window.localStorage.getItem("treasureWriting_v1"));
ok(savedRoot.essays && savedRoot.essays.old1 && savedRoot.essays.old1.done === true, "旧版作文存档完整保留不被覆盖");
ok(savedRoot.v2 && savedRoot.v2.summary.total >= 22, "新版答题统计已持久化");

console.log(`V2 TESTS DONE: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
