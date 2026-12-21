const fs = require("fs");
const sharp = require("sharp");

async function main() {
  const photos = [
    ["tailored-linen-shirt.webp", "6146164"],
    ["essential-cotton-tee.webp", "10159280"]
  ];
  for (const [name, id] of photos) {
    try {
      const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1000`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const img = await sharp(Buffer.from(await res.arrayBuffer()))
        .resize(800, 1000, {fit: "cover"}).webp({quality: 85}).toBuffer();
      fs.writeFileSync(`public/images/products/${name}`, img);
      console.log("UPDATED", name);
    } catch (e) {
      console.log("SKIPPED", name, e.message);
    }
  }
}
main().catch(console.error);
