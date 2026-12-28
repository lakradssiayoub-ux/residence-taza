const sharp=require("sharp")
async function run(){
 for(const n of [32,0,29,41,50,23,26,35,38,44,47,53]){
  const source=sharp('src/originals/'+n+'.jpg');
  for(const [width,suffix,quality] of [[1672,'',89],[700,'-small',84],[192,'-thumb',78]]){
   if(width===192 && ![32,0,29,41,50].includes(n))continue;
   await source.clone().resize({width}).webp({quality,effort:5,smartSubsample:true}).toFile('dist/img/'+n+suffix+'.webp')
  }
 }
}
run()