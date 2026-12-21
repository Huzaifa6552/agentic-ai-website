const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

async function main() {
  const dir = "public/images/products";
  const backup = "product-photo-backup-v2";
  fs.mkdirSync(backup, { recursive: true });

  const photos = [
    ["tailored-linen-shirt.webp", "https://images.pexels.com/photos/10106995/pexels-photo-10106995.jpeg"],
    ["essential-cotton-tee.webp", "https://images.pexels.com/photos/12025472/pexels-photo-12025472.jpeg"]
  ];

  for (const [name, url] of photos) {
    try {
      const response = await fetch(url + "?auto=compress&cs=tinysrgb&w=900");
      if (!response.ok) throw new Error("Download failed");
      const photo = await sharp(Buffer.from(await response.arrayBuffer()))
        .resize(800, 1000, { fit: "cover" })
        .webp({ quality: 85 }).toBuffer();
      const target = path.join(dir, name);
      const original = path.join(backup, name);
      if (!fs.existsSync(original)) fs.copyFileSync(target, original);
      fs.writeFileSync(target, photo);
      console.log("UPDATED", name);
    } catch (error) {
      console.log("SKIPPED", name, error.message);
    }
  }
}
main().catch(console.error);
