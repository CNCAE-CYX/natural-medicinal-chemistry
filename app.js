'use strict';
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal'), zoom=$('#zoom');
const all=[], lookup={}, chapters=DATA.map((c,i)=>{
 c.num=i;c.items=[];
 c.branches.forEach((b,j)=>b.items.forEach(p=>{
  Object.assign(p,{ci:i,bi:j,idx:c.items.length,order:all.length,group:b.name});
  p.keywords=[p.name,p.group,c.name,p.lead,p.text.join(''),p.qs.map(q=>q[0]).join('')].join(' ').toLowerCase();
  c.items.push(p);all.push(p);lookup[p.id]=p;
 }));return c;
});
const CHEM={f1:['quercetin','槲皮素',5280343],p4:['coumarin','香豆素',323],q2:['anthraquinone','蒽醌',6780],a4:['caffeine','咖啡因',2519]};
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
 const c=chapter(), stats=[['Network',c.items.length,'个知识点'],['BookOpen',c.items.reduce((n,p)=>n+p.text.length,0),'个考点'],['PencilLine',c.items.length*3,'道练习']];
 return `<section class="hero"><div class="overline">CHAPTER ${pad(c.num+1)}<i></i><span>${c.en}</span></div><h1>${c.title}</h1><div class="stats">${stats.map(a=>`<span>${ico(a[0],16)}<b>${a[1]}</b>${a[2]}</span>`).join('<i></i>')}</div></section>`;
}
function titleNode(c){
 return `<button class="root" data-act="fold" title="展开或收起全部分支">${ico('Sprout',29)}<b>${c.name==='总论'?'总论':c.name}</b></button>`
}
const spread=new Set();
const expanded=p=>spread.has(p.id)&&!collapsed.has(p.bi);
const showAll=()=>chapter().items.every(expanded);
const fineLabel=()=>ico('ListTree',16)+(showAll()?'收起考点':'展开考点');
const foldLabel=()=>collapsed.size===4?ico('ChevronsUpDown',16)+'展开分支':ico('ChevronsDownUp',16)+'收起分支';
function pointHTML(p,k){
 const open=spread.has(p.id),caption=(open?'收起':'展开')+p.name+'的考点';
 return `<div class="point ${open?'spread':''}" data-point="${p.id}">
   <div class="joint k${k}">
    <button data-act="open" data-id="${p.id}" class="bud" title="查看图文讲解与练习">${status(p)}<span>${p.name}</span>${state.favs[p.id]?ico('Bookmark',14):''}<small>${wrong(p)?wrong(p)+' 题待复习':state.records[p.id]?'已通过':state.seen[p.id]?'已学习':'未学习'}</small></button>
    <button class="more" data-act="tips" aria-controls="tips-${p.id}" aria-expanded="${open}" title="${caption}" aria-label="${caption}">${ico(open?'Minus':'Plus',14)}</button>
   </div>
   <div class="finer" id="tips-${p.id}" ${open?'':'inert'}><div>
    ${p.text.map((t,n)=>`<button class="tip" data-act="tip" data-n="${n}" title="查看对应讲解和配图"><i>${n+1}</i><span>${t.split('｜')[0]}</span></button>`).join('')}
   </div></div>
 </div>`;
}
function twig(b,j){
 const closed=collapsed.has(j);
 return `<section class="twig b${j} ${closed?'closed':''}" data-i="${j}">
 <button class="branch" data-act="branch" data-i="${j}" aria-expanded="${!closed}">${ico(symbols[b.icon],20)}${b.name}<span class="toggle">${ico(closed?'Plus':'Minus',13)}</span></button>
 <div class="buds" ${closed?'inert':''}><div>${b.items.map(pointHTML).join('')}</div></div></section>`;
}
function toolbar(){
 return `<div class="maptools"><div class="switch">${[['map','Network','思维导图'],['list','List','列表']].map(([k,ic,t])=>`<button data-act="mode" data-mode="${k}" class="${k===mode?'on':''}">${ico(ic,16)}${t}</button>`).join('')}</div><div class="tools"><button data-act="allTips" class="finebtn">${fineLabel()}</button><button data-act="fold" class="foldbtn">${foldLabel()}</button><i class="split"></i>${lab('focus',focus?'Minimize':'Maximize',focus?'退出全屏':'全屏查看','icon',18)}</div></div>`
}
function canvasHTML(){
 const c=chapter();return `<section class="canvas ${mode==='list'?'aslist':''} ${focus?'focus':''}">${toolbar()}
 <div class="window"><div class="plane"><div class="tree">${titleNode(c)}<svg class="lines" aria-hidden="true"></svg>${c.branches.map(twig).join('')}</div></div></div>
 <div class="canvasfoot"><div class="legend"><i class="status"></i>未学习<i class="status read"></i>已学习<i class="status pass">${ico('Check',11)}</i>已通过</div>
 <div class="tiphelp">${ico('Plus',13)} 展开考点 · 点击文字查看讲解</div>
 <div class="zoombar">${lab('minus','Minus','缩小','icon',16)}<button class="percent" data-act="reset" title="恢复原始大小">${Math.round(scale*100)}%</button>${lab('plus','Plus','放大','icon',16)}<i class="split"></i>${lab('reset','Scan','居中并重置缩放','icon',17)}</div></div></section>`
}
const desktopTree=()=>!small.matches&&mode==='map';
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const board={width:0,height:0};
let resumeMap=null;
function rememberMap(){
 const w=$('.window');
 if(w)resumeMap={left:w.scrollLeft,top:w.scrollTop,y:window.scrollY};
}
function sizePlane(){
 const plane=$('.plane'),w=$('.window');
 plane.style.width=board.width*scale+'px';
 plane.style.height=board.height*scale+'px';
 $('.tree').style.transform='scale('+scale+')';
 $('.percent').textContent=Math.round(scale*100)+'%';
 w.classList.toggle('drag',w.scrollHeight>w.clientHeight+1||w.scrollWidth>w.clientWidth+1);
}
function transform(reset=false){
 if(!desktopTree()||!$('.tree'))return;
 const w=$('.window'),old=parseFloat($('.percent').textContent)/100;
 const cx=(w.scrollLeft+w.clientWidth/2)/Math.max(1,w.scrollWidth),cy=(w.scrollTop+w.clientHeight/2)/Math.max(1,w.scrollHeight);
 sizePlane();
 if(reset||scale!==old){
  w.scrollLeft=(reset ? .5 : cx)*w.scrollWidth-w.clientWidth/2;
  w.scrollTop=(reset ? .5 : cy)*w.scrollHeight-w.clientHeight/2;
 }
 w.onscroll?.();
}
// Measure the open leaves first so multiple labels can wrap without colliding.
function draw(animate=false){
 const tree=$('.tree'),w=$('.window');
 if(!tree||!desktopTree())return;
 const groups=[...tree.querySelectorAll('.twig')],root=tree.querySelector('.root'),svg=tree.querySelector('.lines');
 const sides=[0,1].map(d=>chapter().items.some(p=>p.bi%2===d&&expanded(p)));
 const depth=+sides[0]+ +sides[1];
 const width=depth?Math.min(1550,w.clientWidth-2):Math.min(1350,w.clientWidth-4);
 const unit=(width-(depth===2?28:46))/(788+216*depth);
 const gap=depth?34*unit:width*.035;
 const gw=depth?118*unit:width*.135,pw=depth?142*unit:width*.166;
 const rw=depth?120*unit:width*.16,tw=184*unit;
 const x0=width/2+(Number(sides[0])-Number(sides[1]))*108*unit;
 const ph=Math.min(50,Math.max(41,w.clientHeight*(depth ? .095 : .103)));
 tree.style.width=width+'px';
 tree.classList.toggle('deep',depth>0);
 tree.classList.toggle('tight',gw<112);
 tree.classList.toggle('tiny',pw<111);
 tree.classList.toggle('dense',depth>0&&w.clientHeight<470);
 tree.style.setProperty('--point-size',Math.max(12.5,Math.min(15.5,pw/10.5))+'px');
 tree.style.setProperty('--tip-size',Math.max(12.5,Math.min(14.5,tw/13))+'px');
 tree.style.setProperty('--group-size',Math.max(13,Math.min(17,gw/8.2))+'px');
 tree.style.setProperty('--root-size',Math.max(15,Math.min(23,rw/6.8))+'px');
 tree.style.setProperty('--tw',tw+'px');
 const rowSpace=depth&&w.clientHeight<470?7:10;
 const data=groups.map((g,j)=>{
  const dir=j%2?1:-1;
  const gx=x0+dir*(rw/2+(depth?40*unit:width*.063)+gw/2);
  const px=gx+dir*(gw/2+gap+pw/2),tx=px+dir*(pw/2+32*unit+tw/2);
  const rows=[...g.querySelectorAll('.point')].map(point=>{
   const open=expanded(lookup[point.dataset.point]),joint=point.querySelector('.joint');
   const tips=[...point.querySelectorAll('.tip')];
   const hs=open?tips.map(t=>t.offsetHeight):[];
   const span=hs.length?hs.reduce((s,h)=>s+h,0)+6*(hs.length-1):0;
   return {open,joint,tips,hs,span,height:Math.max(ph,span)+rowSpace};
  });
  return {rows,dir,gx,px,tx,br:g.querySelector('.branch'),height:rows.reduce((s,r)=>s+r.height,0)};
 });
 const totals=[0,1].map(d=>data[d].height+data[d+2].height);
 const reserve=depth&&w.clientHeight<470?26:42;
 const h=Math.max(Math.min(w.clientHeight-3,focus?720:565),Math.max(...totals)+reserve);
 tree.style.height=h+'px';board.width=width;board.height=h;
 const pos=(el,x,y,ew,eh)=>{
  el.style.setProperty('--nx',x+'px');el.style.setProperty('--ny',y+'px');
  if(ew)el.style.setProperty('--nw',ew+'px');if(eh)el.style.setProperty('--nh',eh+'px');
 };
 pos(root,x0,h/2,rw);
 let html='';
 const curve=(x,y,u,v)=>{
  const d=(u-x)*.52;
  return `M${x},${y} C${x+d},${y} ${u-d},${v} ${u},${v}`;
 };
 const link=(x,y,u,v,weight=1.6)=>`<path d="${curve(x,y,u,v)}" stroke-width="${weight}"/>`;
 const anchors=[];
 data.forEach(({rows,dir,gx,px,tx,br},j)=>{
  const spare=h-totals[j%2], extra=Math.min(30,(spare-reserve)/8);
  const outer=reserve*.28+(spare-reserve-6*extra)*.25;
  let top=j<2?outer:h-outer-data[j].height-3*extra;
  for(const r of rows){
   r.y=top+(r.height+extra)/2;top+=r.height+extra;
   pos(r.joint,px,r.y,pw,ph);
  }
  const by=(rows[0].y+rows.at(-1).y)/2;
  pos(br,gx,by,gw);
  anchors.push(y=>curve(x0+dir*rw/2,y+(j<2?-15:15),gx-dir*gw/2,by));
  html+=`<g class="b${j}">${link(x0+dir*rw/2,h/2+(j<2?-15:15),gx-dir*gw/2,by,2.35)}<g class="fork ${collapsed.has(j)?'hide':''}">`;
  for(const r of rows){
   html+=link(gx+dir*gw/2,by,px-dir*pw/2,r.y);
   if(!r.open)continue;
   let y=r.y-r.span/2;
   r.tips.forEach((tip,i)=>{
    const center=y+r.hs[i]/2;pos(tip,tx,center);
    html+=link(px+dir*pw/2,r.y,tx-dir*tw/2,center,1.4);
    y+=r.hs[i]+6;
   });
  }
  html+='</g></g>';
 });
 svg.innerHTML=html;
 sizePlane();
 const paths=svg.querySelectorAll(':scope > g > path');
 const hint=$('.tiphelp');
 hint.innerHTML=w.scrollHeight>w.clientHeight+3?ico('Move',14)+' 滚动或拖动导图查看更多考点':ico('Plus',13)+' 展开考点 · 点击文字查看讲解';
 // Keep the chapter label in view when the leaf rows exceed the viewport height.
 let lastY;
 w.onscroll=()=>{
  if(!desktopTree())return;
  const limit=Math.min(h/2,w.clientHeight/scale*.31);
  const y=Math.max(h/2-limit,Math.min(h/2+limit,(w.scrollTop+w.clientHeight/2)/scale));
  const pinned=h*scale<=w.clientHeight?h/2:Math.max((w.scrollTop+70)/scale,Math.min((w.scrollTop+w.clientHeight-70)/scale,y));
  if(lastY===pinned)return;
  lastY=pinned;root.style.setProperty('--ny',pinned+'px');
  paths.forEach((path,j)=>path.setAttribute('d',anchors[j](pinned)));
 };
 w.onscroll();
 if(animate&&motion())svg.animate([{opacity:0},{opacity:1}],{duration:230,easing:'ease-in'});
}
function connect(){
 observer?.disconnect();const w=$('.window');if(!w)return;
 function layout(){
  if(desktopTree())draw();
  else{$('.tree').style.cssText='';$('.plane').style.cssText='';w.classList.remove('drag')}
 }
 layout();
 observer=new ResizeObserver(layout);observer.observe(w);
 if(resumeMap){
  w.scrollLeft=resumeMap.left;w.scrollTop=resumeMap.top;
  window.scrollTo(0,resumeMap.y);
  resumeMap=null;
 }
 let start;
 w.onpointerdown=e=>{if(e.button!==0||!w.classList.contains('drag')||e.pointerType==='touch'||e.target.closest('button'))return;start=[e.clientX+w.scrollLeft,e.clientY+w.scrollTop];w.setPointerCapture(e.pointerId);w.classList.add('moving')};
 w.onpointermove=e=>{if(start){w.scrollLeft=start[0]-e.clientX;w.scrollTop=start[1]-e.clientY}};
 w.onlostpointercapture=()=>{start=null;w.classList.remove('moving')};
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
  more.title=(open?'收起':'展开')+lookup[id].name+'的考点';more.setAttribute('aria-label',more.title);
  more.innerHTML=ico(open?'Minus':'Plus',14);
 });
 $('.foldbtn').innerHTML=foldLabel();$('.finebtn').innerHTML=fineLabel();
 if(!wide)return;
 draw(true);
 if(trigger&&spread.has(trigger)){
  const el=tree.querySelector('[data-point="'+trigger+'"]');
  const area=w.getBoundingClientRect(),first=el.querySelector('.tip').getBoundingClientRect(),last=el.querySelector('.tip:last-child').getBoundingClientRect();
  w.scrollTop+=Math.min(0,first.top-area.top-8)+Math.max(0,last.bottom-area.top-w.clientHeight+8);
  w.scrollLeft+=Math.min(0,first.left-area.left-8)+Math.max(0,last.right-area.left-w.clientWidth+8);
 }else if(!trigger&&showAll()){w.scrollTop=0;w.scrollLeft=(w.scrollWidth-w.clientWidth)/2}
 w.onscroll?.();
 if(!motion())return;
 for(const [el,old] of rects){
  if(el.closest('.closed')||!el.offsetWidth)continue;
  const now=el.getBoundingClientRect(),x=(old.left-now.left)/scale,y=(old.top-now.top)/scale;
  if((x||y)&&Math.abs(y)<w.clientHeight)el.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],{duration:255,easing:'cubic-bezier(.2,.75,.27,1)'});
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
 return `<div class="lesson"><h2>${p.name}</h2><p class="lead">${p.lead}</p>${p.text.map((t,i)=>{let pair=t.split('｜');return `<div class="fact"><i>${i+1}</i><div>${pair.length>1?'<strong>'+pair[0]+'</strong>':''}${pair.at(-1)}</div></div>`}).join('')}</div>`
}
function figures(p){
 const chem=CHEM[p.id];return `<div class="visual">
 <button class="preview" data-act="zoom" data-src="fig/${p.id}.webp" aria-label="查看课件大图"><img alt="${p.name}的课件配图" src="fig/${p.id}.webp"><span>${ico('ZoomIn',15)} 放大</span></button>
 ${sources(p)}
 ${chem?`<div class="chemical"><button data-src="chem/${chem[0]}.png" data-act="zoom"><img src="chem/${chem[0]}.png" alt="${chem[1]}结构"></button><span><b>${chem[1]}</b> <a href="https://pubchem.ncbi.nlm.nih.gov/compound/${chem[2]}" target="_blank" rel="noopener noreferrer">PubChem ↗</a><a href="chem/${chem[0]}.cdxml" download>${ico('Download',14)}下载 ChemDraw 结构</a></span></div>`:''}</div>`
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
  const target=modal.querySelectorAll('.fact')[which];target.classList.add('spot');
  target.setAttribute('aria-current','true');
  const area=modal.querySelector('.body');
  if(target.offsetTop+target.offsetHeight>area.clientHeight)area.scrollTop=Math.max(0,target.offsetTop-area.offsetTop-20);
 }

}
function searchBox(){
 search='';
 pop(`<div class="bar find">${ico('Search',20)}<input type="search" id="query" placeholder="搜索知识点、化合物或反应…" aria-label="搜索内容" autocomplete="off">${closeBtn()}</div><div class="body hits"></div>`,'narrow');
 const q=$('#query');q.focus();
 const update=()=>{search=q.value.trim().toLowerCase();let hits=search?all.filter(p=>search.split(/\s+/).every(s=>p.keywords.includes(s))):chapter().items;
 $('.hits').innerHTML=`<p>${search?'找到 '+hits.length+' 个知识点':'当前章节 · '+chapter().name}</p>`+hits.map(p=>row(p)).join('')};
 q.addEventListener('input',update);q.onkeydown=e=>{if(e.key==='Enter')$('.hits .row')?.click()};update();
}
function help(){
 pop(`<div class="bar"><span>${ico('CircleHelp')} 使用帮助</span>${closeBtn()}</div><div class="body help">
 <h3>从章节到知识点</h3><p>点击彩色分支或中心主题收放导图。点击知识点旁的「＋」展开三个考点，点考点即可定位到对应讲解。点击「展开考点」可一并查看本章所有细项。内容较多时，可以滚动或拖动导图空白处。</p>
 <h3>练习与复习</h3><p>进入测试后，讲解和答案会隐藏。可以留空，主动提交后才显示解析。全部答对标为已通过，答错及未答题进入错题本。再次点击已选答案可取消选择。</p>
 <h3>学习记录</h3><p>${saved?'进度、收藏和答题记录只存在当前浏览器。更换设备或清除浏览数据时，可通过下方文件转移记录。':'当前浏览器限制了本地存储。关闭页面前请导出记录。'} 导入会合并收藏与已学进度，同一知识点的答题记录以导入的文件为准。</p>
 <div class="backup"><button data-act="export">${ico('Download',16)}导出记录</button><button data-act="import">${ico('ArrowUpFromLine',16)}导入记录</button><input type="file" accept="application/json,.json" id="importer" hidden></div>
 <h3>资料说明</h3><p>按 2026 年课件文件顺序编排，苯丙素、醌类独立成章。共参考 13 份课件与 9 份天药总结。引用的页码均为 PDF 文件页序。习题为依据资料编写的复习题，原图与笔记版权归各作者所有。仅供课程复习。</p></div>`,'narrow');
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
 case 'minus':case 'plus':case 'reset':scale=act==='reset'?1:Math.max(.4,Math.min(2,scale+(act==='plus' ? .1 : -.1)));scale=Math.round(scale*10)/10;transform(act==='reset');break;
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
