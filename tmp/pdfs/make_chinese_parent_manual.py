from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak,
    Table, TableStyle, KeepTogether, Flowable
)
from reportlab.pdfgen import canvas
from reportlab.pdfbase.pdfmetrics import stringWidth
from pypdf import PdfReader
import os


OUT = "/Users/xiaojin/Downloads/寻宝作文记-家长使用手册.pdf"
FONT = "/System/Library/AssetsV2/com_apple_MobileAsset_Font8/53fe5be564086fefc7523ccd0a31200acf92e0e5.asset/AssetData/STHEITI.ttf"

pdfmetrics.registerFont(TTFont("CN", FONT))
pdfmetrics.registerFont(TTFont("CN-Bold", FONT))
pdfmetrics.registerFontFamily("CN", normal="CN", bold="CN-Bold")

PAGE_W, PAGE_H = A4
MARGIN = 17 * mm
CONTENT_W = PAGE_W - 2 * MARGIN

INK = colors.HexColor("#4B3826")
MUTED = colors.HexColor("#806D59")
GOLD = colors.HexColor("#D59B2D")
GOLD_DARK = colors.HexColor("#9A641C")
PARCHMENT = colors.HexColor("#FFF9ED")
CREAM = colors.HexColor("#F7EBD3")
GREEN = colors.HexColor("#4F7F60")
GREEN_BG = colors.HexColor("#EDF6EE")
BLUE = colors.HexColor("#4D7591")
BLUE_BG = colors.HexColor("#EDF5FA")
RED = colors.HexColor("#B45C50")
RED_BG = colors.HexColor("#FCEFEB")
PURPLE = colors.HexColor("#755D91")
PURPLE_BG = colors.HexColor("#F3EFF8")
WHITE = colors.white


styles = getSampleStyleSheet()
body = ParagraphStyle("body", fontName="CN", fontSize=10, leading=16, textColor=INK,
                      spaceAfter=5, wordWrap="CJK")
small = ParagraphStyle("small", parent=body, fontSize=8.4, leading=13, textColor=MUTED)
tiny = ParagraphStyle("tiny", parent=body, fontSize=7.3, leading=11, textColor=MUTED)
h1 = ParagraphStyle("h1", fontName="CN-Bold", fontSize=17, leading=23, textColor=WHITE,
                    spaceAfter=9, wordWrap="CJK")
h2 = ParagraphStyle("h2", fontName="CN-Bold", fontSize=13, leading=18, textColor=GOLD_DARK,
                    spaceBefore=5, spaceAfter=5, wordWrap="CJK")
h3 = ParagraphStyle("h3", fontName="CN-Bold", fontSize=10.5, leading=15, textColor=INK,
                    spaceBefore=3, spaceAfter=3, wordWrap="CJK")
center = ParagraphStyle("center", parent=body, alignment=TA_CENTER)
cover_title = ParagraphStyle("cover_title", fontName="CN-Bold", fontSize=29, leading=38,
                             textColor=INK, alignment=TA_CENTER, wordWrap="CJK")
cover_sub = ParagraphStyle("cover_sub", fontName="CN", fontSize=13, leading=20,
                           textColor=GOLD_DARK, alignment=TA_CENTER, wordWrap="CJK")


class Compass(Flowable):
    def __init__(self, size=44 * mm):
        super().__init__()
        self.width = self.height = size
    def draw(self):
        c = self.canv
        s = self.width
        cx = cy = s / 2
        c.saveState()
        c.setFillColor(colors.HexColor("#FFF3D4")); c.circle(cx, cy, s * .43, fill=1, stroke=0)
        c.setStrokeColor(GOLD); c.setLineWidth(2); c.circle(cx, cy, s * .37, fill=0, stroke=1)
        c.setFillColor(RED)
        p = c.beginPath(); p.moveTo(cx, cy + s*.31); p.lineTo(cx-s*.07, cy); p.lineTo(cx+s*.07, cy); p.close()
        c.drawPath(p, fill=1, stroke=0)
        c.setFillColor(BLUE)
        p = c.beginPath(); p.moveTo(cx, cy - s*.31); p.lineTo(cx-s*.07, cy); p.lineTo(cx+s*.07, cy); p.close()
        c.drawPath(p, fill=1, stroke=0)
        c.setFillColor(INK); c.circle(cx, cy, s*.035, fill=1, stroke=0)
        c.setFont("CN-Bold", 9); c.drawCentredString(cx, cy+s*.40, "北")
        c.restoreState()


class RouteMap(Flowable):
    def __init__(self):
        super().__init__(); self.width = CONTENT_W; self.height = 55 * mm
    def draw(self):
        c = self.canv; w = self.width; h = self.height
        c.saveState()
        c.setFillColor(colors.HexColor("#F8EFD9")); c.roundRect(0, 0, w, h, 10, fill=1, stroke=0)
        # hills and river
        c.setFillColor(colors.HexColor("#DDEBCF"))
        for x, y, r in [(35,43,28),(105,57,38),(360,45,34),(430,64,45)]:
            c.circle(x, y, r, fill=1, stroke=0)
        c.setStrokeColor(colors.HexColor("#91BED0")); c.setLineWidth(9); c.setLineCap(1)
        p=c.beginPath(); p.moveTo(8,24); p.curveTo(115,60,180,2,270,35); p.curveTo(350,65,410,15,w-8,42); c.drawPath(p)
        routes = [
            (GREEN, [(42,100,"桂林"),(145,145,"拉萨"),(262,116,"哈尔滨"),(405,135,"三亚")], "山河奇境"),
            (GOLD_DARK, [(76,48,"北京"),(190,78,"西安"),(310,54,"洛阳"),(440,83,"南京")], "古都时光"),
            (PURPLE, [(32,15,"厦门"),(155,24,"成都"),(285,12,"敦煌"),(422,28,"广州")], "匠心风物"),
        ]
        for color, pts, label in routes:
            c.setStrokeColor(color); c.setLineWidth(2)
            p=c.beginPath(); p.moveTo(pts[0][0],pts[0][1])
            for x,y,_ in pts[1:]: p.lineTo(x,y)
            c.drawPath(p)
            for x,y,name in pts:
                c.setFillColor(WHITE); c.setStrokeColor(color); c.circle(x,y,6,fill=1,stroke=1)
                c.setFillColor(INK); c.setFont("CN",7.2); c.drawCentredString(x,y+9,name)
            c.setFillColor(color); c.setFont("CN-Bold",7.5); c.drawString(pts[0][0]-18, pts[0][1]-18, label)
        c.setFillColor(MUTED); c.setFont("CN",6.6); c.drawRightString(w-8,5,"示意图：相对方位用于探索，不代表精确地理距离")
        c.restoreState()


def P(text, style=body): return Paragraph(text, style)

def section_bar(n, title):
    return Table([[P(str(n), ParagraphStyle("num", fontName="CN-Bold", fontSize=13, textColor=WHITE, alignment=TA_CENTER)),
                   P(title, h1)]], colWidths=[13*mm, CONTENT_W-13*mm], rowHeights=[14*mm],
                 style=TableStyle([
                     ("BACKGROUND",(0,0),(-1,-1),GOLD_DARK),("BACKGROUND",(0,0),(0,0),GOLD),
                     ("VALIGN",(0,0),(-1,-1),"MIDDLE"),("LEFTPADDING",(1,0),(1,0),10),
                     ("TOPPADDING",(0,0),(-1,-1),0),("BOTTOMPADDING",(0,0),(-1,-1),0),
                 ]))

def callout(title, text, kind="green"):
    palettes = {
        "green": (GREEN, GREEN_BG), "blue": (BLUE, BLUE_BG), "red": (RED, RED_BG),
        "purple": (PURPLE, PURPLE_BG), "gold": (GOLD_DARK, PARCHMENT)
    }
    color, bg = palettes[kind]
    return Table([[P(title, ParagraphStyle("ct", fontName="CN-Bold", fontSize=9.4, leading=14, textColor=color)),
                   P(text, ParagraphStyle("cb", parent=small, fontSize=8.5, leading=13, textColor=INK))]],
                 colWidths=[31*mm, CONTENT_W-31*mm],
                 style=TableStyle([
                     ("BACKGROUND",(0,0),(-1,-1),bg),("BOX",(0,0),(-1,-1),0.7,color),
                     ("VALIGN",(0,0),(-1,-1),"TOP"),("LEFTPADDING",(0,0),(-1,-1),8),
                     ("RIGHTPADDING",(0,0),(-1,-1),8),("TOPPADDING",(0,0),(-1,-1),7),
                     ("BOTTOMPADDING",(0,0),(-1,-1),7),
                 ]))

def step_table(rows, widths=None):
    data=[]
    for i,(title,text) in enumerate(rows,1):
        data.append([P(str(i), ParagraphStyle("sn", fontName="CN-Bold", fontSize=10, textColor=WHITE, alignment=TA_CENTER)),
                     P(title, h3), P(text, small)])
    widths = widths or [9*mm, 37*mm, CONTENT_W-46*mm]
    return Table(data, colWidths=widths, repeatRows=0,
                 style=TableStyle([
                     ("BACKGROUND",(0,0),(0,-1),GOLD),("VALIGN",(0,0),(-1,-1),"TOP"),
                     ("GRID",(1,0),(-1,-1),0.45,colors.HexColor("#E5D5B8")),
                     ("BACKGROUND",(1,0),(-1,-1),colors.white),
                     ("LEFTPADDING",(0,0),(-1,-1),6),("RIGHTPADDING",(0,0),(-1,-1),6),
                     ("TOPPADDING",(0,0),(-1,-1),6),("BOTTOMPADDING",(0,0),(-1,-1),6),
                 ]))

def feature_table(rows, col1=38*mm):
    data=[[P("功能", ParagraphStyle("th", fontName="CN-Bold", fontSize=9, textColor=WHITE)),
           P("怎么用 / 看什么", ParagraphStyle("th2", fontName="CN-Bold", fontSize=9, textColor=WHITE))]]
    for a,b in rows: data.append([P(a,h3),P(b,small)])
    return Table(data,colWidths=[col1,CONTENT_W-col1],repeatRows=1,
                 style=TableStyle([
                     ("BACKGROUND",(0,0),(-1,0),GOLD_DARK),("GRID",(0,0),(-1,-1),.45,colors.HexColor("#DEC9A4")),
                     ("VALIGN",(0,0),(-1,-1),"TOP"),("BACKGROUND",(0,1),(-1,-1),colors.white),
                     ("ROWBACKGROUNDS",(0,1),(-1,-1),[colors.white,PARCHMENT]),
                     ("LEFTPADDING",(0,0),(-1,-1),7),("RIGHTPADDING",(0,0),(-1,-1),7),
                     ("TOPPADDING",(0,0),(-1,-1),6),("BOTTOMPADDING",(0,0),(-1,-1),6),
                 ]))

def bullets(items, style=body):
    return [P("• " + x, style) for x in items]

def header_footer(c, doc):
    c.saveState()
    if doc.page > 1:
        c.setStrokeColor(colors.HexColor("#E6D7BC")); c.line(MARGIN, PAGE_H-12*mm, PAGE_W-MARGIN, PAGE_H-12*mm)
        c.setFont("CN", 7.5); c.setFillColor(MUTED)
        c.drawString(MARGIN, PAGE_H-9.5*mm, "寻宝作文记 · 家长使用手册")
        c.drawRightString(PAGE_W-MARGIN, PAGE_H-9.5*mm, "nevergiveup0618.github.io/Chinese/")
    c.setStrokeColor(colors.HexColor("#E6D7BC")); c.line(MARGIN, 11*mm, PAGE_W-MARGIN, 11*mm)
    c.setFont("CN", 7); c.setFillColor(MUTED)
    c.drawString(MARGIN, 7.5*mm, "版本：2026年7月")
    c.drawRightString(PAGE_W-MARGIN, 7.5*mm, str(doc.page))
    c.restoreState()


def build():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    doc = BaseDocTemplate(OUT, pagesize=A4, leftMargin=MARGIN, rightMargin=MARGIN,
                          topMargin=17*mm, bottomMargin=16*mm,
                          title="寻宝作文记 · 家长使用手册", author="寻宝作文记")
    frame=Frame(MARGIN,16*mm,CONTENT_W,PAGE_H-33*mm,id="main",leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0)
    doc.addPageTemplates(PageTemplate(id="all",frames=[frame],onPage=header_footer))
    story=[]

    # Cover
    story += [Spacer(1,16*mm), Compass(), Spacer(1,7*mm), P("寻宝作文记", cover_title),
              P("家长使用手册", ParagraphStyle("cover2", parent=cover_title, fontSize=22, leading=29, textColor=GOLD_DARK)),
              Spacer(1,3*mm), P("从一句话的城市探险，到一篇完整作文", cover_sub), Spacer(1,10*mm)]
    story.append(callout("这本手册讲什么", "怎样陪孩子使用每个板块、怎样看数据和批阅作文，以及每项操作为什么这样安排。<b>不需要每天讲课，也不需要坐在旁边盯全过程。</b>", "gold"))
    story += [Spacer(1,8*mm), P("家长先记住三件事", h2)]
    story += bullets([
        "孩子平日按首页的“今日探险”做，约 10 分钟即可；周末再组装一篇作文。",
        "系统只提示“有没有用到某个写作技巧”，不评价作文好坏；作文质量由家长在批阅台判断。",
        "作品保存在当前浏览器，务必定期复制备份码。"
    ])
    story += [Spacer(1,7*mm), P("入口：https://nevergiveup0618.github.io/Chinese/", center),
              P("家长后台密码：223826", center), PageBreak()]

    # 1 Quick start
    story += [section_bar(1,"第一次打开：5 分钟完成设置"), Spacer(1,4*mm),
              P("不需要安装 App。建议用孩子固定使用的手机或平板浏览器打开网站，再“添加到主屏幕”。",body),
              step_table([
                  ("打开网站", "进入上方网址，确认首页能看到“今日探险”和三个主要入口。"),
                  ("添加到主屏幕", "iPhone/iPad：Safari 的分享按钮 → 添加到主屏幕。Android：浏览器菜单 → 添加到主屏幕。以后像 App 一样打开。"),
                  ("进入家长设置", "滑到首页底部，点“家长设置”，输入密码 <b>223826</b>。先查看奖励与钱包、备份与恢复。"),
                  ("确认共享钱包", "如果英语网站已有金币或转盘券，这里应显示同一余额。两个网站必须使用同一浏览器、同一域名入口。"),
                  ("做第一次备份", "家长设置 → 备份与恢复 → 复制备份码，保存到微信收藏、备忘录或自己的云盘。")
              ]), Spacer(1,5*mm),
              callout("为什么固定设备", "学习记录和孩子写下的句子保存在浏览器本机。换浏览器、无痕模式、清除网站数据，都可能让进度看起来“消失”。", "red"),
              Spacer(1,4*mm), P("推荐的每周节奏",h2),
              feature_table([
                  ("周一至周五", "每天完成首页三件小事；状态好就多做，状态不好完成一项也算有进展。"),
                  ("周末一次", "从“把宝物写成作文”进入，选一个课本主题，用平日积累的句子完成四段作文。"),
                  ("作文完成后", "家长当天或第二天进入批阅台，读完、给星、写两句具体评语。")
              ]), PageBreak()]

    # 2 Daily
    story += [section_bar(2,"每天怎么用：一趟约 10 分钟的探险"), Spacer(1,4*mm),
              P("首页的“今日探险”把一天拆成三件小事。孩子不用先看教程，点进去就会看到任务并立即获得回应。",body),
              step_table([
                  ("完成 1 个寻宝任务", "选地图、进城市、翻知识卡，再写一个小片段。"),
                  ("写 1 个脑洞", "随便写，没有标准答案；也可以再做一个寻宝任务代替。"),
                  ("收进 1 句宝物", "把今天满意的一句话存进宝石库，作为以后作文的素材。")
              ]), Spacer(1,5*mm),
              callout("完成今日探险", "三项完成后获得 <b>20 金币 + 1 张转盘券</b>。记录是累计式的：漏一天不会扣掉已有章、装备或天数。", "green"),
              Spacer(1,5*mm), P("家长怎样陪最省力",h2)]
    story += bullets([
        "开始前只问：“今天想去哪个地方？”把选择权交给孩子。",
        "孩子卡住时先让她看示例或换一题，不要立刻口述一整句让她照抄。",
        "系统回应后，可以只追问一个细节：“当时是什么声音？”“你手上是什么感觉？”",
        "如果她今天明显抗拒，完成一个句子就停；不要为了打卡把一次短练习拖成争执。"
    ])
    story += [Spacer(1,4*mm), callout("为什么只安排三件事", "目标明确、结束点可见，孩子更容易开始；每天留下少量可复用素材，比临到作文时一次写很多更实用。", "blue"),
              Spacer(1,5*mm), P("首页其他入口",h2),
              feature_table([
                  ("探险护照", "看累计天数、城市章、路线勋章和小獾装备。"),
                  ("脑洞任务", "没有对错的自由表达入口；点“想到什么就写什么”后才出现输入框。"),
                  ("宝石库", "查看自己存下的句子，也可把旧句换一种技巧重写。"),
                  ("把宝物写成作文", "进入六个四年级课本主题的周末作文。")
              ]), PageBreak()]

    # 3 map
    story += [section_bar(3,"漫画地图与城市寻宝"), Spacer(1,3*mm), RouteMap(), Spacer(1,3*mm),
              P("网站共有 3 条漫画路线、16 座城市、80 个微写作任务。地图表达大致相对方位，路线和距离是游戏化示意，不等同于真实比例地图。",small),
              P("孩子的操作顺序",h2),
              step_table([
                  ("选路线", "在山河奇境、古都时光、匠心风物中挑一条感兴趣的路线。"),
                  ("选城市", "点已解锁的城市；正常模式下逐步开放，家长测试模式可全部预览。"),
                  ("翻知识卡", "每座城市有 4 张卡，逐张查看，并回答一个三选一的小问题。"),
                  ("选寻宝任务", "每城有 5 题，覆盖写景、状物、写人、写事、美食等题材。"),
                  ("写并收宝物", "根据指定法宝写一个片段；系统立即提示是否检测到目标技巧，可继续修改或保存。")
              ]), Spacer(1,4*mm),
              callout("为什么先看城市卡", "写作最常见的困难是“没东西可写”。城市卡先提供可见、可闻、可想象的材料，再让孩子写，减少面对空白输入框的压力。", "green"),
              Spacer(1,4*mm),
              callout("地图怎么理解", "城市位置用于帮助建立方向感；涉及真实地理知识时，以教材、正规地图或权威资料为准。不要让孩子把线路长度当成实际距离。", "blue"), PageBreak()]

    # 4 tools
    story += [section_bar(4,"六件写作法宝：系统到底在检查什么"), Spacer(1,4*mm),
              P("系统不判断句子“好不好”，只检查孩子有没有尝试指定技巧。没检测到时给修改提示；孩子仍然可以保留自己的表达。",body),
              feature_table([
                  ("比喻杖 · 比喻", "检查是否出现“像、仿佛、犹如”等结构。家长可追问：像什么具体东西？"),
                  ("五感镜 · 五感", "寻找看、听、闻、尝、摸的细节。家长可鼓励在“看到”之外再补一种感官。"),
                  ("分解刀 · 动作分解", "寻找多个连续动作。家长可问：先做什么？接着呢？最后呢？"),
                  ("读心术 · 心理描写", "寻找想法、情绪或身体反应。家长可问：心跳、手、脸有什么变化？"),
                  ("环境笔 · 环境烘托", "寻找天气、光线、声音、远近景物等。家长可问：周围当时是什么样？"),
                  ("对话铃 · 对话", "寻找引号和说话方式。家长可提醒：让人物真正开口，写清怎么说。")
              ],col1=43*mm), Spacer(1,4*mm),
              callout("检测没通过怎么办", "先读系统提示，让孩子自己补一个细节；仍不想改也可以保存。不要把关键词检测当成作文分数，它只是一次技巧练习。", "red"),
              Spacer(1,4*mm), P("家长回应模板",h2),
              feature_table([
                  ("先说看见了什么", "“我一下就看见那块石头凉凉的、滑溜溜的。”"),
                  ("再问一个小问题", "“如果再加一个声音，会是什么声音？”"),
                  ("把决定权还给她", "“你想现在补进去，还是先收进宝石库？”")
              ]),
              Spacer(1,4*mm), P("避免说：“系统都说没用到，你这句不对。”系统可能漏检，孩子也可能用了另一种有效写法。", ParagraphStyle("warn", parent=small, textColor=RED)), PageBreak()]

    # 5 idea gem
    story += [section_bar(5,"脑洞任务、宝石库与“宝物变身”"), Spacer(1,4*mm),
              P("这三个板块负责把“愿意写”“留下素材”“会改写”连起来。它们不是额外作业，而是为周末作文准备零件。",body),
              P("脑洞任务",h2),
              step_table([
                  ("先看题目", "进入后先浏览脑洞提示，不会立刻弹出键盘。"),
                  ("决定要写", "点“想到什么就写什么”，输入框和键盘才出现。"),
                  ("提交或换题", "写完立即得到回应；不喜欢题目可随时“换一个脑洞”。")
              ]), Spacer(1,4*mm),
              callout("为什么不一进来就弹键盘", "孩子要先看清内容、产生一点想法，再决定是否输入。先让屏幕被键盘占满，会让她只看到“又要写字”。", "purple"),
              Spacer(1,5*mm), P("宝石库",h2),
              feature_table([
                  ("查看宝物", "按来源、日期和法宝保存孩子写过的句子。平时可以随手翻看。"),
                  ("宝物变身", "选择一句旧句，再选另一件法宝重写；新版本单独保留，不覆盖原句。"),
                  ("带去作文", "写周末作文时，从自己的宝物中挑合适句子放进四段结构。")
              ]), Spacer(1,4*mm),
              callout("为什么保留旧版本", "孩子能直接看到自己怎样从一句话改出另一种写法，也不会因为修改而失去原来的表达。", "green"),
              Spacer(1,4*mm),
              callout("家长小动作", "每周从宝石库挑一句念给孩子听，具体说出你喜欢哪个画面或声音。不要把宝石库变成错别字检查清单。", "gold"), PageBreak()]

    # 6 essay
    story += [section_bar(6,"周末作文：把平日宝物组装成完整文章"), Spacer(1,4*mm),
              P("“把宝物写成作文”提供 6 个四年级课本主题：推荐一个好地方、小小“动物园”、观察日记、我的乐园、故事新编、我学会了＿＿。",body),
              step_table([
                  ("选主题", "让孩子先选最想写、素材最多的题，不必按顺序。"),
                  ("看四段提示", "页面把文章拆成四个部分，每段有清楚的问题提示，避免面对整张空白页。"),
                  ("调用宝物", "从宝石库选以前写过的城市片段、脑洞句或改写句，放进合适段落。"),
                  ("补连接", "孩子自己补开头、前后连接和结尾，让几块素材成为一件完整的事。"),
                  ("提交给家长", "完成后获得 <b>30 金币 + 2 张转盘券</b>，文章进入家长批阅台。")
              ]), Spacer(1,5*mm),
              callout("为什么拆成四段", "孩子需要处理的是“这一段写什么”，而不是同时解决选材、结构、语言和篇幅。四段只是支架，不是必须永久套用的固定模板。", "green"),
              Spacer(1,4*mm), P("家长在旁边时，只做三件事",h2)]
    story += bullets([
        "帮她回忆宝石库里有没有能用的句子；不要替她整段重写。",
        "段落卡住时只问当前这一段的问题，不提前要求她把全文想完。",
        "提交前先让她自己读一遍，优先检查漏字、句号和明显读不通的地方。"
    ])
    story += [Spacer(1,4*mm), callout("完成不等于定稿", "第一次提交的重点是把文章完整写出来。家长批阅后，如孩子愿意，可再挑一处改得更清楚；不建议一次标满所有问题。", "blue"), PageBreak()]

    # 7 review
    story += [section_bar(7,"作文批阅台：家长怎样看、怎样评"), Spacer(1,4*mm),
              P("路径：首页底部“家长设置” → 输入 223826 → 作文批阅台。首页若提示有待批阅作文，也可直接从家长后台进入。",body),
              step_table([
                  ("先完整读一遍", "第一遍只读内容，不边读边改。先找出最有画面、最真实或最有意思的一处。"),
                  ("看技巧提示", "系统会列出检测到的比喻、五感、动作分解等，供参考；这不是评分结果。"),
                  ("给星", "星级由家长根据本次完成情况决定。建议与孩子自身上一次比较，不横向比较。"),
                  ("写两句话", "第一句具体说好在哪里；第二句只提一个下次可尝试的小目标。"),
                  ("提交批阅", "评语会显示给孩子。首次完成这篇批阅，还会发 <b>2 张转盘券 + 20 金币</b>。")
              ]), Spacer(1,4*mm),
              P("可直接参考的评语",h2),
              feature_table([
                  ("具体肯定", "“你写火锅‘滋滋冒油’，我读的时候好像真的听见了。”"),
                  ("一个目标", "“下次可以把你第一口吃下去时的表情再写一句。”"),
                  ("保留作者权", "“这是我的建议，你可以选一处改，也可以告诉我为什么想保留原句。”")
              ]), Spacer(1,4*mm),
              callout("不要这样批", "不要只写“很好/继续努力”；不要把错别字、标点、结构、选材一次全部圈满；不要用系统是否检测到关键词来判定作文质量。", "red"),
              Spacer(1,4*mm), callout("为什么必须有人批阅", "系统适合做客观的技巧提醒，但无法理解孩子真正想表达什么。家长的阅读和具体回应，才能让这次写作真正结束。", "green"), PageBreak()]

    # 8 rewards
    story += [section_bar(8,"奖励、打卡与探险护照"), Spacer(1,4*mm),
              feature_table([
                  ("寻宝任务", "按完成情况获得金币。"),
                  ("脑洞任务", "按敢不敢写和投入程度获得金币，不挑表达好坏。"),
                  ("今日探险", "三件小事完成：20 金币 + 1 张转盘券。"),
                  ("完整作文", "提交：30 金币 + 2 张转盘券。"),
                  ("家长批阅", "首次完成批阅：2 张转盘券 + 20 金币。"),
                  ("手动奖励", "家长后台可发 1 张转盘券或 50 金币。")
              ]), Spacer(1,5*mm), P("语文奖励去哪里用",h2),
              P("语文和英语使用同一个共享钱包。语文赚到的金币、转盘券可到“魔法英语乐园”的奖励屋使用，用于转盘、宠物和装饰；语文端不另做一套重复商城。",body),
              callout("使用前提", "两个网站要在同一设备、同一浏览器内打开。若一个用 Safari、一个用微信内置浏览器，余额可能无法共享。", "red"),
              Spacer(1,5*mm), P("探险护照记录什么",h2),
              feature_table([
                  ("累计探险天数", "只累计完成过的日子，不要求连续。"),
                  ("16 枚城市章", "每座城市完成指定数量任务后获得。"),
                  ("3 枚路线勋章", "随路线探索进度获得。"),
                  ("小獾装备", "作为长期成长展示，不会因停学几天而被收回。")
              ]), Spacer(1,4*mm),
              callout("为什么不设断签惩罚", "漏一天不应把以前的努力清零。护照展示的是累计成长，孩子回来时可以直接继续。", "green"), PageBreak()]

    # 9 two-site collaboration
    story += [section_bar(9,"两个网站怎样互动、怎样协同使用"), Spacer(1,4*mm),
              P("“寻宝作文记”和“魔法英语乐园”是两个独立学习空间，通过统一导航页和共享钱包连接。协同的重点是奖励互通，不是把两科进度混在一起。",body),
              P("真正互通的内容",h2),
              feature_table([
                  ("金币", "语文或英语获得的金币进入同一个钱包；任一网站显示的余额都会随之变化。"),
                  ("转盘券", "语文今日探险、作文和家长批阅获得的券，可到英语奖励屋参加转盘。"),
                  ("奖励去向", "共享奖励可用于英语端的宠物、装饰和奖励体验，让语文练习也能推动同一套长期养成。"),
                  ("统一导航页", "两个网站顶部都有“返回导航页”，孩子可从导航页选择进入英语或语文。")
              ],col1=40*mm), Spacer(1,5*mm),
              P("不会互通的内容",h2),
              feature_table([
                  ("学习进度", "英语单元、复习状态与语文城市、作文进度各自保存，不会互相解锁。"),
                  ("作品与报告", "语文句子、作文、家长评语只在语文后台；英语学习数据只在英语家长后台。"),
                  ("每日任务", "两边分别计算当天任务。语文完成不能代替英语当天学习或复习。"),
                  ("备份", "语文备份码只备份语文进度；家长应分别按两个网站各自的方式保存数据。")
              ],col1=40*mm), Spacer(1,5*mm),
              callout("转盘有一个条件", "转盘入口在英语奖励屋，通常要先完成英语当天的学习和复习，并受每天次数限制。语文赚到券，不代表可以跳过英语当天任务直接转。", "red"),
              Spacer(1,5*mm), P("推荐的协同节奏",h2),
              step_table([
                  ("平日自由选科", "当天精力有限时，英语和语文可一主一轻；不要求两个网站都做满。"),
                  ("语文积累奖励", "做城市微写作、脑洞和今日探险，把金币与转盘券放进共享钱包。"),
                  ("英语完成后兑奖", "完成英语当天学习与复习，再去奖励屋使用转盘券、照顾宠物或选择装饰。"),
                  ("周末完成闭环", "语文把宝物组装成作文，家长及时批阅；获得的奖励继续进入共享钱包。")
              ]), Spacer(1,4*mm),
              callout("为什么这样协同", "孩子不用在两科里维护两套金币和养成系统；但每科的学习记录仍保持独立，家长能看清她在英语和语文里分别做了什么。", "green"), PageBreak()]

    # 10 parent backend
    story += [section_bar(10,"家长后台：数据、钱包与测试模式"), Spacer(1,4*mm),
              P("入口：首页最底部“家长设置”，密码 223826。后台只供家长使用。",body),
              feature_table([
                  ("总览", "查看写过的句子数、寻宝任务完成数、累计打卡天数。"),
                  ("作文批阅台", "查看草稿、待批阅和已批阅作文；给星并写评语。"),
                  ("学习报告", "查看五大题材、六件法宝、宝物变身次数、探险成长和最近 7 天趋势。"),
                  ("宝库全览 / 导出", "查看全部原创句子；一键复制后可保存到微信收藏或文档。"),
                  ("奖励与钱包", "查看共享金币、转盘券；可手动发 1 张券或 50 金币。"),
                  ("备份与恢复", "复制全部语文进度的备份码；换设备时粘贴恢复。"),
                  ("测试模式", "家长验收用：全部城市解锁，可加金币、加券、生成待批阅作文、重置今日状态。")
              ],col1=42*mm), Spacer(1,4*mm),
              P("数据怎么看更有用",h2)]
    story += bullets([
        "先看孩子是否愿意持续留下句子，再看哪件法宝用得少。",
        "题材短板只作参考，不必立刻集中补弱；优先从她最喜欢的城市和题材继续。",
        "7 天没有数据时，先降低当天任务量，而不是追加补做。",
        "导出的句子可以每月存一次，形成孩子自己的写作成长档案。"
    ],small)
    story += [Spacer(1,4*mm), callout("测试模式注意", "测试数据会写入当前进度。试玩结束后，按页面提示清空测试数据并关闭测试模式，再交给孩子使用。若已有真实作品，先备份。", "red"), PageBreak()]

    # 11 backup
    story += [section_bar(11,"备份、换设备与常见故障"), Spacer(1,4*mm),
              P("最重要的维护动作：每完成一篇作文，或至少每月一次，保存新的备份码。",body),
              P("怎样备份",h2),
              step_table([
                  ("打开备份页", "家长设置 → 备份与恢复。"),
                  ("复制备份码", "点“复制备份码”，把整串文字存到微信收藏、备忘录或云盘，并标注日期。"),
                  ("定期更新", "新备份不会自动同步到旧备份；孩子又写了新内容后，要重新复制。")
              ]), Spacer(1,4*mm), P("怎样恢复",h2),
              step_table([
                  ("在目标设备打开网站", "尽量使用以后固定使用的浏览器。"),
                  ("粘贴备份码", "进入家长设置 → 备份与恢复，把完整备份码粘贴到恢复框。"),
                  ("二次确认", "恢复会覆盖目标浏览器当前语文进度。确认无误后再次点击完成恢复。")
              ]), Spacer(1,5*mm),
              callout("恢复前先备份", "如果目标设备里已经有孩子的新作品，先导出或备份。恢复不是合并，两份进度不会自动拼在一起。", "red"),
              Spacer(1,4*mm), P("常见问题速查",h2),
              feature_table([
                  ("进度突然没了", "确认是否换了浏览器、用了无痕模式或清过网站数据；有备份码就从家长后台恢复。"),
                  ("金币和英语不同", "两个站用同一设备、同一浏览器打开；不要混用微信内置浏览器与 Safari/Chrome。"),
                  ("页面还是旧版本", "先关闭网页重新打开；仍不更新时，清除该网站缓存后再进入。清除前务必先备份语文进度。"),
                  ("复制按钮失败", "长按备份码或导出文字，手动全选复制。"),
                  ("技巧检测不准确", "把它当提示而非裁判。可按原意保存，并由家长在批阅时判断。")
              ],col1=40*mm), PageBreak()]

    # 12 quick reference
    story += [section_bar(12,"一页速查：家长只需要做这些"), Spacer(1,5*mm),
              P("每天",h2)]
    story += bullets([
        "让孩子自己选地图或脑洞题；完成一个句子也算进展。",
        "只对一个具体画面、声音或动作作回应，不临时加课。"
    ])
    story += [Spacer(1,3*mm), P("每周",h2)]
    story += bullets([
        "周末从宝石库选素材，完成一篇四段作文。",
        "作文提交后尽快进入批阅台：先具体肯定，再给一个小建议。",
        "打开学习报告看趋势，不用追求每项都满。"
    ])
    story += [Spacer(1,3*mm), P("每月 / 换设备前",h2)]
    story += bullets([
        "宝库全览 → 全部复制，保存孩子的原创句子。",
        "备份与恢复 → 复制最新备份码并标注日期。"
    ])
    story += [Spacer(1,5*mm),
              callout("最重要的判断", "当孩子已经愿意打开、愿意写一句，就先让这次体验在轻松处结束。下一次还愿意回来，比一次写得很多更重要。", "gold"),
              Spacer(1,6*mm),
              P("两个网站",h2),
              feature_table([
                  ("寻宝作文记", "https://nevergiveup0618.github.io/Chinese/"),
                  ("魔法英语乐园", "https://nevergiveup0618.github.io/English/"),
                  ("统一导航页", "https://nevergiveup0618.github.io/learning/")
              ]), Spacer(1,7*mm),
              P("愿每一次打开，都是一场轻松的小探险。", ParagraphStyle("end", parent=cover_sub, fontSize=15, leading=23)),
              Spacer(1,2*mm), P("— 寻宝作文记 —", center)]

    doc.build(story)
    reader=PdfReader(OUT)
    print(f"created {OUT} pages={len(reader.pages)} size={os.path.getsize(OUT)}")


if __name__ == "__main__":
    build()
