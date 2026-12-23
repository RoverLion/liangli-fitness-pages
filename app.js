'use strict';

const $ = selector => document.querySelector(selector);
const modal = $('#sheet'), screenEl = $('#screen');
const paths = {
 train:'M3 9v6m3-9v12M2 12h20M18 6v12m3-9v6',
 discover:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
 record:'M9 4H4v18h16V4h-5m-6-2h6v4H9zM8 13l3 3 6-6',
 profile:'M16.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM3 21a9 8 0 0 1 18 0Z',
 prefs:'M2 6h20M2 12h20M2 18h20M7 3v6m9 0v6m-6 0v6',
 split:'M3 4h18v16H3zM3 9h18M8 14l3 3 6-6',
 fav:'M12 2 15 8.5 22 9.5 17 14.5 18 22 12 18.4 6 22 7 14.5 2 9.5 9 8.5Z',
 next:'m9 5 7 7-7 7',back:'m15 5-7 7 7 7',down:'m5 9 7 7 7-7',
 close:'M6 6l12 12M18 6 6 18',check:'m4 12 5 5L20 6',plus:'M5 12h14m-7-7v14',
 skip:'M5 12h14',time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
 play:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM10 8l6 4-6 4Z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.5'
};
const icon = key => `<svg class="ico ${key}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
const art = key => `<svg class="art" aria-hidden="true"><use href="#${key}" width="100%" height="100%"/></svg>`;
const btn = (act,body,cls='',label='') => `<button type="button" data-act="${act}" class="${cls}" ${label?'aria-label="'+label+'"':''}>${body}</button>`;
const small = text => `<small>${text}</small>`;
const heading = (text,links='')=>`<div class="heading"><h2>${text}</h2>${links}</div>`;
const nDay = n => '零一二三四五六'[n]+'分化';
const captions = {train:'训练',discover:'发现',record:'记录',profile:'我的'};
const defaults = {split:3,order:orders[3],prefs:{gender:'男',days:3,level:'完全新手',place:'健身房'},day:0,templates:{},stars:[],logs:[],adopted:0,round:[]};
const localKey='liangli.web.demo.1';
let state=structuredClone(defaults);
try {Object.assign(state,JSON.parse(localStorage.getItem(localKey)))}catch{}
let route={page:'train'}, expanded=-1, editing=false, selected=new Set(), libFilter='', favoritesOnly=false, swap=false, activeRun, toastTimer;
const moves={};
for(const [key,pair] of Object.entries(sessions)){
 pair.forEach((list,g)=>list.forEach(([name,sets,reps],i)=>{
   const id=key+'-'+g+'-'+i;
   moves[id]={id,key,g,name,sets,reps};
 }));
}
const validMove = id=>Object.hasOwn(moves,id);
const dataFor = (k,g)=>Object.keys(moves).filter(id=>moves[id].key===k&&moves[id].g===g);
function toast(msg){
 $('#toast').textContent=msg; $('#toast').classList.add('show');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2300);
}
function save(){
 try {localStorage.setItem(localKey,JSON.stringify(state))}catch{toast('浏览器未允许保存，数据仅在本次浏览中有效')}
}
function sheet(html){
 modal.innerHTML=html;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function closeSheet(){if(modal.open) modal.close()}
modal.addEventListener('click',e=>{
 const b=modal.getBoundingClientRect();
 if(e.target===modal&&(e.clientY<b.top||e.clientY>b.bottom||e.clientX<b.left||e.clientX>b.right))closeSheet()
});
const sheetTop=title=>heading(title,btn('close',icon('close'),'round','关闭'));
const today=()=>state.order[state.day]||state.order[0];
function applySettings(changes){
 if(changes.prefs){
   let {days,place}=changes.prefs;
   changes={...changes,split:days,order:orders[days].slice(),adopted:place==='居家'?6:days===3?0:days===4?4:3};
 }else if(changes.split!==state.split)changes.adopted=state.prefs.place==='居家'?6:changes.split===3?0:changes.split===4?4:3;
 Object.assign(state,changes,{day:0,round:[],baseOrder:null});swap=false;
 save();closeSheet();draw();toast('已更新本机的训练安排');
}
function resetView(){
 expanded=-1;editing=false;selected.clear();libFilter='';favoritesOnly=false;swap=false;
}
function detailLink(){
 const [page,key,moveId]=location.hash.slice(1).split('/');
 if(page!=='detail'||!/^\d-\d$/.test(key)||!series[key[0]]?.[3][key[2]])return;
 return validMove(moveId)&&moves[moveId].key===key?{page,key,moveId}:{page,key};
}
function showRoute(){
 resetView();draw();
 if(route.moveId&&route.y===undefined)document.getElementById('move-'+route.moveId)?.scrollIntoView();
 else window.scrollTo(0,route.y||0);
}
function goto(page,key='',extra={}){
 closeSheet();
 history.replaceState({...route,y:window.scrollY},'');
 route={page,key,...extra};
 history.pushState(route,'','#'+page+(key?'/'+encodeURIComponent(key):'')+(route.moveId?'/'+route.moveId:''));
 showRoute();
}
function back(){history.back()}
window.addEventListener('popstate',e=>{
 closeSheet();route=e.state||detailLink()||{page:'train'};showRoute();
});
const subTitles={detail:'方案详情',journey:'训练旅程',stamps:'印章墙',split:'训练分化',favorites:'我的收藏',run:'跟练演示',finish:'完成训练'};
const isMain=()=>Object.hasOwn(captions,route.page);
function draw(){
 const {page,key}=route;
 const root=isMain();
 const title=captions[page]||subTitles[page]||(page==='special'?(+key===8?'功能系列':series[key][4]):'我的'+key+'模板');
 document.title=title+' · 量力健身静态演示';
 const logo=btn('tab:train',art('kettlebell')+'量力健身','logo');
 const nav=Object.keys(captions).map(p=>btn('tab:'+p,icon(p)+'<span>'+captions[p]+'</span>',p===page?'active':'')).join('');
 const info=btn('info',icon('info')+'静态演示','info-link');
 $('#rail').innerHTML=logo+'<nav>'+nav+'</nav>'+info;
 document.body.classList.toggle('sub',!root);
 const header=`<header>${root?logo:btn('back',icon('back')+title,'return')}${info}</header>`;
 const body=({train:training,discover:discovery,special:()=>special(+key),detail:()=>detail(key),profile,split:splitPage,
  template:()=>template(key),favorites,run:runner,finish:summary,record:()=>renderRecord(page),journey:()=>renderRecord(page),stamps:()=>renderRecord(page)})[page]();
 screenEl.innerHTML=header+'<div class="content '+page+'-view">'+body+'</div>';
 const picker=$('.day.current');
 if(picker)picker.parentElement.scrollLeft=Math.max(0,picker.offsetLeft-picker.parentElement.clientWidth/2+picker.clientWidth/2);
}
function groupKey(key){
 const [s,i]=key.split('-').map(Number), [name,type,,days]=series[s];
 return {s,i,name,type,day:days[i][0],mins:days[i][1]};
}
// Series and day indices mirror series[]. Numeric references are recorded movement IDs.
const coverRefs=[
 ['0-0-1-0','0-1-1-0','0-2-1-2'],
 ['raise','2-1-1-0','2-0-1-0','0-2-1-2'],
 ['2-0-1-0','2-1-1-0','2-2-1-0'],
 ['0-1-1-0','0-0-1-0','raise','curl','0-2-1-0','2-2-1-0','crunch'],
 ['2-0-1-0','0-1-1-0','2-2-1-0','raise'],
 ['0-1-1-0','2-2-1-0','2-0-1-0'],
 ['wall','curl','raise','2-2-1-0'],
 ['chest','bend','calf','neck'],
 ['2-1-1-0','0-2-1-2']
];
const exampleTitles={
 raise:'哑铃侧平举',curl:'哑铃弯举',crunch:'仰卧卷腹',wall:'靠墙俯卧撑',
 chest:'坐姿扩胸伸展',bend:'站姿体侧屈',calf:'扶墙小腿拉伸',neck:'坐姿颈部转动'
};
function planCover(key){
 const [s,i]=key.split('-'),ref=coverRefs[s][i];
 if(Object.hasOwn(exampleTitles,ref)){
  return {title:exampleTitles[ref],gif:'media/examples/'+ref+'.gif',label:'自制示例',example:ref};
 }
 const move=moves[ref];
 return {title:move.name,gif:movementMedia[ref].gif,label:move.key===key?'方案动作':'同部位示例',move};
}
function coverThumb(key){
 const {gif,title,label,example}=planCover(key);
 return `<span class="cover-thumb"><img src="${gif}" alt="${title}" loading="lazy" decoding="async">${example?'<em>'+label+'</em>':''}</span>`;
}
function dayKeys(d){
 if(d==='有氧')return [];
 const primary=orders[3].indexOf(d);
 const home={'推日':0,'拉日':1,'蹲日':3,'胸':0,'背':1,'手臂':2,'肩':2,'臀腿':3};
 if(state.adopted===6&&Object.hasOwn(home,d))return ['6-'+home[d], '0-'+[0,1,0,2][home[d]]];
 if(primary>=0)return (state.adopted===2?[2,0]:[0,2]).map(s=>s+'-'+primary);
 const short={'胸':'胸部','背':'背部','腹':'腹肌','肩':'肩部','臀腿':'腿','腹肌':'腹肌'}[d]||d;
 const ids=[state.adopted,3,4,0,2,1,5,6,7,8];
 const found=[];
 for(const s of new Set(ids)){
   const a=series[s][3];
   let i=a.findIndex(r=>r[0]===d||r[0]===short);
   if(i===-1)i=a.findIndex(r=>r[0].includes(short));
   if(i>=0)found.push(s+'-'+i);
 }
 return found.slice(0,2);
}
function planCard(k){
 const {name,day,mins,s}=groupKey(k);
 return btn('detail:'+k,`${s===0?'<em class="tape">最近更新</em>':''}${coverThumb(k)}
 <span class="card-copy"><b>${name}</b><strong><mark>${day}</mark></strong>
 <span class="duration">${icon('time')} ${mins} 分钟</span><span class="primary">查看方案</span></span>`,'feature');
}
function training(){
 const d=today(),keys=dayKeys(d);
 if(swap)keys.reverse();
 const ds=state.order.map((n,i)=>btn('day:'+i,
  `<b>${n}</b><small>${({推日:'胸部+',拉日:'背部+',蹲日:'腿部+'})[n]||''}</small>`,'day'+(i===state.day?' current':'')+(state.round.includes(i)?' done':''))).join('');
 const items=state.templates[d]||[];
 return `<section>${heading('训练计划',btn('split','调整安排'+icon('next'),'text-btn'))}
 <div class="paper plan"><div class="line"><span>${nDay(state.split)}</span><div class="tools">${btn('skip',icon('skip')+'跳过')}${btn('add',icon('plus')+'添加')}</div></div>
 <div class="days">${ds}</div></div></section>
 <section>${heading('跟练方案','<div class="plan-tools"><a class="text-btn media-link" href="media/index.html">'+icon('play')+'动作素材库</a>'+btn('tab:discover','查看更多'+icon('next'),'text-btn')+'</div>')}
 <div class="features ${keys.length===1?'one':''}">${keys.map(planCard).join('')}
 ${keys.length===2?btn('swap',groupKey(keys[1]).name,'peek','切换到'+groupKey(keys[1]).name):''}
 ${!keys.length?btn('cardio',art('barbell')+'<span class="card-copy"><b>有氧训练</b><span class="primary">开始计时</span></span>','feature'):''}</div></section>
 <section>${heading('个人模板')}${btn('template:'+d,art('list')+'<span><b>我的'+d+'模板</b>'+small(items.length?'已添加 '+items.length+' 个动作':'挑选适合你的动作 ( ◜◡◝ )')+'</span><span class="text-btn">查看'+icon('next')+'</span>','paper template-link')}</section>`;
}
function addMenu(which=-1){
 const options=[['calendar','添加力量训练','增加本轮训练安排'],['barbell','添加有氧训练','选择只做有氧，或搭配力量训练'],['stretch','添加专项训练','选择拉伸或功能训练']];
 const contents=[
   [...new Set([...orders[state.split],'腹肌'])].map(d=>btn('insert:'+d,d+small('添加一次'),'option')).join(''),
   btn('insert:有氧','本次只做有氧'+small('力量安排放在下一次'),'option')+btn('insert:有氧:after','力量 + 有氧'+small('在本次力量训练后加有氧'),'option'),
   btn('special:7','全身拉伸','option')+btn('special:8','功能训练','option')];
 sheet(sheetTop('添加')+options.map(([pic,n,t],i)=>`<div class="menu-option">${btn('add:'+(i===which?-1:i),art(pic)+'<span><b>'+n+'</b>'+small(t)+'</span>'+icon('down'),'row')}${which===i?'<div class="parts">'+contents[i]+'</div>':''}</div>`).join(''));
}
function discovery(){
 return `${heading('专项训练')}<div class="tiles">${series.slice(5).map(([,t,,,label],i)=>btn('special:'+(i+5),coverThumb((i+5)+'-0')+'<span><b>'+label+'</b>'+small(t)+'</span>','paper tile')).join('')}</div>
 ${heading('训练系列',small('持续更新中…'))}
 <div class="stack">${series.slice(0,5).map(([n,t],s)=>`<div class="paper">
 <div class="line">${btn('expand:'+s,coverThumb(s+'-0')+'<span><b>'+n+'</b>'+small(t)+'</span>','row')}
 ${expanded===s?btn('adopt:'+s,'采用','outline'):s===0?'<span class="news">最近更新</span>':''}
 ${btn('expand:'+s,icon(expanded===s?'down':'next'),'round',expanded===s?'收起':'展开')}</div>
 ${expanded===s?partList(s):''}</div>`).join('')}</div>`;
}
function partList(s){
 return '<div class="part-list">'+series[s][3].map(([day,m],i)=>btn('detail:'+s+'-'+i,
  `${coverThumb(s+'-'+i)}<span><b>${day}</b>${small(m+' 分钟')}</span>${icon('next')}`,'row')).join('')+'</div>';
}
function special(s){
 const [name,t]=series[s];
 return `<div class="paper row topcard">${coverThumb(s+'-0')}<div><h2>${name}</h2>${small(t)}</div>${s<7?btn('adopt:'+s,'采用','outline'):''}</div>
 ${heading('选择部位')}<div class="paper">${partList(s)}</div>`;
}
function adopt(s){
 const days=series[s][3].map(a=>a[0]);
 const split=s===3?6:days.length;
 state.adopted=s;state.split=split;state.day=0;state.round=[];state.baseOrder=null;
 state.order=(s===0||s===2)?orders[3].slice():s===3?orders[6].slice():days;
 save();goto('train');toast('已在本机采用'+series[s][0]);
}
function profile(){
 const menus=[['prefs','训练偏好','修改场地、每周天数和训练经验','prefs'],['split','训练分化','调整分化与训练顺序','splitpage'],['fav','我的收藏','个人模板与收藏动作','favorites']];
 return btn('user',art(state.prefs.gender==='女'?'female':'male')+'<span><h2>训练者</h2>'+small('按自己的节奏，持续训练')+'</span>'+icon('next'),'paper row user')+
 menus.map(([ic,n,t,act])=>btn(act,icon(ic)+'<span><b>'+n+'</b>'+small(t)+'</span>'+icon('next'),'paper row menu')).join('')+
 '<p class="fine">训练记录和个人设置仅保存在本浏览器。清除网站数据后无法恢复。</p>';
}
function splitPage(){
 return `<div class="paper inset">${small('当前分化')}${heading(nDay(state.split))}
 <div class="parts">${state.order.map(d=>'<b class="option">'+d+'</b>').join('')}</div></div>${btn('split','调整训练安排','primary center')}`;
}
function movementGuide(title,move){
 const {focus,steps,check}=movementGuides[title];
 const dose=move
   ?`<div class="guide-dose"><span>本动作组次</span><b>${move.sets} 组 ${/^\d+(?:[–-]\d+)?\s*次(?:\/侧)?$/.test(move.reps)?'×':'·'} ${move.reps}</b></div>`
   :'';
 return `<section class="cover-guide" aria-label="${title}动作细节">
 <div class="guide-facts"><div><span>主要部位</span><b>${focus}</b></div>${dose}</div>
 <h3>动作要点<span>补充说明</span></h3>
 <ol class="guide-steps">${steps.map(([phase,cue])=>`<li><b>${phase}</b><span>${cue}</span></li>`).join('')}</ol>
 <p class="guide-tip">${icon('info')}<b>自查</b><span>${check}</span></p>
 </section>`;
}
function detail(key){
 const {s,i,name,day,mins}=groupKey(key);
 const cover=planCover(key);
 const {gif,title,label,example,move}=cover;
 const more=example?'<a href="media/examples/index.html#'+example+'">动作依据</a>':
  notes[title]?btn('note:'+move.id,'查看知识卡'+icon('next'),'guide-card'):'';
 const source=s===0?'谭师增肌三分化学习笔记':s===2?'谭师三分化训练':'';
 const intro=`<div class="paper topcard plan-intro">
 <div class="line"><div><h2>${name}</h2><b><mark>${day}</mark></b></div>
 <span class="plan-time">${icon('time')}${mins} 分钟</span></div>
 ${source?small((s===0?'最近更新 · ':'')+'健身房 · 来源　'+source):''}
 <figure class="plan-cover"><img src="${gif}" alt="${title}" decoding="async">
 <figcaption><span>${label}</span><b>${title}</b>${more}</figcaption></figure>
 ${movementGuide(title,move?.key===key?move:null)}
 ${sessions[key]?'':small('仅收录了训练部位和时长，尚未核实原方案是否包含此动作。')}</div>`;
 if(!sessions[key]){
  return intro+heading('同系列方案')+'<div class="paper">'+partList(s)+'</div><p class="fine">以下方案可查看完整动作表。</p><div class="stack">'+
   [0,2].map(other=>{
    const k=other+'-'+Math.min(i,2),plan=groupKey(k);
    return btn('detail:'+k,coverThumb(k)+'<span>'+plan.name+' · '+plan.day+'</span>'+icon('next'),'paper row inset');
   }).join('')+'</div>';
 }
 return intro+heading('训练内容')+[0,1].map(g=>{
  const ids=dataFor(key,g);
  return `<details class="group" ${g||ids.includes(route.moveId)?'open':''}><summary>${g?'正式训练':'热身激活'} · ${ids.length} 个动作${icon('down')}</summary>${ids.map(moveLine).join('')}</details>`
 }).join('')+bottom('start:'+key,'开始跟练');
}
function bottom(action,label,off=false){
 return `<div class="bottom"><button class="primary" data-act="${action}" ${off?'disabled':''}>${label}</button></div>`;
}
function moveImage(id,compact=false){
 const {gif,thumbnail}=movementMedia[id];
 return `<img class="${compact?'move-thumb':'move-still'}" src="${gif||thumbnail}" alt="${compact?'':moves[id].name}" loading="lazy" decoding="async">`;
}
function preview(id){
 const {gif,mp4}=movementMedia[id];
 const controls=gif&&mp4?`<div class="move-formats">
  <button type="button" data-act="watch:${id}:gif" aria-pressed="true">GIF 动图</button>
  <button type="button" data-act="watch:${id}:mp4" aria-pressed="false">${icon('play')}MP4 视频 · 5 秒</button>
 </div>`:'';
 return `<div class="move-preview" data-move="${id}">${moveImage(id)}${controls}</div>`;
}
function watch(box,id,format){
 const video=box.querySelector('video'),showVideo=format==='mp4';
 if(!!video===showVideo)return;
 // Keep the GIF element in place so switching formats reuses the same image.
 const image=box.firstElementChild;
 image.style.display=showVideo?'none':'';
 if(showVideo){
  image.insertAdjacentHTML('afterend',`<video class="move-still" controls autoplay muted playsinline loop src="${movementMedia[id].mp4}" aria-label="${moves[id].name}视频"></video>`);
 }else video.remove();
 for(const b of box.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.act==='watch:'+id+':'+format));
}
// Closing an exercise or group releases only active videos.
screenEl.addEventListener('toggle',e=>{
 if(e.target.open||!e.target.matches('details'))return;
 for(const video of e.target.querySelectorAll('.move-preview video')){
  const box=video.closest('.move-preview');
  watch(box,box.dataset.move,'gif');
 }
},true);
function moveLine(id){
 const {name,sets,reps}=moves[id];
 const note=notes[name],star=state.stars.includes(id);
 return `<details class="movement" id="move-${id}" ${route.moveId===id?'open':''}>
 <summary>${moveImage(id,true)}<span><b>${name}</b>${small(sets+' 组 · '+reps+(movementMedia[id].gif?' · 动图':''))}</span>${icon('next')}</summary>
 <div class="move-content">
 <div class="poster">${btn('star:'+id,icon('fav'),'star '+(star?'lit':''),star?'取消收藏':'收藏动作')}${preview(id)}</div>
 ${movementGuide(name,moves[id])}
 ${note?btn('note:'+id,'知识卡 · 1 张'+icon('next'),'knowledge'):''}
 ${btn('quick:'+id,'＋ 加入我的'+today()+'模板','add-move')}</div></details>`;
}
function detailNote(id){
 const {name}=moves[id], [cues,title,text]=notes[name];
 const card=movementMedia[id].card;
 const picture=card?`<img class="note-card" src="${card}" alt="${title}">`:moveImage(id);
 sheet(sheetTop('知识卡')+'<h3>'+title+'</h3><div class="poster">'+picture+'</div><p>'+text+'</p>'+cues.map(t=>'<p>'+t+'</p>').join(''));
}
function tabs(a,b,sel){
 return `<div class="tabs">${btn('mode:0',a,sel?'':'chosen')}${btn('mode:1',b,sel?'chosen':'')}</div>`;
}
function template(d){
 const list=(state.templates[d]||[]).filter(validMove);
 return tabs('我的模板','动作库',editing)+(editing?library():(
  (list.length?list.map(id=>`<div class="line my-move">${moveLine(id)}${btn('remove:'+id,icon('close'),'round','从模板移除')}</div>`).join(''):'<div class="paper empty">暂无训练动作</div>')+
 btn('mode:1','＋ 从动作库添加','light center')+bottom('start:custom','开始跟练',!list.length)));
}
function library(){
 return `<div class="line lib-toggle">${btn('filter:all','精选动作',favoritesOnly?'':'current')}${btn('filter:fav','我的收藏',favoritesOnly?'current':'')}</div>
 <label class="search">${icon('search')}<input type="search" placeholder="搜索动作" aria-label="搜索动作"></label><div id="results">${libraryResults()}</div>
 <div id="confirm">${bottom('confirm','确认添加（'+selected.size+'）',!selected.size)}</div>`;
}
function libraryResults(){
 let result='';
 for(const g of [0,1]){
   const ids=Object.keys(moves).filter(id=>moves[id].g===g&&(!favoritesOnly||state.stars.includes(id))&&moves[id].name.toLowerCase().includes(libFilter));
   if(!ids.length)continue;
   result+='<h3 class="brown">'+(g?'正式训练':'热身激活')+'</h3>'+ids.map(id=>{
     const {name,sets,reps}=moves[id], has=(state.templates[route.key]||[]).includes(id);
     return `<button type="button" class="paper row pick" data-act="pick:${id}" aria-pressed="${selected.has(id)||has}" ${has?'disabled':''}>
       ${moveImage(id,true)}<span><b>${name}</b>${small(sets+' 组 × '+reps)}</span><i>${icon('check')}</i></button>`;
   }).join('')
 }
 return result||'<div class="paper empty">'+(libFilter?'未找到该动作':'暂无收藏动作')+'</div>';
}
function favorites(){
 const ds=Object.keys(state.templates).filter(d=>state.templates[d]?.length);
 return tabs('我的模板','收藏动作',editing)+(editing?
  (state.stars.length?state.stars.filter(validMove).map(moveLine).join(''):empty('还没有收藏动作','在方案详情中点亮星标，即可收藏')):
  (ds.length?ds.map(d=>btn('template:'+d,art('list')+'<b>我的'+d+'模板</b>'+icon('next'),'paper row tile')).join(''):empty('还没有个人模板','收藏跟练方案中的动作，即可建立模板')));
}
function empty(title,sub){return '<div class="paper empty">'+title+small(sub)+btn('tab:train','去训练','primary center')+'</div>'}
function startRun(k){
 const custom=k==='custom',cardio=k==='cardio';
 const ids=cardio?[]:custom?state.templates[route.key].filter(validMove):dataFor(k,1);
 if(!cardio&&!ids.length)return;
 activeRun={ids,custom,cardio,templateDay:custom?route.key:null,start:Date.now(),index:0,count:0,title:cardio?'有氧训练':custom?'我的'+route.key+'模板':groupKey(k).day};
 goto('run');
}
const timerText=()=>{
 const elapsed=Math.floor((Date.now()-activeRun.start)/1000);
 return [Math.floor(elapsed/60),elapsed%60].map(v=>String(v).padStart(2,'0')).join(':');
};
setInterval(()=>{if(activeRun&&$('#time'))$('#time').textContent=timerText()},1000);
function runner(){
 const a=activeRun;
 if(!a||a.completed)return empty('本次演示已结束','可以在记录中查看已完成的跟练');
 const move=moves[a.ids[a.index]];
 return `<div class="paper exercise">
 <div class="line"><b>${a.title}</b><span id="time">${timerText()}</span></div>
 ${move?preview(move.id):art('barbell')}
 <h2>${move?move.name:'有氧训练'}</h2>
 ${move?`<p>第 ${a.count+1} / ${move.sets} 组　${move.reps}</p><progress value="${a.index+1}" max="${a.ids.length}"></progress>${small('动作 '+(a.index+1)+' / '+a.ids.length)}`:''}
 </div><p class="fine">跟练演示 · ${move?'动作画面按名称人工匹配，仅供参考。':''}完成后仅在本浏览器生成演示记录。</p>
 ${move&&a.index<a.ids.length-1?btn('nextMove','下一个动作','light center'):''}
 ${move?'<div class="paper inset">'+movementGuide(move.name)+'</div>':''}
 ${bottom('complete',a.cardio||a.index===a.ids.length-1&&a.count===move.sets-1?'结束并记录':'完成本组')}`;
}
function stepRun(skip=false){
 const a=activeRun;
 if(!a||a.completed)return;
 if(!a.cardio){
   const move=moves[a.ids[a.index]];
   if(!skip&&++a.count<move.sets)return draw();
   if(!skip)(a.done??=[]).push(move.name);
   a.count=0;
   if(++a.index<a.ids.length)return draw();
 }
 const d=new Date();
 const date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const key=a.ids[0]&&moves[a.ids[0]].key;
 const matched=a.custom ? a.templateDay===today() : a.cardio ? today()==='有氧' : dayKeys(today()).includes(key);
 if(matched&&!state.round.includes(state.day))state.round.push(state.day);
 const roundCompleted=state.order.every((_,i)=>state.round.includes(i));
 if(roundCompleted){
   state.round=[];state.day=0;
   if(state.baseOrder)state.order=state.baseOrder;
   state.baseOrder=null;
 }else if(matched){
   do{state.day=(state.day+1)%state.order.length}while(state.round.includes(state.day));
 }
 state.logs.push({date,minutes:Math.floor((Date.now()-a.start)/60000),title:a.title,names:a.done||[],roundCompleted,custom:a.custom});
 save();a.completed=true;goto('finish');
}
function summary(){
 const log=state.logs.at(-1);
 return `<div class="paper exercise">${art('calendar')}<h2>本次训练已记录</h2><p>${log?.title||''} · ${log?.minutes?log.minutes+' 分钟':'不足 1 分钟'}</p>
 ${btn('tab:record','查看训练记录','primary center')}${btn('tab:train','回到训练','light center')}</div>`;
}
document.addEventListener('input',e=>{
 if(!e.target.matches('.search input'))return;
 libFilter=e.target.value.trim().toLowerCase();
 $('#results').innerHTML=libraryResults();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
 const [act,k,opt]=b.dataset.act.split(':');
 const i=Number(k),d=route.page==='template'?route.key:today();
 switch(act){
  case 'back':return back();
  case 'close':return closeSheet();
  case 'tab':return goto(k);
  case 'day':state.day=i;swap=false;break;
  case 'swap':swap=!swap;break;
  case 'skip':state.day=(state.day+1)%state.order.length;swap=false;toast('已切换到'+today());break;
  case 'add':return addMenu(k===undefined?-1:i);
  case 'insert':
   if(state.order.length>=12){toast('本轮最多显示 12 项');return}
   state.baseOrder??=state.order.slice();
   const insertAt=state.day+(opt?1:0);
   state.round=state.round.map(i=>i>=insertAt?i+1:i);
   state.order.splice(insertAt,0,k);
   swap=false;closeSheet();break;
  case 'adopt':return adopt(i);
  case 'expand':expanded=expanded===i?-1:i;break;
  case 'detail':case 'special':case 'template':return goto(act,k);
  case 'favorites':return goto('favorites');
  case 'splitpage':return goto('split');
  case 'prefs':case 'split':return setupOpen(act);
  case 'user':return sheet(sheetTop('训练者')+art(state.prefs.gender==='男'?'male':'female')+'<p>'+state.prefs.place+' · 每周 '+state.prefs.days+' 天 · '+state.prefs.level+'</p>'+btn('prefs','训练偏好','primary center'));
  case 'info':return sheet(sheetTop('量力健身 · 静态演示')+
    '<p>这是根据微信小程序可见页面整理的非官方演示。跟练操作和印章进度仅在当前浏览器中模拟，不会同步到微信。</p><p>从训练页切换推日、拉日或蹲日，打开方案后点选动作，就能收藏或加入模板。发现页列有 34 个分项，其中两套三分化提供完整动作表。</p>'+
    btn('prefs','设置训练偏好','primary center'));
  case 'note':return detailNote(k);
  case 'watch':return watch(b.closest('.move-preview'),k,opt);
  case 'star':{
    const liked=!state.stars.includes(k);
    state.stars=liked?[...state.stars,k]:state.stars.filter(id=>id!==k);
    b.classList.toggle('lit',liked);b.setAttribute('aria-label',liked?'取消收藏':'收藏动作');
    toast(liked?'已加入我的收藏':'已取消收藏');save();
    if(route.page==='favorites')draw();return;
  }
  case 'quick':{
    const items=state.templates[today()]??=[];
    if(items.includes(k))return toast('模板中已有该动作');
    items.push(k);save();return toast('已加入我的'+today()+'模板')
  }
  case 'remove':state.templates[d]=state.templates[d].filter(id=>id!==k);break;
  case 'mode':editing=!!i;selected.clear();libFilter='';favoritesOnly=false;window.scrollTo(0,0);break;
  case 'filter':favoritesOnly=k==='fav';libFilter='';break;
  case 'pick':
    selected.has(k)?selected.delete(k):selected.add(k);
    b.setAttribute('aria-pressed',String(selected.has(k)));
    $('#confirm').innerHTML=bottom('confirm','确认添加（'+selected.size+'）',!selected.size);return;
  case 'confirm':
    state.templates[d]=[...new Set([...(state.templates[d]||[]),...selected])];
    editing=false;selected.clear();window.scrollTo(0,0);break;
  case 'cardio':return startRun('cardio');
  case 'start':return startRun(k);
  case 'complete':return stepRun();
  case 'nextMove':return stepRun(true);
 }
 save();draw();
});
let touchX=0,touchY=0;
screenEl.addEventListener('touchstart',e=>{
 touchX=e.touches[0].clientX;touchY=e.touches[0].clientY
},{passive:true});
screenEl.addEventListener('touchend',e=>{
 const t=e.changedTouches[0];
 if(e.target.closest('.features')&&$('.peek')&&Math.abs(t.clientX-touchX)>55&&Math.abs(t.clientY-touchY)<45){
   swap=!swap;draw();
 }
},{passive:true});
history.scrollRestoration='manual';
const [initial,initialKey]=location.hash.slice(1).split('/'), linkedDetail=detailLink();
history.replaceState(route,'',location.protocol==='file:'?'#train':location.pathname+location.search);
if(initial&&Object.hasOwn(captions,initial)&&initial!=='train')goto(initial);
else if(linkedDetail)goto('detail',initialKey,linkedDetail);
else if(initial==='special'&&/^[5-8]$/.test(initialKey))goto('special',initialKey);
else if(['split','favorites','journey','stamps'].includes(initial))goto(initial);
else draw();
