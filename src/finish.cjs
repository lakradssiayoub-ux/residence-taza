const sharp=require('sharp');
const W=512,a=Buffer.alloc(W*W*3);
let seed=171;
const random=()=>((seed=seed*16807%2147483647)/2147483647)-.5;
const table=Array.from({length:65536},random);
function noise(u,v){
 let i=Math.floor(u),j=Math.floor(v),x=u-i,y=v-j;
 x=x*x*(3-2*x);y=y*y*(3-2*y);
 const s=(i,j)=>table[(i&255)+256*(j&255)];
 return (1-y)*((1-x)*s(i,j)+x*s(i+1,j))+y*((1-x)*s(i,j+1)+x*s(i+1,j+1));
}
const code=x=>Math.min(255,Math.max(0,Math.round(x)));
for(let j=0;j<W;j++)for(let i=0;i<W;i++){
 let u=i/W,v=j/W,k=3*(j*W+i);
 let x=u+.028*noise(u*12,v*4)+.008*noise(u*30,v*9);
 let wood=noise(x*75,v*5)*.63+noise(x*214,v*12)*.37;
 let y=noise(u*4,v*4),vein=noise(u*6+y+.2*noise(u*23,v*21),v*5+y+.07*noise(u*52,v*42));
 a[k]=code(125+wood*182+30*random());
 a[k+1]=code(135+vein*67-84*Math.exp(-1750*vein*vein)+random()*10);
 a[k+2]=code(130+random()*130+Math.cos(i*2.98)*12+Math.sin(j*3.1)*12);
}
sharp(a,{raw:{width:W,height:W,channels:3}}).resize(384,384).webp({lossless:true,nearLossless:true,quality:20}).toFile('dist/models/finish.webp').then(a=>console.log(a.size));