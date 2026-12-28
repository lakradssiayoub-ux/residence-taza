// Compile the three architectural models into indexed geometry with static indirect light.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import sharp from 'sharp';
mkdirSync('dist/models',{recursive:true});
const PI=Math.PI,V=T.Vector3,cl=x=>Math.min(1,Math.max(x,0)),ease=x=>cl(x)**2*(3-2*cl(x));
const oak='#b08358',walnut='#754832',ivory='#fff4dd',white='#fffbf2',black='#282524',brass='#bd8f47',stone='#eee3ce',sage='#697462',rust='#b95f3b',linen='#dfc7ab',H=2.74;
async function bake(unit){
 let seed=470,rooms,cx,cz,wide;
 const ceil=[],parts=[],lights=[],windows=[],openings=[];
 const levels=[new Uint8Array(512*128*512)];
 function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 function occlude(x,y,z,a,b,d){
  const f=(q,s,min,max)=>[Math.max(0,Math.round((q-s/2+min)/.0375)),Math.min(max,Math.round((q+s/2+min)/.0375))];
  let [x1,x2]=f(x,a,2,512),[y1,y2]=f(y,b,.75,128),[z1,z2]=f(z,d,2,512);
  if(x1>=x2)return;
  for(let k=z1;k<z2;k++)for(let j=y1;j<y2;j++){let start=(k*128+j)*512;levels[0].fill(255,start+x1,start+x2)}
 }
 function put(g,x,y,z,c,t,rot=0,tilt=0){
  g.rotateX(tilt);g.rotateY(rot);g.translate(x,y,z);
  const rgb=parseInt(c.slice(1),16);
  parts.push({g,base:[rgb>>16,(rgb>>8)&255,rgb&255],t});
 }
 function box(x,y,z,a,b,d,c=ivory,t=0,rad=0,rot=0,tilt=0){
  put(rad?new RoundedBoxGeometry(a,b,d,2,rad):new T.BoxGeometry(a,b,d),x,y,z,c,t,rot,tilt);
  if(b>.04&&a>.035&&d>.035&&t!==5&&t!==8){
   let X=Math.abs(Math.sin(rot))>.995;
   occlude(x,y,z,X?d:a,b,X?a:d)
  }
 }
 function ball(x,y,z,a,b,d,c,t=0,rot=0,tilt=0){
  const leaf=b<.05&&a<.11;
  put(new T.SphereGeometry(1,leaf?7:20,leaf?4:12).scale(a,b,d),x,y,z,c,t,rot,tilt);
 }
 function cyl(x,y,z,a,b,c,t=0,top=a){
  put(new T.CylinderGeometry(top,a,b,a<.035?8:a<.075?12:32),x,y,z,c,t);
  if(a>.09&&b>.09)occlude(x,y,z,a*1.53,b,a*1.53)
 }
  function floor(x,z,X,Z,t=1){
  box((x+X)/2,-.132,(z+Z)/2,X-x,.26,Z-z,'#e6dbcb',3);
  box((x+X)/2,-.003,(z+Z)/2,X-x,.006,Z-z,t===1?'#d5a977':stone,t);
  if(t!==0)ceil.push([x,z,X,Z]);
 }
 // Wall runs in plan coordinates, openings given by centre and width.
 function wall(v,c,a,b,...open){
  const run=(l,r,y,h,color=white,t=0,d=.13)=>{
   if(r<=l)return;
   const mid=(l+r)/2;
   box(v?c:mid,y,v?mid:c,v?d:r-l,h,v?r-l:d,color,t)
  };
  function segment(l,r){run(l,r,H/2,H);run(l,r,.06,.12,'#d6bd99',2,.158)}
  let start=a;
  for(const [mid,width,kind] of open){
   const l=mid-width/2,u=mid+width/2,win=kind==='w'||kind==='b',base=kind==='w'?.65:0,top=win?2.48:2.3;
   segment(start,l);start=u;
   run(l,u,(H+top)/2,H-top);
   if(base)run(l,u,base/2,base);
   let color=win?black:oak;
   for(const m of [l,u])run(m-.032,m+.032,(top+base)/2,top-base,color,2,.18);
   run(l,u,top,.07,color,2,.18);
   if(win){
    run(l,u,base,.07,black,0,.153);run(mid-.024,mid+.024,(top+base)/2,top-base,black,0,.065);
    openings.push([v,width/2,base]);windows.push(new V(v?c:mid,1.65,v?mid:c));
    const sign=kind&&((v?cx:cz)>c?1:-1);
    for(const edge of [l,u])for(let i=-2;i<=2;i++){
      const off=c+sign*(.156+.036*Math.sin(i*2)),q=edge+.063*i;
      cyl(v?off:q,1.3,v?q:off,.049,2.56,i%2?'#e4cfb5':'#ffedd5',4,.04)
    }
   }else if(kind==='entry'){
    run(l,u,1.14,2.28,walnut,2);
    for(let j=l+.05;j<u;j+=.095)run(j,j+.016,1.14,2.26,oak,2,.145);
    run(l+.13,l+.165,1.16,.6,brass,0,.22)
   }
  }
  segment(start,b);
 }
 const A=(...a)=>wall(false,...a),B=(...a)=>wall(true,...a);
 function plant(x,z,y=0,s=1){
  cyl(x,y+.2*s,z,.18*s,.4*s,'#cab191',3,.22*s);
  cyl(x,y+.41*s,z,.207*s,.016,walnut);
  for(let k=0;k<5;k++){
   const X=x+(rnd()-.5)*.32*s,Z=z+(rnd()-.5)*.32*s,h=(.55+rnd()*.6)*s;
   cyl(X,y+.4*s+h*.5,Z,.009*s,h,sage);
   for(let j=0;j<10;j++){
    let a=j*2.36,i=j*.04*s;
    ball(X+Math.sin(a)*.11*s,y+.4*s+h-i,Z+Math.cos(a)*.11*s,.068*s,.023*s,.18*s,['#48613a','#708049','#32492b'][j%3],0,a,-.32-rnd()*.32)
   }
  }
 }
 function vase(x,y,z,c=rust,s=1){
  ball(x,y+.148*s,z,.14*s,.17*s,.14*s,c,3);cyl(x,y+.315*s,z,.064*s,.13*s,c,3,.054*s);
 }
 function painting(x,z,side,s=1){
  const f=(u,y,off,a,b,d,c)=>box(x+u*s,y,z+side*off,a*s,b*s,d,c);
  f(0,1.59,.025,1.32,1.27,.047,walnut);f(0,1.59,.05,1.25,1.2,.016,'#f6e6cb');
  ball(x+.12*s,1.69,z+side*.065,.34*s,.34*s,.01,rust);
  f(-.19,1.46,.083,.38,.7,.008,sage);f(.2,1.3,.09,.6,.17,.009,'#bc8c52');f(.32,1.64,.094,.025,.9,.01,black)
 }
 function lamp(x,z,y){
  cyl(x,y+.17,z,.026,.34,brass);cyl(x,y+.022,z,.114,.035,brass);
  cyl(x,y+.36,z,.166,.23,'#ffdb96',5,.12);lights.push(new V(x,y+.42,z))
 }
 function overhead(x,z){
  cyl(x,2.46,z,.009,.55,black);cyl(x,2.21,z,.35,.18,brass,2,.19);
  cyl(x,2.113,z,.33,.02,'#ffdfac',5);
  lights.push(new V(x,2.07,z))
 }
 function bed(x,z,angle=0,c=sage,width=1.57){
  // Headboard at local z=0, bed extending 2.1 m forward.
  const at=(u,v)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,z-Math.sin(angle)*u+Math.cos(angle)*v];
  const part=(u,y,v,a,b,d,color,t=4,rad=.05,tilt=0)=>{
   const [X,Z]=at(u,v);box(X,y,Z,a,b,d,color,t,rad,angle,tilt)
  };
  part(0,.012,1.51,width+.94,.018,2.1,'#d4b898',4,.01);
  part(0,.61,.08,width+.35,1.19,.13,walnut,2,.03);
  for(let k=0;k<6;k++)part((k-2.5)*(width+.24)/6,.64,.165,(width+.21)/6,1.03,.085,linen);
  part(0,.23,1.14,width,.37,2.06,oak,2);
  part(0,.515,1.14,width,.26,2.06,white,4,.11);
  part(0,.62,1.42,width+.07,.22,1.57,ivory,4,.1);
  part(0,.69,1.82,width+.1,.13,.54,c);
  for(let k=-2;k<=2;k++)part(0,.76,1.85+k*.037,width+.08,.009,.012,linen,4,0);
  for(const i of [-1,1]){
   part(i*width*.24,.795,.42,width*.45,.22,.54,white,4,.1,.78);
   part(i*width*.19,.797,.66,width*.33,.19,.42,c,4,.08,.9);
   const u=(width/2+.365)*i;part(u,.28,.29,.47,.53,.48,oak,2,.024);part(u,.49,.29,.475,.02,.49,walnut,2,0);
   let [X,Z]=at(u,.29);lamp(X,Z,.55)
  }
 }
 function sofa(x,z,side=1){
  const p=(u,y,v,a,b,d,c,t=4,rad=.08)=>box(x+side*u,y,z+v,a,b,d,c,t,rad);
  p(1.2,.016,0,2.55,.03,3.06,'#e0c6a1',4,.012);
  for(const s of [-1,1])for(let i=0;i<3;i++)p(1.2,.034,s*(1.32+.045*i),2.32,.006,.012,walnut,0,0);
  p(.5,.17,0,.93,.26,2.63,walnut,2,.03);
  p(.145,.57,0,.26,.8,2.68,linen);
  for(let i=-1;i<=1;i++){
   p(.605,.39,i*.785,.79,.25,.78,ivory);p(.32,.697,i*.785,.27,.62,.785,ivory)
  }
  for(const i of [-1,1]){
   p(.58,.466,i*1.24,.91,.58,.184,linen);
   box(x+side*.57,.715,z+i*.91,.26,.47,.51,i===1?sage:rust,4,.106,i*.26,.14*i);
  }
  let X=x+side*1.73;
  cyl(X,.215,z,.29,.38,walnut,2,.33);cyl(X,.418,z,.55,.08,stone,3);
  vase(X,.46,z+.1,walnut,.66);box(X,.48,z-.23,.31,.043,.19,sage);box(X,.51,z-.216,.27,.027,.18,linen);
  overhead(X,z)
 }
 function wallArt(x,z){
  box(x,1.74,z,.045,1.12,1.61,walnut,2);
  box(x+.025,1.74,z,.019,1.06,1.55,'#eddabd',4);
  ball(x+.04,1.8,z+.21,.014,.33,.33,rust);
  box(x+.056,1.67,z-.24,.009,.72,.49,sage);
  box(x+.062,1.53,z+.16,.009,.16,.92,'#ba894d');
  box(x+.071,1.72,z-.076,.009,.9,.024,black)
 }
 function media(x,z,sign){
  box(x+sign*.045,1.34,z,.082,2.65,2.54,oak,2);
  for(let i=0;i<12;i++)box(x+sign*.097,1.34,z-1.25+i*.046,.034,2.65,.032,walnut,2);
  box(x+sign*.15,1.395,z,.075,.98,1.71,black,0,.025);
  box(x+sign*.195,1.39,z,.02,.93,1.65,'#14161a');
  box(x+sign*.26,.36,z,.46,.38,2.53,stone,3,.023);
  for(let i=-1;i<=1;i++)box(x+sign*.5,.36,z+i*.83,.016,.33,.81,oak,2);
  vase(x+sign*.27,.56,z+.95);vase(x+sign*.28,.56,z+.68,ivory,.64)
 }
 function kitchen(x,z,len,angle=0){
  const count=Math.round(len/.6),s=len/count;
  function part(u,y,v,a,b,d,c,t=0,rad=0){
   box(x+u*Math.cos(angle)+v*Math.sin(angle),y,z-u*Math.sin(angle)+v*Math.cos(angle),a,b,d,c,t,rad,angle)
  }
  part(len/2,.46,.306,len,.88,.595,walnut,2);part(len/2,.93,.33,len,.07,.665,white,3);
  part(len/2,1.32,.04,len,.75,.07,stone,3);
  for(let i=0;i<count;i++){
   let u=s*(i+.5);part(u,.47,.62,s-.013,.81,.036,oak,2);part(u,.79,.65,.24,.025,.04,black);
   part(u,2.13,.2,s-.012,.925,.385,i%3===2?oak:linen,2);
   if(i===1){
    part(u,.974,.34,.51,.02,.4,black);part(u,.984,.34,.45,.02,.34,'#919791');
    part(u,1.16,.12,.038,.39,.038,brass);part(u,1.34,.2,.038,.038,.19,brass)
   }
   if(i===count-2||count===3&&i===2){
    part(u,.975,.36,.55,.022,.45,black);
    part(u,.485,.664,.53,.55,.033,black);part(u,.68,.69,.42,.03,.048,brass);
    for(let j of [-1,1])for(let k of [-1,1])part(u+j*.13,.991,.36+k*.104,.16,.009,.16,'#454341',0,.01)
   }
  }
  part(len/2,1.66,.32,len,.018,.02,'#ffe1a4',5);
  lights.push(new V(x+Math.cos(angle)*len/2+Math.sin(angle)*.57,1.53,z-Math.sin(angle)*len/2+Math.cos(angle)*.57))
 }
 function bathroom(x,z,sign=1){
  box(x,1.35,z-.029*sign,1.23,2.69,.041,'#dbcdb6',6);
  box(x-.29,1.057,z+.28*sign,.085,.17,.1,sage,3,.02);cyl(x-.29,1.163,z+.28*sign,.022,.06,black);
  box(x,.48,z+.245*sign,.83,.82,.47,oak,2);box(x,.925,z+.245*sign,.91,.085,.54,white,3);
  cyl(x,1.04,z+.29*sign,.15,.16,white,3,.21);
  cyl(x,1.15,z+.07*sign,.016,.39,brass);box(x,1.335,z+.16*sign,.032,.032,.2,brass);
  ball(x,1.8,z,.386,.386,.04,brass);ball(x,1.8,z+.025*sign,.36,.36,.04,'#b3c2c0');
  box(x,2.31,z+.07*sign,.63,.03,.07,'#ffe3b2',5);lights.push(new V(x,2.26,z+.17*sign))
 }
 function balcony(x,z,X,Z){
  floor(x,z,X,Z,0);
  const bar=(a,b,c,d)=>{for(let j=0;j<3;j++)box(a,.25+j*.38,b,c,.032,d,black)};
  const edge=(x===0||X-x<1.1)?X:x,front=z===0?z:Z;
  bar((x+X)/2,front,X-x,.04);bar(edge,(z+Z)/2,.04,Z-z);
  for(let i=0;i<=16;i++)box(x+(X-x)*i/16,.5,front,.022,1,.024,black);
  for(let i=0;i<=8;i++)box(edge,.5,z+(Z-z)*i/8,.024,1,.022,black);
  plant(x+.29,z+.34,0,.69)
 }
 function dine(x,z){
  cyl(x,.39,z,.16,.74,walnut,2,.12);cyl(x,.78,z,.61,.065,oak,2);vase(x,.82,z,ivory,.7);
  for(let a=0;a<6.28;a+=PI/2){
   let X=x+.72*Math.cos(a),Z=z-.72*Math.sin(a);
   cyl(X,.44,Z,.227,.11,linen,4);box(X+.22*Math.cos(a),.68,Z-.22*Math.sin(a),.08,.52,.42,linen,4,.05,a);
   for(let i of [-1,1])for(let j of [-1,1])cyl(X+.123*i,.215,Z+.123*j,.021,.43,walnut)
  }
  overhead(x,z)
 }


 function family(){
  cx=7.16;cz=4.25;wide=14.8;
  floor(0,1.78,4.93,7.65);floor(4.93,.42,8.19,8.8);floor(4.39,7.65,4.93,8.8);
  floor(8.19,0,13.45,3.1);floor(8.19,3.1,14.31,7.65);floor(8.19,7.65,10.75,8.8,3);
  A(.42,4.93,8.19,[7.25,1.02,'entry']);B(4.93,.42,3.38);
  A(1.78,0,4.93);B(0,1.78,7.65,[3.3,1.93,'w'],[6.26,1.58,'w']);
  B(3.2,1.78,4.9,[2.28,.81],[4.39,.84]);A(3.38,3.2,4.93);
  A(4.9,0,4.39,[3.81,.86]);B(4.39,4.9,8.8);
  A(7.65,0,4.39,[2.15,1.62,'b']);balcony(.8,7.65,3.27,8.88);
  A(8.8,4.39,10.75,[5.83,2.05,'w'],[8.93,1.97,'w']);
  B(8.19,0,2.23);A(0,8.19,13.45);A(2.23,8.19,9.57,[9,.87]);
  B(9.57,0,3.1,[2.32,.94]);B(13.45,0,3.1,[1.55,2,'b']);balcony(13.45,0,14.37,3.1);
  A(3.1,9.57,14.31);B(14.31,3.1,7.65,[6.19,2,'w']);
  A(7.65,10.75,14.31,[12.45,1.96,'b']);balcony(10.75,7.65,13.71,8.88);
  B(10.75,3.1,8.8,[3.65,.92]);A(4.9,8.19,10.75,[10.16,.88]);B(8.19,4.9,8.8);
  bed(1.54,1.87,0,rust,1.43);bed(1.96,4.99,0,sage);
  bed(11.68,.09,0,'#a17551');bed(10.84,5.91,PI/2,'#787858',1.78);
  bathroom(3.89,3.26,-1);bathroom(8.86,.107);
  sofa(4.48,6.81);wallArt(4.493,6.8);media(8.1,6.86,-1);plant(7.7,8.31);plant(4.9,5.22,0,.78);
  dine(6.21,2.68);painting(6.03,.5,1,.79);plant(5.37,.9);
  kitchen(8.27,8.67,3.67,PI/2);plant(10.3,8.37,0,.64);
  vase(8.63,.973,5.42,sage,.91);vase(8.59,.973,5.7,walnut,.68);box(10.39,1.04,6.03,.56,2.07,.77,'#a49c90',3,.025);
  box(10.1,1.25,6.03,.034,.035,.77,black);box(10.06,1.36,6.3,.038,.59,.035,black);
  painting(12.95,3.19,1,.97);plant(13.85,3.56);
  // Paths are [eye x,z, target x,z, eye height, target height].
  rooms=[
    [[7.2,.81,6.42,5.6],[7.44,2.68,6.01,6.8],[6.86,4.35,5.89,6.97],[6.64,5.58,5.44,7.22,1.35,1.06]],
    [[8.55,4.01,10.14,5.01],[9.83,4.14,9.58,6.85],[10.12,5.11,8.89,7.6],[9.78,6.47,8.5,7.88,1.4,1.13]],
    [[8.97,3.99,11.44,3.69],[10.33,3.69,12.66,4.5],[11.93,3.73,12.42,5.88],[13.18,4.34,11.39,6.11,1.39,.93]],
    [[8.54,3.73,9.66,2.37],[8.99,2.58,11.5,1.42],[9.96,2.32,11.98,1.36],[10.87,2.67,12.49,1.16,1.37,1.07]],
    [[8.95,3.75,8.89,.63],[9,2.72,8.81,.72],[8.91,1.74,8.84,.21,1.47,1.34]],
    [[5.92,4.14,3.01,4.4],[3.91,4.36,1.31,3.26],[2.8,4.36,1.49,3.04],[1.48,4.28,1.27,2.09,1.22,1.06]],
    [[1.69,2.28,3.59,2.33],[2.78,2.25,3.91,2.8],[3.52,2.12,3.94,3.18,1.41,1.21]],
    [[5.18,4.03,3.65,5.21],[3.94,4.28,2.55,6.63],[3.77,5.25,1.86,6.08],[3.32,6.77,1.37,5.84,1.32,1.04]]
  ]
 }
 function medium(){
  cx=3.68;cz=5.45;wide=11.6;
  floor(0,0,3.43,3.16);floor(3.43,.81,7.25,3.16);floor(0,3.16,1.86,4.94);
  floor(1.86,3.16,7.25,9.42);floor(1.53,9.42,7.25,10.66);
  A(0,0,3.43,[1.74,2,'w']);B(0,0,4.94);B(3.43,0,3.16);A(.81,3.43,7.25,[4.94,2,'b']);
  balcony(3.43,0,6.45,.81);
  B(7.25,.81,10.66,[2.24,1.95,'w'],[4.81,1.8,'w'],[8.84,2,'w']);
  A(3.16,0,7.25,[2.83,.87]);B(1.86,3.16,4.94,[4.34,.88]);A(4.94,0,1.86);
  B(1.86,4.94,9.42,[8.83,.99,'entry']);A(9.42,1.53,1.86);B(1.53,9.42,10.66);
  A(10.66,1.53,7.25);
  B(3.43,3.16,6.73,[3.67,.86],[4.8,.87]);A(4.17,3.43,7.25);A(6.73,3.43,7.25);
  bed(.09,1.49,PI/2,sage);bed(3.53,2.46,PI/2,rust);
  bathroom(.77,3.26);kitchen(3.52,4.26,3.64);plant(6.86,6.34,0,.69);vase(3.84,.98,4.56,sage,.9);
  sofa(6.94,8.59,-1);
  // Keep the sightline from the entry to the living room clear.
  box(4.21,.34,7.02,1.95,.41,.42,walnut,2,.035);
  box(4.21,.559,7.02,1.99,.055,.46,stone,3,.018);
  box(4.61,1.37,6.86,1.77,.99,.071,black,0,.025);
  box(4.61,1.37,6.904,1.7,.924,.015,'#18191c');
  vase(3.56,.585,7.02,sage,.93);vase(3.82,.585,7.02,linen,.68);
  plant(6.67,7.11,0,.91);
  painting(5.4,10.57,-1);plant(6.71,10.17);plant(2.32,10.2,0,.8);
  rooms=[
    [[2.13,8.82,5.9,8.61],[3.06,8.48,5.68,8.64],[4.05,8.18,6.08,8.86],[4.18,7.62,6.39,8.81,1.32,1.11]],
    [[2.7,6.18,3.45,4.82],[2.82,4.83,5.27,4.76],[3.98,4.83,6.67,5.17],[5.03,5.85,6.1,4.39]],
    [[2.66,4.73,2.79,2.11],[2.82,3.16,1.13,1.52],[2.79,2.1,1.07,1.4],[2.52,.65,1.21,1.75,1.35,1.08]],
    [[2.44,4.39,3.9,3.59],[3.09,3.71,6.04,2.75],[4,3.67,5.25,2.66],[5.94,3.47,4.64,2.25]],
    [[2.68,5.26,1.93,4.24],[2.42,4.34,.72,4.05],[1.51,4.4,.65,3.59],[.79,4.54,.77,3.26]]
  ]
 }
 function compact(){
  cx=3.1;cz=4.32;wide=9.6;
  floor(0,0,4.83,1.54);floor(0,1.54,6.18,8.67);
  A(0,0,4.83);B(0,0,8.67,[1.43,2,'w'],[3.86,1.57,'w'],[6.7,2,'w']);
  B(4.83,0,3.7);A(1.54,4.83,6.18);B(6.18,1.54,8.67,[4.39,.99,'entry']);
  A(3.7,4.83,6.18,[5.66,.83]);A(2.94,0,3.54);B(3.54,2.94,4.83,[4.3,.88]);
  A(4.83,0,3.54,[2.51,.9]);B(2.88,4.83,8.67);A(5.73,2.88,6.18,[3.49,.88]);
  A(8.67,0,6.18,[1.65,1.62,'w'],[4.84,2,'w']);
  bed(2.79,7.14,-PI/2,sage,1.45);bed(6.1,7.12,-PI/2,rust,1.42);
  // Sofa and low console along horizontal walls.
  box(1.97,.022,1.49,2.75,.034,2.32,'#d8bea1',4);
  box(1.95,.27,.61,2.76,.39,.96,linen,4,.095);
  for(let j=-1;j<=1;j++){
   box(1.95+.82*j,.49,.68,.82,.2,.85,ivory,4,.08);box(1.95+.82*j,.81,.27,.83,.58,.28,ivory,4,.075);
   if(j)box(1.95+.93*j,.743,.59,.43,.46,.26,j===1?sage:rust,4,.074,.13*j)
  }
  cyl(2,.22,1.7,.19,.4,walnut,2);cyl(2,.43,1.7,.47,.06,white,3);vase(2,.47,1.7,oak,.73);
  box(1.82,.36,2.65,2.51,.4,.4,oak,2);box(1.82,1.41,2.79,1.6,.93,.061,black);
  overhead(2,1.7);painting(1.89,.07,1,.78);plant(4.33,.48);
  kitchen(.12,3.04,3.31);vase(.39,.98,3.36,sage,.9);bathroom(5.51,1.63);painting(4.98,5.644,-1,.85);
  rooms=[
   [[5.77,4.36,4.13,3.97],[4.24,4.19,4.02,1.45],[4.08,2.49,2.61,.96],[3.67,1.43,1.48,.98,1.28,.99]],
   [[4.32,3.87,2.21,4.51],[3.31,4.37,1.65,3.68],[2.24,4.29,.84,3.49,1.41,1.07]],
   [[4.28,4.96,2.57,4.89],[2.63,5.13,1.27,7.13],[1.14,5.46,1.91,7.55],[.47,6.5,1.97,7.25,1.34,.97]],
   [[4.07,4.4,3.43,5.87],[3.52,5.94,4.81,7.43],[3.48,6.93,5.11,7.16],[3.67,8.16,5.13,7.06,1.31,1.01]],
   [[5.61,5.27,5.55,2.1],[5.7,3.93,5.53,2.4],[5.56,3.16,5.48,1.64]]
  ]
 }

 [family,medium,compact][unit]();
 const outer=parts.length;
 for(const [x,z,X,Z] of ceil)box((x+X)/2,H+.025,(z+Z)/2,X-x+.1,.06,Z-z+.1,'#f9f0de',8);
 const sky=new T.CylinderGeometry(19,19,19,48,1,true);
 // Reverse winding to render the cylinder from inside the apartment.
 for(let i=0;i<sky.index.count;i+=3){
   let a=sky.index.array;
   [a[i],a[i+1]]=[a[i+1],a[i]]
 }
 put(sky,cx,.8,cz,white,9);
 // Build a mip pyramid at 3.75 cm resolution, used only by the offline light pass.
 for(let level=1;level<=5;level++){
  const w=512>>level,h=128>>level,row=w*2,layer=w*h*4,src=levels[level-1],out=new Uint8Array(w*h*w);
  for(let z=0,dst=0;z<w;z++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let i=2*(z*layer+y*row+x);
   let total=src[i]+src[i+1]+src[i+row]+src[i+row+1];i+=layer;
   out[dst++]=(total+src[i]+src[i+1]+src[i+row]+src[i+row+1]+4)>>3
  }
  levels.push(out)
 }
 function sample(l,x,y,z){
  const w=512>>l,stride=w*w/4,s=w/19.2,a=levels[l];
  x=(x+2)*s-.5;y=(y+.75)*s-.5;z=(z+2)*s-.5;
  if(x<0||x>=w-1||y<0||y>=w/4-1||z<0||z>=w-1)return 0;
  let j=(z|0)*stride+(y|0)*w+(x|0);x-=x|0;y-=y|0;z-=z|0;
  let low=((1-x)*a[j]+x*a[j+1])*(1-y)+((1-x)*a[j+w]+x*a[j+w+1])*y;
  j+=stride;
  let high=((1-x)*a[j]+x*a[j+1])*(1-y)+((1-x)*a[j+w]+x*a[j+w+1])*y;
  return (low*(1-z)+high*z)/255
 }
 const light=[0,0,0];
 function radiance(x,y,z,nx,ny,nz){
  let ao=1;
  for(let i=1;i<=5;i++){
   let s=.0375*(1<<i)*.91;
   ao-=sample(i,x+nx*s,y+ny*s,z+nz*s)*(.348-.021*i)
  }
  ao=Math.max(.31,ao);
  let daytime=.061*nx-.038*nz+.21*Math.max(ny,0),lamp=0,sun=0;
  for(let i=0;i<windows.length;i++){
   const w=windows[i],dx=w.x-x,dy=w.y-y,dz=w.z-z,r=dx*dx+dy*dy+dz*dz;
   daytime+=(.19+.68*Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.sqrt(.01+r)))/(1+.54*r);
   if(ny>.98&&y<.06){
    // Project sunlight through each opening with a soft edge at the frame.
    const [v,half,base]=openings[i],q=v?dx:dz,u=v?dz:dx;
    const dist=q*(v?1.52:1.02),side=Math.abs(u-q*(v?.66:.44));
    if(dist>0&&dist<2.65&&side<half+.1)
     sun+=ease((half-side)/.115)*ease((dist-base)/.13)*ease((2.45-dist)/.14)*(.38+.62*ease(side/.07));
   }
  }
  for(let i=0;i<lights.length;i++){
   const w=lights[i],dx=w.x-x,dy=w.y-y,dz=w.z-z,r=dx*dx+dy*dy+dz*dz;
   lamp+=(.16+.72*Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.sqrt(.012+r)))/(1+2.8*r)
  }
  light[0]=(.63+daytime+lamp+.58*sun)*ao;
  light[1]=(.58+daytime*.982+lamp*.77+.48*sun)*ao;
  light[2]=(.54+daytime*.94+lamp*.48+.31*sun)*ao;
  return light
 }
 const positions=[],uvs=[],tones=[],indices=[],rects=[],dedup=new Map();
 let outsideCount;
 const vec=(p,i)=>new V().fromBufferAttribute(p,i);
 const quant=(x)=>Math.round((x+2)*3000);
 const code=x=>Math.min(255,Math.round(126*x));
 for(let k=0;k<parts.length;k++){
  if(k===outer)outsideCount=indices.length;
  const {g,base,t}=parts[k],{position:p,normal:n}=g.attributes;
  const ids=[],flat=g.type==='BoxGeometry'&&p.count===24;
  dedup.clear();
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
   const planar=flat&&t!==5;
   if(!flat&&t!==9){
    const hash=[quant(x),quant(y),quant(z),Math.round(nx*64),Math.round(ny*64),Math.round(nz*64)].join();
    if(dedup.has(hash)){ids.push(dedup.get(hash));continue}
    dedup.set(hash,positions.length/3)
   }
   let id=positions.length/3;ids.push(id);
   if(t===9)positions.push(...[x,y,z].map(v=>Math.round((v+24)*1100)));else positions.push(quant(x),quant(y),quant(z));
   let l=planar||t>=9?[1,1,1]:radiance(x,y,z,nx,ny,nz);
   if(t===5)l=[1.21,1.18,1.14];
   const axis=Math.abs(ny)>.65?1:Math.abs(nx)>.65?2:0;
   tones.push(...base.map((c,j)=>Math.min(255,Math.round(c*l[j]*(planar?1:.98)))),t*4+axis);
   if(t===9)uvs.push(Math.round(g.attributes.uv.getX(i)*65535),Math.round((1-g.attributes.uv.getY(i))*65535));
   else uvs.push(0,0);
   if(planar&&i%4===0){
    const origin=vec(p,i),u=vec(p,i+1).sub(origin),v=vec(p,i+2).sub(origin);
    const density=(ny>.95&&Math.abs(y)<.01)?42:t===8?14:26;
    rects.push({origin,u,v,nx,ny,nz,id,w:Math.ceil(u.length()*density)+1,h:Math.ceil(v.length()*density)+1});
   }
  }
  if(g.index)for(let i of g.index.array)indices.push(ids[i]);
  else for(let i of ids)indices.push(i)
 }
 const width=1536;
 rects.sort((a,b)=>b.h-a.h);
 let left=14,top=0,line=0;
 for(const rect of rects){
  const {w,h}=rect;
  if(left+w+4>width){left=0;top+=line;line=0}
  rect.x=left+2;rect.y=top+2;line=Math.max(line,h+4);left+=w+4
 }
 const height=top+line,tex=Buffer.alloc(width*height*3,126);
 for(const {x,y,w,h,origin:o,u,v,nx,ny,nz,id} of rects){
  for(let i=0;i<4;i++){
   uvs[2*(id+i)]=Math.round((x+.5+(i%2)*(w-1))/width*65535);
   uvs[2*(id+i)+1]=Math.round((y+.5+Math.floor(i/2)*(h-1))/height*65535)
  }
  for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++){
   let a=cl(i/(w-1)),b=cl(j/(h-1));
   const L=radiance(o.x+a*u.x+b*v.x,o.y+a*u.y+b*v.y,o.z+a*u.z+b*v.z,nx,ny,nz);
   let offset=((y+j)*width+x+i)*3;
   tex[offset]=code(L[0]);tex[offset+1]=code(L[1]);tex[offset+2]=code(L[2])
  }
 }
 // Delta-coded attribute arrays keep curved surfaces compact on the wire.
 const meta=Buffer.from(JSON.stringify({cx,cz,wide,rooms,outsideCount,vertices:tones.length/4,indices:indices.length}));
 const buffers=[Buffer.alloc(4),meta,Buffer.alloc((4-meta.length%4)%4)];
 buffers[0].writeUInt32LE(meta.length);
 function add(C,a,step){
  const arr=new C(a);
  for(let i=arr.length-1;i>=step;i--)arr[i]-=arr[i-step];
  buffers.push(Buffer.from(arr.buffer))
 }
 add(Uint32Array,indices,1);add(Uint8Array,tones,4);add(Uint16Array,uvs,2);add(Uint16Array,positions,3);
 const model=gzipSync(Buffer.concat(buffers),{level:9});
 const map=await sharp(tex,{raw:{width,height,channels:3}}).webp({quality:92,effort:5,smartSubsample:true}).toBuffer();
 const size=Buffer.alloc(4);size.writeUInt32LE(model.length);
 writeFileSync('dist/models/'+unit+'.bin',Buffer.concat([size,model,map]));
 console.log({unit,vertices:positions.length/3,triangles:indices.length/3,width,height,meshBytes:model.length,lightBytes:map.length});
}
for(let i=0;i<3;i++)await bake(i)