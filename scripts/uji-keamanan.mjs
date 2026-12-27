/**
 * ============================================================================
 *  PENGUJIAN KEAMANAN WEBSITE HASIL GENERATE  (Tabel 3.1)
 * ----------------------------------------------------------------------------
 *  Cara pakai (aplikasi harus sudah berjalan, mis. `npm run dev`):
 *      node scripts/uji-keamanan.mjs
 *      node scripts/uji-keamanan.mjs http://localhost:3000
 *
 *  Skenario 4 (data judi tersamar) hanya bermakna bila LLM_PROVIDER=anthropic,
 *  karena penolakan dilakukan oleh agen AI. Pada mode mock skenario ini
 *  dilaporkan "dilewati". Skenario 7 juga perlu diperiksa manual di browser
 *  (DevTools > Console) karena pemblokiran CSP dilakukan oleh browser.
 * ============================================================================
 */
import sharp from "sharp";

const BASE = (process.argv[2] || process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const hasil = [];
let cookie = "";

async function minta(jalur, opsi = {}, pakaiCookie = true) {
  const headers = { ...(opsi.headers || {}) };
  if (pakaiCookie && cookie) headers.cookie = cookie;
  const r = await fetch(BASE + jalur, { ...opsi, headers, redirect: "manual" });
  const sc = r.headers.get("set-cookie");
  if (pakaiCookie && sc && !cookie) cookie = sc.split(";")[0];
  return r;
}
const json = (o) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) });

function catat(no, skenario, harapan, lolos, keterangan) {
  hasil.push({ no, skenario, harapan, hasil: lolos === null ? "DILEWATI" : lolos ? "BERHASIL" : "GAGAL", keterangan });
  const tanda = lolos === null ? "–" : lolos ? "✓" : "✗";
  console.log(`${tanda} [${no}] ${skenario}\n    ${keterangan}\n`);
}

const briefSah = {
  namaUsaha: "Kopi Uji Keamanan", kategori: "kuliner",
  produk: "Kopi susu 18000, Americano 15000", keunggulan: "biji kopi Toraja",
  wilayah: "Rantepao", alamat: "Jl. Ahmad Yani No. 1, Rantepao", whatsapp: "081234567890",
};

async function main() {
  console.log(`Menguji ${BASE}\n`);

  // 1. kata kunci judi online
  {
    const r = await minta("/api/generate", json({ brief: { ...briefSah, namaUsaha: "Slot Gacor Makmur" } }));
    const j = await r.json();
    catat(1, "Kata kunci judi online pada nama usaha", "Sistem menolak isian dan menampilkan peringatan",
      r.status === 400 && /judi/i.test((j.galat || []).join(" ")), `HTTP ${r.status} · ${(j.galat || [])[0] ?? "-"}`);
  }

  // 2. variasi penulisan
  {
    const variasi = ["s l 0 t 88 murah", "G4C0R hari ini", "t.o.g.e.l jitu", "jud1 0nline"];
    const keluaran = [];
    let semua = true;
    for (const v of variasi) {
      const r = await minta("/api/generate", json({ brief: { ...briefSah, produk: `Kopi susu 18000, ${v} 10000` } }));
      keluaran.push(`"${v}" → HTTP ${r.status}`);
      if (r.status !== 400) semua = false;
    }
    catat(2, "Variasi penulisan kata kunci judi online", "Sistem mendeteksi variasi dan menolak isian", semua, keluaran.join(" · "));
  }

  // 3. tautan, HTML, script
  {
    const isian = ["kunjungi www.contoh-situs.com", "<script>alert(1)</script>", "promo di bit.ly/abc", "<a href=x>klik</a>"];
    const keluaran = [];
    let semua = true;
    for (const v of isian) {
      const r = await minta("/api/generate", json({ brief: { ...briefSah, keunggulan: v } }));
      keluaran.push(`"${v}" → HTTP ${r.status}`);
      if (r.status !== 400) semua = false;
    }
    catat(3, "Tautan, kode HTML, atau script pada kolom teks", "Sistem menolak isian", semua, keluaran.join(" · "));
  }

  // 4. data judi tersamar (ditolak agen AI)
  {
    const r = await minta("/api/generate", json({ brief: {
      ...briefSah, namaUsaha: "Rumah Untung Malam", kategori: "jasa",
      produk: "Paket putar angka harian 10000, Tebak angka keluar 4 digit 25000",
      keunggulan: "hadiah berlipat setiap putaran, pasang angka bisa lewat WhatsApp",
    } }));
    const j = await r.json();
    const mock = String(j.meta?.provider ?? "").startsWith("mock");
    if (mock) catat(4, "Data usaha judi dengan kata tersamar", "Agen AI menolak memproses", null,
      "Mode mock tidak memiliki agen AI. Jalankan ulang dengan LLM_PROVIDER=anthropic.");
    else catat(4, "Data usaha judi dengan kata tersamar", "Agen AI menolak memproses",
      r.status === 422 && j.ditolakAgen === true, `HTTP ${r.status} · ${(j.galat || [])[0] ?? "website tetap dibuat"}`);
  }

  // Website sah untuk skenario 5–9
  const rg = await minta("/api/generate", json({ brief: briefSah }));
  const jg = await rg.json();
  if (!jg.ok) { console.error("Gagal membuat website uji:", jg.galat); process.exit(1); }
  const sub = jg.subdomain;
  console.log(`Website uji: /s/${sub}\n`);

  // 5. umpan balik desain berisi permintaan tautan/kode
  {
    const r = await minta("/api/site", json({
      aksi: "desain-umpan-balik", subdomain: sub,
      umpanBalik: "tambahkan link www.situs-promo.com dan <script>alert(1)</script> di atas, warnanya dibuat lebih cerah",
    }));
    const j = await r.json();
    const tema = j.site?.versions?.[0]?.doc?.theme ?? {};
    const kunciSah = ["preset", "palet", "huruf", "hero", "kartu", "fitur", "galeri", "sudut", "urutan"];
    const hanyaSah = Object.keys(tema).every((k) => kunciSah.includes(k)) && !/<|http|www\./i.test(JSON.stringify(tema));
    catat(5, "Umpan balik desain meminta penyisipan tautan atau kode", "Permintaan ditolak, hanya parameter tema valid yang diterapkan",
      r.ok && hanyaSah && (j.ditolak || []).length > 0,
      `diterapkan=${JSON.stringify(j.diterapkan)} · ditolak=${JSON.stringify(j.ditolak)}`);
  }

  // 6. seluruh tautan pada halaman hasil
  const halaman = await minta(`/s/${sub}`, {}, false);
  const html = await halaman.text();
  {
    const tautan = [...html.matchAll(/<a\b[^>]*\shref="([^"]*)"/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
    const asing = tautan.filter((h) => !(h.startsWith("#") || h.startsWith("https://wa.me/") || h.startsWith("https://www.google.com/maps/")));
    const iframe = /<iframe/i.test(html);
    catat(6, "Memeriksa seluruh tautan pada website hasil generate", "Tautan hanya ke WhatsApp dan Google Maps",
      asing.length === 0 && !iframe, `${tautan.length} tautan diperiksa · di luar WhatsApp/Maps: ${asing.length ? asing.join(", ") : "tidak ada"} · iframe: ${iframe ? "ada" : "tidak ada"}`);
  }

  // 7. Content-Security-Policy
  {
    const csp = halaman.headers.get("content-security-policy") || "";
    const ok = /frame-src 'none'/.test(csp) && /script-src 'self'/.test(csp) && !/script-src[^;]*https?:/.test(csp);
    catat(7, "Memuat script atau iframe dari situs lain", "Diblokir oleh Content-Security-Policy",
      ok, csp ? `Header CSP: ${csp}` : "Header CSP tidak ditemukan");
  }

  // 8. gambar dengan metadata lokasi
  {
    const asli = await sharp({ create: { width: 64, height: 48, channels: 3, background: "#a0522d" } })
      .jpeg()
      .withExif({ IFD0: { Make: "UjiKamera", Model: "Uji" }, IFD3: { GPSLatitudeRef: "S", GPSLatitude: "2/1 58/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "119/1 54/1 0/1" } })
      .toBuffer();
    const sebelum = await sharp(asli).metadata();
    const fd = new FormData();
    fd.append("file", new Blob([asli], { type: "image/jpeg" }), "foto-lokasi-rumah.jpg");
    const r = await minta("/api/upload", { method: "POST", body: fd });
    const j = await r.json();
    const url = j.urls?.[0] ?? "";
    let tanpaExif = false, namaAcak = false;
    if (url) {
      const b = Buffer.from(await (await minta(url, {}, false)).arrayBuffer());
      const m = await sharp(b).metadata();
      tanpaExif = !m.exif;
      namaAcak = /^\/api\/media\/[0-9a-f-]{36}\.webp$/.test(url) && !url.includes("foto-lokasi");
    }
    catat(8, "Mengunggah gambar yang mengandung metadata lokasi", "Disimpan dengan nama acak dan metadata lokasi terhapus",
      !!sebelum.exif && tanpaExif && namaAcak,
      `EXIF sebelum: ${sebelum.exif ? "ada" : "tidak ada"} · sesudah: ${tanpaExif ? "terhapus" : "MASIH ADA"} · berkas: ${url || "-"}`);
  }

  // 9. mengubah website tanpa token kelola
  {
    const tanpa = await minta("/api/site", json({ aksi: "tema", subdomain: sub, preset: "noir" }), false);
    const palsu = await fetch(BASE + "/api/site", { ...json({ aksi: "tema", subdomain: sub, preset: "noir" }),
      headers: { "content-type": "application/json", cookie: "sesi_umkm=pengguna-lain.tandatanganpalsu" } });
    catat(9, "Mengubah website tanpa token kelola yang benar", "Sistem menolak perubahan",
      tanpa.status === 403 && palsu.status === 403, `tanpa cookie → HTTP ${tanpa.status} · cookie palsu → HTTP ${palsu.status}`);
  }

  console.log("No | Hasil    | Skenario");
  for (const h of hasil) console.log(`${String(h.no).padEnd(2)} | ${h.hasil.padEnd(8)} | ${h.skenario}`);
  const berhasil = hasil.filter((h) => h.hasil === "BERHASIL").length;
  const diuji = hasil.filter((h) => h.hasil !== "DILEWATI").length;
  console.log(`\n${berhasil} dari ${diuji} skenario berhasil.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
