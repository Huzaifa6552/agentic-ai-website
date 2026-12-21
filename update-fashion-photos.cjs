// Run from the project root: node update-fashion-photos.cjs
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const base = 'https://dummyjson.com/products/search?q=';
const items = [
 ['tailored-linen-shirt','shirt'],
 ['essential-cotton-tee','t-shirt'],
 ['relaxed-fit-organic-cotton-overshirt','shirt'],
 ['pleated-midi-skirt','skirt'],
 ['merino-wool-cardigan','sweater'],
 ['classic-crew-tee','t-shirt'],
 ['relaxed-oxford-shirt','shirt'],
 ['brushed-cotton-chinos','trousers'],
 ['quilted-field-jacket','jacket'],
 ['heritage-knit-scarf','scarf'],
 ['everyday-leather-belt','belt'],
 ['canvas-tote-bag','bag'],
 ['ribbed-wool-beanie','hat'],
 ['leather-loafers','loafers'],
 ['canvas-sneakers','sneakers'],
 ['suede-chelsea-boots','boots']
];
async function main() {
 const dir = path.resolve('public/images/products');
 await fs.access('package.json');
 await fs.mkdir(dir, {recursive:true});
 const backup = path.resolve('product-photo-backup');
 await fs.mkdir(backup,{recursive:true});
 let count=0;
 for (const [slug,term] of items) {
  try {
   const res=await fetch(base+encodeURIComponent(term)+'&limit=100');
   if(!res.ok) throw Error('search '+res.status);
   const data=await res.json();
   const words=term.toLowerCase().split(' ');
   const matches=data.products.filter(p=>p.images?.length && words.every(w=>p.title.toLowerCase().includes(w)));
   if(!matches.length) { console.log('SKIPPED',slug,'no matching photo'); continue; }
   const item=matches[0];
   const img=await fetch(item.images[0]);
   if(!img.ok) throw Error('image '+img.status);
   const bytes=Buffer.from(await img.arrayBuffer());
   const out=await sharp(bytes).resize(800,1000,{fit:'cover'}).webp({quality:85}).toBuffer();
   const dest=path.join(dir,slug+'.webp');
   try {await fs.copyFile(dest,path.join(backup,slug+'.webp'),require('node:fs').constants.COPYFILE_EXCL);} catch(e) {if(e.code!=='ENOENT' && e.code!=='EEXIST') throw e;}
   await fs.writeFile(dest,out);
   console.log('UPDATED',slug,'using',item.title);
   count++;
  } catch(e) { console.log('SKIPPED',slug,e.message); }
 }
 console.log('Updated '+count+' photos. Originals backed up in product-photo-backup.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
