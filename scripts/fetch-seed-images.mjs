// scripts/fetch-seed-images.mjs
// Downloads the generated seed photos into /public/images so the storefront
// serves durable local images (not dependent on FAL link expiry).
// Usage: node scripts/fetch-seed-images.mjs
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

const OUT = new URL("../public/images/", import.meta.url);
await mkdir(OUT, { recursive: true });

// [output filename, source URL]
const FILES = [
  // --- product photos ---
  ["little-krishna-costume.png", "https://v3b.fal.media/files/b/0aa6d475/ChtUC10Zm349PsmgZQ1XI_KMDVw56v.png"],
  ["radha-costume.png", "https://v3b.fal.media/files/b/0aa6d462/JW7pBmXf_Wi85xtzsQZL1_TZL056xb.png"],
  ["spider-man-costume.png", "https://v3b.fal.media/files/b/0aa6d463/XBPpKe3ytgWLsRyEOc0hp_1IPk2cIg.png"],
  ["superman-costume.png", "https://v3b.fal.media/files/b/0aa6d463/vnldhqem2JVL_oaVzjPhg_qMtDgDdW.png"],
  ["police-uniform-costume.png", "https://v3b.fal.media/files/b/0aa6d464/kKwbkqK4Zjt2Y_RW6qNKw_lR6rbJzh.png"],
  ["army-soldier-costume.png", "https://v3b.fal.media/files/b/0aa6d478/3DgPfXDVTPOg-Jawax58j_GfbTV1z5.png"],
  ["hanuman-costume.png", "https://v3b.fal.media/files/b/0aa6d465/i2zKoRE3afo8Ul8utXHEj_iuvCx3Ok.png"],
  ["freedom-fighter-netaji-costume.png", "https://v3b.fal.media/files/b/0aa6d465/1msOciUkHem-mXwJKb1xJ_sEawcAxj.png"],
  ["doctor-costume-set.png", "https://v3b.fal.media/files/b/0aa6d479/RJezy_RFdlw8uEfSiJWhX_fsFax6oF.png"],
  ["princess-gown.png", "https://v3b.fal.media/files/b/0aa6d466/LwBKjNDlw3cRlQB_7Rteq_7AzX57Df.png"],
  ["bunny-animal-costume.png", "https://v3b.fal.media/files/b/0aa6d467/69lCe8OkxS9CgnQijY1rH_OKKo39qL.png"],
  ["rabindranath-tagore-costume.png", "https://v3b.fal.media/files/b/0aa6d47b/IavvbuCOiod4vX-emAN46_zQfrqz30.png"],
  ["maharaja-costume.png", "https://v3b.fal.media/files/b/0aa6d468/xgUExUU5dzM7VWxGrLqOs_490DuzVc.png"],
  ["rani-costume.png", "https://v3b.fal.media/files/b/0aa6d468/TCpzHYQTdUDI71CIyOSr7_zc7eIiyG.png"],
  ["clown-costume.png", "https://v3b.fal.media/files/b/0aa6d469/KyP7SjgetuvfksHe1U8db_GIU9rkrA.png"],
  ["krishna-mukut-crown.png", "https://v3b.fal.media/files/b/0aa6d469/gfKLcY9llfFDdoKBeSUVc_LsvuI3kA.png"],

  // --- occasion banners ---
  ["occasion-navratri.png", "https://v3b.fal.media/files/b/0aa6d47e/jWsYp8QngU-PtpYk-XaZh_CNPkmqDk.png"],
  ["occasion-diwali.png", "https://v3b.fal.media/files/b/0aa6d46b/3inIkb7sc7c8O-K1ugD-u_slAij1H1.png"],
  ["occasion-school-function.png", "https://v3b.fal.media/files/b/0aa6d46c/sH8yk7ud-ExlpZwodha2c_Ktaowvi6.png"],
  ["occasion-halloween.png", "https://v3b.fal.media/files/b/0aa6d46c/62fgW-j48od_-wPFXplhO_83ddvC4U.png"],
  ["occasion-birthday.png", "https://v3b.fal.media/files/b/0aa6d480/rETZm-zBR_2C2vCpQUXVH_EYbBlHpX.png"],
  ["occasion-themed-party.png", "https://v3b.fal.media/files/b/0aa6d46d/d-lWavUHUP34QQx6AfiJf_BKOdx9sp.png"],
];

let ok = 0;
let fail = 0;
for (const [name, url] of FILES) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const dest = new URL(name, OUT);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
    console.log(`saved ${name}`);
    ok += 1;
  } catch (err) {
    console.error(`FAILED ${name}: ${err.message}`);
    fail += 1;
  }
}
console.log(`\nDone. ${ok} saved, ${fail} failed.`);
process.exit(fail ? 1 : 0);
