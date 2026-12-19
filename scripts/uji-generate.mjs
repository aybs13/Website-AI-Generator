/**
 * ============================================================================
 *  PENGUJIAN TINGKAT KEBERHASILAN GENERATE DAN WAKTU PROSES  (Subbab 2.2.20 a)
 * ----------------------------------------------------------------------------
 *  Menjalankan proses generate berulang kali dengan beberapa data usaha contoh,
 *  lalu menghitung:
 *    - tingkat keberhasilan = generate berhasil / seluruh percobaan x 100%
 *    - rata-rata waktu proses (sejak data dikirim hingga website siap)
 *    - rata-rata jumlah revisi oleh writing and review agent
 *  Hasil juga disimpan ke hasil-uji/uji-generate-<waktu>.csv.
 *
 *  Cara pakai (aplikasi harus sudah berjalan):
 *      node scripts/uji-generate.mjs            -> 10 kali
 *      node scripts/uji-generate.mjs 30         -> 30 kali
 *      node scripts/uji-generate.mjs 30 http://localhost:3000
 *
 *  Batas laju endpoint generate adalah 12 permintaan per menit per pengguna,
 *  sehingga skrip menunggu 6 detik di antara percobaan.
 * ============================================================================
 */
import fs from "node:fs";
import path from "node:path";

const N = Math.max(1, parseInt(process.argv[2] || "10", 10));
const BASE = (process.argv[3] || process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const JEDA_MS = 6000;

const CONTOH = [
  { namaUsaha: "Kopi Lentera", kategori: "kuliner", produk: "Kopi susu gula aren 18000, Americano 15000, Roti bakar cokelat 20000", keunggulan: "biji kopi dari petani Toraja, digiling setiap pagi", wilayah: "Rantepao", alamat: "", whatsapp: "081234567890" },
  { namaUsaha: "Tenun Sa'dan Indah", kategori: "kerajinan", produk: "Kain tenun Sa'dan 450000, Selendang tenun 150000, Tas tenun 200000", keunggulan: "ditenun tangan oleh penenun lokal, motif khas Toraja", wilayah: "Sa'dan, Toraja Utara", alamat: "", whatsapp: "082345678901" },
  { namaUsaha: "Bengkel Motor Jaya", kategori: "jasa", produk: "Servis ringan 50000, Ganti oli 40000, Tambal ban 15000", keunggulan: "mekanik berpengalaman, bisa ditunggu", wilayah: "Rantepao", alamat: "", whatsapp: "083456789012" },
  { namaUsaha: "Kebun Sayur Lembang", kategori: "pertanian", produk: "Sawi 8000, Kol 10000, Tomat 12000, Cabai 30000", keunggulan: "dipanen pagi hari, tanpa pestisida berlebihan", wilayah: "Toraja Utara", alamat: "", whatsapp: "084567890123" },
  { namaUsaha: "Butik Rara", kategori: "fesyen", produk: "Gamis katun 185000, Blouse batik 120000, Rok plisket 95000", keunggulan: "bahan adem, jahitan rapi", wilayah: "Makale", alamat: "", whatsapp: "085678901234" },
];

let cookie = "";
const baris = [];

async function satu(i) {
  const brief = CONTOH[i % CONTOH.length];
  const t0 = Date.now();
  try {
    const r = await fetch(BASE + "/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
      body: JSON.stringify({ brief, simulasiCacat: false }),
    });
    const sc = r.headers.get("set-cookie");
    if (sc && !cookie) cookie = sc.split(";")[0];
    const j = await r.json();
    const ms = Date.now() - t0;
    const skor = j.meta?.tinjauan?.at(-1)?.skor;
    // Hasil cadangan mock tidak dihitung sebagai keberhasilan model.
    const cadangan = String(j.meta?.provider ?? "").includes("cadangan");
    const ok = j.ok === true && !cadangan;
    return { no: i + 1, usaha: brief.namaUsaha, ok, ms, provider: j.meta?.provider ?? "-", revisi: j.meta?.revisi ?? 0,
      skor: skor ? `${skor.kesesuaian}/${skor.bahasa}/${skor.kelengkapan}/${skor.panjang}` : "-",
      keterangan: ok ? "" : cadangan ? "beralih ke cadangan mock" : (j.galat || []).join("; ").slice(0, 120) };
  } catch (e) {
    return { no: i + 1, usaha: brief.namaUsaha, ok: false, ms: Date.now() - t0, provider: "-", revisi: 0, skor: "-", keterangan: e.message };
  }
}

for (let i = 0; i < N; i++) {
  const h = await satu(i);
  baris.push(h);
  console.log(`${String(h.no).padStart(3)}. ${h.ok ? "✓" : "✗"} ${h.usaha.padEnd(20)} ${(h.ms / 1000).toFixed(2).padStart(6)} dtk · revisi ${h.revisi} · skor ${h.skor} ${h.keterangan ? "· " + h.keterangan : ""}`);
  if (i < N - 1) await new Promise((r) => setTimeout(r, JEDA_MS));
}

const sukses = baris.filter((b) => b.ok);
const rata = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
console.log("\nRINGKASAN");
console.log(`Provider                 : ${baris[0]?.provider}`);
console.log(`Jumlah percobaan         : ${N}`);
console.log(`Generate berhasil        : ${sukses.length}`);
console.log(`Tingkat keberhasilan     : ${((sukses.length / N) * 100).toFixed(1)}%`);
console.log(`Rata-rata waktu proses   : ${(rata(sukses.map((b) => b.ms)) / 1000).toFixed(2)} detik`);
console.log(`Rata-rata jumlah revisi  : ${rata(sukses.map((b) => b.revisi)).toFixed(2)}`);

const dir = path.join(process.cwd(), "hasil-uji");
fs.mkdirSync(dir, { recursive: true });
const berkas = path.join(dir, `uji-generate-${new Date().toISOString().replace(/[:.]/g, "-")}.csv`);
const csv = ["no;usaha;berhasil;waktu_detik;provider;revisi;skor(kesesuaian/bahasa/kelengkapan/panjang);keterangan",
  ...baris.map((b) => [b.no, b.usaha, b.ok ? "ya" : "tidak", (b.ms / 1000).toFixed(2).replace(".", ","), b.provider, b.revisi, b.skor, b.keterangan.replace(/;/g, ",")].join(";"))].join("\n");
fs.writeFileSync(berkas, "\ufeff" + csv, "utf8");
console.log(`\nHasil disimpan: ${berkas}`);
