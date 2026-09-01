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

GAYA PENULISAN
Tulis seperti pemilik usaha yang jujur menjelaskan dagangannya kepada tetangga:
kalimat pendek, konkret, tanpa jargon pemasaran.`;

export const CONTOH_FEW_SHOT = `CONTOH MASUKAN
{"namaUsaha":"Batik Sekar Ayu","kategori":"fesyen","produk":"Batik tulis katun 350000, Outer batik 220000","keunggulan":"batik tulis asli, pewarna alami","wilayah":"Yogyakarta","whatsapp":"6281200000000"}

CONTOH KELUARAN
{"meta":{"judul":"Batik Sekar Ayu — Batik Tulis Pewarna Alami","deskripsi":"Batik tulis asli dengan pewarna alami dari Yogyakarta. Dikerjakan tangan, dikirim ke seluruh Indonesia."},"theme":{"preset":"safir"},"sections":[{"type":"hero","props":{"judul":"Batik Sekar Ayu","tagline":"Batik tulis, bukan cetakan","sub":"Setiap helai dikerjakan tangan dengan pewarna alami. Melayani Yogyakarta dan pengiriman ke seluruh Indonesia.","cta":"Pesan lewat WhatsApp"}},{"type":"tentang","props":{"judul":"Tentang Batik Sekar Ayu","teks":"Kami membatik dengan canting, bukan cap. Pewarnanya dari indigo dan kulit kayu, sehingga warnanya lembut dan aman di kulit. Satu kain bisa memakan waktu dua minggu."}},{"type":"produk","props":{"judul":"Koleksi Kami","lead":"Pilihan yang paling sering dicari pelanggan."}},{"type":"keunggulan","props":{"judul":"Kenapa Memilih Kami","items":[{"judul":"Batik Tulis Asli","teks":"Dikerjakan dengan canting, bukan cap atau printing."},{"judul":"Pewarna Alami","teks":"Dari indigo dan kulit kayu, aman di kulit."},{"judul":"Bisa Custom","teks":"Motif dan ukuran dapat disesuaikan."}]}},{"type":"testimoni","props":{"judul":"Kata Pelanggan","teks":"Kainnya halus dan warnanya tidak luntur setelah beberapa kali cuci.","oleh":"Ratna, pelanggan"}},{"type":"galeri","props":{"judul":"Galeri Koleksi","lead":"Beberapa potret koleksi dan detail jahitan kami."}},{"type":"kontak","props":{"judul":"Siap Pesan?","teks":"Klik tombol di bawah, pesanan langsung masuk ke WhatsApp kami.","cta":"Pesan Sekarang"}},{"type":"footer","props":{"teks":"© 2026 Batik Sekar Ayu — Yogyakarta"}}],"produk":[{"nama":"Batik Tulis Katun","harga":350000,"urutan":1},{"nama":"Outer Batik","harga":220000,"urutan":2}],"kontak":{"whatsapp":"6281200000000"},"media":{"galeri":[]}}`;

export function userPrompt(brief: Brief): string {
  return `${CONTOH_FEW_SHOT}

MASUKAN SEKARANG
${JSON.stringify({
    namaUsaha: brief.namaUsaha,
    kategori: brief.kategori,
    produk: brief.produk,
    keunggulan: brief.keunggulan,
    wilayah: brief.wilayah,
    whatsapp: normalisasiWa(brief.whatsapp),
  })}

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
