(()=>{
'use strict';
const ride=$('#ride'),line=$('#line'),map=$('#map'),reader=$('#reader'),page=$('.page'),viewer=$('#viewer'),lounge=$('#lounge');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');

const chosen=Array(6).fill(0),music=$('.music');
let index=-1,caseId=-1,pic=0,items=[],audio,toastTimer,scrollLock=0,accum=0,lastWheel=0,changing=false;
ride.removeEventListener('click',earlyBoard);
ride.insertAdjacentHTML('beforeend',(ride.firstElementChild?'':home())+stops.map(scene).join('')+finale());
const slides=$$('.scene');
// Start the selected scene first. Only warm one adjacent scene after its images decode.
const posters=slides.map((s,i)=>{
 const sky=$('.sky',s);
 if(backdrop(i)!=='sky')sky.style.setProperty('--art','url("'+thumb(backdrop(i))+'")');
 return sky;
});
const transfers=new Map();
function fetchArt(src,priority){
 const inflight=transfers.get(src);
 if(inflight){
  if(priority==='high')inflight.image.fetchPriority='high';
  return inflight.ready;
 }
 const image=new Image();
 image.decoding='async';image.fetchPriority=priority;
 const ready=new Promise(resolve=>{
  // A stalled edge connection must not leave the thumbnail on screen indefinitely.
  const limit=setTimeout(()=>{image.removeAttribute('src');resolve(false)},12000);
  image.onload=()=>{clearTimeout(limit);resolve(true)};
  image.onerror=()=>{clearTimeout(limit);resolve(false)};
 }).finally(()=>transfers.delete(src));
 transfers.set(src,{image,ready});image.src=src;
 return ready;
}
const targets=new WeakMap();
function swap(node,src,priority,fallback){
 targets.set(node,src);
 if(node.getAttribute('src')===src)return Promise.resolve();
 return fetchArt(src,priority).then(ok=>{
  if(targets.get(node)!==src||!node.isConnected)return;
  if(ok){
   if(node.tagName==='IMG'){
    node.src=src;
    if(node.dataset.artwork==='train')node.closest('.scene').classList.add('illustrated');
    if(node.hasAttribute('data-detail'))node.classList.add('loaded');
   }else node.style.setProperty('--art','url("'+src+'")');
  }else if(fallback&&fallback!==src){
   if(src.startsWith('data:image/avif'))legacyArt=true;
   return swap(node,fallback,priority);
  }else{
   targets.delete(node);
   if(node.hasAttribute('data-detail')){
    node.classList.add('loaded');
    node.src=src;
   }
  }
 });
}
function artworkURL(key){
 if(key==='train'||key==='conductor')return artURL(key);
 const [, ,reading,tile]=figureSizes[key];
 return asset(key+(lightScreen.matches?tile:reading)+'.webp');
}

function loadStation(n,priority='high'){
 const station=slides[n],sky=posters[n],bg=artURL(backdrop(n));
 const tasks=[];
 if(targets.get(sky)!==bg||transfers.has(bg))tasks.push(swap(sky,bg,priority,webpURL(backdrop(n))));
 for(const im of $$('img[data-artwork]',station)){
  const key=im.dataset.artwork;
  if(key==='conductor'&&inPage.train&&!inPage.conductor)continue;
  const fallback=inPage[key]&&!legacyArt?webpURL(key):asset(key+'.webp');
  tasks.push(swap(im,artworkURL(key),priority,fallback));
 }
 return Promise.all(tasks);
}
let warmTimer;
function focusStation(n){
 clearTimeout(warmTimer);
 loadStation(n).then(()=>{
  if(index!==n||!slides[n+1]||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||''))return;
  warmTimer=setTimeout(()=>{
   if(n===index&&!overlay()&&!document.hidden)loadStation(n+1,'low');
  },240);
 });
}
window.addEventListener('online',()=>{if(index>=0)focusStation(index)});
for(const media of [sizeMode,lightScreen])media.addEventListener('change',()=>{
 if(index>=0)focusStation(index);
});
// Chart boxes keep the same dimensions before and after decoding. Thumbnails in the
// desktop index never pull the original-size charts into the phone's download queue.
function showFigure(im){
 const key=im.dataset.detail;
 const variant=lightScreen.matches?figureSizes[key][2]:'';
 return swap(im,asset(key+variant+'.webp'),'auto',asset(key+'.webp'));
}
const figures='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting&&e.target.isConnected&&reader.open){
  figures.unobserve(e.target);
  showFigure(e.target);
 }
},{root:page,rootMargin:'420px 0px'}):null;
function watchFigures(){
 figures?.disconnect();
 for(const im of $$('img[data-detail]',page)){
  if(figures)figures.observe(im);
  else showFigure(im);
 }
}

// Stamps belong to the trip, never to the current scroll position.
const stampBook=$('.pass'),seen=new Set(),ticketKey='tizzybi:express:'+location.pathname;
stampBook.innerHTML='<span>沿途集星</span>'+stops.map((s,i)=>`<button data-go="${i+1}" title="${names[i+1]}" aria-label="${names[i+1]}，未集星"><b>${no(i+1)}</b>${icon('star')}</button>`).join('');
const seals=$$('button',stampBook);
$('.halo').innerHTML=stops.map((_,i)=>`<i style="--a:${60*i}deg">${icon('star')}</i>`).join('');
const lights=$$('.halo i');
function collect(n,restore=false){
 if(!Number.isInteger(n)||n<1||n>seals.length||seen.has(n))return;
 seen.add(n);
 const seal=seals[n-1];
 seal.classList.add('punched');
 seal.setAttribute('aria-label',names[n]+'，已集星');
 lights[n-1].classList.add('lit');
 if(seen.size===seals.length)stampBook.classList.add('complete');
 if(restore)return;
 if(!reduce.matches)$('svg',seal).animate([{transform:'scale(.35) rotate(-20deg)'},{transform:'scale(1.22)'},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});
 try{sessionStorage.setItem(ticketKey,JSON.stringify([...seen]))}catch{} // local files may restrict storage
}
try{JSON.parse(sessionStorage.getItem(ticketKey)||'[]').forEach(i=>collect(i,true))}catch{}
line.innerHTML=names.map((name,i)=>`<button aria-label="前往${name}" data-go="${i}"><span>${i&&i<7?no(i)+'　':''}${name}</span><i></i></button>`).join('')+'<div aria-hidden="true" class="marker">'+icon('train')+'</div>';
const marker=$('.marker');
$('.map-list').innerHTML=names.map((name,i)=>`<button data-go="${i}"><span>${!i||i===7?icon('train'):no(i)}</span><b>${name}</b><small>${i&&i<7?projects[i-1].label:i?'联系':'首页'}</small>${icon('arrow')}</button>`).join('');
function flash(text){
 const n=$('.notice');n.textContent=text;n.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('on'),1700);
}
function ping(i){
 if(!audio||music.getAttribute('aria-pressed')!=='true')return;
 [0,7,12].forEach((shift,k)=>{
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+k*.063;
 o.frequency.value=261.626*2**(([0,2,4,7,9,12,14,16][i%8]+shift)/12);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.062/(k+1),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.68);
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.7);
 });
}
music.onclick=async()=>{
 const on=music.getAttribute('aria-pressed')!=='true';
 if(on){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C){flash('当前浏览器不支持音效');return}
  audio??=new C();await audio.resume();
 }
 music.setAttribute('aria-pressed',String(on));
 music.setAttribute('aria-label',on?'关闭交互音效':'开启交互音效');
 flash(on?'音效已开启':'音效已关闭');ping(index);
};
const slug=i=>['start',...projects.map(p=>p.id),'about'][i];
function remember(hash){history.replaceState(null,'','#'+hash)}
function activate(n){
 if(index===n)return;
 const old=index;
 index=n;
 focusStation(n);
 slides.forEach((s,i)=>{
  s.classList.toggle('here',n===i);
  if(n===i)s.classList.add('arrived');
  s.inert=i!==n;
 });
 $$('[data-go]',line).forEach((b,i)=>{
  b.setAttribute('aria-current',n===i?'step':'false');
  $$('.map-list button')[i].setAttribute('aria-current',n===i?'step':'false')
 });
 document.body.dataset.stop=n;
 $('.brand b').textContent=stations[n];
 $('.brand small').textContent='星轨特快'+(n>0&&n<7?'　'+no(n):'');
 if(n===7){
  $('.bubble').textContent=seen.size===6?'六星集齐！聊聊实习吧？':seen.size?'收到了 '+seen.size+' 颗星，点我聊聊！':'你好！点我聊聊实习吧';
 }
 
 $('.back').hidden=!n;
 $('.forward .step-info').innerHTML=n===7?'回到始发站':`<small>下一站</small>${stations[n+1]}`;
 $('.back').setAttribute('aria-label',n?'返回'+names[n-1]:'上一站');
 $('.forward').setAttribute('aria-label',n===7?'回到始发站':'下一站 '+names[n+1]);
 if(!reader.open&&!viewer.open&&!changing)remember(slug(n));
 if(old>=0&&!reader.open)ping(n);
}
// The indicator stays on its rail and follows the native scroller, in either direction.
// Award a star only at a snapped destination, never at the halfway threshold.
let span=ride.getBoundingClientRect().height,goal=null,neighbor=null;
function update(){
 // On rotation the browser can re-snap and fire scroll before ResizeObserver.
 // Wait for the new slide height instead of interpreting it as a different stop.
 if(Math.abs(ride.clientHeight-span)>.9)return;
 const v=Math.max(0,Math.min(slides.length-1,ride.scrollTop/span)),n=Math.round(v);
 const settled=Math.abs(v-n)*span<1.1;
 // Start the incoming artwork when its edge appears. Reaching the midpoint
 // only changes the sign, so partly visible content never flashes off.
 const adjacent=settled?null:slides[v>n?n+1:n-1];
 if(adjacent!==neighbor){
  neighbor?.classList.remove('approaching');
  neighbor=adjacent;
  neighbor?.classList.add('approaching','arrived');
  if(neighbor)loadStation(+neighbor.dataset.n);
 }
 if(!reduce.matches||settled)marker.style.transform='translate3d(0,calc(var(--railgap) * '+v.toFixed(4)+'),0)';
 if(index!==n)activate(n);
 if(settled&&(goal===null||goal===n)){
  goal=null;
  collect(n);
 }
}
ride.addEventListener('scroll',update,{passive:true});
ride.addEventListener('touchstart',()=>{goal=null},{passive:true});
function go(n,instant=false){
 n=Math.max(0,Math.min(slides.length-1,n));
 const snap=instant||Math.abs(ride.scrollTop/span-n)>1.04||reduce.matches;
 goal=n;
 if(!snap&&n!==index)loadStation(n);
 ride.scrollTo({top:span*n,behavior:snap?'instant':'smooth'});
 if(snap||Math.abs(ride.scrollTop-span*n)<1)update();
}
function step(dir){go((goal??index)+dir)}
function overlay(){return map.open||reader.open||viewer.open||lounge.open}
window.addEventListener('wheel',e=>{
 if(overlay()||e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;
 e.preventDefault();
 const now=performance.now(),gap=now-lastWheel;lastWheel=now;
 if(gap>125||Math.sign(e.deltaY)!==Math.sign(accum))accum=0;
 if(now<scrollLock||gap<80&&now-scrollLock<290&&Math.abs(e.deltaY)<16)return;
 accum+=e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?span:1);
 if(Math.abs(accum)<18)return;
 step(Math.sign(accum));accum=0;scrollLock=now+(reduce.matches?180:455);
},{passive:false});
$('.back').onclick=()=>step(-1);
$('.forward').onclick=()=>go(((goal??index)+1)%slides.length);
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
 if(viewer.open){
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showPhoto(pic+(e.key==='ArrowLeft'?-1:1))}
  return;
 }
 if(overlay())return;
 if((e.key===' '||e.key==='Enter')&&e.target.closest('button,a'))return;
 if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:7);return}
 const dir={ArrowDown:1,ArrowUp:-1,PageDown:1,PageUp:-1,' ':1}[e.key];
 if(dir!=null){e.preventDefault();if(!e.repeat)step(dir)}
});

new ResizeObserver(([entry])=>{
 const h=entry.contentRect.height;
 if(h>0&&Math.abs(span-h)>.01&&index>=0){span=h;go(goal??index,true)}
}).observe(ride);
function changePreview(i,k){
 const node=slides[i+1],button=$('[data-art]',node);
 if(chosen[i]===k)return;
 chosen[i]=k;
 button.innerHTML=preview(i,k);
 loadStation(i+1);
 $$('.modes button',node).forEach((b,j)=>b.setAttribute('aria-pressed',String(k===j)));
 if(!reduce.matches)button.animate([{transform:'scale(.95) translateY(6px)',opacity:.5},{transform:'none',opacity:1}],{duration:430,easing:'cubic-bezier(.18,.89,.23,1)'});
 ping(k+1);
}
function legend(i,entry){
 const design=projects[i].type==='product';
 return `<p class="analysis"><span><b>图意</b>${entry[1]}</span><span><b>${design?'设计思路':'分析方法'}</b>${entry[2]}</span></p>`;
}
function read(i,focusFigures=false){
 const p=projects[i];caseId=i;
 items=chapters[i].flatMap(c=>c[1]);
 if(!reader.open)reader.showModal();
 $('#reading-name').textContent=no(i+1)+'　'+p.title;
 reader.dataset.case=p.id;
 const next=i+2;
 page.innerHTML=`<div class="record">
 <aside>
 <div class="postcard" style="--view:url('${artURL(backdrop(i+1))}')">
 <div class="kicker">${icon('ticket')} ${no(i+1)}　${stations[i+1]}　/　${p.label}</div>
 <h2 id="case-title">${p.title}</h2>
 </div><div class="stub">
 <p class="status">${p.context}</p>
 <div class="role"><b>我的分工</b><p>${p.role}</p></div>
 <div class="tags">${p.tags.map(t=>'<span>'+t+'</span>').join('')}</div>
 <div class="statistics"><b>${p.metric[0]}<small>${p.metric[2]}</small></b><p>${p.metric[1]}</p></div>
 </div>
 <nav class="strip" aria-label="按图跳转">
 <strong>图解索引 <small>点击跳到对应解读</small></strong>
 ${items.map((key,k)=>{
   const caption=p.gallery.find(g=>g[0]===key)[1];
   return `<button data-location="${k}" title="${caption}" aria-label="跳到图 ${k+1} ${caption}">${img(i,key,'thumb')}<span>${no(k+1)}</span></button>`;
 }).join('')}
 </nav>
 </aside>
 <article>
 <nav class="tabs" aria-label="本篇章节">${['概览',...chapters[i].map(c=>c[0])].map((x,j)=>`<button data-anchor="${j}">${x}</button>`).join('')}</nav>
 <section class="opening"><h3>${p.question}</h3><p>${p.summary}</p><p>${p.work}</p>
 <div class="method"><h4>${p.type==='product'?'设计过程':'分析过程'}<small>共 ${items.length} 张图</small></h4>${routes[i].map(([title,body],j)=>`<button data-stage="${j+1}"><em>${no(j+1)}</em><span><strong>${title}</strong>${body}</span>${icon('arrow')}</button>`).join('')}</div>
 <div class="find"><b>${icon('star')}${p.heading}</b><p>${p.result}</p></div></section>
 ${chapters[i].map(([ch,keys],j)=>`<section><h3><em>${no(j+1)}</em>${ch}</h3>
 ${keys.map(key=>{
 const entry=notes[p.id][key],num=items.indexOf(key);
 const caption=p.gallery.find(item=>item[0]===key)[1];
 return `<figure><div class="fig-title"><strong>FIG. ${no(num+1)}</strong>${caption}</div>
 <button class="illustration" data-pic="${num}" aria-label="放大${caption}" data-hint="放大">${img(i,key,'detail')}<i>${icon('zoom')}</i></button>
 <figcaption><h4>${entry[0]}</h4>${legend(i,entry)}</figcaption></figure>`;
 }).join('')}</section>`).join('')}
 <button class="next-case" data-go="${next}"><small>下一站<br>${stations[next]}</small><b>${projects[next-1]?.title??"和闭涛聊聊"}</b>${icon('arrow')}</button></article></div>`;
 chapter=-1;page.scrollTop=0;
 if(focusFigures)jumpChapter(1,true);
 watchFigures();
 trackChapter();remember(p.id+'/case');ping(i+1);
 $('.return').focus({preventScroll:true});
}
function jumpChapter(n,instant,figure){
 const part=figure??$$('article section',page)[n];if(!part)return;
 const pos=page.scrollTop+part.getBoundingClientRect().top-page.getBoundingClientRect().top-$('.tabs').offsetHeight-16;
 page.scrollTo({top:n?pos:0,behavior:instant||reduce.matches?'instant':'smooth'});
}
let chapter=-1;
function trackChapter(){
 if(!reader.open)return;
 let j=0;
 const edge=$('.tabs').getBoundingClientRect().bottom+25;
 $$('article section',page).forEach((s,i)=>{if(s.getBoundingClientRect().top<edge)j=i});
 if(chapter===j)return;
 chapter=j;
 const artwork=chapters[caseId]?.[j-1]?.[1]||[];
 $$('.strip button',page).forEach((b,k)=>b.classList.toggle('current',artwork.includes(items[k])));
 $$('.tabs button').forEach((b,i)=>{
  if(i===j&&b.getAttribute('aria-current')!=='true'){
   const tabs=$('.tabs');tabs.scrollLeft=b.offsetLeft-(tabs.clientWidth-b.offsetWidth)/2;
  }
  b.setAttribute('aria-current',String(i===j));
 });
}
page.addEventListener('scroll',trackChapter,{passive:true});
function showPhoto(n){
 const p=projects[caseId];pic=(n+items.length)%items.length;
 const key=items[pic],entry=notes[p.id][key];
 const label=p.gallery.find(g=>g[0]===key)[1];
 const plate=$('.plate');plate.classList.remove('zoomed');
 const target=$('img',plate),full=photo(caseId,key);
 const previewImage=reader.open?$('figure [data-pic="'+pic+'"] img',page):$('.here [data-artwork="'+p.id+'-'+key+'"]');
 target.alt=label;target.fetchPriority='high';target.decoding='async';
 if(previewImage?.complete&&previewImage.naturalWidth>16&&previewImage.src!==full){
  target.src=previewImage.src;
  swap(target,full,'high');
 }else{
  targets.set(target,full);
  target.src=full;
 }
 $('#count').textContent=no(pic+1)+' / '+no(items.length)+'　 '+label;
 $('#view-note').innerHTML='<b>'+entry[0]+'</b>'+legend(caseId,entry);
 $('#view-note').scrollTop=0;
 if(!viewer.open)viewer.showModal();
 if(!reduce.matches)target.animate([{opacity:0,scale:.97},{opacity:1,scale:1}],{duration:300});
}
$('.prev').onclick=()=>showPhoto(pic-1);
$('.next').onclick=()=>showPhoto(pic+1);
const plate=$('.plate');
plate.onclick=e=>{
 if(!e.target.closest('button')){viewer.close();return}
 const b=$('img',plate).getBoundingClientRect(),rx=(e.clientX-b.left)/b.width,ry=(e.clientY-b.top)/b.height;
 if(plate.classList.toggle('zoomed')){
  plate.scrollLeft=plate.scrollWidth*rx-plate.clientWidth/2;
  plate.scrollTop=plate.scrollHeight*ry-plate.clientHeight/2;
 }
};
let start;
plate.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
plate.addEventListener('touchend',e=>{
 if(!start||plate.classList.contains('zoomed'))return;
 const dx=start.clientX-e.changedTouches[0].clientX,dy=start.clientY-e.changedTouches[0].clientY;
 if(Math.abs(dx)>45&&Math.abs(dx)>1.5*Math.abs(dy))showPhoto(pic+Math.sign(dx));
 start=null;
},{passive:true});
reader.addEventListener('close',()=>{if(!reader.open){figures?.disconnect();remember(slug(index))}});
map.addEventListener('click',e=>{
 if(e.target!==map)return;
 const r=map.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)map.close()
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if('close' in d)b.closest('dialog').close();
 if('menu' in d){
  map.showModal();
  $('.map-list [aria-current="step"]').scrollIntoView({block:'nearest'});
 }
 if('go' in d){
  if(lounge.open)lounge.close();
  const n=+d.go,fromReader=reader.open;
  if(map.open)map.close();
  if(fromReader&&(n===0||n===7))reader.close();
  go(n,fromReader);
  if(fromReader&&n>0&&n<7)read(n-1)
 }
 if('mode' in d)changePreview(+d.mode,+d.k);
 if('case' in d)read(+d.case);
 if('figures' in d)read(+d.figures,true);
 if('anchor' in d||'stage' in d)jumpChapter(+(d.anchor??d.stage),false);
 if('location' in d)jumpChapter(1,false,$$('article figure',page)[+d.location]);
 if('pic' in d)showPhoto(+d.pic);
 if('art' in d){
  caseId=+d.art;items=chapters[caseId].flatMap(c=>c[1]);showPhoto(items.indexOf(stops[caseId].frames[chosen[caseId]]))
 }
 if('contact' in d)contact(+d.contact);
 if('copy' in d)copyInfo(+d.copy);
 if('talk' in d)chat();
 if('ask' in d)answer(+d.ask);
 if('contacts' in d)contactList();
});
// Local, prewritten questions. No server, form submission or tracking.
const email='taobi@mails.ccnu.edu.cn';
const links=[
 ['QQ','970034813','<path d="M6 9a6 7 0 0 1 12 0q3 4 3 8l-3-2-1 3q5 4-5 3-10 1-5-3l-1-3-3 2q0-4 3-8Zm0 1q6 3 12 0M10 7v1m4-1v1"/>'],
 ['微信','Sisyphus2026-wh','<path d="M10 16H8l-4 2 1-4C-2 5 12-1 17 8M8 8h.1m4 0h.1"/><path d="M21 18l1 3-4-1a6.4 5.3 0 1 1 3-2Zm-7-4h.1m4 0h.1"/>'],
 ['邮箱',email,'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>'],
 ['简历',null,'<path d="M5 2h10l5 5v15H5ZM14 3v5h5M9 12h7m-7 5h5"/>']
];
const symbol=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+path+'</svg>';
function shortcuts(){
 return links.map(([label,,path],i)=>`<button data-contact="${i}" aria-label="查看${label}">${symbol(path)}<span>${label}</span></button>`).join('');
}
$('.contact-bar').innerHTML=shortcuts()+'<button data-contacts aria-label="联系方式与简历">'+symbol(links[2][2])+'<span>联系</span></button>';
const counter=$('.counter');
function kiosk(title,content){
 $('#lounge-title').textContent=title;counter.innerHTML=content;
 if(!lounge.open)lounge.showModal();
 lounge.scrollTop=0;
}
function contactList(){kiosk('联系闭涛','<div class="shortcuts">'+shortcuts()+'</div><button class="primary" data-talk>和我聊聊 '+icon('arrow')+'</button>')}
let cvURL;
function resume(){
 if(cvURL)return cvURL;
 const src=asset('resume.pdf');
 if(!src.startsWith('data:'))return src;
 const bytes=Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),c=>c.charCodeAt(0));
 return cvURL=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
}
function contact(i){
 const [label,value,path]=links[i];
 const options=value?`<strong class="account">${value}</strong><div class="options"><button class="primary" data-copy="${i}">复制${label}${i<2?'号':''}</button>${i===2?'<a href="mailto:'+email+'">写邮件 ↗</a>':''}</div>`
 :`<h3>闭涛 · 实习简历</h3><p>产品 / 运营 / 数据分析 / 游戏策划<br>2027 年 1 月到岗，可实习 3–6 个月</p><div class="options"><a class="primary" download="闭涛-实习简历.pdf" href="${resume()}">下载简历 ↓</a><a target="_blank" rel="noopener" href="${resume()}">预览 PDF ↗</a></div>`;
 kiosk(label,'<div class="contact-detail">'+symbol(path)+options+'<div class="response" role="status"></div></div><div class="shortcuts">'+shortcuts()+'</div>');
 $('.shortcuts [data-contact="'+i+'"]').setAttribute('aria-current','true');
}
async function copyInfo(i){
 const val=links[i][1],status=$('.response');
 let ok=false;
 try{await navigator.clipboard.writeText(val);ok=true}
 catch{
  const t=document.createElement('textarea');t.value=val;t.style='position:fixed;opacity:0';
  lounge.append(t);t.select();
  try{ok=document.execCommand('copy')}catch{}finally{t.remove()}
 }
 status.textContent=ok?'已复制到剪贴板':'请选中上方账号复制';
}
const faq=[
 ['想找什么岗位？','我在找产品、运营、数据分析或游戏策划方向的实习。我喜欢从用户的一句话里发现问题，再用数据和原型验证想法。'],
 ['什么时候能到岗？','2027 年 1 月可以到岗，能连续实习 3–6 个月。具体日期和工作地点可以邮件聊。'],
 ['按岗位推荐作品？','做产品，从大学计的需求排序看起。做运营，可以看短剧里的品牌植入。数据分析看直播弹幕，游戏策划可以看遗境里的剧情交互。', [0,3,1,2]],
 ['你的教育经历？','我本科在华中师范大学信息管理学院读信息管理与信息系统，已推免至南京大学信息管理学院图书情报专业。'],
 ['怎么联系你？','可以给我发邮件，也可以通过微信或 QQ 联系我。点下方图标就能复制账号或下载简历。']
];
function chat(){
 kiosk('和闭涛聊聊',`<div class="chat-log" role="log"><div class="reply">嗨，我是闭涛，也可以叫我 Tizzybi。想先了解哪一项？</div></div>
 <div class="topics">${faq.map(([q],i)=>`<button data-ask="${i}">${q}</button>`).join('')}</div>
 <div class="shortcuts">${shortcuts()}</div>`);
}
function answer(n){
 const [q,a,which]=faq[n],box=$('.chat-log');
 if(box.dataset.last===String(n)){box.scrollTop=box.scrollHeight;return}
 box.dataset.last=n;
 box.insertAdjacentHTML('beforeend',`<div class="ask">${q}</div><div class="reply">${a}${which?'<div class="recommended">'+which.map(j=>'<button data-go="'+(j+1)+'">'+stops[j].label+' ↗</button>').join('')+'</div>':''}</div>`);
 box.scrollTop=box.scrollHeight;
}
lounge.addEventListener('click',e=>{if(e.target===lounge){
 const b=lounge.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)lounge.close()
}});

function route(){
 const [key,mode]=location.hash.slice(1).split('/');
 const n=Math.max(0,names.findIndex((_,i)=>slug(i)===key));
 if(map.open)map.close();if(viewer.open)viewer.close();if(reader.open)reader.close();
 if(lounge.open)lounge.close();changing=true;go(n,true);changing=false;
 if(mode==='case'&&n>0&&n<7)read(n-1);else remember(slug(n));
 scrollLock=0;
}
route();
window.addEventListener('hashchange',route);
// Prime the first visit only from the browser's own HTTP cache. If disabled
// or already evicted, keep the normal network path and skip this step.
if(inPage.train&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
 window.addEventListener('load',()=>setTimeout(async()=>{
  try{
   const first=!navigator.serviceWorker.controller;
   const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
   if(!first||location.search)return;
   const store=await caches.open('tizzybi-express-v1');
   const assets=performance.getEntriesByType('resource').map(e=>e.name)
    .filter(s=>s.startsWith(reg.scope)&&/^assets\/[\w-]+\.(webp|avif)$/.test(s.slice(reg.scope.length)));
   await Promise.allSettled([location.pathname,...new Set(assets)].map(async src=>{
    const res=await fetch(src,{mode:'same-origin',cache:'only-if-cached'});
    const page=src===location.pathname;
    if(res.status===200&&!res.redirected&&res.headers.get('content-type')?.startsWith(page?'text/html':'image/')){
     await store.put(page?reg.scope:src,res);
    }
   }));
  }catch{} // Private browsing and disabled storage remain fully usable.
 },1000),{once:true});
}
})();
