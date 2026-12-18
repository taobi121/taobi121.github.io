const $=(s,p=document)=>p.querySelector(s);
const $$=(s,p=document)=>Array.from(p.querySelectorAll(s));
const no=n=>String(n).padStart(2,'0');
const icon=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const asset=f=>globalThis.folioMedia?.[f]||'assets/'+f;
const photo=(i,f)=>asset(projects[i].id+'-'+f+'.webp');
const sizeMode=matchMedia('(max-aspect-ratio: 3/4)');
const lightScreen=matchMedia('(max-width: 850px), (max-height: 530px)');
const backdrop=n=>n===0||n===7?'sky':'stop'+n;
const inPage={};
let legacyArt=false;
const webpURL=key=>asset(key+((key==='sky'||key.startsWith('stop')?sizeMode:lightScreen).matches?'-mobile':'-wide')+'.webp');
function artURL(key){
 if(legacyArt)return webpURL(key);
 if(inPage[key])return inPage[key];
 const fallback=webpURL(key);
 return inPage.train&&key.startsWith('stop')?fallback.replace(/\.webp$/,'.avif'):fallback;
}
// Each block can paint as soon as the HTML stream reaches it. No second trip
// to the host is required for either character. Older decoders use WebP.
function receiveArt(key,url){
 inPage[key]=url;
 const im=document.querySelector('[data-artwork="'+key+'"]');
 if(!im)return;
 im.onerror=()=>{
  im.onerror=null;
  legacyArt=true;
  im.src=webpURL(key);
 };
 im.onload=()=>im.closest('.scene').classList.add('illustrated');
 im.src=artURL(key);
}
const thumb=key=>artPreview[key]||'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
function img(i,f,use='card'){
 const key=projects[i].id+'-'+f, [w,h]=figureSizes[key];
 const alt=projects[i].gallery.find(([id])=>id===f)?.[1]||'';
 const base=`draggable="false" data-file="${f}" decoding="async" alt="${alt}"`;
 if(use==='thumb')return `<img ${base} loading="lazy" fetchpriority="low" src="${asset(key+'-thumb.webp')}">`;
 if(use==='detail')return `<img ${base} data-detail="${key}" width="${w}" height="${h}" style="--w:${w}px;--ratio:${w/h}" src="${thumb(key)}">`;
 return `<img ${base} data-artwork="${key}" src="${thumb(key)}">`;
}
const stops=[
 {label:'大学计',head:'UniPlan',sub:'大学计 · 校园日程助手',mark:'产品设计',lead:'一条奖学金通知，怎样才能不被群聊淹没？我把读通知和加日程放在了一起。',cta:'查看设计过程',modes:['官方通知','智能提取','日程安排'],frames:['18-0','23-1','21-0']},
 {label:'虚实交锋',head:'虚实交锋',sub:'真人与数字人直播分析',mark:'数据分析',lead:'同样是直播卖货，观众在两个直播间里聊的却很不一样。我从 5,946 条弹幕开始找答案。',cta:'查看分析过程',modes:['信息需求','情感态度','群体狂欢'],frames:['16-1','16-1','16-1']},
 {label:'遗境',head:'遗境',sub:'遗脉智新 · 非遗数字展馆',mark:'产品设计',lead:'走进展厅，看一件瓷器，问一问它的釉色从何而来。我把这条参观路线做成了交互原型。',cta:'查看设计过程',modes:['入馆','赏器','问答','剧情'],frames:['3-1','4-2','6-1','10-1']},
 {label:'韩束短剧',head:'韩束短剧',sub:'品牌台词与剧情热度研究',mark:'数据分析',lead:'产品是主角的工作，是生日礼物，也能成为争执的导火索。我用模型找出台词，再回到故事里读它。',cta:'查看短剧研究',modes:['工作场景','剧情道具','职场议题'],frames:['21-1','24-1','27-1']},
 {label:'学科话语',head:'学科话语模式',sub:'大语言模型与论文写作',mark:'AI 研究',lead:'数学和生物学的论文，讲故事的顺序一样吗？我用微调后的 Qwen3-8B，追踪 7 个学科的写作习惯。',cta:'查看模型与发现',modes:['生命科学','社会科学','数理科学'],frames:['image7','image9','image8']},
 {label:'交流意图',head:'引言里的<br>交流意图',sub:'学术话语识别与聚类',mark:'AI 研究',lead:'5,247 篇引言里，藏着五种常见的开头。有人先讲怎么做，有人先讲为什么值得做。',cta:'查看论文研究',modes:['识别模式','学科偏好','影响力'],frames:['image2','image4','image5']}
];
// Place names match the scenery. Use the same name on the departure board and on arrival.
const stations=['始发站','校园钟楼站','滨江站','青瓷古镇站','星光剧院站','天文台站','图书馆站','终点站'];
const names=stations.map((place,i)=>i===0?place:place+' · '+(stops[i-1]?.label||'聊聊'));
function particles(i){
 let seed=21+i;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 return '<div class="specks" aria-hidden="true">'+Array.from({length:i===0?18:9},(_,j)=>
 `<i style="left:${(rand()*100).toFixed(1)}%;top:${(rand()*95).toFixed(1)}%;--s:${Math.round(rand()*12+4)}px;--t:${(rand()*4+3).toFixed(1)}s;--d:-${Math.round(rand()*10)}s">${icon(j%7?'glow':'star')}</i>`).join('')+'</div>';
}
function rails(){
 
 // Track in perspective underneath the locomotive. Ties converge to the right.
 const y=x=>475+.00018*(x-1200)**2;
 const line=(offset)=>'M-1400 '+(y(-1400)+offset*2.6)+' Q-100 '+(475+offset*1.3)+' 1200 475 L1700 462';
 let ties='';
 for(let x=-1400;x<1200;x+=(1200-x)*.093+13){
  const f=(1200-x)/1000;
  ties+=`<path d="M${x-62*f} ${y(x)-24*f}l${130*f} ${105*f}" stroke="#301f40" stroke-width="${32*f}" /><path d="M${x-62*f} ${y(x)-24*f}l${130*f} ${105*f}" stroke="#ad634c" stroke-width="${24*f}"/>`;
 }
 return `<svg viewBox="0 0 1000 666" class="tracks" fill="none" aria-hidden="true">${ties}${[-28,24].map(h=>`<path d="${line(h)}" stroke="#192040" stroke-width="32"/><path d="${line(h)}" stroke="#695072" stroke-width="20"/><path d="${line(h-5)}" stroke="#ffb875" stroke-width="6"/>`).join('')}</svg>`
}
function home(){
 return `<section class="scene home" data-n="0" aria-label="始发站">
 <div class="sky"></div>${particles(0)}
 <div class="meteors" aria-hidden="true"><i></i><i></i><i></i></div>
 <div class="engine"><div class="moving">${rails()}<button class="train" data-go="1" data-hint="出发" aria-label="乘车前往第一站"><img draggable="false" alt="小花列车长驾驶的星轨特快" data-artwork="train" src="${thumb('train')}"><i></i><i></i><i></i></button></div></div>
 <div class="welcome"><div class="welcome-mark">
 <div class="edition">${icon('ticket')} 星轨特快 <i></i> 个人作品集</div>
 <h1 class="slogan">让好奇心<span>一路生花<em>!</em></span></h1>
 <span class="spark">${icon('glow')}${icon('glow')}</span></div>
 <p class="roles">产品设计 ${icon('glow')} 数据分析 ${icon('glow')} AI 研究</p>
 <div class="boarding"><button data-go="1" class="primary" data-hint="出发">启程看作品 ${icon('arrow')}</button><button class="plain" data-go="7">直接聊聊 ${icon('arrow')}</button></div></div>
 </section>`;
}
// On a slow connection the controls can be pressed before the rest has arrived.
function showDeparture(){
 if(location.hash&&location.hash!=='#start')return;
 const ride=$('#ride');
 document.body.dataset.stop='0';
 ride.innerHTML=home();
 const first=ride.firstElementChild;
 first.classList.add('here','arrived');
 ride.addEventListener('click',earlyBoard);
}
function earlyBoard(e){
 const button=e.target.closest('[data-go]');
 if(button)location.hash=button.dataset.go==='7'?'about':'uni';
}
const groups=[
 ['生命科学','生物学与生物化学','植物与动物科学','临床医学'],
 ['社会科学','经济学与商学','社会科学总论'],
 ['数理科学','数学','物理学']
];
function preview(i,k){
 const f=stops[i].frames[k];
 switch(i){
 case 0:return `<span class="phone-pair"><span class="phone rear">${img(0,k===1?'23-0':'21-0')}</span><span class="phone front">${img(0,f)}</span><span class="memo">${icon('glow')}${['一键加入日程','确认时间地点','按天看安排'][k]}</span></span>`;
 case 1:{
  const [human,digital]=[[23.9,40.8],[36.8,28.5],[39.3,30.7]][k];
  return `<span class="console">
   <span class="console-top"><b>● LIVE</b><span>弹幕意图占比</span><small>ON AIR</small></span>
   <span class="display"><span class="data-name">${stops[1].modes[k]}</span>
   ${[human,digital].map((v,j)=>`<span class="bar"><span>${j?'数字人':'真人'}</span><i><em style="--score:${2*v}%"></em></i><b>${v.toFixed(1)}%</b></span>`).join('')}
   <span class="difference">${k===0?'数字人':'真人'}组高 ${Math.abs(digital-human).toFixed(1)} 个百分点</span></span>
   <span class="console-keys"><i></i><i></i><span></span><b></b></span>
   </span><span class="medal">三创赛 · 全国一等奖</span><span class="float-like like2">♥</span>`;
 }
 case 2:return `<span class="gallery-frame"><span class="medal">三创赛 · 校级一等奖</span><span class="wood"><span class="pane">${img(i,f)}</span></span><i></i><i></i></span>`;
 case 3:return `<span class="movie"><span class="film"><img data-artwork="report-2-1" decoding="async" src="${thumb('report-2-1')}" alt=""></span><span class="slate"><span class="clap"></span><span class="take">SCENE 0${k+1} <b>台词分析</b></span>${img(i,f)}<span class="shap">红色片段推高了模型的热门判断</span></span></span>`;
 case 4:return `<span class="observatory"><span class="ring"></span><span class="orbit"></span><span class="planet p${k}"><span></span></span>
   <span class="constellation"><small>学科聚类示意</small><b>${groups[k][0]}</b>${groups[k].slice(1).map(x=>`<span>${icon('glow')}${x}</span>`).join('')}</span></span>`;
 case 5:return `<span class="journal"><span class="bookmark"></span>
  <span class="left-leaf"><small>FIELD NOTES / 0${k+1}</small><b>${['五种写法','两种偏好','两项指标'][k]}</b><span>${['用 9 类意图的篇幅占比，比较每篇引言。','图书情报偏好先讲方法，管理信息系统常先谈局限。','对照论文的引用次数与网络关注度。'][k]}</span><i></i><em>Tizzybi</em></span>
  <span class="right-leaf">${img(i,f)}<small>Fig. ${[2,4,5][k]}　${stops[5].modes[k]}</small></span></span>`;
 }
}
function scene(s,i){
 const p=projects[i];
 return `<section class="scene stop ${p.id}" aria-label="${p.title}" data-n="${i+1}">
 <div class="sky"></div><div class="wash"></div>${particles(i+1)}
 <div class="station">
 <div class="copy">
 <div class="platform"><b>${no(i+1)}</b> ${s.mark} <span></span> ${s.sub}</div>
 <h2>${s.head}</h2><p>${s.lead}</p>
 <div class="actions"><button class="primary" data-case="${i}" data-hint="展开">${s.cta}${icon('arrow')}</button><button class="figures" data-figures="${i}">${icon('book')}${p.gallery.length} 张图解</button></div>
 </div>
 <div class="showcase">
 <div class="relic"><button data-art="${i}" aria-label="查看${p.title}的原图与解读" data-hint="看图解">${preview(i,0)}</button></div>
 <div class="modes" role="group" aria-label="${s.label}展示切换">${s.modes.map((m,j)=>`<button data-mode="${i}" data-k="${j}" aria-pressed="${!j}">${m}</button>`).join('')}</div>
 </div></div></section>`;
}
function finale(){
 return `<section class="scene finish" data-n="7" aria-label="终点站与求职信息">
 <div class="sky"></div>${particles(7)}
 <div class="arrival">
 <div class="goodbye"><div class="edition">${icon('ticket')} 终点站 <i></i> Tizzybi · 闭涛</div>
 <h2 class="slogan">到站啦，<span>见个面吧<em>!</em></span></h2>
 <p>我在寻找产品、运营、数据分析或游戏策划实习。<br>2027 年 1 月可到岗，可实习 3–6 个月。</p>
 <div class="parting"><button class="primary" data-talk>和我聊聊 ${icon('arrow')}</button><button class="paper-btn" data-contact="3">${icon('book')} 查看简历</button></div>
 <div class="outlinks"><a href="https://taobi121.github.io/xinghai-voyage/" target="_blank" rel="noopener">去星海旅岛 · 互动简历 ↗</a>
 <a href="https://taobi121.github.io/" target="_blank" rel="noopener">个人主页 ↗</a>
 <a href="https://github.com/taobi121" target="_blank" rel="noopener">GitHub ↗</a></div></div>
 <button class="host" aria-label="点击小花列车长，了解求职信息" data-talk>
 <span class="bubble">想问我什么？点这儿！</span>
 <span class="halo" aria-hidden="true"></span>
 <img data-artwork="conductor" src="${thumb('conductor')}" draggable="false" alt="始发站的小花列车长拿着星星车票，向你招手">
 </button></div></section>`
}
