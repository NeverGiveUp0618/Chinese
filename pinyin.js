/* ============================================================
 * 寻宝作文记 · 拼音闯关内容源 pinyin.js（2026-09-02 新增）
 *
 * 为什么加这一块：站里原来只有「阅读」和「作文」，拼音是这两件事的地基 ——
 * 看拼音写词语写不对、字典查不着字，读和写都会卡住。
 *
 * 设计原则（和全站一致）：
 *  1. 六关从基础到高阶，一关只解决一件事，前一关是后一关的前提。
 *  2. 不做听音题。她主要在微信里打开，语音合成在国产安卓上不可靠，
 *     所以全部题目都能「只看不听」做出来（辨析题给的是汉字例词，不是音频）。
 *  3. 每关先给一张「学一学」讲解卡（规则 + 口诀），再练；答错立刻讲为什么。
 *  4. 错题会自动多出现几次，不额外做打卡。
 *
 * 题型：
 *  choice 四选一        { q, options[], a: 正确项下标, why }
 *  write  看拼音写词语   { q, a: 正确汉字, why }
 *  sort   按音序排队     { q, items[], a: 正确顺序数组, why }
 *
 * 【重要】正文引号一律用「」，不要用直引号，会截断 JS 字符串。
 * ============================================================ */

const PINYIN_LEVELS = [

/* ========================================================
 * 第 1 关 · 声母认全
 * ======================================================== */
{
  id: "p1", icon: "🅱️", name: "声母认全", sub: "23 个声母，先把脸认熟",
  goal: "认全 23 个声母，b d p q 不再看反，平舌翘舌分得清。",
  teach: `声母一共 <b>23</b> 个，它们从来不单独当一个字的音，总是站在最前面领路：<br><br>
    <div class="pyRow">b　p　m　f　　d　t　n　l</div>
    <div class="pyRow">g　k　h　　j　q　x</div>
    <div class="pyRow">zh　ch　sh　r　　z　c　s</div>
    <div class="pyRow">y　w</div><br>
    <b>最容易看反的四个</b>：b d p q。记住一句话 ——<br>
    <b>右下 b，左下 d；右上 p，左上 q</b>（说的是那个小肚子鼓在哪边）。<br><br>
    <b>翘舌音</b>是 zh ch sh r（舌尖翘起来顶上颚），<br>
    <b>平舌音</b>是 z c s（舌尖平平地抵住上门牙）。`,
  quiz: [
    { id:"p1a", type:"choice", q:"声母一共有多少个？", options:["21 个","23 个","24 个","26 个"], a:1, why:"声母 23 个。有的书上说 21 个，那是没把 y 和 w 算进去 —— 课本按 23 个记。" },
    { id:"p1b", type:"choice", q:"下面哪一个<b>不是</b>声母？", options:["zh","ai","sh","ch"], a:1, why:"ai 是复韵母，站在后面；zh ch sh 都是翘舌声母，站在前面。" },
    { id:"p1c", type:"choice", q:"「爸」的声母是哪一个？", options:["b","p","d","f"], a:0, why:"爸 bà，开头是 b。" },
    { id:"p1d", type:"choice", q:"「大」的声母是哪一个？", options:["b","d","t","p"], a:1, why:"大 dà，开头是 d。d 的小肚子鼓在<b>右边</b>，b 的小肚子鼓在<b>左边</b>，别看反。" },
    { id:"p1e", type:"choice", q:"「棋」的声母是哪一个？", options:["p","q","j","x"], a:1, why:"棋 qí，开头是 q。q 的尾巴朝下、肚子在左；p 的肚子在右。" },
    { id:"p1f", type:"choice", q:"「泡」的声母是哪一个？", options:["b","d","p","q"], a:2, why:"泡 pào，开头是 p。" },
    { id:"p1g", type:"choice", q:"下面哪一组全是<b>翘舌音</b>？", options:["z c s","zh ch sh","j q x","g k h"], a:1, why:"翘舌音是 zh ch sh r，读的时候舌尖要翘起来。z c s 是平舌音。" },
    { id:"p1h", type:"choice", q:"下面哪一组全是<b>平舌音</b>？", options:["zh ch sh","z c s","b p m","d t n"], a:1, why:"平舌音只有 z c s 三个，舌头是平的。" },
    { id:"p1i", type:"choice", q:"「飞机」的「飞」，声母是哪一个？", options:["h","f","w","p"], a:1, why:"飞 fēi，声母 f。f 和 h 最容易混：f 用上牙咬下唇，h 是从喉咙出气。" },
    { id:"p1j", type:"choice", q:"「回家」的「回」，声母是哪一个？", options:["f","h","w","k"], a:1, why:"回 huí，声母 h。" },
    { id:"p1k", type:"choice", q:"「牛奶」这两个字的声母是？", options:["都是 n","都是 l","前 n 后 l","前 l 后 n"], a:0, why:"牛 niú、奶 nǎi，都是 n。n 要用鼻子出气，l 只用舌尖。" },
    { id:"p1l", type:"choice", q:"「蓝色」的「蓝」，声母是哪一个？", options:["n","l","r","m"], a:1, why:"蓝 lán，声母 l。和「南 nán」只差这一个声母。" },
    { id:"p1m", type:"choice", q:"哪一个声母永远不会自己单独成为一个音节？", options:["y","w","zh","以上三个都能自己成音节"], a:2, why:"y 和 w 可以独立成音节（yī 一、wǔ 五）；zh 必须配韵母，比如 zhī。" },
    { id:"p1n", type:"choice", q:"「知识」两个字的声母分别是？", options:["z、s","zh、sh","z、sh","zh、s"], a:1, why:"知 zhī、识 shí，都是翘舌音。" },
    { id:"p1o", type:"choice", q:"「自己」的「自」，声母是哪一个？", options:["zh","z","j","c"], a:1, why:"自 zì，是平舌音 z。和「知 zhī」一平一翘，别混。" },
    { id:"p1p", type:"choice", q:"「草」和「吵」的声母分别是？", options:["c、ch","ch、c","c、c","ch、ch"], a:0, why:"草 cǎo 平舌，吵 chǎo 翘舌。" },
    { id:"p1q", type:"choice", q:"「日」的声母是哪一个？", options:["r","l","y","ri"], a:0, why:"日 rì，声母是 r，它也是翘舌音家族的一员。" },
    { id:"p1r", type:"choice", q:"「哥哥」的「哥」，声母是哪一个？", options:["g","k","h","j"], a:0, why:"哥 gē，声母 g。g k h 是一组，都在喉咙后面发音。" },
    { id:"p1s", type:"choice", q:"下面哪一个字的声母是 j？", options:["气","希","鸡","七"], a:2, why:"鸡 jī 是 j；气 qì 是 q，希 xī 是 x，七 qī 是 q。j q x 是一家。" },
    { id:"p1t", type:"choice", q:"「妈」和「拿」的声母分别是？", options:["m、n","n、m","m、l","b、n"], a:0, why:"妈 mā 是 m，拿 ná 是 n。" }
  ]
},

/* ========================================================
 * 第 2 关 · 韵母与整体认读
 * ======================================================== */
{
  id: "p2", icon: "🅾️", name: "韵母全家福", sub: "单韵母、复韵母、鼻韵母 + 整体认读",
  goal: "分清三类韵母，认出 16 个整体认读音节（它们不用拼）。",
  teach: `韵母站在声母<b>后面</b>，一共 24 个，分成三家：<br><br>
    <b>① 单韵母（6 个）</b><div class="pyRow">a　o　e　i　u　ü</div>
    <b>② 复韵母（9 个）</b><div class="pyRow">ai　ei　ui　ao　ou　iu　ie　üe　er</div>
    <b>③ 鼻韵母（9 个）</b><br>
    前鼻音（收音在舌尖）<div class="pyRow">an　en　in　un　ün</div>
    后鼻音（收音在鼻子后面）<div class="pyRow">ang　eng　ing　ong</div><br>
    <b>整体认读音节（16 个）</b>：它们<b>不用拼</b>，看见就直接读出来 ——
    <div class="pyRow">zhi chi shi ri　zi ci si</div>
    <div class="pyRow">yi wu yu　ye yue yuan　yin yun ying</div>
    比如 zhi 不能读成「zh—i」再拼，它整个就读「知」。`,
  quiz: [
    { id:"p2a", type:"choice", q:"单韵母一共有几个？", options:["5 个","6 个","8 个","9 个"], a:1, why:"a o e i u ü，一共 6 个。" },
    { id:"p2b", type:"choice", q:"下面哪一个是<b>单</b>韵母？", options:["ai","ao","e","an"], a:2, why:"e 是单韵母；ai、ao 是复韵母，an 是鼻韵母。" },
    { id:"p2c", type:"choice", q:"下面哪一个是<b>复</b>韵母？", options:["in","ie","ing","u"], a:1, why:"ie 是复韵母（两个元音连着读）；in 和 ing 都带鼻音，是鼻韵母。" },
    { id:"p2d", type:"choice", q:"下面哪一个是<b>后鼻</b>韵母？", options:["an","en","ang","in"], a:2, why:"带 ng 的才是后鼻韵母：ang eng ing ong。只带 n 的是前鼻韵母。" },
    { id:"p2e", type:"choice", q:"前鼻韵母有哪几个？", options:["an en in un ün","ang eng ing ong","ai ei ui","a o e i u ü"], a:0, why:"前鼻韵母 5 个：an en in un ün，收音时舌尖抵住上牙床。" },
    { id:"p2f", type:"choice", q:"「花」huā 里的韵母是哪一个？", options:["u","a","ua","h"], a:2, why:"huā = h + ua，韵母是 ua。中间的 u 叫介母。" },
    { id:"p2g", type:"choice", q:"「桥」qiáo 里的韵母是哪一个？", options:["ao","iao","ia","o"], a:1, why:"qiáo = q + i + ao，韵母是 iao。" },
    { id:"p2h", type:"choice", q:"下面哪一个是<b>整体认读音节</b>（看见就读、不用拼）？", options:["zhu","zhi","zha","zhe"], a:1, why:"zhi 是整体认读音节。zhu、zha、zhe 都要用声母加韵母拼出来。" },
    { id:"p2i", type:"choice", q:"整体认读音节一共有几个？", options:["10 个","13 个","16 个","20 个"], a:2, why:"16 个：zhi chi shi ri zi ci si yi wu yu ye yue yuan yin yun ying。" },
    { id:"p2j", type:"choice", q:"下面哪一个<b>不是</b>整体认读音节？", options:["yuan","ying","yang","yun"], a:2, why:"yang 要拼（y + ang），不是整体认读。yuan、ying、yun 都是。" },
    { id:"p2k", type:"choice", q:"「儿」ér 里的 er 属于哪一类？", options:["单韵母","复韵母","鼻韵母","声母"], a:1, why:"er 归在复韵母里，它很特别 —— 从来不跟任何声母相拼，只能自己成音节。" },
    { id:"p2l", type:"choice", q:"「灯」dēng 的韵母是前鼻音还是后鼻音？", options:["前鼻音 en","后鼻音 eng","单韵母 e","复韵母 ei"], a:1, why:"dēng 的韵母是 eng，带 ng 就是后鼻音。「等 děng」也一样。" },
    { id:"p2m", type:"choice", q:"「门」mén 的韵母是？", options:["en","eng","ei","e"], a:0, why:"mén 的韵母是 en，前鼻音。和「蒙 méng」只差一个 g。" },
    { id:"p2n", type:"choice", q:"下面哪个音节里<b>没有</b>字母 u？", options:["guī","zhuō","huā","hǎo"], a:3, why:"hǎo = h + ao，没有 u；另外三个分别含 ui、uo、ua。" },
    { id:"p2o", type:"choice", q:"ü 这个韵母，读的时候嘴要怎么样？", options:["张得最大","撮成小圆圈","咧开笑","不用动"], a:1, why:"ü 是撮口呼，嘴唇要撮成一个小圆圈，像吹口哨。" },
    { id:"p2p", type:"choice", q:"下面哪一组全是<b>复</b>韵母？", options:["ai ei ui","an en in","ang eng ing","a o e"], a:0, why:"ai ei ui 都是两个元音连读；第二组是前鼻，第三组是后鼻，第四组是单韵母。" },
    { id:"p2q", type:"choice", q:"「雪」xuě 的韵母是哪一个？", options:["ue","üe","e","ie"], a:1, why:"韵母是 üe。因为跟在 x 后面，两点被省略写成了 xue，但读的还是 üe。" },
    { id:"p2r", type:"choice", q:"「英」yīng 属于哪一类音节？", options:["两拼音节","三拼音节","整体认读音节","没有韵母"], a:2, why:"ying 是 16 个整体认读音节之一，看见直接读。" },
    { id:"p2s", type:"choice", q:"「乌」wū 和「屋」wū 用的是同一个整体认读音节吗？", options:["是，都是 wu","不是，一个 wu 一个 u","不是，一个是 wu 一个是 yu","它们不是整体认读"], a:0, why:"都是 wu，只是汉字不同。wu 是整体认读音节。" },
    { id:"p2t", type:"choice", q:"「云」yún 里的韵母，其实是哪一个？", options:["un","ün","yn","n"], a:1, why:"yun 是整体认读音节，它记的音是 ün。所以「云」和「军 jūn」的韵母是同一个。" }
  ]
},

/* ========================================================
 * 第 3 关 · 声调与标调规则
 * ======================================================== */
{
  id: "p3", icon: "📐", name: "声调站对位置", sub: "四声 + 调号该标在哪个字母上",
  goal: "会读四声，知道调号该落在哪个字母头上 —— 这是写拼音最常丢分的地方。",
  teach: `四个声调：<b>ā（一声，平）　á（二声，往上扬）　ǎ（三声，先降后升）　à（四声，往下砸）</b><br><br>
    调号该标在谁头上？记这首<b>标调歌</b>：<br>
    <div class="pyChant">有 a 别放过，<br>没 a 找 o e，<br>i u 并列标在后，<br>单个韵母不用说。</div>
    再加一条：<b>标在 i 上要把点去掉</b> —— 写 ī，不写 í 上面还留着点。<br><br>
    举例：<br>
    hǎo 有 a，标 a　·　duō 没 a 有 o，标 o<br>
    xiū 是 i u 并列，标<b>后面</b>的 u　·　guī 也是并列，标<b>后面</b>的 i`,
  quiz: [
    { id:"p3a", type:"choice", q:"「好」hao 的调号应该标在哪个字母上？", options:["h","a","o","随便"], a:1, why:"有 a 别放过 —— 只要有 a，调号就标在 a 上，写作 hǎo。" },
    { id:"p3b", type:"choice", q:"「多」duo 的调号应该标在哪个字母上？", options:["d","u","o","不用标"], a:2, why:"没有 a，就找 o 或 e —— 这里有 o，标 o，写作 duō。" },
    { id:"p3c", type:"choice", q:"「牛」niu 的调号应该标在哪个字母上？", options:["n","i","u","i 和 u 都标"], a:2, why:"i u 并列标在后 —— iu 里 u 在后面，标 u，写作 niú。" },
    { id:"p3d", type:"choice", q:"「水」shui 的调号应该标在哪个字母上？", options:["u","i","s","h"], a:1, why:"ui 里 i 在后面，所以标 i，写作 shuǐ。和 niú 正好相反，别记混。" },
    { id:"p3e", type:"choice", q:"「学」xue 的调号应该标在哪个字母上？", options:["x","u","e","都行"], a:2, why:"没有 a，就找 o 或 e —— 这里有 e，标 e，写作 xué。" },
    { id:"p3f", type:"choice", q:"给 i 标调号的时候，i 上面原来的那个点要怎么办？", options:["保留","去掉","换成两点","移到旁边"], a:1, why:"标调时把 i 的点去掉，写成 ī í ǐ ì，不能又是点又是调号。" },
    { id:"p3g", type:"choice", q:"「妈 mā」是第几声？", options:["一声","二声","三声","四声"], a:0, why:"一声是平的一横 ā，读起来又高又平。" },
    { id:"p3h", type:"choice", q:"「马 mǎ」是第几声？", options:["一声","二声","三声","四声"], a:2, why:"三声的符号是先往下再往上的一个勾 ǎ。" },
    { id:"p3i", type:"choice", q:"下面哪个字读<b>第二声</b>？", options:["妈","麻","马","骂"], a:1, why:"麻 má 是二声，声音一路往上扬，像在问「啊？」" },
    { id:"p3j", type:"choice", q:"「骂」mà 的声调符号长什么样？", options:["ˉ","ˊ","ˇ","ˋ"], a:3, why:"四声是从左上往右下砸的一撇 ˋ，读起来又急又重。" },
    { id:"p3k", type:"choice", q:"「爱」ai 的调号标在哪里？", options:["a","i","两个都标","不标"], a:0, why:"有 a 别放过，标 a，写作 ài。" },
    { id:"p3l", type:"choice", q:"「飞」fei 的调号标在哪里？", options:["f","e","i","都行"], a:1, why:"没有 a，找 o e —— 有 e 标 e，写作 fēi。" },
    { id:"p3m", type:"choice", q:"「路」lu 的调号标在哪里？", options:["l","u","不用标","标在 l 和 u 中间"], a:1, why:"只有一个韵母 u，那就标它 —— 单个韵母不用说，写作 lù。" },
    { id:"p3n", type:"choice", q:"下面哪个音节的调号标错了？", options:["hǎo","xiū","guī","niǔ"], a:3, why:"「牛」应写 niú：iu 里 u 在后面，调号该标 u。前面三个都是对的。" },
    { id:"p3o", type:"choice", q:"「教室」的「室」读第几声？", options:["一声 shī","二声 shí","三声 shǐ","四声 shì"], a:3, why:"室 shì 是四声。「十 shí」才是二声。" },
    { id:"p3p", type:"choice", q:"下面哪一个音节<b>没有</b>声调符号也读得对？", options:["妈 ma","的 de（轻声）","马 ma","骂 ma"], a:1, why:"轻声不标调号，读得又轻又短，比如「我的 wǒ de」。" },
    { id:"p3q", type:"choice", q:"「月亮」的「月」yue，调号标在哪里？", options:["y","u","e","不标"], a:2, why:"üe 里没有 a，有 e 就标 e，写作 yuè。" },
    { id:"p3r", type:"choice", q:"「鸟」niao 的调号标在哪里？", options:["n","i","a","o"], a:2, why:"iao 里有 a，有 a 别放过 —— 标 a，写作 niǎo。" },
    { id:"p3s", type:"choice", q:"「回」hui 的调号标在哪里？", options:["h","u","i","中间"], a:2, why:"ui 里 i 在后面，标 i，写作 huí。" },
    { id:"p3t", type:"choice", q:"「秋」qiu 的调号标在哪里？", options:["q","i","u","a"], a:2, why:"iu 里 u 在后面，标 u，写作 qiū。" },
    { id:"p3u", type:"choice", q:"同样是 i 和 u 挨在一起，为什么 niú 标 u、shuǐ 标 i？", options:["因为声母不同","因为一个是 iu、一个是 ui，都标在后面那个","随便标的","因为声调不同"], a:1, why:"口诀说的是「标在<b>后</b>」：iu 后面是 u，ui 后面是 i。看顺序，不看是哪个字母。" }
  ]
},

/* ========================================================
 * 第 4 关 · 拼读规则
 * ======================================================== */
{
  id: "p4", icon: "🔗", name: "拼读的规矩", sub: "两拼、三拼、ü 去点、y w 变身",
  goal: "会拼三拼音节，记住 ü 什么时候去点、i u ü 单独成音节时怎么写。",
  teach: `<b>两拼音节</b>：声母 + 韵母，比如 b－ā → bā。<br>
    <b>三拼音节</b>：声母 + <b>介母</b> + 韵母，比如 j－i－ā → jiā。中间那个 i 或 u 就叫介母，拼的时候「声轻介快韵母响」。<br><br>
    <b>ü 上两点的规矩（最容易错）</b><br>
    <div class="pyChant">小 ü 见了 j q x y，<br>脱下帽子敬个礼；<br>见了 n l 不能脱，<br>两点老老实实戴着。</div>
    所以：jù（句）qù（去）xū（需）yú（鱼）都写成 u；<br>
    而 nǚ（女）lǜ（绿）必须留两点 —— 因为 nu、lu 另有其字（努 nǔ、路 lù）。<br><br>
    <b>i u ü 自己当音节时要变身</b>：<br>
    i → yi　u → wu　ü → yu　·　ie → ye　üe → yue　iu → you　ui → wei　un → wen`,
  quiz: [
    { id:"p4a", type:"choice", q:"「家」jiā 属于哪一种音节？", options:["两拼音节","三拼音节","整体认读音节","没有声母"], a:1, why:"j + i + a，中间的 i 是介母，所以是三拼音节。" },
    { id:"p4b", type:"choice", q:"「花」huā 里的介母是哪一个？", options:["h","u","a","没有介母"], a:1, why:"h－u－a，中间的 u 就是介母。" },
    { id:"p4c", type:"choice", q:"下面哪一个是<b>两拼</b>音节？", options:["xiǎo","guā","bā","liàng"], a:2, why:"bā 只有声母 b + 韵母 a；另外三个中间都有介母。" },
    { id:"p4d", type:"choice", q:"「去」这个字，正确的拼音是？", options:["qù","qǜ","cù","qiù"], a:0, why:"ü 见了 q 要去掉两点，写成 qù —— 但读的时候还是 ü 的音。" },
    { id:"p4e", type:"choice", q:"「女」这个字，正确的拼音是？", options:["nù","nǚ","nǔ","niǔ"], a:1, why:"ü 见了 n 不能去点，必须写 nǚ。写成 nǔ 就变成「努」了。" },
    { id:"p4f", type:"choice", q:"「绿」这个字，正确的拼音是？", options:["lù","lǜ","liù","lǚ"], a:1, why:"lǜ 要留两点。写成 lù 就成了「路」。" },
    { id:"p4g", type:"choice", q:"ü 遇到下面哪一组声母时要去掉两点？", options:["n l","j q x y","z c s","g k h"], a:1, why:"小 ü 见了 j q x y，脱下帽子敬个礼；见了 n l 就不能脱。" },
    { id:"p4h", type:"choice", q:"「鱼」的拼音 yú，其中的 u 实际读的是哪个音？", options:["u","ü","o","iu"], a:1, why:"yu 是整体认读音节，记的是 ü 的音。y 后面的 u 一律读 ü。" },
    { id:"p4i", type:"choice", q:"韵母 i 自己单独成一个音节时，要写成什么？", options:["i","yi","wi","ii"], a:1, why:"i 单独成音节要写 yi，比如「一 yī」。" },
    { id:"p4j", type:"choice", q:"韵母 u 自己单独成一个音节时，要写成什么？", options:["u","yu","wu","ou"], a:2, why:"u 单独成音节要写 wu，比如「五 wǔ」。" },
    { id:"p4k", type:"choice", q:"韵母 ü 自己单独成一个音节时，要写成什么？", options:["ü","yu","wu","yü"], a:1, why:"ü 单独成音节写 yu（两点也去掉），比如「雨 yǔ」。" },
    { id:"p4l", type:"choice", q:"韵母 ie 自己单独成音节时写作？", options:["ie","yie","ye","wie"], a:2, why:"ie → ye，比如「叶 yè」。" },
    { id:"p4m", type:"choice", q:"韵母 ui 自己单独成音节时写作？", options:["ui","wui","wei","yui"], a:2, why:"ui → wei，比如「围 wéi」「为 wèi」。" },
    { id:"p4n", type:"choice", q:"「西安」的拼音是 Xī'ān，中间那个小撇是干什么的？", options:["表示停顿","隔音符号，防止读成 xiān","表示重音","写错了"], a:1, why:"这是<b>隔音符号</b>。不加的话 xian 会被读成一个字「先」。" },
    { id:"p4o", type:"choice", q:"下面哪一个音节需要用隔音符号？", options:["pí'ǎo（皮袄）","xuésheng（学生）","gōngyuán（公园）","dà hǎi（大海）"], a:0, why:"pi 和 ao 连写会被误读，所以「皮袄」写作 pí'ǎo。a o e 开头的音节接在别的音节后面，就要加隔音符号。" },
    { id:"p4p", type:"choice", q:"三拼音节的拼读口诀是？", options:["声轻介快韵母响","前音重后音轻","有 a 别放过","一口气读到底"], a:0, why:"声母轻、介母快、韵母响亮 —— 这样三个音才连得起来。" },
    { id:"p4q", type:"choice", q:"「装」zhuāng 是几拼音节？", options:["两拼","三拼","整体认读","四拼"], a:1, why:"zh + u + ang，中间 u 是介母，三拼音节。" },
    { id:"p4r", type:"choice", q:"「句子」的「句」写成 jù，那它的韵母到底是 u 还是 ü？", options:["是 u","是 ü，只是两点省略了","两个都行","没有韵母"], a:1, why:"j q x 后面永远不会跟真正的 u，看见 ju 就知道它读 jü。" },
    { id:"p4s", type:"choice", q:"下面哪个拼音写<b>错</b>了？", options:["jú（橘）","qún（群）","nǚ（女）","lù（绿）"], a:3, why:"「绿」必须写 lǜ。lù 是「路」。" },
    { id:"p4t", type:"choice", q:"「云」yún 里的 un，实际读的是？", options:["un","ün","uen","n"], a:1, why:"y 后面的 u 一律读 ü，所以 yun 记的是 ün 的音。" }
  ]
},

/* ========================================================
 * 第 5 关 · 最容易错的辨析
 * ======================================================== */
{
  id: "p5", icon: "🔍", name: "火眼金睛辨读音", sub: "平翘舌 · 前后鼻 · n l · f h · 多音字",
  goal: "把最容易读错、写错的几组音分开，并认识常用多音字。",
  teach: `这一关全是<b>最常丢分的几组</b>：<br><br>
    <b>平舌 z c s</b> ↔ <b>翘舌 zh ch sh</b><br>
    自 zì－知 zhī　·　草 cǎo－吵 chǎo　·　四 sì－是 shì<br><br>
    <b>前鼻 an en in</b> ↔ <b>后鼻 ang eng ing</b><br>
    班 bān－帮 bāng　·　陈 chén－成 chéng　·　金 jīn－京 jīng<br><br>
    <b>n</b> ↔ <b>l</b>：南 nán－蓝 lán　·　<b>f</b> ↔ <b>h</b>：飞 fēi－灰 huī<br><br>
    <b>多音字</b>：同一个字，在不同的词里读音不一样。判断的唯一办法是<b>看它组的是什么词</b>，
    比如「行」在「银行」里读 háng，在「行走」里读 xíng。`,
  quiz: [
    { id:"p5a", type:"choice", q:"「四」的正确读音是？", options:["shì","sì","sī","shí"], a:1, why:"四 sì 是平舌；「是 shì」才是翘舌。" },
    { id:"p5b", type:"choice", q:"「三十」的「十」正确读音是？", options:["sí","sì","shí","shì"], a:2, why:"十 shí，翘舌 + 二声。「四 sì」是平舌 + 四声。" },
    { id:"p5c", type:"choice", q:"下面哪个字是<b>平舌音</b>？", options:["朝","森","窗","茶"], a:1, why:"森 sēn 是平舌 s；朝 cháo、窗 chuāng、茶 chá 都是翘舌 ch。" },
    { id:"p5d", type:"choice", q:"「操场」两个字的声母是？", options:["c、ch","ch、c","c、c","ch、ch"], a:0, why:"操 cāo 平舌，场 chǎng 翘舌，一平一翘。" },
    { id:"p5e", type:"choice", q:"「金子」的「金」，韵母是前鼻还是后鼻？", options:["前鼻 in","后鼻 ing","复韵母 ie","单韵母 i"], a:0, why:"金 jīn 是前鼻音；「京 jīng」才是后鼻音。" },
    { id:"p5f", type:"choice", q:"「北京」的「京」正确读音是？", options:["jīn","jīng","qīng","jǐng"], a:1, why:"京 jīng，后鼻音，收音时鼻子后面有振动。" },
    { id:"p5g", type:"choice", q:"下面哪一个是<b>后鼻</b>音的字？", options:["班","蓝","帮","陈"], a:2, why:"帮 bāng 是后鼻；班 bān、蓝 lán、陈 chén 都是前鼻。" },
    { id:"p5h", type:"choice", q:"「成功」的「成」正确读音是？", options:["chén","chéng","céng","chèng"], a:1, why:"成 chéng，后鼻音、二声。「陈 chén」是前鼻音。" },
    { id:"p5i", type:"choice", q:"「南方」的「南」声母是？", options:["l","n","m","r"], a:1, why:"南 nán 是 n。「蓝 lán」才是 l，两个字只差这一个声母。" },
    { id:"p5j", type:"choice", q:"「牛奶」和「流动」，开头的声母分别是？", options:["n、l","l、n","都是 n","都是 l"], a:0, why:"牛 niú 是 n，流 liú 是 l。n 走鼻子，l 走舌尖。" },
    { id:"p5k", type:"choice", q:"「灰色」的「灰」声母是？", options:["f","h","hu","k"], a:1, why:"灰 huī 是 h。「飞 fēi」才是 f。" },
    { id:"p5l", type:"choice", q:"下面哪一组读音<b>完全相同</b>？", options:["飞机 / 灰机","四 / 是","蓝 / 南","做 / 坐"], a:3, why:"做 zuò 和坐 zuò 读音完全一样；其余三组都是刻意放在一起的易混音。" },
    { id:"p5m", type:"choice", q:"「银行」的「行」读什么？", options:["xíng","háng","hàng","xìng"], a:1, why:"表示做生意的地方读 háng：银行、行业。走路的意思才读 xíng。" },
    { id:"p5n", type:"choice", q:"「行走」的「行」读什么？", options:["háng","xíng","xìng","hèng"], a:1, why:"和走路、可以有关的读 xíng：行走、不行、行动。" },
    { id:"p5o", type:"choice", q:"「音乐」的「乐」读什么？", options:["lè","yuè","yào","luò"], a:1, why:"和音乐有关读 yuè；表示高兴才读 lè（快乐）。" },
    { id:"p5p", type:"choice", q:"「长大」的「长」读什么？", options:["cháng","zhǎng","chàng","zhàng"], a:1, why:"表示生长、年纪大读 zhǎng：长大、班长。表示距离长才读 cháng。" },
    { id:"p5q", type:"choice", q:"「首都」的「都」读什么？", options:["dōu","dū","dòu","du"], a:1, why:"表示大城市读 dū：首都、都市。表示全部才读 dōu。" },
    { id:"p5r", type:"choice", q:"「睡觉」的「觉」读什么？", options:["jué","jiào","jiǎo","juě"], a:1, why:"睡觉读 jiào；觉得、感觉读 jué。" },
    { id:"p5s", type:"choice", q:"「好奇」的「好」读什么？", options:["hǎo","hào","hāo","hào 或 hǎo 都行"], a:1, why:"表示喜欢读 hào：好奇、爱好。表示优点才读 hǎo。" },
    { id:"p5t", type:"choice", q:"「重复」的「重」读什么？", options:["zhòng","chóng","zhǒng","chōng"], a:1, why:"表示再一次读 chóng：重复、重新。表示分量才读 zhòng。" },
    { id:"p5u", type:"choice", q:"「空气」和「有空」，两个「空」分别读？", options:["kōng、kòng","kòng、kōng","都读 kōng","都读 kòng"], a:0, why:"空气 kōngqì（一声，指空间）；有空 yǒukòng（四声，指时间上的空闲）。" },
    { id:"p5v", type:"choice", q:"下面哪个词里的「差」读 chū chāi 的 chāi？", options:["差不多","出差","参差不齐","差生"], a:1, why:"出差读 chāi；差不多读 chà；参差读 cī。一个字三个音，看词定音。" },
    { id:"p5w", type:"choice", q:"「弯曲」的「曲」读什么？", options:["qǔ","qū","qù","qiū"], a:1, why:"表示不直读 qū：弯曲、曲折。歌曲、乐曲才读 qǔ。" },
    { id:"p5x", type:"choice", q:"要判断多音字读哪个音，最靠谱的办法是？", options:["看它笔画多少","看它组成的词是什么意思","看它在句子第几个字","随便挑一个"], a:1, why:"多音字<b>因义定音</b>：先想这个词是什么意思，音就跟出来了。" }
  ]
},

/* ========================================================
 * 第 6 关 · 高阶应用
 * ======================================================== */
{
  id: "p6", icon: "🏆", name: "拼音真本事", sub: "看拼音写词语 · 变调轻声 · 音序查字典",
  goal: "把拼音用起来：写得出词、读得对变调、查得到字典。",
  teach: `<b>① 看拼音写词语</b>：这是四年级考试的固定题型，靠的是「拼音 → 读音 → 想到那个词」。<br><br>
    <b>② 变调（写的是原调，读的是变调）</b><br>
    <div class="pyChant">「一」：一天 yì tiān　一年 yì nián　一起 yì qǐ　一个 yí gè<br>（后面是四声就读二声，其余读四声；序数「第一」不变）<br><br>
    「不」：不去 bú qù（后面四声 → 读二声）　不来 bù lái<br><br>
    两个三声连在一起，前一个读成二声：<br>你好 nǐ hǎo 实际读作 ní hǎo</div>
    <b>③ 轻声</b>：又轻又短，不标调号 —— 桌子 zhuō zi、我们 wǒ men、萝卜 luó bo。<br><br>
    <b>④ 音序查字典</b>：先看首字母的<b>大写</b>，按 A B C D…的顺序找。「灿」的音序是 <b>C</b>。`,
  quiz: [
    { id:"p6a", type:"write", q:"看拼音写词语：<b>xī shuài</b>", a:"蟋蟀", why:"《蟋蟀的住宅》里的主角。两个字都是虫字旁。" },
    { id:"p6b", type:"write", q:"看拼音写词语：<b>yǐn bì</b>", a:"隐蔽", why:"隐蔽 = 藏起来不容易被发现。" },
    { id:"p6c", type:"write", q:"看拼音写词语：<b>shèn zhòng</b>", a:"慎重", why:"慎重 = 小心认真地对待。注意「慎」是竖心旁。" },
    { id:"p6d", type:"write", q:"看拼音写词语：<b>cháo shuǐ</b>", a:"潮水", why:"《观潮》一课的词。潮 cháo 是翘舌音。" },
    { id:"p6e", type:"write", q:"看拼音写词语：<b>lǒng zhào</b>", a:"笼罩", why:"笼罩 = 像笼子一样盖住。「笼」在这里读 lǒng。" },
    { id:"p6f", type:"write", q:"看拼音写词语：<b>jūn yún</b>", a:"均匀", why:"均匀 = 各部分一样多。两个字都是前鼻音。" },
    { id:"p6g", type:"write", q:"看拼音写词语：<b>hén jì</b>", a:"痕迹", why:"痕迹 = 留下的印子。" },
    { id:"p6h", type:"write", q:"看拼音写词语：<b>biān fú</b>", a:"蝙蝠", why:"《夜间飞行的秘密》里的蝙蝠。都是虫字旁。" },
    { id:"p6i", type:"write", q:"看拼音写词语：<b>léi dá</b>", a:"雷达", why:"雷达就是从蝙蝠身上得到启发发明的。" },
    { id:"p6j", type:"write", q:"看拼音写词语：<b>zhàng ài</b>", a:"障碍", why:"障碍 = 挡路的东西。「碍」是石字旁。" },
    { id:"p6k", type:"write", q:"看拼音写词语：<b>qīng tíng</b>", a:"蜻蜓", why:"蜻蜓，两个字都是虫字旁，右边分别是「青」和「廷」。" },
    { id:"p6l", type:"write", q:"看拼音写词语：<b>càn làn</b>", a:"灿烂", why:"灿烂 = 光彩鲜明。两个字都是火字旁。" },
    { id:"p6m", type:"write", q:"看拼音写词语：<b>pí juàn</b>", a:"疲倦", why:"疲倦 = 很累。「疲」是病字头。" },
    { id:"p6n", type:"write", q:"看拼音写词语：<b>fán zhí</b>", a:"繁殖", why:"繁殖 = 生出后代。「殖」是歹字旁。" },
    { id:"p6o", type:"write", q:"看拼音写词语：<b>huī fù</b>", a:"恢复", why:"恢复 = 变回原来的样子。" },
    { id:"p6p", type:"choice", q:"「一个」的「一」实际读第几声？", options:["一声 yī","二声 yí","三声 yǐ","四声 yì"], a:1, why:"「个」是四声，「一」在四声前面要变读二声：yí gè。" },
    { id:"p6q", type:"choice", q:"「一起」的「一」实际读第几声？", options:["一声 yī","二声 yí","三声 yǐ","四声 yì"], a:3, why:"「起」是三声，不是四声，所以「一」读四声：yì qǐ。" },
    { id:"p6r", type:"choice", q:"「第一名」的「一」读第几声？", options:["一声 yī","二声 yí","四声 yì","轻声"], a:0, why:"用作<b>序数</b>时不变调，老老实实读一声：dì yī míng。" },
    { id:"p6s", type:"choice", q:"「不去」的「不」实际读第几声？", options:["二声 bú","四声 bù","一声 bū","轻声"], a:0, why:"「去」是四声，「不」在四声前变读二声：bú qù。" },
    { id:"p6t", type:"choice", q:"「你好」这两个都是三声的字，实际怎么读？", options:["都读三声","前一个变二声，读作 ní hǎo","后一个变二声","前一个变轻声"], a:1, why:"两个三声碰头，前一个读成二声 —— 但<b>写</b>的时候还是写 nǐ hǎo。" },
    { id:"p6u", type:"choice", q:"下面哪个词里的第二个字读<b>轻声</b>？", options:["桌子","大海","飞机","红花"], a:0, why:"桌子 zhuō zi，「子」读轻声，又轻又短，不标调号。" },
    { id:"p6v", type:"choice", q:"「萝卜」的「卜」读什么？", options:["bǔ","bo（轻声）","bú","pǔ"], a:1, why:"萝卜 luó bo，「卜」在这里读轻声。" },
    { id:"p6w", type:"choice", q:"「花儿」huār 这种读法叫什么？", options:["轻声","儿化","变调","多音字"], a:1, why:"儿化：儿字不单独成音节，和前面的字合成一个音，写作 huār。" },
    { id:"p6x", type:"choice", q:"「灿」字的<b>音序</b>是哪个字母？", options:["c","C","cn","càn"], a:1, why:"音序就是拼音<b>第一个字母的大写</b>：càn → C。查字典先按它找。" },
    { id:"p6y", type:"choice", q:"查字典时，音序 J 和音序 Q，哪个排在前面？", options:["J","Q","一样","看笔画"], a:0, why:"按 26 个字母的顺序：J 在 Q 前面。" },
    { id:"p6z", type:"sort", q:"按<b>音序</b>（字典里的先后）把这四个字排好队", items:["猫","狗","鸡","鸭"], a:["狗","鸡","猫","鸭"], why:"狗 gǒu→G，鸡 jī→J，猫 māo→M，鸭 yā→Y。按 G J M Y 排。" },
    { id:"p6A", type:"sort", q:"这四个字里有<b>两个都是 X 开头</b> —— 按音序排好队", items:["雪","春","秋","夏"], a:["春","秋","夏","雪"], why:"春 chūn→C，秋 qiū→Q，夏 xià→X，雪 xuě→X。C 在最前；夏和雪都是 X，再比第二个字母 i < u，所以夏在前。" },
    { id:"p6B", type:"sort", q:"这四个字里有<b>三个都是 H 开头</b> —— 按音序排好队", items:["海","江","河","湖"], a:["海","河","湖","江"], why:"海 hǎi、河 hé、湖 hú 都是 H，第二个字母 a < e < u；江 jiāng 是 J，排最后。" }
  ]
}
];

/* 全站拼音题总数，供首页显示与测试断言 */
const PINYIN_TOTAL = PINYIN_LEVELS.reduce((n, l) => n + l.quiz.length, 0);
