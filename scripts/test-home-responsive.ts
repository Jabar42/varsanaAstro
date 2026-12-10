import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
const read=(p:string)=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const page=read('src/pages/index.astro');
const source=JSON.parse(read('docs/change-requests/2026-11-29-inicio-assets.json'));

test('closing photo has real responsive sources and an accurate sizes contract',()=>{
 const img=page.match(/<img[\s\S]*?src="\/images\/inicio\/comunidad-varsana-20261129.webp"[\s\S]*?\/>/)?.[0];
 assert.ok(img);
 assert.match(img,/srcset=/);
 for(const width of [640,960,1200,1600]) assert.ok(img.includes(`${width}w`),`${width}w source`);
 assert.match(img,/sizes="[^"]*min-width: 1024px/);
 assert.match(img,/width="1200"[\s\S]*height="800"/);
});
test('closing layout constrains width and separates the photo from copy without forced cropping',()=>{
 assert.match(page,/class="closing__photo"/);
 assert.match(page,/grid-template-columns:\s*minmax\(0, 7fr\) minmax\(0, 5fr\)/);
 assert.match(page,/<section class="max-w-7xl mx-auto[^"]*" aria-labelledby="visitar-varsana"/);
 const imageCss=page.match(/\.closing__photo img\s*\{([^}]+)\}/)?.[1]??'';
 assert.match(imageCss,/height:\s*auto/);
 assert.doesNotMatch(imageCss,/object-fit:\s*cover|position:\s*absolute/);
});
test('discovery cards reserve native image dimensions and keep the 2:3 portrait ratio',()=>{
 assert.match(page,/src=\{card.image\}[\s\S]*?width="400"[\s\S]*?height="600"/);
 assert.match(page,/\.colonnade__media\s*\{[^}]*aspect-ratio:\s*2\s*\/\s*3/);
 assert.doesNotMatch(page,/height:\s*clamp\((22rem|24rem)/);
 assert.doesNotMatch(page,/flex:\s*1\.7/);
});
test('discovery uses responsive 2/3/5 columns and does not crop labels',()=>{
 assert.match(page,/grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
 assert.match(page,/grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
 assert.match(page,/grid-template-columns:\s*repeat\(5, minmax\(0, 1fr\)\)/);
 assert.match(page,/class="colonnade__media arch"/);
 assert.match(page,/overflow-wrap:\s*anywhere/);
});
test('responsive photo files come from the approved original, have exact dimensions, hashes and role-specific budgets',()=>{
 assert.ok(Array.isArray(source.photo_variants));
 assert.deepEqual(source.photo_variants.map((v:{width:number})=>v.width),[640,960,1200,1600]);
 for(const v of source.photo_variants){
  const bytes=readFileSync(new URL(`../${v.path}`,import.meta.url));
  assert.equal(bytes.length,v.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),v.sha256);
  assert.equal(v.source_sha256,'d60f3c951d17b080aa5548aec950ca7f1a2932735f02645cbee47f6773275846');
  assert.ok(Math.abs(v.width/v.height-1.5)<0.005);
  const budget = ({640:100000,960:180000,1200:250000,1600:400000} as Record<number,number>)[v.width];
  assert.equal(v.budget_bytes,budget);
  assert.ok(v.bytes<=budget);
 }
});
