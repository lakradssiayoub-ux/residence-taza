const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],on=(s,f)=>$(s).onclick=f;
const img=n=>'img/'+n+(n>=11&&n<=22?'.jpg':'.webp'), icon=id=>'<svg><use href="#'+id+'"/></svg>';
const gallery=[32,0,29,41,50,23,26,35,38,44,47,53],names=['Façades au soleil couchant','Vue aérienne','Les deux piscines','La résidence côté rue','Les jardins de nuit','La façade et les accès','Le lotissement','Les trois immeubles','Entre les bâtiments','Vue d’angle','La façade de nuit','Vue aérienne de nuit'];
let slide=0;
function button(parent,html,action,label){
 const b=document.createElement('button');b.innerHTML=html;b.onclick=action;if(label)b.setAttribute('aria-label',label);$(parent).append(b);return b
}
let chosen=0;
function choose(s){
 slide=(s+5)%5;
 const n=slide,scenes=all('.scene'),thumbs=all('.thumbs button'),image=scenes[n];
 const show=()=>{
  if(slide!==n)return;
  scenes[chosen].classList.remove('active');
  image.classList.add('active');chosen=n;
 };
 if(n&&!image.hasAttribute('src'))image.src=img(gallery[n]);
 if(image.complete)show();else image.onload=show;
 thumbs.forEach((el,i)=>el.classList.toggle('active',i===n));
 $('#counter').textContent='0'+(n+1);$('.count i').style.width=20*(n+1)+'%';
}
gallery.forEach((n,i)=>{
 if(i>0&&i<5)$('#exterior').insertAdjacentHTML('beforeend','<img class="scene" decoding="async" alt="'+names[i]+'">');
 if(i<5)button('.thumbs','<img src="img/'+n+'-thumb.webp" decoding="async" fetchpriority="low" alt="">',()=>choose(i),names[i]);
 button('.photos','<img width="700" height="394" decoding="async" loading="lazy" src="img/'+n+'-small.webp" alt="'+names[i]+'">',()=>view(i));
});
choose(0);on('#left',()=>choose(slide-1));on('#right',()=>choose(slide+1));
let x0;$('#hero').ontouchstart=e=>x0=e.touches[0].clientX;$('#hero').ontouchend=e=>{let dx=x0-e.changedTouches[0].clientX;if(Math.abs(dx)>60)choose(slide+Math.sign(dx))};
function menu(open){$('header').classList.toggle('open',open);$('#burger').setAttribute('aria-expanded',open)}
on('#burger',()=>menu(!$('header').classList.contains('open')));document.addEventListener('click',e=>{if(!e.target.closest('#burger'))menu(false)});
const dialog=$('dialog');let photo=null;
function view(i,url,label){
 stop();photo=i;$('.viewer').classList.remove('large');
 if(i!=null){photo=(i+gallery.length)%gallery.length;url=img(gallery[photo]);label=names[photo]}
 $('.viewer img').src=url;$('.viewer img').alt=label;$('.tools span').textContent=label;
 all('.tools button').forEach(b=>b.hidden=i==null);if(!dialog.open)dialog.showModal()
}
on('dialog .close',()=>dialog.close());on('.prev',()=>view(photo-1));on('.next',()=>view(photo+1));
on('.viewer img',e=>{const el=$('.viewer');let x=e.offsetX/e.target.width,y=e.offsetY/e.target.height;
 if(el.classList.toggle('large')){el.scrollLeft=x*el.scrollWidth-el.clientWidth/2;el.scrollTop=y*el.scrollHeight-el.clientHeight/2}});
const areas=[
 [[45.05,57.39,53.21,52.60],[64.66,67.92,62.53,61.19],[64.66,67.92,64.83,61.19]],
 [[51.83,53.33,49.53,52.13],[71.66,67.17,103.73],[57.02,58.68,64.21,63.63]],
 [[50.55,51.98,49.70,50.08],[57.82,66.14,67.25,70.50],[57.82,66.14,67.25,70.50]]];
const units=[103.73,67.17,49.53],fmt=a=>a.toFixed(2).replace('.',',')+' m²',floors=['Rez-de-chaussée','1er étage','2e étage','3e étage'];
let block=1,level=1,position=2,selected=0;
function plan(b=block,f=level){return 12+b+(f===3?8:f?4:0)}
function list(pos=0){
 position=pos;level=$('#floor').selectedIndex;
 all('#blocks button').forEach((b,i)=>b.classList.toggle('active',i===block));
 const row=areas[block][level===3?2:level?1:0],wide=row.length===3;
 $('#list').innerHTML='';
 row.forEach((a,i)=>{
  const desc=a===45.05?'Loge du concierge':wide&&i===2?'Côté rue n° 18':['Haut gauche','Haut droite','Bas gauche','Bas droite'][i];
  const b=button('#list','<span>'+desc+'</span><strong>'+fmt(a)+'</strong>',()=>list(i));b.classList.toggle('active',i===pos);b.setAttribute('aria-pressed',i===pos)
 });
 const a=row[pos];selected=units.indexOf(a);
 $('#drawing').src=img(plan());$('#drawing').alt='Plan GH '+(block+1)+' · '+floors[level];
 
 $('#zone polygon').setAttribute('points',outline(plan(),pos));
 $('.legend').textContent='La rue n° 18 se situe en bas du plan. '+(a===45.05?'La loge est distincte des 45 appartements.':selected===0?'Ce logement de quatre chambres occupe toute la largeur du bâtiment.':selected===1?'Deux chambres, un salon et un balcon.':selected===2?'Deux chambres, un salon et une cuisine séparée.':'');
 $('#visitSelected').innerHTML=icon(selected<0?'plan':'cube')+(selected<0?'Voir le plan détaillé':'Visiter les '+fmt(a)+' en 3D')
}
for(let i=0;i<3;i++)button('#blocks','GH '+(i+1),()=>{block=i;list()});
$('#floor').onchange=()=>list();list(2);
const largePlan=()=>view(null,img(plan()),$('#drawing').alt);
on('#zoomPlan',largePlan);on('.general',()=>view(null,img(plan()-1-block),'Plan d’ensemble · '+floors[level]));
on('#visitSelected',()=>{if(selected<0)return largePlan();setUnit(selected);jump(.232);});
const stage=$('#stage'),hero=$('#hero'),tour=$('#tour'),info=$('#modelInfo'),caption=$('.caption'),range=$('.panel input');
let p=0,target=0,playing=false,unit=0,model=null,loading=false,previous=0,chapter=-1,span=1,active=false,segments=[];
const waiting=$('#waiting'),exterior=$('#exterior'),light=$('#light'),shade=$('#shade');
let raf=0,stageWidth=0,stageHeight=0,pass=false,inView=true,readyUnit=-1,requested=-1,unavailable=false,loadTimer;
function wake(){if(!raf&&!document.hidden&&inView)raf=requestAnimationFrame(tick)}
const assets=new Map();
window.tazaAsset=i=>{
 if(!assets.has(i))assets.set(i,fetch('models/'+i+'.bin').then(r=>{if(!r.ok)throw Error('Modèle '+i);return r.arrayBuffer()}));
 return assets.get(i)
};
function prepare(){
 if(loading||model||unavailable||window.taza)return;
 loading=true;
 const script=document.createElement('script');script.src='tour.js';
 script.onload=()=>{loading=false;if(requested>=0)load()};
 script.onerror=fallback;
 document.head.append(script)
}
function load(){
 if(unavailable||readyUnit===unit||requested===unit&&model)return;
 const i=requested=unit;readyUnit=-1;
 clearTimeout(loadTimer);
 loadTimer=setTimeout(()=>{if(readyUnit!==unit&&(active||playing))waiting.hidden=false},760);
 window.tazaAsset(i).catch(fallback);
 if(!window.taza){prepare();return}
 try{
  if(!model){model=window.taza(stage,tour,wake,fallback);model.size(stageWidth,stageHeight)}
  model.set(i).then(()=>{
   if(requested!==i||unavailable)return;
   readyUnit=i;requested=-1;
   clearTimeout(loadTimer);waiting.hidden=true;wake()
  }).catch(fallback)
 }catch(err){fallback(err)}
}
function fallback(err){
 if(unavailable)return;
 console.error(err);unavailable=true;stop();clearTimeout(loadTimer);waiting.hidden=true;
 stage.querySelector('canvas')?.remove();
 stage.insertAdjacentHTML('afterbegin','<img id="fallback" alt="Plan GH 2">');
 model={size(){},set(i){$('#fallback').src=img(i===2?13:17)},draw(){}};
 model.set(unit);$('#modelInfo small').textContent='Vue 3D indisponible. Consultez le plan de cet étage.';
 $('.enter').hidden=true;$('.transport').hidden=true;range.hidden=true;wake()
}
function resize(){const keep=span>1&&scrollY<=span+1&&scrollY>0;span=$('#residence').offsetHeight-stage.offsetHeight;if(keep)jump(p);sync();const W=stage.clientWidth,H=stage.clientHeight,k=Math.max(W/670,H/377),X=(W-670*k)*(W<=H?.65:.60),Y=(H-377*k)*(W<=H?.5:.48);stage.classList.toggle('stacked',W/H<=1.1||W<850&&H>555);stageWidth=W;stageHeight=H;model?.size(W,H);wake();const shape=$('#light svg');shape.style.cssText='width:'+670*k+'px;height:'+377*k+'px;transform:translate('+X+'px,'+Y+'px)';const off=Math.max(0,W*.28-(X+k*190));stage.style.setProperty('--shift',off+'px')}
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
function sync(){
 const y=scrollY,beyond=y>span;
 if(pass!==beyond||beyond&&stage.style.top!==span+'px'){
  pass=beyond;stage.style.position=pass?'absolute':'fixed';stage.style.top=pass?span+'px':'0'
 }
 inView=y<span+stageHeight;
 if(!playing||beyond){
  target=clamp(y/span);
  if(beyond||y===0)p=target;
 }
 if(!inView&&playing)stop();
 if(inView)wake()
}
function jump(t){p=target=clamp(t);scrollTo(0,Math.round(p*span));wake()}
function stop(){playing=false;$('#toggle use').setAttribute('href','#play');$('#toggle').setAttribute('aria-label','Lecture')}
function play(){
 if(unavailable){jump(.232);return}
 if(p>=.999)jump(.231);if(p<.08)choose(0);
 playing=true;$('#toggle use').setAttribute('href','#pause');$('#toggle').setAttribute('aria-label','Pause');previous=performance.now();load();wake()
}

function setUnit(i){
 unit=i;chapter=-1;
 if(unavailable)model.set(i);
 else if(i!==readyUnit&&model||requested>=0&&i!==requested){requested=-1;load()}
 wake();
 $('#modelInfo h2').textContent=fmt(units[i]);$('#modelInfo p').innerHTML=['4 chambres · 2 salles de bains<br>1er et 2e étages · 2 balcons','2 chambres · 1 salle de bains<br>1er et 2e étages · 1 balcon','2 chambres · 1 salle de bains<br>Rez-de-chaussée'][i];
 all('.choices button').forEach((b,j)=>b.classList.toggle('active',i===j));
 segments=[['Le salon','La cuisine','Chambre de 15,18 m²','Chambre de 11,13 m²','Salle de bains','Chambre de 9,27 m²','Salle de bains attenante','Chambre de 10,74 m²'],['Le salon','La cuisine','Chambre de 10,17 m²','Chambre de 11,65 m²','Salle de bains'],['Le salon','La cuisine','Chambre de 10,11 m²','Chambre de 9,05 m²','Salle de bains']][i];
}
units.forEach((a,i)=>button('.choices',fmt(a),()=>{stop();setUnit(i);jump(.232)}));setUnit(0);
function step(dir){stop();let stops=[0,.232,...segments.map((s,i)=>.37+.63*(i+(unit===2&&i===0?.79:.67))/segments.length)];
 jump((dir>0?stops.find(t=>t>p+.015):stops.reverse().find(t=>t<p-.02))??(dir>0?1:0))}
on('#back',()=>step(-1));on('#forward',()=>step(1));on('#toggle',()=>playing?stop():play());
on('#overview',()=>{stop();jump(.232)});on('#blueprint',()=>view(null,img(unit===2?13:17),'GH 2 · '+fmt(units[unit])));
on('#full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}});
if(!document.fullscreenEnabled)$('#full').hidden=true;
on('.enter',()=>{jump(.267);play()});on('.quit',()=>{stop();jump(0)});on('.tourhead a',()=>{stop();jump(0)});
all('[data-tour]').forEach(b=>b.onclick=()=>{setUnit(0);jump(0);play()});on('#scroll',()=>{stop();load();scrollTo({top:span*.232,behavior:'smooth'})});
range.oninput=()=>{stop();jump(range.value/1000)};
window.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',resize);resize();
for(const e of ['wheel','touchstart'])window.addEventListener(e,event=>{if(!event.target.closest('button'))stop()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();cancelAnimationFrame(raf);raf=0}else wake()});
for(const b of all('[data-tour],#scroll,#visitSelected')){
 const anticipate=()=>{if(!window.taza)prepare();if(!navigator.connection?.saveData)window.tazaAsset(b.id==='visitSelected'&&selected>=0?selected:0).catch(()=>{})};
 b.addEventListener('pointerenter',anticipate,{once:true,passive:true});
 b.addEventListener('focus',anticipate,{once:true,passive:true})
}

document.addEventListener('keydown',e=>{
 const d=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
 if(dialog.open){if(d&&photo!=null)view(photo+d);return}
 if(e.key==='Escape'){menu(false);if(active){stop();jump(0)}}
 if(scrollY>span||e.target.matches('select,input'))return;
 if(d){if(active)step(d);else choose(slide+d)}
 if(e.code==='Space'&&active&&!e.target.matches('button')){e.preventDefault();playing?stop():play()}
 else if(['PageDown','PageUp','ArrowUp','ArrowDown','Home','End'].includes(e.key))stop()
});
function opacity(el,x){
 if(el.style.opacity===String(x))return;
 el.style.opacity=x;
 if(el.inert!==(x<.12)){el.inert=x<.12;el.classList.toggle('hidden',el.inert)}
}
let previousFade=-1,previousLift=-1;
function tick(now){
 raf=0;
 if(!inView)return;
 const dt=Math.max(0,Math.min(.07,(now-previous)/1000));previous=now;
 const ready=readyUnit===unit||unavailable;
 if(playing){
   if(ready||p<.025)jump(p+dt/(p<.37?26:segments.length*7.2));
   if(p>=1)stop();
 }else{
   p+=(target-p)*(1-Math.exp(-dt*12));
   if(Math.abs(p-target)<.00015)p=target;else wake()
 }
 if(p>.005&&p<.058&&slide!==0)choose(0);
 if(p>.005&&!ready&&requested!==unit&&inView)load();
 const fade=smooth(p/.06),lift=smooth((p-.046)/.109);
 active=p>.027;
 if(fade!==previousFade||lift!==previousLift){
  previousFade=fade;previousLift=lift;
  opacity(hero,1-fade);opacity(tour,fade);
  shade.style.opacity=1-.75*fade;
  exterior.style.opacity=1-lift;
  exterior.style.transform='translate(calc(var(--shift) * '+fade+'),'+lift*52+'%) scale('+(1+fade*.38)+')';
  light.style.opacity=slide===0?fade*(1-lift):0;light.style.transform=exterior.style.transform;light.style.transformOrigin='34% 44%';
 }
 if(!active){range.value=0;if(!playing)waiting.hidden=true;const canvas=stage.querySelector('canvas');if(canvas)canvas.style.opacity='0';return}
 const ov=smooth((p-.157)/.045)*(1-smooth((p-.27)/.035)),room=clamp((p-.37)/.63)*segments.length;
 opacity(info,unavailable?1:ov);
 const value=Math.round(p*1000);if(range.valueAsNumber!==value)range.value=value;
 const index=Math.min(Math.floor(room),segments.length-1);
 if(index!==chapter){chapter=index;$('.caption .eyebrow').textContent='GH 2  ·  '+fmt(units[unit]);$('.caption h2').textContent=segments[index]}
 opacity(caption,unavailable||!ready?0:smooth((p-.36)/.035)*smooth((Math.abs(room-Math.round(room))+(p>.985?.2:0))/.08));
 if(ready&&model)model.draw(p,room,dt,now)
}
wake();

// Contours repérés dans les plans d’origine sur une grille de 400 × 500.
function outline(id,i){
 const r1=[
 '30,39 188,39 188,160 160,160 160,220 40,220',
 '188,39 368,39 374,222 273,222 273,289 234,289 234,160 188,160',
 '40,220 160,220 160,303 193,303 193,451 52,451',
 '234,289 273,289 273,222 374,222 382,451 234,451'];
 const r2=[
 '26,39 198,39 198,139 161,139 161,246 37,246',
 '198,39 363,39 371,246 232,246 232,139 198,139',
 '37,246 153,246 153,282 183,282 183,450 42,450',
 '228,246 371,246 379,450 226,450 226,315 228,315'];
 const r3=[
 '23,39 190,39 190,139 153,139 153,245 34,245',
 '190,39 355,39 362,245 227,245 227,139 190,139',
 '34,245 148,245 148,282 180,282 180,451 42,451',
 '220,245 362,245 366,451 220,451'];
 const high1=[
 '14,39 52,39 52,20 198,20 198,160 161,160 161,232 124,232 124,251 26,251',
 '198,20 337,20 337,39 368,39 375,265 234,265 234,160 198,160',
 '26,251 124,251 124,265 161,265 161,303 232,303 232,335 173,335 173,368 212,368 212,480 145,480 145,452 124,452 124,480 66,480 66,451 36,451',
 '232,265 375,265 382,451 365,451 365,480 299,480 299,452 281,452 281,480 212,480 212,368 173,368 173,335 232,335'];
 const high2=[
 '29,39 44,39 44,20 192,20 192,140 161,140 161,245 37,245',
 '192,20 341,20 341,39 363,39 370,270 236,270 236,140 192,140',
 '39,312 155,312 155,283 228,283 228,270 370,270 377,451 359,451 359,480 295,480 295,451 289,451 289,480 142,480 142,451 116,451 116,480 61,480 61,451 44,451'];
 const high3=[
 '23,39 41,39 41,20 188,20 188,139 153,139 153,214 154,214 154,245 33,245',
 '188,20 334,20 334,39 371,39 375,245 226,245 226,139 188,139',
 '33,245 145,245 145,283 217,283 217,367 198,367 198,480 129,480 129,451 111,451 111,480 59,480 59,451 38,451',
 '217,283 217,245 375,245 381,451 347,451 347,480 283,480 283,451 265,451 265,480 198,480 198,367 217,367'];
 const top2=[high2[0],'192,20 341,20 341,39 363,39 370,245 235,245 235,140 192,140',
 '37,245 153,245 153,282 227,282 227,368 211,368 211,480 142,480 142,451 116,451 116,480 61,480 61,451 44,451',
 '227,245 370,245 377,451 358,451 358,480 295,480 295,451 279,451 279,480 211,480 211,368 227,368'];
 return ({12:r1,13:r2,14:r3,16:high1,17:high2,18:high3,20:high1,21:top2,22:high3})[id][i]
}