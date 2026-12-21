const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const dir = "public/images/products";
const backup = "product-photo-backup-final";
const photos = [
 ["pleated-midi-skirt",4663319],
 ["merino-wool-cardigan",11446748],
 ["relaxed-oxford-shirt",8377394],
 ["brushed-cotton-chinos",9593174],
 ["quilted-field-jacket",6764697],
 ["heritage-knit-scarf",5603200],
 ["everyday-leather-belt",71123],
 ["canvas-tote-bag",35685413],
 ["ribbed-wool-beanie",12502449],
 ["leather-loafers",19556446],
 ["canvas-sneakers",1447257],
 ["suede-chelsea-boots",19824497]
];
async function main() {
 if (!fs.existsSync(dir)) throw Error("Run from project root");
 fs.mkdirSync(backup,{recursive:true});
 for (const [slug,id] of photos) {
  const target=path.join(dir,slug+".webp");
  try {
   if (!fs.existsSync(target)) {console.log("SKIPPED missing",slug); continue;}
   const url="https://images.pexels.com/photos/"+id+"/pexels-photo-"+id+".jpeg?auto=compress&cs=tinysrgb&w=1000";
   const res=await fetch(url);
   if (!res.ok) throw Error("HTTP "+res.status);
   const img=await sharp(Buffer.from(await res.arrayBuffer())).resize(800,1000,{fit:"contain",background:"#f5f3ef"}).webp({quality:85}).toBuffer();
   const original=path.join(backup,slug+".webp");
   if (!fs.existsSync(original)) fs.copyFileSync(target,original);
   fs.writeFileSync(target,img);
   console.log("UPDATED",slug);
  } catch(e) {console.log("SKIPPED",slug,e.message);}
 }
}
main().catch(console.error);
