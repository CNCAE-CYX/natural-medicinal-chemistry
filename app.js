'use strict';
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal'), zoom=$('#zoom');
const parseTip=t=>{
 const parts=t.split('｜');
 if(parts.length>=3)return {tag:parts[0],title:parts[1],detail:parts.slice(2).join('｜')};
 if(parts.length===2)return {tag:'',title:parts[0],detail:parts[1]};
 return {tag:'',title:t,detail:t};
};
const all=[], lookup={}, chapters=DATA.map((c,i)=>{
 c.num=i;c.items=[];
 c.branches.forEach((b,j)=>b.items.forEach(p=>{
  Object.assign(p,{ci:i,bi:j,idx:c.items.length,order:all.length,group:b.name});
  p.keywords=[p.name,p.group,c.name,p.lead,p.text.join(' '),p.qs.map(q=>q[0]).join(' ')].join(' ').toLowerCase();
  c.items.push(p);all.push(p);lookup[p.id]=p;
 }));return c;
});

// Chemical structure cards: [slug, cnName, pubchemCid, keyNote, hasCdxml]
const CHEM={
 b2:[['erythromycin','红霉素',12560,'模块式Ⅰ型 PKS 大环内酯代表']],
 b3:[['tetracycline','四环素',54675776,'Ⅱ型 PKS 芳香聚酮稠环代表']],
 b7:[['shikimic_acid','莽草酸',8742,'芳香族氨基酸与苯丙素上游前体'],['cinnamic_acid','反式肉桂酸',444539,'苯丙氨酸脱氨产物（C₆–C₃）']],
 b12:[['squalene','角鲨烯',638072,'两分子 FPP 头头偶联得 C₃₀ 前体']],
 f1:[['luteolin','木犀草素（黄酮）',5280445,'无 3-OH，与槲皮素仅差一个 3-OH'],['quercetin','槲皮素（黄酮醇）',5280343,'含 3-OH、5-OH、7-OH 及 B 环邻二酚羟基',1]],
 f2:[['hesperetin','橙皮素（二氢黄酮）',72281,'C2–C3 单键、C2 为手性中心'],['daidzein','大豆素（异黄酮）',5281708,'B 环连接于 C3 位（3-苯基色原酮）']],
 f3:[['chalcone','查尔酮',637760,'C 环开链 α,β-不饱和羰基'],['cyanidin','矢车菊素（花色素）',128861,'C 环氧带正电荷（黄烷鎓阳离子）']],
 f5:[['apigenin','芹菜素（5,7,4′-三OH黄酮）',5280443,'比较 5-OH（内氢键）与 7/4′-OH 酸性']],
 p1:[['caffeic_acid','咖啡酸',689043,'3,4-二羟基肉桂酸（邻二酚羟基）'],['ferulic_acid','阿魏酸',445858,'4-羟基-3-甲氧基肉桂酸']],
 p2:[['chlorogenic_acid','绿原酸',1794427,'咖啡酸与奎宁酸缩合酯']],
 p3:[['cinnamaldehyde','桂皮醛',637511,'挥发性苯丙醛代表']],
 p4:[['coumarin','香豆素（苯并α-吡喃酮）',323,'顺式邻羟基肉桂酸内酯母核',1],['umbelliferone','伞形花内酯',5281426,'7-羟基香豆素（天然衍生母核）']],
 p5:[['psoralen','补骨脂素（线型）',6199,'6,7-线型呋喃香豆素'],['angelicin','异补骨脂素（角型）',10658,'7,8-角型呋喃香豆素']],
 p11:[['podophyllotoxin','鬼臼毒素',10607,'芳基四氢萘内酯型木脂素']],
 q1:[['benzoquinone','对苯醌',4650,'1,4-苯醌母核'],['juglone','胡桃醌',3806,'5-羟基-1,4-萘醌']],
 q2:[['anthraquinone','9,10-蒽醌',6780,'三环直线稠合、9,10-位双羰基',1],['tanshinone_iia','丹参酮ⅡA',164676,'邻菲醌骨架（兼具二萜生源）']],
 q3:[['emodin','大黄素（大黄素型）',3220,'羟基分居两侧苯环（1,6,8-三OH）'],['alizarin','茜草素（茜草素型）',6293,'1,2-二羟基位于同侧苯环']],
 q4:[['anthrone','蒽酮',7018,'蒽醌还原态，可与蒽酚互变']],
 q5:[['sennoside_a','番泻苷 A',73111,'C10–C10′ 连接的二蒽酮双糖苷']],
 q7:[['rhein','大黄酸',10168,'含 3-COOH，酸性最强可溶 NaHCO₃']],
 t3:[['menthol','薄荷醇',16666,'对薄荷烷型单环单萜'],['camphor','樟脑',2537,'冰片烷型双环单萜酮']],
 t4:[['gentiopicroside','龙胆苦苷',88708,'裂环环烯醚萜苷代表']],
 t5:[['artemisinin','青蒿素',68827,'含过氧桥倍半萜内酯'],['azulene','薁',9231,'五元与七元稠合非苯芳香体系']],
 t6:[['paclitaxel','紫杉醇',36314,'紫杉烷型三环二萜代表']],
 t7:[['eugenol','丁香酚',3314,'苯丙素类芳香挥发油成分']],
 s2:[['diosgenin','薯蓣皂苷元',99474,'25R 异螺甾烷型甾体皂苷元']],
 s6:[['oleanolic_acid','齐墩果酸',10494,'齐墩果烷型五环三萜（C20 双甲基）'],['ursolic_acid','熊果酸（乌苏酸）',64945,'乌苏烷型五环三萜（C19/C20 单甲基）'],['betulinic_acid','白桦脂酸',64971,'羽扇豆烷型（五元 E 环 + 末端双键）']],
 c2:[['digitoxigenin','洋地黄毒苷元（甲型）',4369270,'C17β 五元不饱和 γ-内酯（C₂₃）'],['bufalin','蟾毒灵（乙型）',9547215,'C17β 六元双不饱和 δ-内酯（C₂₄）']],
 c3:[['digoxin','地高辛',2724385,'甲型强心苷，比毛地黄毒苷多 12β-OH']],
 c4:[['digitoxose','D-毛地黄毒糖',2723626,'典型 2,6-二去氧糖']],
 a2:[['atropine','阿托品',174174,'鸟氨酸衍生莨菪烷桥环生物碱']],
 a3:[['berberine','小檗碱',2353,'季铵型苄基异喹啉类生物碱'],['morphine','吗啡',5288826,'酪氨酸衍生异喹啉（吗啡烷）类']],
 a4:[['caffeine','咖啡因',2519,'1,3,7-三甲基黄嘌呤',1],['theophylline','茶碱',2153,'1,3-二甲基黄嘌呤（与可可碱异构）']],
 a7:[['ephedrine','麻黄碱',9294,'有机胺类生物碱（氮在芳环侧链）']],
 u2:[['beta_d_glucose','β-D-吡喃葡萄糖',64689,'⁴C₁ 椅式构象，取代基全平伏键']],
 u4:[['glucuronic_acid','D-葡萄糖醛酸',94715,'C6 伯醇氧化为羧基']],
 u5:[['sucrose','蔗糖（非还原二糖）',5988,'Glc(C1)↔Fru(C2) 双端基均成苷'],['maltose','麦芽糖（还原二糖）',439186,'α(1→4) 连接，保留游离半缩醛端']],
 u7:[['puerarin','葛根素（碳苷代表）',5281807,'8-C-β-D-吡喃葡萄糖苷，极耐酸水解']]
};

const ico=(id,s=18)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[id]+'</svg>';
const symbols={flask:'FlaskConical',filter:'Filter',layers:'Layers',scan:'ScanLine',network:'Network',dna:'Dna',hexagon:'Hexagon',droplet:'Droplet',sprout:'Sprout'};
const pad=n=>('0'+n).slice(-2);
const lab=(act,icon,title,klass='icon',s=18)=>`<button type="button" class="${klass}" data-act="${act}" title="${title}" aria-label="${title}">${ico(icon,s)}</button>`;
const key='herb.course.v2';
let saved=true;
function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch(e){saved=false;return {}}}
let state={ci:0,seen:{},favs:{},records:{},active:null,...read()};
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch(e){saved=false}}
let screen='map',collapsed=new Set(),scale=1,mode='map',current=null,closing=0,search='',observer,focus=false,menu=false,compact=false;
let small=matchMedia('(max-width: 820px)'),mobileNav=matchMedia('(max-width: 1100px)');
const chapter=()=>chapters[state.ci], wrong=p=>state.records[p.id]?.filter((x,i)=>x!==p.qs[i][2]).length||0;
const countWrong=()=>all.reduce((n,p)=>n+wrong(p),0);
const mark=p=>state.records[p.id]&&!wrong(p)?'pass':state.seen[p.id]?'read':'';
const status=p=>`<i class="status ${mark(p)}">${mark(p)==='pass'?ico('Check',11):''}</i>`;
const notify=s=>{const n=$('#notice');n.innerText=s;n.className='show';clearTimeout(closing);closing=setTimeout(()=>n.className='',2100)};

function sidebar(){
 const done=Object.keys(state.seen).length,perc=Math.round(done/all.length*100);
 return `<aside><div class="brand"><img alt="" src="logo.svg"><div>天然药物化学<small>Natural Medicinal Chemistry</small></div>${lab('side','X','关闭目录','icon mobclose')}</div>
 <div class="chap-title">${ico('BookOpen',17)}章节目录<span>${chapters.length} 章</span></div>
 <nav>${chapters.map(c=>{let n=c.items.filter(p=>state.seen[p.id]).length;return `<button class="chapter ${c===chapter()?'sel':''}" data-act="chapter" data-index="${c.num}" ${c===chapter()?'aria-current="page"':''}><span class="num">${pad(c.num+1)}</span>${c.name}<i title="已学 ${n}/${c.items.length}" class="ring" style="--filled:${n/c.items.length*100}%">${n===c.items.length?ico('Check',12):''}</i></button>`}).join('')}</nav>
 <div class="spacer"></div><section class="progress"><div>${ico('ChartNoAxesColumn',17)}整体进度<strong>${perc}%</strong></div><div class="track"><i style="width:${perc}%"></i></div><p>已学 <b>${done}</b> / ${all.length} 个知识点</p></section>
 <button class="savehint" data-act="help">${ico('CircleHelp',16)}使用帮助</button></aside>`
}
function header(){
 const wc=countWrong();
 return `<header>${lab('side',mobileNav.matches?'Menu':'PanelLeft','切换章节目录','icon sidebtn',20)}<i class="split"></i>
 <div class="tabs">${[['map','BookOpen','章节复习'],['favs','Bookmark','我的收藏'],['wrong','BookX','错题本']].map(([k,ic,t])=>`<button class="${screen===k?'active':''}" data-act="tab" data-tab="${k}">${ico(ic,18)}${t}${k==='wrong'&&wc?'<em>'+wc+'</em>':''}</button>`).join('')}</div>
 <button class="search" aria-label="搜索知识点" data-act="search">${ico('Search',17)}<span>搜索知识点</span><kbd>${navigator.platform.includes('Mac')?'⌘':'Ctrl'} K</kbd></button></header>`;
}
function hero(){
 const c=chapter(),chemCount=c.items.reduce((n,p)=>n+(CHEM[p.id]?.length||0),0);
 const stats=[['Network',c.items.length,'个知识点'],['BookOpen',c.items.reduce((n,p)=>n+p.text.length,0),'个细分考点'],...(chemCount?[['Hexagon',chemCount,'个结构式']]:[]),['PencilLine',c.items.length*3,'道练习']];
 return `<section class="hero"><div class="overline">CHAPTER ${pad(c.num+1)}<i></i><span>${c.en}</span></div><h1>${c.title}</h1><div class="stats">${stats.map(a=>`<span>${ico(a[0],16)}<b>${a[1]}</b>${a[2]}</span>`).join('<i></i>')}</div></section>`;
}
function titleNode(c){
 return `<button class="root" data-act="fold" title="展开或收起全部分支">${ico('Sprout',26)}<b>${c.name}</b><small>发散导图</small></button>`
}
const spread=new Set();
const expanded=p=>spread.has(p.id)&&!collapsed.has(p.bi);
const showAll=()=>chapter().items.every(expanded);
const fineLabel=()=>ico('ListTree',16)+(showAll()?'收起考点':'展开考点');
const foldLabel=()=>collapsed.size===4?ico('ChevronsUpDown',16)+'展开分支':ico('ChevronsDownUp',16)+'收起分支';

function pointHTML(p,k){
 const open=spread.has(p.id),caption=(open?'收起':'展开')+p.name+'的细分考点',hasChem=!!CHEM[p.id];
 return `<div class="point ${open?'spread':''}" data-point="${p.id}">
   <div class="joint k${k}">
    <button data-act="open" data-id="${p.id}" class="bud" title="查看图文讲解${hasChem?'、化学结构式':''}与练习">${status(p)}<span>${p.name}</span>${hasChem?'<i class="chemdot" title="含化学结构式">'+ico('Hexagon',12)+'</i>':''}${state.favs[p.id]?ico('Bookmark',14):''}<small>${wrong(p)?wrong(p)+' 题待复习':state.records[p.id]?'已通过':state.seen[p.id]?'已学习':'未学习'}</small></button>
    <button class="more" data-act="tips" aria-controls="tips-${p.id}" aria-expanded="${open}" title="${caption}" aria-label="${caption}">${ico(open?'Minus':'Plus',14)}</button>
   </div>
   <div class="finer" id="tips-${p.id}" ${open?'':'inert'}><div>
    ${p.text.map((t,n)=>{const {tag,title}=parseTip(t);return `<button class="tip" data-act="tip" data-n="${n}" title="查看对应讲解和配图">${tag?`<em class="tag">${tag}</em>`:`<i>${n+1}</i>`}<span>${title}</span></button>`}).join('')}
   </div></div>
 </div>`;
}
const DIRS=['up','right','down','left'];
function twig(b,j){
 const closed=collapsed.has(j);
 return `<section class="twig b${j} ${closed?'closed':''}" data-i="${j}" data-dir="${DIRS[j%4]}">
 <button class="branch" data-act="branch" data-i="${j}" aria-expanded="${!closed}">${ico(symbols[b.icon],19)}<span>${b.name}</span><span class="toggle">${ico(closed?'Plus':'Minus',13)}</span></button>
 <div class="buds" ${closed?'inert':''}><div>${b.items.map(pointHTML).join('')}</div></div></section>`;
}
function toolbar(){
 return `<div class="maptools"><div class="switch">${[['map','Network','发散导图'],['list','List','列表']].map(([k,ic,t])=>`<button data-act="mode" data-mode="${k}" class="${k===mode?'on':''}">${ico(ic,16)}${t}</button>`).join('')}</div><div class="tools"><button data-act="allTips" class="finebtn">${fineLabel()}</button><button data-act="fold" class="foldbtn">${foldLabel()}</button><i class="split"></i>${lab('focus',focus?'Minimize':'Maximize',focus?'退出全屏':'全屏查看','icon',18)}</div></div>`
}
function canvasHTML(){
 const c=chapter();return `<section class="canvas ${mode==='list'?'aslist':''} ${focus?'focus':''}">${toolbar()}
 <div class="window"><div class="plane"><div class="tree radial">${titleNode(c)}<svg class="lines" aria-hidden="true"></svg>${c.branches.map(twig).join('')}</div></div></div>
 <div class="canvasfoot"><div class="legend"><i class="status"></i>未学习<i class="status read"></i>已学习<i class="status pass">${ico('Check',11)}</i>已通过<span class="chemleg">${ico('Hexagon',13)}含结构式</span></div>
 <div class="tiphelp">${ico('Plus',13)} 展开末端考点 · 滚轮或拖动浏览发散导图</div>
 <div class="zoombar">${lab('minus','Minus','缩小','icon',16)}<button class="percent" data-act="reset" title="适应画布并居中">${Math.round(scale*100)}%</button>${lab('plus','Plus','放大','icon',16)}<i class="split"></i>${lab('reset','Scan','适应画布并居中','icon',17)}</div></div></section>`
}

const desktopTree=()=>!small.matches&&mode==='map';
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const board={width:0,height:0};
let resumeMap=null;
function rememberMap(){
 const w=$('.window');
 if(w)resumeMap={left:w.scrollLeft,top:w.scrollTop,y:window.scrollY,scale};
}
function sizePlane(){
 const plane=$('.plane'),w=$('.window');
 if(!plane||!w)return;
 plane.style.width=Math.max(1,board.width*scale)+'px';
 plane.style.height=Math.max(1,board.height*scale)+'px';
 $('.tree').style.transform='scale('+scale+')';
 $('.percent').textContent=Math.round(scale*100)+'%';
 w.classList.toggle('drag',w.scrollHeight>w.clientHeight+1||w.scrollWidth>w.clientWidth+1);
}
function fitScale(){
 const w=$('.window');
 if(!w||!board.width||!board.height)return 1;
 const sx=(w.clientWidth-12)/board.width, sy=(w.clientHeight-12)/board.height;
 return Math.max(0.45,Math.min(1,Math.floor(Math.min(sx,sy)*20)/20));
}
function centerView(){
 const w=$('.window');
 if(!w)return;
 w.scrollLeft=Math.max(0,(w.scrollWidth-w.clientWidth)/2);
 w.scrollTop=Math.max(0,(w.scrollHeight-w.clientHeight)/2);
}
function transform(reset=false){
 if(!desktopTree()||!$('.tree'))return;
 const w=$('.window'),old=parseFloat($('.percent').textContent)/100;
 const cx=(w.scrollLeft+w.clientWidth/2)/Math.max(1,w.scrollWidth),cy=(w.scrollTop+w.clientHeight/2)/Math.max(1,w.scrollHeight);
 if(reset)scale=fitScale();
 sizePlane();
 if(reset||scale!==old){
  w.scrollLeft=(reset ? .5 : cx)*w.scrollWidth-w.clientWidth/2;
  w.scrollTop=(reset ? .5 : cy)*w.scrollHeight-w.clientHeight/2;
 }
}

// True 360-degree Center-Radiating Mind Map Layout (正四向中心发散式思维导图)
// Center (0,0) -> Ring 1: 4 branches radiating UP (b0), RIGHT (b1), DOWN (b2), LEFT (b3)
// -> Ring 2: 12 knowledge points fanning outward in 4 radial arcs around the center
// -> Ring 3: Terminal categorized sub-points radiating further outward in each sector's direction
function draw(animate=false){
 const tree=$('.tree'),w=$('.window');
 if(!tree||!desktopTree())return;
 const groups=[...tree.querySelectorAll('.twig')],root=tree.querySelector('.root'),svg=tree.querySelector('.lines');
 const openPoints=chapter().items.filter(p=>expanded(p));
 const anyOpen=openPoints.length>0;

 const vw=Math.max(780,w.clientWidth-8);
 const vh=Math.max(500,w.clientHeight-8);

 // Node dimensions
 const rw=132, rh=92;
 const gw=128, gh=48;
 const pw=158, ph=42;
 const tw=228;

 tree.classList.toggle('deep',anyOpen);
 tree.style.setProperty('--point-size','13.5px');
 tree.style.setProperty('--tip-size','12.5px');
 tree.style.setProperty('--group-size','14.5px');
 tree.style.setProperty('--root-size','17.5px');
 tree.style.setProperty('--tw',tw+'px');

 // Measure actual tip heights
 const groupData=groups.map((g,j)=>{
  const closed=collapsed.has(j);
  const dir=DIRS[j%4];
  const rows=[...g.querySelectorAll('.point')].map((point,k)=>{
   const p=lookup[point.dataset.point];
   const open=expanded(p);
   const joint=point.querySelector('.joint');
   const tips=[...point.querySelectorAll('.tip')];
   const hs=open?tips.map(t=>Math.max(30,t.offsetHeight)):[];
   const gapY=6;
   const span=hs.length?hs.reduce((s,h)=>s+h,0)+gapY*(hs.length-1):0;
   return {p,k,open,joint,tips,hs,span,gapY,tipPos:[]};
  });
  return {j,dir,closed,br:g.querySelector('.branch'),rows,anyOpen:rows.some(r=>r.open)};
 });

 // Check expansion per sector so layout stays compact when collapsed and spacious when expanded
 const topOpen=!groupData[0].closed&&groupData[0].anyOpen;
 const rightOpen=!groupData[1].closed&&groupData[1].anyOpen;
 const botOpen=!groupData[2].closed&&groupData[2].anyOpen;
 const leftOpen=!groupData[3].closed&&groupData[3].anyOpen;
 const horizOpen=rightOpen||leftOpen;
 const vertOpen=topOpen||botOpen;

 // Ring 1 & Ring 2 radii (relative to center 0,0)
 const r1Y=vertOpen?146:132;
 const r1X=horizOpen?225:195;

 // Compute vertical clearance needed by right/left sectors so top/bottom never collide with them
 const sideMinHalfH=(g)=>{
  if(g.closed)return 60;
  const hs=g.rows.map(r=>r.open?Math.max(ph,r.span):ph);
  const total=hs.reduce((a,b)=>a+b,0)+24*(hs.length-1);
  return Math.max(135,total/2+24);
 };
 const sideHalfH=Math.max(sideMinHalfH(groupData[1]),sideMinHalfH(groupData[3]));

 // Place Ring 1 branches on 4 cardinal axes around center (0,0)
 const branchPos=[
  {x:0, y:-r1Y},      // b0: UP
  {x:r1X, y:0},       // b1: RIGHT
  {x:0, y:r1Y},       // b2: DOWN
  {x:-r1X, y:0}       // b3: LEFT
 ];

 // Ensure top/bottom Ring 2 sits cleanly outside both Ring 1 and the side sectors' upper/lower edges
 const r2YBase=Math.max(r1Y+118, sideHalfH+36);
 const r2YTop=topOpen?Math.max(r2YBase,268):r2YBase;
 const r2YBot=botOpen?Math.max(r2YBase,268):r2YBase;
 const topSpreadX=topOpen?262:198;
 const botSpreadX=botOpen?262:198;

 // Ensure left/right Ring 2 sits cleanly outside both Ring 1 and top/bottom outer arc edges
 const r2XBase=Math.max(r1X+195, (vertOpen?topSpreadX+tw/2:topSpreadX+pw/2)+60);
 const r2XRight=r2XBase;
 const r2XLeft=r2XBase;

 // Place Ring 2 knowledge points and Ring 3 terminal sub-points for each of the 4 sectors
 groupData.forEach((g,j)=>{
  const dir=g.dir;
  if(dir==='up'||dir==='down'){
   const sign=dir==='up'?-1:1;
   const spreadX=dir==='up'?topSpreadX:botSpreadX;
   const r2Y=dir==='up'?r2YTop:r2YBot;
   // 3 points fanning in an outward radial arc (left, center-outer, right)
   const xs=[-spreadX, 0, spreadX];
   const arcOffsets=[22, -18, 22]; // middle point pushes slightly further outward for true circular arc
   g.rows.forEach((r,k)=>{
    r.x=xs[k];
    r.y=sign*(r2Y-arcOffsets[k]);
    if(!r.open||g.closed)return;
    // Fan terminal sub-points FURTHER OUTWARD (upward for UP, downward for DOWN)
    const startGap=28;
    let cursor=r.y+sign*(ph/2+startGap);
    r.tips.forEach((tip,i)=>{
     const h=r.hs[i];
     const ty=cursor+sign*(h/2);
     r.tipPos.push({x:r.x, y:ty, h});
     cursor+=sign*(h+r.gapY);
    });
   });
  }else{
   const sign=dir==='right'?1:-1;
   const r2X=dir==='right'?r2XRight:r2XLeft;
   // 3 points fanning in an outward radial arc (top, center-outer, bottom)
   const hs=g.rows.map(r=>r.open?Math.max(ph,r.span):ph);
   const gap=22;
   const totalH=hs.reduce((a,b)=>a+b,0)+gap*(hs.length-1);
   const baseSpan=Math.max(totalH, 210);
   let curY=-baseSpan/2;
   const arcOffsets=[-24, 18, -24];
   g.rows.forEach((r,k)=>{
    const slot=hs[k]+(baseSpan-totalH)/3;
    r.y=curY+slot/2;
    r.x=sign*(r2X+arcOffsets[k]);
    curY+=slot+gap;
    if(!r.open||g.closed)return;
    // Fan terminal sub-points FURTHER OUTWARD (rightward for RIGHT, leftward for LEFT)
    const tx=r.x+sign*(pw/2+42+tw/2);
    let y=r.y-r.span/2;
    r.tips.forEach((tip,i)=>{
     const h=r.hs[i];
     r.tipPos.push({x:tx, y:y+h/2, h});
     y+=h+r.gapY;
    });
   });
  }
 });

 // Compute tight bounding box of all visible nodes
 let minX=-rw/2, maxX=rw/2, minY=-rh/2, maxY=rh/2;
 const include=(x,y,ew,eh)=>{
  minX=Math.min(minX,x-ew/2);maxX=Math.max(maxX,x+ew/2);
  minY=Math.min(minY,y-eh/2);maxY=Math.max(maxY,y+eh/2);
 };
 groupData.forEach((g,j)=>{
  const b=branchPos[j];
  include(b.x,b.y,gw,gh);
  if(g.closed)return;
  g.rows.forEach(r=>{
   include(r.x,r.y,pw,ph);
   if(r.open)r.tipPos.forEach(tp=>include(tp.x,tp.y,tw,tp.h));
  });
 });

 const padX=44, padY=40;
 const contentW=maxX-minX+padX*2;
 const contentH=maxY-minY+padY*2;
 const W=Math.max(vw,contentW);
 const H=Math.max(vh,contentH);
 const ox=(W-(maxX-minX))/2-minX;
 const oy=(H-(maxY-minY))/2-minY;
 const rcx=ox, rcy=oy;

 tree.style.width=W+'px';
 tree.style.height=H+'px';
 board.width=W; board.height=H;

 const pos=(el,x,y,ew,eh)=>{
  el.style.setProperty('--nx',x.toFixed(1)+'px');
  el.style.setProperty('--ny',y.toFixed(1)+'px');
  if(ew)el.style.setProperty('--nw',ew.toFixed(1)+'px');
  if(eh)el.style.setProperty('--nh',eh.toFixed(1)+'px');
 };

 pos(root,rcx,rcy,rw,rh);

 // Concentric radial guide rings centered on root
 const ring2Rx=(r2XRight+r2XLeft)/2;
 const ring2Ry=(r2YTop+r2YBot)/2;
 let html=`<g class="guides">
  <ellipse cx="${rcx.toFixed(1)}" cy="${rcy.toFixed(1)}" rx="${r1X.toFixed(1)}" ry="${r1Y.toFixed(1)}"/>
  <ellipse cx="${rcx.toFixed(1)}" cy="${rcy.toFixed(1)}" rx="${ring2Rx.toFixed(1)}" ry="${ring2Ry.toFixed(1)}"/>
 </g>`;

 const curveV=(x1,y1,x2,y2)=>{
  const my=(y1+y2)/2;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} C${x1.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
 };
 const curveH=(x1,y1,x2,y2)=>{
  const mx=(x1+x2)/2;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} C${mx.toFixed(1)},${y1.toFixed(1)} ${mx.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
 };

 groupData.forEach((g,j)=>{
  const dir=g.dir;
  const b=branchPos[j];
  const bx=b.x+ox, by=b.y+oy;
  pos(g.br,bx,by,gw,gh);

  // Root -> Branch radial spoke
  let mainPath='';
  if(dir==='up')mainPath=curveV(rcx,rcy-rh/2,bx,by+gh/2);
  else if(dir==='down')mainPath=curveV(rcx,rcy+rh/2,bx,by-gh/2);
  else if(dir==='right')mainPath=curveH(rcx+rw/2,rcy,bx-gw/2,by);
  else mainPath=curveH(rcx-rw/2,rcy,bx+gw/2,by);

  html+=`<g class="b${j}"><path class="main-ray" d="${mainPath}" stroke-width="3"/><g class="fork ${g.closed?'hide':''}">`;

  g.rows.forEach(r=>{
   const px=r.x+ox, py=r.y+oy;
   pos(r.joint,px,py,pw,ph);

   // Branch -> Point radial fan curve
   let pPath='';
   if(dir==='up')pPath=curveV(bx,by-gh/2,px,py+ph/2);
   else if(dir==='down')pPath=curveV(bx,by+gh/2,px,py-ph/2);
   else if(dir==='right')pPath=curveH(bx+gw/2,by,px-pw/2,py);
   else pPath=curveH(bx-gw/2,by,px+pw/2,py);
   html+=`<path d="${pPath}" stroke-width="1.9"/>`;

   if(!r.open||g.closed)return;
   // Point -> Terminal sub-points radiating further outward
   if(dir==='up'||dir==='down'){
    const sign=dir==='up'?-1:1;
    const spineX=px-tw/2-12;
    const startY=py+sign*(ph/2);
    const firstTipY=r.tipPos[0].y+oy;
    const lastTipY=r.tipPos.at(-1).y+oy;
    // Trunk from point outward edge curving smoothly to vertical spine, then short branches to each tip
    html+=`<path class="leaf-ray" d="M${px.toFixed(1)},${startY.toFixed(1)} Q${px.toFixed(1)},${(startY+sign*14).toFixed(1)} ${spineX.toFixed(1)},${(startY+sign*18).toFixed(1)} L${spineX.toFixed(1)},${lastTipY.toFixed(1)}" stroke-width="1.4"/>`;
    r.tips.forEach((tip,i)=>{
     const tp=r.tipPos[i];
     const tx=tp.x+ox, ty=tp.y+oy;
     pos(tip,tx,ty);
     html+=`<path class="leaf-ray" d="M${spineX.toFixed(1)},${ty.toFixed(1)} L${(tx-tw/2).toFixed(1)},${ty.toFixed(1)}" stroke-width="1.35"/>`;
    });
   }else{
    const sign=dir==='right'?1:-1;
    const pxStart=px+sign*(pw/2);
    r.tips.forEach((tip,i)=>{
     const tp=r.tipPos[i];
     const tx=tp.x+ox, ty=tp.y+oy;
     pos(tip,tx,ty);
     const txEnd=tx-sign*(tw/2);
     html+=`<path class="leaf-ray" d="${curveH(pxStart,py,txEnd,ty)}" stroke-width="1.35"/>`;
    });
   }
  });
  html+='</g></g>';
 });

 svg.innerHTML=html;
 sizePlane();
 const hint=$('.tiphelp');
 if(hint)hint.innerHTML=w.scrollHeight>w.clientHeight+3||w.scrollWidth>w.clientWidth+3
  ?ico('Move',14)+' 拖动画布或缩放浏览完整中心发散导图'
  :ico('Plus',13)+' 点击「＋」向外发散展开末端细分考点';
 if(animate&&motion())svg.animate([{opacity:0},{opacity:1}],{duration:220,easing:'ease-in'});
}

function connect(){
 observer?.disconnect();const w=$('.window');if(!w)return;
 let first=true;
 function layout(){
  if(desktopTree()){
   draw();
   if(first){
    first=false;
    if(resumeMap){
     scale=resumeMap.scale||1;
     sizePlane();
     w.scrollLeft=resumeMap.left;w.scrollTop=resumeMap.top;
     window.scrollTo(0,resumeMap.y);
     resumeMap=null;
    }else{
     scale=fitScale();
     sizePlane();
     centerView();
    }
   }
  }else{
   $('.tree').style.cssText='';$('.plane').style.cssText='';w.classList.remove('drag');
  }
 }
 layout();
 observer=new ResizeObserver(layout);observer.observe(w);

 // Drag to pan
 let start;
 w.onpointerdown=e=>{if(e.button!==0||!w.classList.contains('drag')||e.pointerType==='touch'||e.target.closest('button'))return;start=[e.clientX+w.scrollLeft,e.clientY+w.scrollTop];w.setPointerCapture(e.pointerId);w.classList.add('moving')};
 w.onpointermove=e=>{if(start){w.scrollLeft=start[0]-e.clientX;w.scrollTop=start[1]-e.clientY}};
 w.onlostpointercapture=()=>{start=null;w.classList.remove('moving')};
 // Ctrl/Cmd + wheel zoom
 w.onwheel=e=>{
  if(!desktopTree()||!(e.ctrlKey||e.metaKey))return;
  e.preventDefault();
  const next=Math.max(0.4,Math.min(2,scale+(e.deltaY<0?0.1:-0.1)));
  scale=Math.round(next*10)/10;
  transform(false);
 };
}

function updateMap(trigger){
 const wide=desktopTree(),tree=$('.tree'),w=$('.window');
 const rects=new Map();
 if(wide&&motion())for(const el of tree.querySelectorAll('.root,.branch,.joint,.spread .tip')){
  if(!el.closest('.closed'))rects.set(el,el.getBoundingClientRect());
 }
 tree.querySelectorAll('.twig').forEach((t,j)=>{
  const closed=collapsed.has(j);t.classList.toggle('closed',closed);
  t.querySelector('.branch').setAttribute('aria-expanded',!closed);
  t.querySelector('.toggle').innerHTML=ico(closed?'Plus':'Minus',13);
  t.querySelector('.buds').inert=closed;
 });
 tree.querySelectorAll('.point').forEach(el=>{
  const id=el.dataset.point,open=spread.has(id),more=el.querySelector('.more');
  if(open===el.classList.contains('spread'))return;
  el.classList.toggle('spread',open);el.querySelector('.finer').inert=!open;
  more.setAttribute('aria-expanded',open);
  more.title=(open?'收起':'展开')+lookup[id].name+'的细分考点';more.setAttribute('aria-label',more.title);
  more.innerHTML=ico(open?'Minus':'Plus',14);
 });
 $('.foldbtn').innerHTML=foldLabel();$('.finebtn').innerHTML=fineLabel();
 if(!wide)return;
 draw(true);
 if(!trigger){
  scale=fitScale();
  sizePlane();
  centerView();
 }else if(spread.has(trigger)){
  const el=tree.querySelector('[data-point="'+trigger+'"]');
  const area=w.getBoundingClientRect(),first=el.querySelector('.tip').getBoundingClientRect(),last=el.querySelector('.tip:last-child').getBoundingClientRect();
  w.scrollTop+=Math.min(0,first.top-area.top-16)+Math.max(0,last.bottom-area.top-w.clientHeight+16);
  w.scrollLeft+=Math.min(0,first.left-area.left-16)+Math.max(0,last.right-area.left-w.clientWidth+16);
 }
 if(!motion())return;
 for(const [el,old] of rects){
  if(el.closest('.closed')||!el.offsetWidth)continue;
  const now=el.getBoundingClientRect(),x=(old.left-now.left)/scale,y=(old.top-now.top)/scale;
  if((x||y)&&Math.abs(y)<w.clientHeight)el.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],{duration:240,easing:'cubic-bezier(.2,.75,.27,1)'});
 }
}

function fold(i){
 if(i<0){collapsed=collapsed.size===4?new Set():new Set([0,1,2,3]);spread.clear()}
 else if(collapsed.has(i))collapsed.delete(i);else collapsed.add(i);
 updateMap();
}
function toggleTips(id){
 if(id){if(spread.has(id))spread.delete(id);else spread.add(id)}
 else{const open=!showAll();spread.clear();collapsed.clear();if(open)chapter().items.forEach(p=>spread.add(p.id))}
 updateMap(id);
}
function row(p,isWrong=false){
 return `<button class="row" data-act="${isWrong?'review':'open'}" data-id="${p.id}">${status(p)}<span><b>${p.name}</b><small>${pad(p.ci+1)} &nbsp; ${chapters[p.ci].name} &nbsp; / &nbsp; ${p.group}</small></span><em>${isWrong?wrong(p)+' 题待复习':'3 道练习'}</em>${ico('ChevronRight',17)}</button>`
}
function collection(){
 const f=screen==='favs',list=all.filter(p=>f?state.favs[p.id]:wrong(p));
 return `<section class="library"><h1>${f?'我的收藏':'错题本'} <small>${list.length} 个知识点</small></h1>
 <p>${f?'打开收藏的知识点，继续学习或测试。':'显示最近一次测试中答错或留空的题目。重新测试答对后，题目会自动移出。'}</p>
 <div class="results">${list.length?list.map(p=>row(p,!f)).join(''):`<section class="empty">${ico(f?'Bookmark':'BookOpenCheck',42)}<h3>${f?'还没有收藏':'暂时没有错题'}</h3><p>${f?'在知识点详情中，点击右上角的书签即可收藏。':'提交练习后，答错和留空的题目会收录在这里。'}</p><button class="primary" data-act="tab" data-tab="map">返回章节复习 ${ico('ArrowRight')}</button></section>`}</div></section>`
}
function render(){
 if(state.active){quiz();return}
 observer?.disconnect();
 app.className=(menu?'menu ':'')+(compact?'compact ':'')+(focus?'isfocus':'');
 app.innerHTML=sidebar()+'<div class="veil" data-act="side"></div><main>'+header()+(screen==='map'?hero()+canvasHTML():collection())+'</main>';
 document.title=(screen==='map'?chapter().name:screen==='wrong'?'错题本':'我的收藏')+' · 天然药物化学';connect();
}
const closeBtn=()=>lab('close','X','关闭');
function pop(html,cl=''){
 modal.className=cl;modal.innerHTML=html;if(!modal.open)modal.showModal();
 modal.scrollTop=0;modal.querySelector('.body')?.scrollTo(0,0);
}
function dismiss(){if(zoom.open){zoom.close();return}rememberMap();modal.close();modal.innerHTML='';current=null}
function goChapter(ci){
 state.ci=ci;save();screen='map';scale=1;spread.clear();resumeMap=null;focus=menu=false;collapsed.clear();render();window.scrollTo(0,0)
}
function sources(p){
 return `<p class="source">${ico('BookOpen',15)}课件《${p.src}》第 ${p.page} 页<button class="enlarge" data-act="zoom" data-src="fig/${p.id}.webp">${ico('ZoomIn',14)}放大</button></p>`+(p.note?`<p class="source">${ico('NotebookPen',15)}复习笔记《天药总结 ${chapters[p.ci].note} · ${p.ci===9?'糖和糖苷':chapters[p.ci].name}》第 ${p.note} 页</p>`:'')
}
function learnText(p){
 return `<div class="lesson"><h2>${p.name}</h2><p class="lead">${p.lead}</p>${p.text.map((t,i)=>{const {tag,title,detail}=parseTip(t);return `<div class="fact"><i>${i+1}</i><div><div class="fact-head">${tag?`<em class="tag">${tag}</em>`:''}<strong>${title}</strong></div><p>${detail}</p></div></div>`}).join('')}</div>`
}
function figures(p){
 const list=CHEM[p.id];
 const chemHTML=list?`<div class="chembox"><div class="chemhead">${ico('Hexagon',15)}化学结构式辅助说明 <span>点击结构图可放大查看</span></div><div class="chemlist ${list.length>1?'multi':''}">${list.map(([slug,cn,cid,note,cdxml])=>`<div class="chemical"><button data-src="chem/${slug}.png" data-act="zoom" aria-label="放大查看${cn}结构"><img src="chem/${slug}.png" alt="${cn}化学结构式"></button><div class="cheminfo"><b>${cn}</b><p>${note}</p><div class="chemlinks"><a href="https://pubchem.ncbi.nlm.nih.gov/compound/${cid}" target="_blank" rel="noopener noreferrer">PubChem ↗</a>${cdxml?`<a href="chem/${slug}.cdxml" download>${ico('Download',13)}ChemDraw</a>`:''}</div></div></div>`).join('')}</div></div>`:'';
 return `<div class="visual">
 <button class="preview" data-act="zoom" data-src="fig/${p.id}.webp" aria-label="查看课件大图"><img alt="${p.name}的课件配图" src="fig/${p.id}.webp"><span>${ico('ZoomIn',15)} 放大</span></button>
 ${sources(p)}
 ${chemHTML}</div>`
}
function detail(p,which=-1){
 current=p;state.seen[p.id]=true;save();
 if(screen==='map'){
  const t=$('.bud[data-id="'+p.id+'"] .status');if(t&&!t.classList.contains('pass'))t.classList.add('read');
 }
 const c=chapters[p.ci];
 pop(`<div class="bar"><span>${ico('BookOpen',18)}${pad(p.ci+1)} &nbsp;${c.name} <i>/</i> ${p.group}</span><div>${lab('fav','Bookmark',state.favs[p.id]?'取消收藏':'收藏知识点','icon favorite '+(state.favs[p.id]?'picked':''),20)}${closeBtn()}</div></div>
 <div class="body lessonbody">${learnText(p)}${figures(p)}</div>
 <div class="actions"><div class="arrows"><button data-act="prev" ${p.idx===0?'disabled':''}>${ico('ChevronLeft',16)}上一项</button><small>${p.idx+1} / ${c.items.length}</small><button data-act="next" ${p.idx===c.items.length-1?'disabled':''}>下一项${ico('ChevronRight',16)}</button></div>
 <div>${state.records[p.id]?'<button data-act="review" data-id="'+p.id+'" class="past">上次解析</button>':''}<button class="primary" data-act="start">${ico('PencilLine',16)}${state.records[p.id]?'重新测试':'开始测试'}<span> · 3 题</span></button></div></div>`,'lessonmodal b'+p.bi);
 if(which>=0){
  const target=modal.querySelectorAll('.fact')[which];
  if(target){
   target.classList.add('spot');
   target.setAttribute('aria-current','true');
   const area=modal.querySelector('.body');
   if(target.offsetTop+target.offsetHeight>area.clientHeight)area.scrollTop=Math.max(0,target.offsetTop-area.offsetTop-20);
  }
 }
}
function searchBox(){
 search='';
 pop(`<div class="bar find">${ico('Search',20)}<input type="search" id="query" placeholder="搜索知识点、化合物、反应或考点标签…" aria-label="搜索内容" autocomplete="off">${closeBtn()}</div><div class="body hits"></div>`,'narrow');
 const q=$('#query');q.focus();
 const update=()=>{search=q.value.trim().toLowerCase();let hits=search?all.filter(p=>search.split(/\s+/).every(s=>p.keywords.includes(s))):chapter().items;
 $('.hits').innerHTML=`<p>${search?'找到 '+hits.length+' 个知识点':'当前章节 · '+chapter().name}</p>`+hits.map(p=>row(p)).join('')};
 q.addEventListener('input',update);q.onkeydown=e=>{if(e.key==='Enter')$('.hits .row')?.click()};update();
}
function help(){
 pop(`<div class="bar"><span>${ico('CircleHelp')} 使用帮助</span>${closeBtn()}</div><div class="body help">
 <h3>发散式思维导图</h3><p>以章节核心为中心向外辐射四组主干与十二个知识点。点击节点旁的「＋」向外发散展开归类后的细分考点，点选任意考点即可直达对应精讲。点击「展开考点」可一并展开全章细项，支持拖动画布、滚轮缩放及一键适应视图。</p>
 <h3>化学结构与练习</h3><p>带六边形标记的知识点配有代表化合物二维结构式（点击可放大），并与课件原图、复习笔记页码互相印证。进入测试后讲解自动隐藏，提交后生成解析，答错及未答题收录至错题本。</p>
 <h3>学习记录</h3><p>${saved?'进度、收藏和答题记录只存在当前浏览器。更换设备或清除浏览数据时，可通过下方文件转移记录。':'当前浏览器限制了本地存储。关闭页面前请导出记录。'} 导入会合并收藏与已学进度，同一知识点的答题记录以导入的文件为准。</p>
 <div class="backup"><button data-act="export">${ico('Download',16)}导出记录</button><button data-act="import">${ico('ArrowUpFromLine',16)}导入记录</button><input type="file" accept="application/json,.json" id="importer" hidden></div>
 <h3>资料说明</h3><p>按 2026 年课件文件顺序编排，苯丙素、醌类独立成章。共参考 13 份课件与 9 份《天药总结》笔记，引用的页码均为 PDF 文件页序。仅供课程复习。</p></div>`,'narrow');
 $('#importer').onchange=async e=>{
 try{
 const o=JSON.parse(await e.target.files[0].text());if(o.format!=='medchem1')throw Error();
 for(const p of all){const id=p.id;if(o.seen?.[id])state.seen[id]=true;if(o.favs?.[id])state.favs[id]=true;
 const r=o.records?.[id];if(Array.isArray(r)&&r.length===3&&r.every(v=>Number.isInteger(v)&&v>=-1&&v<3))state.records[id]=r;}
 save();dismiss();render();notify('学习记录已导入');
 }catch{notify('请选择本网站导出的学习记录文件')}
 };
}
function exportFile(){
 const {seen,favs,records}=state;
 let blob=new Blob([JSON.stringify({format:'medchem1',seen,favs,records})],{type:'application/json'});
 const l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download='天然药物化学-学习记录.json';l.click();setTimeout(()=>URL.revokeObjectURL(l.href),2000)
}
const abc=i=>'ABC'[i];
function launch(){
 const id=current.id;dismiss();state.active={id,picks:[-1,-1,-1]};save();quiz()
}
function quiz(){
 const {id,picks}=state.active,p=lookup[id];observer?.disconnect();if(zoom.open)zoom.close();if(modal.open)dismiss();
 document.title='知识点测试 · 天然药物化学';app.className='exam';
 app.innerHTML=`<div class="testbar"><img alt="" src="logo.svg">天然药物化学 <i></i><span>知识点测试</span><small>${ico('LockKeyhole',15)}讲解已隐藏</small></div><main class="paper">
 <div class="paperhead"><small>CHAPTER ${pad(p.ci+1)} &nbsp; / &nbsp;${chapters[p.ci].name}</small><h1>随堂练习</h1><span class="answered"></span></div>
 ${p.qs.map(([q,opts],i)=>`<section class="item"><h3><b>${pad(i+1)}</b>${q}</h3>${opts.map((a,k)=>`<button data-act="choose" aria-pressed="${picks[i]===k}" data-i="${i}" data-k="${k}"><span>${abc(k)}</span>${a}${ico('Check',17)}</button>`).join('')}</section>`).join('')}
 <div class="submit"><span>可留空，提交后查看解析</span><button class="primary" data-act="submit">提交试卷${ico('ArrowRight',17)}</button></div></main>`;
 countPicks();window.scrollTo(0,0)
}
function countPicks(){$('.answered').textContent='已答 '+state.active.picks.filter(x=>x>=0).length+' / 3'}
function review(p){
 current=p;let r=state.records[p.id];
 pop(`<div class="bar"><span>${ico('BookOpenCheck')}测试解析<i>/</i>${p.name}</span>${closeBtn()}</div><div class="body review">
 <div class="score"><b>${3-wrong(p)} <small>/ 3</small></b><div><strong>${wrong(p)?'还有 '+wrong(p)+' 题可以复习':'全部答对'}</strong><p>答对 ${3-wrong(p)}　答错 ${wrong(p)-r.filter(x=>x<0).length}　未答 ${r.filter(x=>x<0).length}</p></div></div>
 ${p.qs.map(([q,opts,k,why],i)=>`<section class="reason"><h3><small class="${r[i]===k?'good':'bad'}">${r[i]<0?'未答':r[i]===k?'正确':'错误'}</small>${i+1}. ${q}</h3>
 <div>${opts.map((o,j)=>`<p class="${j===k?'good':r[i]===j?'bad':''}">${abc(j)}. ${o} ${j===k?' ✓ 正确答案':r[i]===j?' × 你的选择':''}</p>`).join('')}</div><p><b>解析</b>　${why}</p></section>`).join('')}
 <div class="recap">${learnText(p)}${figures(p)}</div></div>
 <div class="actions"><button data-act="backlesson">${ico('BookOpen',17)}查看知识点</button><button class="primary" data-act="start">${ico('RotateCcw',16)}再测一次</button></div>`,'resultmodal b'+p.bi)
}
function handle(e){
 const btn=e.target.closest('button[data-act],.veil');if(!btn||btn.disabled)return;
 const {act,id,index,tab,mode:m,i,k,src}=btn.dataset;
 if(state.active&&!['choose','submit'].includes(act))return;
 switch(act){
 case 'side':if(mobileNav.matches)menu=!menu;else compact=!compact;app.classList.toggle('menu',menu);app.classList.toggle('compact',compact);break;
 case 'chapter':goChapter(+index);break;
 case 'tab':screen=tab;menu=false;render();window.scrollTo(0,0);break;
 case 'search':searchBox();break;
 case 'help':help();break;
 case 'export':exportFile();break;
 case 'import':$('#importer').click();break;
 case 'fold':fold(-1);break;
 case 'branch':fold(+i);break;
 case 'allTips':toggleTips();break;
 case 'tips':toggleTips(btn.closest('.point').dataset.point);break;
 case 'tip':detail(lookup[btn.closest('.point').dataset.point],Number(btn.dataset.n));break;
 case 'mode':mode=m;$('.canvas').outerHTML=canvasHTML();connect();break;
 case 'focus':rememberMap();focus=!focus;render();break;
 case 'minus':case 'plus':case 'reset':scale=act==='reset'?fitScale():Math.max(.4,Math.min(2,scale+(act==='plus' ? .1 : -.1)));scale=Math.round(scale*10)/10;transform(act==='reset');break;
 case 'open':detail(lookup[id]);break;
 case 'backlesson':detail(current);break;
 case 'next':case 'prev':detail(all[current.order+(act==='next'?1:-1)]);break;
 case 'fav':{let id=current.id;if(state.favs[id])delete state.favs[id];else state.favs[id]=true;save();btn.classList.toggle('picked',!!state.favs[id]);btn.title=state.favs[id]?'取消收藏':'收藏知识点';btn.setAttribute('aria-label',btn.title);break}
 case 'close':dismiss();render();break;
 case 'zoom':zoom.innerHTML=`<div class="lightbar"><span>${current.name}</span>${lab('bigger','ZoomIn','切换图片大小')}${lab('closezoom','X','关闭大图')}</div><div class="picture"><img alt="${current.name}放大图" data-src="${src}" src="${src}"></div>`;zoom.showModal();$('.picture img').onclick=()=>$('.picture').classList.toggle('big');break;
 case 'bigger':$('.picture').classList.toggle('big');break;
 case 'closezoom':zoom.close();break;
 case 'review':review(lookup[id]);break;
 case 'start':launch();break;
 case 'choose':{let v=state.active.picks;v[i]=v[i]===+k?-1:+k;save();btn.parentNode.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',v[i]===j));countPicks();break}
 case 'submit':{let {id,picks}=state.active;state.records[id]=picks;state.active=null;save();render();review(lookup[id]);break}
 }
}
document.addEventListener('click',handle);
for(let d of [modal,zoom])d.addEventListener('click',e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){if(d===zoom)d.close();else{dismiss();render()}}}});
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss();render()});
document.addEventListener('keydown',e=>{
 if(state.active)return;
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!zoom.open)searchBox();return}
 if(e.key==='Escape'&&!modal.open&&!zoom.open&&(menu||focus)){menu=focus=false;render()}
});
window.addEventListener('storage',e=>{if(e.key!==key||!e.newValue)return;const next=read();const was=state.active;state=next;if(was||next.active||!modal.open)render()});
window.addEventListener('pageshow',e=>{if(e.persisted&&saved){state=read();render()}});
mobileNav.addEventListener('change',()=>{menu=false;render()});
small.addEventListener('change',()=>{if($('.tree'))connect()});
render();
