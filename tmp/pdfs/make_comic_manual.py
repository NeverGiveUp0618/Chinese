from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from PIL import Image
import os

BASE = os.path.dirname(__file__)
ASSET = os.path.join(BASE, "comic_assets")
OUT = "/Users/xiaojin/Downloads/寻宝作文记-家长使用手册-漫画版.pdf"
FONT = "/System/Library/AssetsV2/com_apple_MobileAsset_Font8/53fe5be564086fefc7523ccd0a31200acf92e0e5.asset/AssetData/STHEITI.ttf"
pdfmetrics.registerFont(TTFont("CN", FONT))
pdfmetrics.registerFont(TTFont("CNB", FONT))

W,H=A4
INK=colors.HexColor("#443326")
MUTED=colors.HexColor("#7C6754")
GOLD=colors.HexColor("#D99B25")
GOLD2=colors.HexColor("#A96A18")
CREAM=colors.HexColor("#FFF7E6")
TEAL=colors.HexColor("#397C79")
CORAL=colors.HexColor("#CC6C55")
PURPLE=colors.HexColor("#735B95")
GREEN=colors.HexColor("#50805D")

def wrap_chars(text, max_chars):
    lines=[]
    for para in text.split("\n"):
        while len(para)>max_chars:
            cut=max_chars
            while cut>max_chars-6 and para[cut-1] in "，。！？、；：）】》」": cut-=1
            lines.append(para[:cut]); para=para[cut:]
        lines.append(para)
    return lines

def text(c, s, x, y, size=12, color=INK, bold=False, max_chars=None, leading=None, align="left"):
    c.setFont("CNB" if bold else "CN", size); c.setFillColor(color)
    lines=wrap_chars(s,max_chars) if max_chars else s.split("\n")
    leading=leading or size*1.45
    for line in lines:
        if align=="center": c.drawCentredString(x,y,line)
        elif align=="right": c.drawRightString(x,y,line)
        else: c.drawString(x,y,line)
        y-=leading
    return y

def fit_image(c,path,x,y,w,h,focus_x=.5,focus_y=.5):
    im=Image.open(path); iw,ih=im.size
    scale=max(w/iw,h/ih); sw,sh=iw*scale,ih*scale
    dx=x-(sw-w)*focus_x; dy=y-(sh-h)*focus_y
    c.saveState(); p=c.beginPath(); p.rect(x,y,w,h); c.clipPath(p,stroke=0)
    c.drawImage(path,dx,dy,sw,sh); c.restoreState()

def rounded(c,x,y,w,h,fill=colors.white,stroke=colors.HexColor("#E4C998"),radius=5*mm,lw=1):
    c.setFillColor(fill); c.setStrokeColor(stroke); c.setLineWidth(lw)
    c.roundRect(x,y,w,h,radius,fill=1,stroke=1)

def bubble(c,x,y,w,h,words,accent=GOLD,tail="left",size=11,max_chars=15):
    rounded(c,x,y,w,h,colors.white,accent,5*mm,1.4)
    c.setFillColor(colors.white); c.setStrokeColor(accent); c.setLineWidth(1.4)
    p=c.beginPath()
    if tail=="left": p.moveTo(x+16*mm,y); p.lineTo(x+9*mm,y-7*mm); p.lineTo(x+26*mm,y)
    else: p.moveTo(x+w-26*mm,y); p.lineTo(x+w-9*mm,y-7*mm); p.lineTo(x+w-16*mm,y)
    p.close(); c.drawPath(p,fill=1,stroke=1)
    text(c,words,x+w/2,y+h/2+size*.35,size,INK,True,max_chars,size*1.35,"center")

def title(c,n,t,sub=None):
    c.setFillColor(GOLD2); c.rect(0,H-25*mm,W,25*mm,fill=1,stroke=0)
    c.setFillColor(GOLD); c.rect(0,H-25*mm,24*mm,25*mm,fill=1,stroke=0)
    text(c,str(n),12*mm,H-16*mm,15,colors.white,True,align="center")
    text(c,t,31*mm,H-16.5*mm,18,colors.white,True)
    if sub: text(c,sub,W-13*mm,H-16.5*mm,8,colors.HexColor("#F8E9CD"),False,align="right")

def footer(c,p):
    c.setStrokeColor(colors.HexColor("#E4C998")); c.line(13*mm,10*mm,W-13*mm,10*mm)
    text(c,"寻宝作文记 · 漫画家长手册",13*mm,6.5*mm,7,MUTED)
    text(c,str(p),W-13*mm,6.5*mm,7,MUTED,align="right")

def card(c,x,y,w,h,num,head,body,color=GOLD):
    rounded(c,x,y,w,h,CREAM,color,4*mm,1)
    c.setFillColor(color); c.circle(x+9*mm,y+h-10*mm,5.5*mm,fill=1,stroke=0)
    text(c,str(num),x+9*mm,y+h-12*mm,10,colors.white,True,align="center")
    text(c,head,x+18*mm,y+h-9*mm,12,color,True)
    text(c,body,x+7*mm,y+h-21*mm,9.2,INK,False,19,13)

def page_cover(c):
    fit_image(c,os.path.join(ASSET,"map.jpg"),0,0,W,H,focus_x=.48,focus_y=.52)
    c.setFillColor(colors.Color(1,1,1,alpha=.86)); c.roundRect(18*mm,H-73*mm,W-36*mm,48*mm,7*mm,fill=1,stroke=0)
    text(c,"寻宝作文记",W/2,H-46*mm,28,INK,True,align="center")
    text(c,"家长漫画使用手册",W/2,H-59*mm,18,GOLD2,True,align="center")
    text(c,"少看说明，多看场景 · 8 分钟读完",W/2,H-68*mm,10,MUTED,align="center")
    bubble(c,94*mm,24*mm,91*mm,27*mm,"妈妈，今天我们去哪儿寻宝？",TEAL,"right",11,14)

def page_daily(c):
    title(c,1,"每天只做三件小事","约 10 分钟")
    fit_image(c,os.path.join(ASSET,"daily.jpg"),12*mm,H-129*mm,W-24*mm,96*mm,.5,.5)
    bubble(c,18*mm,H-78*mm,58*mm,23*mm,"我先看卡片，再决定写什么。",TEAL,"left",10,10)
    bubble(c,128*mm,H-72*mm,59*mm,22*mm,"写一句就有回应，不用先听课！",GOLD,"right",10,11)
    y=52*mm; gap=4*mm; cw=(W-30*mm-gap*2)/3
    card(c,11*mm,y,cw,48*mm,1,"寻宝一句","选城市，完成一个微写作。",TEAL)
    card(c,11*mm+cw+gap,y,cw,48*mm,2,"脑洞一个","随便写；也可再做一题。",PURPLE)
    card(c,11*mm+(cw+gap)*2,y,cw,48*mm,3,"收进宝库","把满意的一句存成宝物。",GOLD)
    rounded(c,18*mm,25*mm,W-36*mm,18*mm,colors.HexColor("#EAF5EC"),GREEN,4*mm,1)
    text(c,"三项完成：20 金币 + 1 张转盘券",W/2,31.5*mm,12,GREEN,True,align="center")
    footer(c,2)

def page_map_tools(c):
    title(c,2,"地图不是考地理，是帮她找到内容")
    fit_image(c,os.path.join(ASSET,"map.jpg"),11*mm,H-138*mm,W-22*mm,105*mm,.60,.48)
    bubble(c,17*mm,H-82*mm,57*mm,25*mm,"先选想去的城市，兴趣比顺序重要。",TEAL,"left",10,11)
    bubble(c,127*mm,H-78*mm,59*mm,24*mm,"每城 4 张知识卡、5 个小任务。",GOLD,"right",10,12)
    text(c,"六件法宝，只检查“用没用”",15*mm,75*mm,15,GOLD2,True)
    tools=[("比喻杖","像什么？"),("五感镜","看到、听到、闻到什么？"),("分解刀","先做什么，再做什么？"),
           ("读心术","心里和身体怎么了？"),("环境笔","天气、光线、声音呢？"),("对话铃","让人物开口说话。")]
    for i,(a,b) in enumerate(tools):
        col=i%2; row=i//2; x=14*mm+col*92*mm; y=55*mm-row*18*mm
        rounded(c,x,y,84*mm,14*mm,colors.white,[TEAL,PURPLE,GREEN,GOLD,CORAL,TEAL][i],3*mm,.8)
        text(c,a,x+5*mm,y+8.5*mm,9,[TEAL,PURPLE,GREEN,GOLD2,CORAL,TEAL][i],True)
        text(c,b,x+30*mm,y+8.5*mm,8.2,INK)
    text(c,"检测不到也能保存。系统是提示员，不是作文裁判。",W/2,18*mm,10.5,CORAL,True,align="center")
    footer(c,3)

def page_idea_gem(c):
    title(c,3,"从“我不想写”到“这句是我的”")
    fit_image(c,os.path.join(ASSET,"daily.jpg"),11*mm,H-130*mm,W-22*mm,97*mm,.55,.52)
    bubble(c,16*mm,H-74*mm,61*mm,23*mm,"脑洞先给我看题目，点了再出键盘。",PURPLE,"left",9.6,12)
    bubble(c,125*mm,H-76*mm,62*mm,24*mm,"写完立刻回应，还能存成宝石！",GOLD,"right",10,12)
    y=70*mm
    card(c,13*mm,y,55*mm,47*mm,1,"脑洞","没有标准答案，不挑毛病。",PURPLE)
    card(c,77*mm,y,55*mm,47*mm,2,"宝石库","每一句原创都留得下来。",GOLD)
    card(c,141*mm,y,55*mm,47*mm,3,"宝物变身","旧句换一种法宝再写。",TEAL)
    rounded(c,21*mm,30*mm,W-42*mm,27*mm,colors.HexColor("#EEF6EF"),GREEN,5*mm,1)
    text(c,"家长只做一个动作：",30*mm,47*mm,10,GREEN,True)
    text(c,"每周挑一句念给她听，说出你看见了哪个画面。",30*mm,37*mm,10.2,INK,False,29,14)
    footer(c,4)

def page_essay(c):
    title(c,4,"周末：把宝石组装成一篇作文")
    fit_image(c,os.path.join(ASSET,"essay.jpg"),10*mm,H-139*mm,W-20*mm,105*mm,.52,.54)
    bubble(c,16*mm,H-82*mm,59*mm,24*mm,"不是从空白页开始，我有自己的句子。",TEAL,"left",9.7,11)
    bubble(c,126*mm,H-79*mm,61*mm,24*mm,"四段只是脚手架，不是死模板。",GOLD,"right",9.7,12)
    labels=[("1","选课本主题"),("2","挑宝物"),("3","放进四段"),("4","补开头和连接")]
    for i,(n,s) in enumerate(labels):
        x=13*mm+i*47*mm
        rounded(c,x,69*mm,42*mm,31*mm,CREAM,[TEAL,GOLD,PURPLE,CORAL][i],4*mm,1)
        c.setFillColor([TEAL,GOLD,PURPLE,CORAL][i]); c.circle(x+21*mm,91*mm,5*mm,fill=1,stroke=0)
        text(c,n,x+21*mm,88.8*mm,9,colors.white,True,align="center")
        text(c,s,x+21*mm,76*mm,9,INK,True,align="center")
    rounded(c,18*mm,33*mm,W-36*mm,25*mm,colors.HexColor("#EDF5FA"),TEAL,4*mm,1)
    text(c,"提交作文：30 金币 + 2 张转盘券",W/2,48*mm,11.5,TEAL,True,align="center")
    text(c,"然后把手机拿给爸爸妈妈看。",W/2,39*mm,9.5,INK,align="center")
    footer(c,5)

def page_review(c):
    title(c,5,"家长批阅：两句话就够了")
    fit_image(c,os.path.join(ASSET,"essay.jpg"),11*mm,H-143*mm,W-22*mm,109*mm,.73,.5)
    bubble(c,115*mm,H-77*mm,69*mm,26*mm,"我先读她想说什么，不急着找错字。",CORAL,"right",10,13)
    y=70*mm
    card(c,13*mm,y,55*mm,48*mm,1,"完整读一遍","第一遍不边读边改。",TEAL)
    card(c,77*mm,y,55*mm,48*mm,2,"具体肯定","说清你喜欢哪个画面。",GREEN)
    card(c,141*mm,y,55*mm,48*mm,3,"只提一点","给一个下次可试的小目标。",CORAL)
    rounded(c,14*mm,29*mm,W-28*mm,29*mm,CREAM,GOLD,4*mm,1)
    text(c,"可以这样说：",22*mm,48*mm,10,GOLD2,True)
    text(c,"“火锅滋滋冒油，我读着都听见了！下次再写一句你的表情吧。”",22*mm,38*mm,9.6,INK,False,32,14)
    text(c,"首次批阅：再给孩子 2 张券 + 20 金币",W/2,18*mm,9.5,GREEN,True,align="center")
    footer(c,6)

def page_two(c):
    title(c,6,"英语 + 语文：共用奖励，各学各的")
    fit_image(c,os.path.join(ASSET,"two-sites.jpg"),9*mm,H-159*mm,W-18*mm,125*mm,.5,.5)
    bubble(c,73*mm,H-68*mm,68*mm,23*mm,"两个入口，一个奖励钱包。",GOLD,"left",11,12)
    rounded(c,13*mm,63*mm,85*mm,50*mm,colors.HexColor("#FFF4DF"),GOLD,4*mm,1)
    text(c,"互通",20*mm,101*mm,13,GOLD2,True)
    text(c,"金币\n转盘券\n统一导航入口",20*mm,89*mm,10,INK,False,None,15)
    rounded(c,112*mm,63*mm,85*mm,50*mm,colors.HexColor("#F2EEFA"),PURPLE,4*mm,1)
    text(c,"不互通",119*mm,101*mm,13,PURPLE,True)
    text(c,"两科学习进度\n作品与学习报告\n每日任务、备份",119*mm,89*mm,10,INK,False,None,15)
    rounded(c,18*mm,30*mm,W-36*mm,23*mm,colors.HexColor("#FCEEE9"),CORAL,4*mm,1)
    text(c,"语文赚到的券，要先完成英语当天学习和复习，才能去英语奖励屋转盘。",W/2,40*mm,9.3,CORAL,True,32,13,"center")
    footer(c,7)

def page_parent(c):
    title(c,7,"家长后台：只看这五个入口")
    fit_image(c,os.path.join(ASSET,"two-sites.jpg"),13*mm,H-126*mm,77*mm,92*mm,.72,.5)
    bubble(c,93*mm,H-77*mm,97*mm,28*mm,"首页最底部 → 家长设置\n密码：223826",TEAL,"right",12,16)
    items=[("作文批阅台","读作文、给星、写评语",CORAL),("学习报告","看题材、法宝和 7 天趋势",TEAL),
           ("宝库导出","保存孩子所有原创句子",GOLD),("奖励与钱包","看余额，手动发奖励",PURPLE),("备份与恢复","每月一次，换设备前必做",GREEN)]
    y=151*mm
    for i,(a,b,col) in enumerate(items):
        rounded(c,101*mm,y-i*21*mm,95*mm,17*mm,colors.white,col,4*mm,1)
        text(c,a,108*mm,y+6.5*mm-i*21*mm,9.6,col,True)
        text(c,b,108*mm,y-i*21*mm,7.8,INK)
    rounded(c,14*mm,29*mm,W-28*mm,28*mm,CREAM,GOLD,4*mm,1)
    text(c,"最重要：作品只存在当前浏览器。",W/2,46*mm,11,CORAL,True,align="center")
    text(c,"清缓存、换手机之前，先复制备份码。恢复会覆盖当前进度。",W/2,36*mm,9,INK,False,34,13,"center")
    footer(c,8)

def make():
    c=canvas.Canvas(OUT,pagesize=A4,pageCompression=1)
    c.setTitle("寻宝作文记 · 家长漫画使用手册")
    pages=[page_cover,page_daily,page_map_tools,page_idea_gem,page_essay,page_review,page_two,page_parent]
    for fn in pages:
        fn(c); c.showPage()
    c.save(); print(OUT)

if __name__=="__main__": make()
