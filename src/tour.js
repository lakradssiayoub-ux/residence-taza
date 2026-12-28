import {PerspectiveCamera} from 'three/src/cameras/PerspectiveCamera.js';
import {Vector3 as V} from 'three/src/math/Vector3.js';
import {CatmullRomCurve3} from 'three/src/extras/curves/CatmullRomCurve3.js';
import {gunzipSync} from 'fflate';
const PI=Math.PI,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>cl(x)**2*(3-2*cl(x));
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec4 color;
layout(location=2) in vec2 lightUv;
uniform mat4 viewProjection;
out vec3 tint;
out vec2 lm;
out vec2 tex;
flat out int kind;
void main(){
 int value=int(color.w); kind=value/4;
 int axis=value%4;
 vec3 p=position/3000.-2.;
 if(kind==9)p=position/1100.-24.;
 tex=axis==1?p.xz:(axis==2?p.zy:p.xy);
 tint=color.rgb/255.;
 lm=lightUv;
 gl_Position=viewProjection*vec4(p,1.);
}`;
const fs=`#version 300 es
precision highp float;
in vec3 tint;
in vec2 lm;
in vec2 tex;
flat in int kind;
uniform sampler2D lightAtlas;
uniform sampler2D finishes;
uniform sampler2D view;
out vec4 result;
void main(){
 if(kind==9){
  vec3 city=texture(view,vec2(lm.x*4.,lm.y)).rgb;
  result=vec4(city*.86+vec3(.15,.151,.15),1.);return;
 }
 vec3 c=tint*texture(lightAtlas,lm).rgb*2.024;
 if(kind==1||kind==2){
  vec2 v=kind==1?tex.yx:tex;
  if(kind==1){
   vec2 a=v/vec2(.19,1.61);
   float id=floor(a.x);
   a.y+=fract(id*.618);
   vec2 d=abs(fract(a)-.5);
   vec2 seam=smoothstep(vec2(.49,.497)-min(vec2(.025),fwidth(a)*.3),vec2(.5),d);
   c*=.94+.12*fract(id*.337+floor(a.y)*.731)-.105*seam.x-.065*seam.y;
   v.y+=id*.57;
  }
  c*=.803+.357*texture(finishes,v*vec2(.87,.54)).r;
 }else if(kind==3)c*=.76+.42*texture(finishes,tex*.34).g;
 else if(kind==4)c*=.829+.335*texture(finishes,tex*2.21).b;
 else if(kind==6){vec2 tiles=abs(fract(tex*vec2(2.,3.))-.5);c*=1.-.1*smoothstep(.484,.5,max(tiles.x,tiles.y));}
 // Smooth highlight roll-off keeps highlights warm on pale plaster and linen.
 c+=vec3(.038,.023,.013);
 vec3 high=max(c-.79,0.);
 c=min(c,vec3(.79))+high/(1.+high*3.84);
 result=vec4(c,1.);
}`;
async function readModel(buffer){
 const n=new DataView(buffer).getUint32(0,true);
 const compressed=new Uint8Array(buffer,4,n);
 const map=new Blob([new Uint8Array(buffer,n+4)],{type:'image/webp'});
 const [data,bitmap]=await Promise.all([
   'DecompressionStream' in window?new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():gunzipSync(compressed).buffer,
   createImageBitmap(map)
 ]);
 const bytes=new DataView(data).getUint32(0,true);
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,bytes)));
 let at=(bytes+7)&~3;
 function array(Type,count,stride){
  const a=new Type(data,at,count*stride);at+=a.byteLength;
  for(let i=stride;i<a.length;i++)a[i]+=a[i-stride];
  return a
 }
 const {vertices,indices}=meta;
 const elements=array(Uint32Array,indices,1),colors=array(Uint8Array,vertices,4),uv=array(Uint16Array,vertices,2),pos=array(Uint16Array,vertices,3);
 meta.rooms=meta.rooms.map(path=>[new CatmullRomCurve3(path.map(([x,z,a,b,y=1.51])=>new V(x,y,z))),new CatmullRomCurve3(path.map(([x,z,a,b,y,h=1.21])=>new V(a,h,b)))]);
 return {meta,bitmap,elements,colors,uv,pos}
}
window.taza=(stage,hud,wake,failed)=>{
 const canvas=document.createElement('canvas');
 canvas.style.opacity=0;canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',stencil:false});
 if(!gl)throw Error('WebGL 2');
 stage.insertBefore(canvas,hud);
 const cam=new PerspectiveCamera(40,1,.025,90),matrix=cam.projectionMatrix.clone();
 let dirty=true,prev=-1,w=0,h=0,dx=0,dy=0,yaw=0,pitch=0,drag=null,lastSeg=-1;
 let unit=-1,cx,cz,wide,rooms,current,request=0,lost=false;
 const cache=new Map();
 let scale=1,fullScale=1,count=0,total=0,lastFrame=0,steady=0,idleTimer,still=false;
 function invalidate(){dirty=true;wake()}
 function moving(){clearTimeout(idleTimer);still=false;idleTimer=setTimeout(()=>{still=true;invalidate()},260)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,dx,dy]};
 canvas.onpointermove=e=>{if(!drag)return;dx=drag[2]+(e.clientX-drag[0])*.007;dy=Math.max(-.65,Math.min(.65,drag[3]+(e.clientY-drag[1])*.005));wake()};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
 function shader(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return s
 }
 let program,uniform,material,city,hd=false;
 function texture(bitmap,atlas=false){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
  const wrap=atlas?gl.CLAMP_TO_EDGE:gl.MIRRORED_REPEAT;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,atlas?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
  if(!atlas)gl.generateMipmap(gl.TEXTURE_2D);
  return t
 }
 async function picture(path){
   const response=await fetch(path);
   if(!response.ok)throw Error(path);
   return createImageBitmap(await response.blob())
 }
 function init(){
   program=gl.createProgram();
   for(const s of [shader(gl.VERTEX_SHADER,vs),shader(gl.FRAGMENT_SHADER,fs)]){gl.attachShader(program,s);gl.deleteShader(s)}
   gl.linkProgram(program);
   gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);
   gl.clearColor(0,0,0,0);
   return Promise.all([picture('models/finish.webp'),picture('img/41-small.webp')]).then(([m,c])=>{
     if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
     gl.useProgram(program);
     uniform=gl.getUniformLocation(program,'viewProjection');
     ['lightAtlas','finishes','view'].forEach((name,i)=>gl.uniform1i(gl.getUniformLocation(program,name),i));
     material=texture(m);city=texture(c);m.close();c.close();hd=false
   })
 }
 let ready=init();ready.catch(()=>{});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cache.clear();current=null;request++});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;ready=init();set(unit).catch(failed)});
 function upload(data){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  function attr(index,size,type,normalized,bytes){
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,size,type,normalized,0,0)
  }
  attr(0,3,gl.UNSIGNED_SHORT,false,data.pos);attr(1,4,gl.UNSIGNED_BYTE,false,data.colors);attr(2,2,gl.UNSIGNED_SHORT,true,data.uv);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.elements,gl.STATIC_DRAW);
  let light=texture(data.bitmap,true);data.bitmap.close();
  return {vao,light,...data.meta}
 }
 async function set(i){
  const seq=++request;unit=i;
  if(!cache.has(i)){
    const building=window.tazaAsset(i).then(readModel);
    cache.set(i,Promise.all([building,ready]).then(([data])=>upload(data)))
  }
  const item=await cache.get(i);
  if(seq!==request||lost)return;
  current=item;({cx,cz,wide,rooms}=item);
  dx=dy=pitch=yaw=0;prev=-1;
  invalidate()
 }
 function size(width,height){
   if(width===w&&height===h)return;
   w=width;h=height;
   fullScale=Math.min(devicePixelRatio,2.25,Math.sqrt(3350000/(w*h)));
   scale=Math.min(fullScale,Math.sqrt(1800000/(w*h)));
   count=total=0;dirty=true;wake()
 }
 function adjust(now){
  // Use sustained frame times, ignoring isolated startup or tab-switch spikes.
  if(lastFrame&&now-lastFrame<140){
   total+=now-lastFrame;count++;
   if(count>=24){
     const mean=total/count;
     if(mean>21){scale=Math.max(Math.min(fullScale,Math.sqrt(360000/(w*h))),scale*Math.max(.76,Math.sqrt(16.6/mean)));steady=0}
     else if(mean<17.6&&++steady>=4){scale=Math.min(fullScale,scale*1.085);steady=0}
     else if(mean>=17.6)steady=0;
     total=count=0
   }
  }else{count=total=0}
  lastFrame=now;
  const ratio=still?fullScale:scale;
  const W=Math.round(w*ratio),Ht=Math.round(h*ratio);
  if(canvas.width!==W||canvas.height!==Ht){canvas.width=W;canvas.height=Ht;gl.viewport(0,0,W,Ht)}
 }
 const focus=new V(),eye=new V(),over=new V(),start=new V(),e=new V(),a=new V();
 function draw(p,t,dt,now){
  if(!current||lost)return;
  if(p>.13&&!hd&&!navigator.connection?.saveData){
   hd=true;
   const original=city;
   picture('img/41.webp').then(bitmap=>{
     if(!lost&&original===city){city=texture(bitmap);gl.deleteTexture(original);invalidate()}
     bitmap.close()
   }).catch(()=>{})
  }
  const ratio=w/h,mobile=stage.classList.contains('stacked'),seg=Math.min(rooms.length-1,Math.floor(t));
  if(lastSeg!==seg){dx=dy=yaw=pitch=0;lastSeg=seg}
  const rotating=Math.abs(dx-yaw)+Math.abs(dy-pitch)>.0001;
  if(!dirty&&prev===p&&!rotating&&canvas.style.opacity!=='0')return;
  if(p!==prev||rotating)moving();
  adjust(now);
  if(!drag&&Math.abs(p-prev)>.0001){dx*=Math.exp(-dt*4);dy*=Math.exp(-dt*4)}
  yaw+=(dx-yaw)*(1-Math.exp(-12*dt));pitch+=(dy-pitch)*(1-Math.exp(-12*dt));
  dirty=false;prev=p;
    const rise=ease((p-.027)/.135),turn=ease((p-.073)/.224),dive=ease((p-.267)/.103),interior=p>=.37;
  let f=t-seg;
  const cut=interior?Math.min(seg?ease(f/.058):1,seg<rooms.length-1?ease((1-f)/.058):1):1;
  canvas.style.opacity=String(ease((p-.027)/.057)*(.4+.6*cut));
  const angle=(1-turn)*1.32-.53+Math.sin(turn*PI)*.19+(interior?0:yaw)*(1-dive);
  const el=.145+turn*1.03-(interior?0:pitch*.55)*(1-dive);
  const dist=wide*(mobile?Math.max(unit===0?2.78:3.48,(unit===0?1.72:1.45)/ratio):Math.max(unit===0?1.46:1.83,(unit===0?2.54:2.12)/ratio))*(1.08-.12*turn);
  focus.set(cx,.95,cz);
  eye.set(Math.sin(angle)*Math.cos(el),Math.sin(el),Math.cos(angle)*Math.cos(el)).multiplyScalar(dist).add(focus);
  const s=rooms[seg],k=.5*f+.5*ease(f);
  s[0].getPoint(k,e);s[1].getPoint(k,a);
  if(!interior){
   over.set(e.x+(unit===0?-4.6:unit===1?-.25:1.28),6.35,e.z);start.copy(eye);
   eye.copy(start).multiplyScalar((1-dive)**2).addScaledVector(over,2*dive*(1-dive)).addScaledVector(e,dive*dive);
   focus.lerp(a,dive);if(unit===0)focus.x+=Math.sin(dive*PI)*1.25
  }else{eye.copy(e);focus.copy(a)}
  const inside=eye.y<2.705;
  cam.fov=41+((ratio<.9?85:68)-41)*dive;
  cam.aspect=ratio;cam.position.copy(eye);cam.lookAt(focus);
  if(interior){cam.rotation.reorder('YXZ');cam.rotation.y+=yaw;cam.rotation.x=Math.max(-1.44,Math.min(1.44,cam.rotation.x+pitch))}
  cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[8]=(mobile?0:.269)*(1-dive)*rise;
  cam.projectionMatrix.elements[9]=((mobile?-.36:-.053)*rise+(1-rise)*.34)*(1-dive);


  cam.updateMatrixWorld();
  matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(uniform,false,matrix.elements);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,current.light);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,material);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,city);
  gl.bindVertexArray(current.vao);
  gl.drawElements(gl.TRIANGLES,inside?current.indices:current.outsideCount,gl.UNSIGNED_INT,0);
  if(rotating)wake()
 }
 return {set,draw,size}
};