import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const root = new URL('./dist/', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const html = read('index.html').toString();
const css = read('style.css').toString();
for (const [,file] of [...html.matchAll(/(?:href|src)="([^"]+)"/g),...css.matchAll(/url\(([^)]+)\)/g)]) {
  if (/^(#|\w+:|['"]data:)/.test(file)) continue;
  assert(!file.startsWith('/'), 'Keep paths relative to the Pages subdirectory');
  assert(existsSync(new URL(file,root)), 'Missing '+file);
}
for (let i=11;i<=22;i++) assert.equal(read('img/'+i+'.jpg').readUInt16BE(),0xffd8);
const webp = data => assert.equal(data.toString('ascii',8,12),'WEBP');
for (const n of [32,0,29,41,50,23,26,35,38,44,47,53]) {
  for (const suffix of ['','-small']) webp(read('img/'+n+suffix+'.webp'));
  if ([32,0,29,41,50].includes(n)) webp(read('img/'+n+'-thumb.webp'));
}
webp(read('models/finish.webp'));
for (const [i,shots] of [8,5,5].entries()) {
  const bytes=read('models/'+i+'.bin');
  const end=4+bytes.readUInt32LE();
  webp(bytes.subarray(end));
  const model=gunzipSync(bytes.subarray(4,end));
  const size=model.readUInt32LE();
  const meta=JSON.parse(model.toString('utf8',4,size+4));
  assert.equal(meta.rooms.length,shots);
  assert.equal(model.length,((size+7)&~3)+meta.indices*4+meta.vertices*14);
  assert(meta.indices>meta.outsideCount&&meta.outsideCount>0);
}
console.log('Plans, gallery, fonts, static links and all three 3D models verified.');
