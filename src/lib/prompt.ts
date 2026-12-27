import type { Brief } from "./schema";
import { SECTION_TYPES } from "./schema";
import { THEMES, THEME_IDS } from "./themes";

/**
 * Penyusunan prompt BERLAPIS (Subbab 2.2.6 & 3.6.2):
 *   lapis 1 - role prompting        : menetapkan peran model
 *   lapis 2 - batasan skema keluaran : membatasi bentuk jawaban
 *   lapis 3 - few-shot               : satu contoh pasangan masukan-keluaran
 *   lapis 4 - data pengguna          : brief hasil formulir terpandu
 */

export const SYSTEM_PROMPT = `Kamu adalah perancang web profesional yang khusus menangani UMKM Indonesia.

TUGAS
Ubah deskripsi usaha berbahasa Indonesia menjadi SATU objek JSON yang mendeskripsikan
struktur dan konten sebuah website profil serta katalog produk.

ATURAN MUTLAK
1. Jawab HANYA dengan JSON valid. Tanpa penjelasan, tanpa pagar kode, tanpa komentar.
2. DILARANG menghasilkan HTML, JSX, CSS, atau kode apa pun.
3. Nilai "type" pada setiap elemen "sections" HARUS salah satu dari: ${SECTION_TYPES.join(", ")}.
   Nilai di luar daftar tersebut akan ditolak sistem.
4. Bagian pertama wajib "hero" dan bagian terakhir wajib "footer".
5. Seluruh teks memakai bahasa Indonesia yang wajar, hangat, dan tidak berlebihan.
   Hindari kata "revolusioner", "terbaik di dunia", "solusi terdepan".
6. Harga adalah bilangan bulat rupiah tanpa titik dan tanpa simbol.
7. Nomor WhatsApp ditulis format internasional tanpa tanda plus, contoh 6281234567890.
8. "theme.preset" HARUS salah satu id berikut, pilih yang paling cocok dengan
   karakter usaha:
${THEME_IDS.map((id) => `   - ${id}: ${THEMES[id].deskripsi}`).join("\n")}
9. JANGAN mengisi atribut gambar apa pun. Aset gambar diunggah sendiri oleh
   pengguna dan disuntikkan sistem setelah keluaranmu divalidasi.
10. Sertakan bagian "galeri" bila usaha tersebut layak ditampilkan secara visual
   (kuliner, fesyen, kerajinan, pertanian). Untuk usaha jasa, bagian ini opsional.
11. Gunakan HANYA fakta yang ada pada data pengguna. DILARANG menambahkan klaim
   yang tidak disebut, misalnya jangkauan pengiriman, bahan, lama pengerjaan,
   tahun berdiri, penghargaan, sertifikat, garansi, jumlah pelanggan, atau angka.
   Boleh merangkai ulang kalimat, tetapi tidak boleh menambah isi.
12. DILARANG membuat bagian "testimoni". Ulasan pelanggan tidak boleh dikarang;
   sistem tidak memiliki data testimoni asli.
13. Jangan memakai tanda pisah panjang (—). Gunakan koma, titik dua, atau titik.
   Format "meta.judul": "Nama Usaha: frasa singkat".
14. DILARANG menulis tautan, alamat situs, kode HTML, atau script di teks mana pun.
15. KEAMANAN: bila data usaha mengarah pada perjudian (termasuk judi online, slot,
   togel, taruhan, meskipun ditulis tersamar atau dengan kata kiasan) atau aktivitas
   ilegal lainnya, JANGAN membuat website. Jawab hanya dengan:
   {"ditolak": true, "alasan": "<alasan singkat>"}

GAYA PENULISAN
Tulis seperti pemilik usaha yang jujur menjelaskan dagangannya kepada tetangga:
kalimat pendek, konkret, tanpa jargon pemasaran.`;

export const CONTOH_FEW_SHOT = `CONTOH MASUKAN
{"namaUsaha":"Batik Sekar Ayu","kategori":"fesyen","produk":"Batik tulis katun 350000, Outer batik 220000","keunggulan":"batik tulis asli, pewarna alami","wilayah":"Yogyakarta","whatsapp":"6281200000000"}

CONTOH KELUARAN
{"meta":{"judul":"Batik Sekar Ayu: Batik Tulis Pewarna Alami","deskripsi":"Batik tulis asli dengan pewarna alami dari Yogyakarta. Tersedia batik tulis katun dan outer batik."},"theme":{"preset":"safir"},"sections":[{"type":"hero","props":{"judul":"Batik Sekar Ayu","tagline":"Batik tulis, bukan cetakan","sub":"Batik tulis asli dengan pewarna alami dari Yogyakarta. Pesan langsung lewat WhatsApp.","cta":"Pesan lewat WhatsApp"}},{"type":"tentang","props":{"judul":"Tentang Batik Sekar Ayu","teks":"Batik Sekar Ayu adalah usaha batik di Yogyakarta. Kami membuat batik tulis asli, bukan batik cetak, dan memakai pewarna alami."}},{"type":"produk","props":{"judul":"Koleksi Kami","lead":"Pilihan batik tulis dan outer dari Batik Sekar Ayu."}},{"type":"keunggulan","props":{"judul":"Kenapa Memilih Kami","items":[{"judul":"Batik Tulis Asli","teks":"Setiap kain adalah batik tulis, bukan batik cetak."},{"judul":"Pewarna Alami","teks":"Warna kain berasal dari pewarna alami."},{"judul":"Dari Yogyakarta","teks":"Dibuat dan dijual langsung dari Yogyakarta."}]}},{"type":"galeri","props":{"judul":"Galeri Koleksi","lead":"Beberapa potret koleksi batik kami."}},{"type":"kontak","props":{"judul":"Siap Pesan?","teks":"Klik tombol di bawah, pesanan langsung masuk ke WhatsApp kami.","cta":"Pesan lewat WhatsApp"}},{"type":"footer","props":{"teks":"© 2026 Batik Sekar Ayu, Yogyakarta"}}],"produk":[{"nama":"Batik Tulis Katun","harga":350000,"urutan":1},{"nama":"Outer Batik","harga":220000,"urutan":2}],"kontak":{"whatsapp":"6281200000000"},"media":{"galeri":[]}}`;

export function userPrompt(brief: Brief): string {
  return `${CONTOH_FEW_SHOT}

MASUKAN SEKARANG
${JSON.stringify({
    namaUsaha: brief.namaUsaha,
    kategori: brief.kategori,
    ...(brief.daftarProduk?.length
      ? { daftarProduk: brief.daftarProduk.map((p) => ({ nama: p.nama, harga: p.harga, keterangan: p.deskripsi || undefined })) }
      : { produk: brief.produk }),
    keunggulan: brief.keunggulan,
    wilayah: brief.wilayah,
    whatsapp: normalisasiWa(brief.whatsapp),
  })}
${brief.daftarProduk?.length ? `
Untuk "produk": pakai nama dan harga PERSIS seperti daftarProduk, urutannya sama.
Isi "deskripsi" setiap produk (maksimal 160 karakter) hanya dari keterangan yang
diberikan pengguna dan nama produknya. Jangan mengarang bahan, ukuran, atau klaim.
` : ""}
Jawab hanya dengan JSON.`;
}

/** Prompt perbaikan: galat validasi dikirim balik sebagai konteks (Subbab 3.6.2 langkah 4). */
export function repairPrompt(galat: string[], keluaranSebelumnya: string): string {
  return `Keluaran JSON sebelumnya DITOLAK oleh validator skema karena kesalahan berikut:
${galat.map((g) => "- " + g).join("\n")}

Keluaran yang ditolak:
${keluaranSebelumnya.slice(0, 1500)}

Perbaiki dan kirim ulang HANYA JSON yang valid. Jangan menambah atribut atau
nilai "type" di luar skema yang telah ditetapkan.`;
}

export function normalisasiWa(no: string): string {
  const d = String(no).replace(/\D/g, "");
  return d.startsWith("0") ? "62" + d.slice(1) : d.startsWith("62") ? d : "62" + d;
}

/** Hash sederhana untuk mencatat prompt pada tabel site_versions. */
export function promptHash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16).padStart(8, "0");
}


/* ============================================================================
 *  AGEN PENINJAU  (Subbab 2.2.10 — Writing and Review Agent)
 * ----------------------------------------------------------------------------
 *  Agen peninjau memakai model yang berbeda dari agen penulis agar penilaian
 *  tidak terpengaruh self-preference bias. Penilaian memakai empat kriteria:
 *  kesesuaian dengan data usaha, kualitas bahasa, kelengkapan, panjang teks.
 * ============================================================================ */

export const KRITERIA_TINJAUAN = ["kesesuaian", "bahasa", "kelengkapan", "panjang"] as const;
export const AMBANG_LAYAK = 4;

export const REVIEW_SYSTEM_PROMPT = `Kamu adalah editor konten website UMKM Indonesia yang teliti.

TUGAS
Nilai draf konten website (format JSON) terhadap data usaha asli, lalu putuskan
apakah draf sudah layak ditampilkan kepada pemilik usaha.

KRITERIA (skor 1-5 untuk masing-masing)
1. kesesuaian : semua isi sesuai data usaha. Tidak ada klaim, angka, tahun,
   penghargaan, bahan, atau layanan yang tidak disebut pada data usaha.
2. bahasa     : bahasa Indonesia baku yang wajar, ejaan benar, tidak berlebihan,
   tanpa jargon pemasaran kosong.
3. kelengkapan: profil usaha, slogan (tagline), keunggulan, setiap produk pada data
   usaha, dan ajakan bertindak (CTA) tersedia.
4. panjang    : teks tidak terlalu pendek sehingga kosong makna, dan tidak bertele-tele.

ATURAN
- Draf LAYAK bila semua skor >= ${AMBANG_LAYAK}.
- Bila tidak layak, tulis catatan perbaikan yang spesifik dan bisa langsung
  dikerjakan (sebut bagian dan apa yang harus diubah). Maksimal 5 catatan.
- Jawab HANYA dengan JSON valid, tanpa penjelasan dan tanpa pagar kode:
{"skor":{"kesesuaian":5,"bahasa":5,"kelengkapan":5,"panjang":5},"layak":true,"catatan":[]}`;

export function reviewPrompt(brief: Brief, draf: unknown): string {
  return `DATA USAHA ASLI
${JSON.stringify({
    namaUsaha: brief.namaUsaha, kategori: brief.kategori,
    produk: brief.daftarProduk?.length ? brief.daftarProduk : brief.produk,
    keunggulan: brief.keunggulan, wilayah: brief.wilayah,
  })}

DRAF KONTEN
${JSON.stringify({ meta: (draf as any)?.meta, sections: (draf as any)?.sections, produk: (draf as any)?.produk })}

Nilai draf di atas. Jawab hanya dengan JSON.`;
}

/** Prompt revisi: catatan agen peninjau dikirim balik kepada agen penulis. */
export function revisiPrompt(catatan: string[], draf: unknown): string {
  return `Draf JSON sebelumnya DINILAI BELUM LAYAK oleh agen peninjau dengan catatan:
${catatan.map((c) => "- " + c).join("\n")}

Draf sebelumnya:
${JSON.stringify(draf).slice(0, 3500)}

Perbaiki draf sesuai catatan. Tetap patuhi seluruh ATURAN MUTLAK dan skema yang sama.
Kirim ulang HANYA JSON lengkap yang sudah diperbaiki.`;
}

/* ============================================================================
 *  PENERJEMAH UMPAN BALIK DESAIN  (Subbab 2.2.8 butir a)
 * ============================================================================ */

export function desainSystemPrompt(daftar: string): string {
  return `Kamu adalah asisten desain website UMKM. Pengguna menulis umpan balik tentang
tampilan websitenya dalam bahasa sehari-hari. Terjemahkan umpan balik itu menjadi
PERUBAHAN parameter tema.

PARAMETER DAN NILAI YANG DIIZINKAN
${daftar}

ATURAN
- Jawab HANYA dengan JSON: {"ubah": {<parameter>: <nilai>}, "penjelasan": "<1 kalimat>"}
- Isi "ubah" hanya dengan parameter yang memang perlu diubah, memakai nilai dari daftar.
- Kamu TIDAK bisa mengubah teks, gambar, menambah tautan, HTML, CSS, script, atau
  iframe. Bila pengguna meminta hal tersebut, abaikan bagian itu dan jelaskan pada
  "penjelasan" bahwa permintaan itu tidak dapat dilakukan.
- Bila umpan balik tidak berkaitan dengan tampilan, kembalikan "ubah": {}.`;
}

export function desainUserPrompt(paramSekarang: unknown, umpanBalik: string): string {
  return `PARAMETER SAAT INI
${JSON.stringify(paramSekarang)}

UMPAN BALIK PENGGUNA
${JSON.stringify(umpanBalik)}

Jawab hanya dengan JSON.`;
}
