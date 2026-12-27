/* 多年级切换（四上/四下/五上/五下/六上/六下）全量内容体检与交互回归测试 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scripts = [
  "audio/baibai/manifest.js",
  "data.js",
  "pinyin.js",
  "hanzi.js",
  "rhetoric.js",
  "sentence.js",
  "classics.js",
  "exam-reading.js",
  "essay-library.js",
  "grades/g4b.js",
  "grades/g5a.js",
  "grades/g5b.js",
  "grades/g6a.js",
  "grades/g6b.js",
  "check.js",
  "app.js"
];

let okN = 0, badN = 0;
const ok = (c, m) => { c ? (okN++, console.log("  ✓ " + m)) : (badN++, console.log("  ✗ " + m)); };

const dom = new JSDOM(html, { url: "https://nevergiveup0618.github.io/Chinese/", runScripts: "outside-only" });
const w = dom.window, doc = w.document;
w.scrollTo = () => {};
w.AudioContext = undefined;
w.webkitAudioContext = undefined;
w.HTMLMediaElement.prototype.load = () => {};
w.HTMLMediaElement.prototype.play = () => Promise.resolve();
w.eval(scripts.map(s => fs.readFileSync(path.join(root, s), "utf8")).join("\n;\n"));

// 1. 校验 5 个新增学期数据包结构、ID 唯一性、纯文字无听音、write 字块覆盖 ans、modelEssays cloze
const NEW_CODES = ["4b", "5a", "5b", "6a", "6b"];
const globalIds = new Set();
let schemaBad = 0, poolBad = 0, audioBad = 0;

NEW_CODES.forEach(code => {
  const p = w.GRADE_PACKS && w.GRADE_PACKS[code];
  ok(!!p, `加载学期包 ${code}（${p ? p.label : "缺失"}）`);
  if (!p) return;
  ok(p.hanzi.length === 4 && p.sentence.length === 4 && p.rhetoric.length === 4 && p.classics.length === 4,
    `${code} 四大基础模块均为 4 关/组`);
  ok(p.examReadings.length === 4 && p.essays.length === 6 && p.modelEssays.length === 8,
    `${code} 考场阅读 4 篇 + 周末作文 6 篇 + 原创范文 8 篇`);

  p.hanzi.forEach(u => u.quiz.forEach(q => {
    if (globalIds.has(q.id)) schemaBad++;
    globalIds.add(q.id);
    if (/听音|播放|录音/.test(q.q)) audioBad++;
    if (q.kind === "write") {
      const okPool = Array.isArray(q.pool) && q.pool.length === 6 && new Set(q.pool).size === 6 && [...q.ans].every(ch => q.pool.includes(ch));
      if (!okPool) poolBad++;
    } else if (!Array.isArray(q.o) || q.o.length !== 4 || q.a < 0 || q.a > 3) schemaBad++;
  }));

  [...p.sentence, ...p.rhetoric, ...p.classics].forEach(l => l.quiz.forEach(q => {
    if (globalIds.has(q.id)) schemaBad++;
    globalIds.add(q.id);
    if (/听音|播放|录音/.test(q.q)) audioBad++;
    if (!Array.isArray(q.o) || q.o.length !== 4 || q.a < 0 || q.a > 3) schemaBad++;
  }));

  p.examReadings.forEach(r => {
    if (globalIds.has(r.id)) schemaBad++;
    globalIds.add(r.id);
    if (!Array.isArray(r.paras) || r.paras.length < 3 || !Array.isArray(r.qs) || r.qs.length !== 4) schemaBad++;
    r.qs.forEach(q => {
      if (q.paraIdx < 0 || q.paraIdx >= r.paras.length || !Array.isArray(q.o) || q.o.length !== 4 || q.a < 0 || q.a > 3) schemaBad++;
    });
  });

  p.essays.forEach(e => {
    if (globalIds.has(e.id)) schemaBad++;
    globalIds.add(e.id);
    if (!e.title || !Array.isArray(e.outline) || e.outline.length < 3) schemaBad++;
  });

  p.modelEssays.forEach(m => {
    if (globalIds.has(m.id)) schemaBad++;
    globalIds.add(m.id);
    if (!Array.isArray(m.cloze) || !m.cloze.join("").includes("{{")) schemaBad++;
  });
});

ok(schemaBad === 0, "5 个学期全部题目/阅读/作文/范文 ID 零冲突且结构完整");
ok(poolBad === 0, "全部看拼音拼词语 6 字点选池无重复且完整覆盖答案字");
ok(audioBad === 0, "全部题目纯文字可做，零听音依赖");

// 2. 首页 6 学期切换器交互 & 基础/阅读/写作/模考同步切换
const gradeBtns = doc.querySelectorAll("#gradeBar [data-grade]");
ok(gradeBtns.length === 6, "首页显示 6 个学期切换按钮（四上~六下）");
ok(doc.querySelector('#gradeBar [data-grade="4a"]').classList.contains("on"), "默认选中四上，兼容原有全部进度");

// 切到五上，验证基础/阅读/写作/模考全部切换为五上内容
doc.querySelector('#gradeBar [data-grade="5a"]').click();
ok(doc.querySelector('#gradeBar [data-grade="5a"]').classList.contains("on"), "点击五上立即切换高亮");
ok(doc.getElementById("scr-home").textContent.includes("五上"), "首页标题与模考卡片同步显示五上");

doc.getElementById("goBasics").click();
ok(doc.getElementById("scr-basics").textContent.includes("五年级上册"), "基础提分页同步切换为五年级上册");
doc.getElementById("goHanzi").click();
ok(doc.getElementById("scr-hanzi").textContent.includes("五上生字过关") && doc.getElementById("scr-hanzi").textContent.includes("《白鹭》"), "生字过关同步切换为五上教材单元");

doc.querySelector('#tabbar [data-tab="reading"]').click();
ok(doc.getElementById("scr-reading").textContent.includes("五上考场精读专练"), "考场阅读同步切换为五上精读");

doc.querySelector('#tabbar [data-tab="writing"]').click();
doc.getElementById("goEssay").click();
ok(doc.getElementById("scr-essay").textContent.includes("五年级上册周末作文") && doc.getElementById("scr-essay").textContent.includes("心爱之物"), "周末作文同步切换为五上单元习作");

doc.querySelector('#tabbar [data-tab="writing"]').click();
doc.getElementById("goModels").click();
ok(doc.getElementById("scr-models").textContent.includes("五年级上册原创作文库"), "范文库同步切换为五上原创范文");

// 切到六下跑 10 分钟模考
doc.querySelector('#tabbar [data-tab="home"]').click();
doc.querySelector('#gradeBar [data-grade="6b"]').click();
doc.getElementById("goMock").click();
const mockCard = doc.querySelector("#scr-mock .card");
ok(!!mockCard && mockCard.dataset.qid.startsWith("6b_"), "六下 10 分钟模考精准抽取六下题目");

// 切回四上，确认原有 200 篇范文库与 8 单元生字完好无损
doc.querySelector('#tabbar [data-tab="home"]').click();
doc.querySelector('#gradeBar [data-grade="4a"]').click();
doc.getElementById("goBasics").click();
doc.getElementById("goHanzi").click();
ok(doc.getElementById("scr-hanzi").textContent.includes("四上生字过关") && doc.getElementById("scr-hanzi").textContent.includes("《观潮》"), "切回四上原有生字与进度完好无损");

console.log(`\n${badN ? "✗" : "✓"} 多年级切换测试：通过 ${okN} 项，失败 ${badN} 项`);
process.exit(badN ? 1 : 0);
