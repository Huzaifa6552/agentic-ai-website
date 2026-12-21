const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const photos = [
  ["relaxed-fit-organic-cotton-overshirt", 20788960],
  ["classic-crew-tee", 20092125]
];

async function main() {
  const dir = "public/images/products";
  const backup = "product-photo-backup-two";
  fs.mkdirSync(backup, { recursive: true });

  for (const [slug, id] of photos) {
    const target = path.join(dir, slug + ".webp");
    try {
      if (!fs.existsSync(target)) throw Error("Original missing");

      const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1000`;
      const res = await fetch(url);
      if (!res.ok) throw Error("HTTP " + res.status);

      const img = await sharp(Buffer.from(await res.arrayBuffer()))
        .resize(800, 1000, { fit: "cover" })
        .webp({ quality: 85 })
        .toBuffer();

      const original = path.join(backup, slug + ".webp");
      if (!fs.existsSync(original)) fs.copyFileSync(target, original);

      fs.writeFileSync(target, img);
      console.log("UPDATED", slug);
    } catch (e) {
      console.log("FAILED", slug, e.message);
    }
  }
}

main().catch(console.error);
