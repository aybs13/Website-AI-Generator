# AI Website Generator for SMEs (UMKM)

Turns a short business form into a ready-to-use **company profile and product catalog website** for Indonesian small businesses (UMKM). An LLM fills a strict, schema-validated content structure, and the app renders it with a library of tested components and design themes.

> Final-year project (Tugas Akhir), S1 Informatics, Universitas Kristen Indonesia Toraja. Full documentation in Bahasa Indonesia is below.

## Highlights

- **Schema-constrained output.** The model never writes HTML or JSX. It only fills a closed JSON structure that is validated with **Zod**, with automatic retry on invalid output. This keeps the output predictable and closes the door on injected scripts.
- **Multiple LLM providers:** OpenAI, Anthropic, any OpenAI-compatible gateway, plus an offline **mock mode** that needs no API key. When a provider fails (quota, no balance, offline), the app falls back to mock mode and labels the result clearly.
- **Ten design themes,** image upload, and live preview of each generated site at `/s/<subdomain>`
- **Security basics:** HMAC-signed `httpOnly` session cookies, sliding-window rate limiting on the generation endpoint
- Draft → published workflow, user dashboard, light and dark mode, GSAP and Three.js animations on the landing page
- Production database design ready in Prisma (PostgreSQL); the default runtime uses JSON file storage so it runs anywhere without setup

## Tech stack

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · Zod · Prisma schema (PostgreSQL) · GSAP · Three.js

## Quick start

```bash
git clone https://github.com/aybs13/Website-AI-Generator.git
cd Website-AI-Generator
npm install
npm run dev   # http://localhost:3000 — runs in mock mode by default
```

Fastest demo: **Mulai Buat Website** → **Isi contoh data** → **Buatkan Website Saya** → **Tayangkan**.

---

# Website Generator UMKM Berbasis AI

Aplikasi Tugas Akhir — **Ayub Rantesalu (NIM 220611226)**
Perancangan dan Pengembangan Website Generator Berbasis *Artificial Intelligence*
untuk Mendukung Digitalisasi UMKM.

---

## 1. Cara menjalankan

Butuh **Node.js 18 ke atas**. Cek dulu dengan `node -v`.

```bash
cd 03-aplikasi
npm install          # sekali saja, sekitar 2–5 menit
npm run dev          # jalankan
```

Buka **http://localhost:3000** di peramban.

Alur demo tercepat: klik **Mulai Buat Website** -> **Isi contoh data** ->
**Buatkan Website Saya** -> **Tayangkan**.

Untuk versi produksi:

```bash
npm run build
npm start
```

---

## 2. Mode mesin AI

Secara bawaan aplikasi berjalan dalam **mode simulasi** (`LLM_PROVIDER=mock`),
sehingga **tidak butuh API key dan tidak butuh internet**. Alur enam langkah,
skema keluaran, validasi Zod, dan mekanisme pengulangan otomatis tetap berjalan
persis seperti rancangan pada Bab III — yang disimulasikan hanyalah panggilan
jaringan ke penyedia model.

Untuk memakai model sungguhan, buka berkas `.env.local` lalu isi salah satu:

```env
# pilihan 1 — BazaarLink (satu kunci, banyak model)
LLM_PROVIDER=bazaarlink
BAZAARLINK_API_KEY=sk-bl-xxxxxxxx
BAZAARLINK_MODEL=auto:free

# pilihan 2 — OpenAI langsung
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-xxxxxxxx
OPENAI_MODEL=gpt-4o-mini

# pilihan 3 — Anthropic langsung
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
```

BazaarLink memakai format yang sama dengan OpenAI, sehingga ditangani klien
yang sama di `src/lib/generator.ts`. Gerbang API lain yang OpenAI-compatible
juga bisa dipakai dengan `LLM_PROVIDER=openai-compatible` ditambah
`OPENAI_BASE_URL`. Model yang tersedia di BazaarLink antara lain
`anthropic/claude-sonnet-4.6`, `openai/gpt-4o`, `google/gemini-2.5-flash`,
`deepseek/deepseek-v4-pro`, dan `qwen/qwen3.8-max` — semuanya berbayar dan
memerlukan saldo.

**Model gratis.** Isi `BAZAARLINK_MODEL=auto:free` agar sistem otomatis memilih
model gratis yang sedang tersedia, tanpa perlu mengisi saldo. Model gratisnya
saat ini `qwen/qwen3.7-flash`, dengan kuota 10 permintaan per menit dan 50 per
hari. Untuk keperluan pengujian Tugas Akhir kuota ini lebih dari cukup: satu
website memakai satu sampai tiga permintaan. Bila memakai model berbayar tanpa
saldo, sistem akan menampilkan galat 402 beserta saran perbaikannya.

**Mode cadangan.** Bila penyedia gagal dipakai — saldo habis, kuota terlampaui,
atau internet mati — sistem otomatis beralih ke generator simulasi supaya
proses tetap selesai. Peralihan ini **selalu ditandai terbuka** pada panel
Proses dan pada kolom Provider, tertulis `bazaarlink → mock (cadangan)`,
sehingga tidak mungkin disalahartikan sebagai keluaran model sungguhan. Isi
`LLM_FALLBACK_MOCK=0` bila kamu ingin perilaku ini dimatikan.

Perilaku ini penting untuk sidang: seburuk apa pun kondisi jaringan di ruang
sidang, demonstrasimu tetap berjalan sampai selesai, dan kamu tetap jujur
menyebut mana yang berasal dari model sungguhan.

Jalankan ulang `npm run dev` setelah mengubah `.env.local`. Tidak ada baris kode
yang perlu diubah. Panel **Proses** akan menampilkan nama provider dan model yang
sedang dipakai, jadi kamu bisa membuktikan di depan penguji bahwa sistem benar
benar memanggil model, bukan simulasi.

Catatan teknis: tidak semua model mendukung parameter `response_format`. Karena
itu klien mengirim permintaan pertama dengan mode JSON, dan bila ditolak dengan
galat 4xx, permintaan diulang tanpa parameter tersebut. Keluaran tetap aman
karena masih melewati pembersihan pagar kode dan validasi skema.

**Keamanan kunci API.** Berkas `.env.local` sudah masuk `.gitignore` sehingga
tidak akan ikut terunggah ke GitHub. Jangan pernah menempelkan kunci ke dalam
kode, ke laporan, ke lampiran, atau ke tangkapan layar. Kalau kunci pernah
terlanjur tersebar, cabut dan buat yang baru di https://bazaarlink.ai/keys.

Kunci API hanya dibaca di sisi peladen (`src/lib/generator.ts`) dan tidak
pernah dikirim ke peramban — ini memenuhi kebutuhan non-fungsional KNF-06.

---

## 3. Tema desain dan gambar

### Sepuluh tema siap pakai

Mesin AI hanya **memilih id tema**; seluruh nilai warna, tipografi, radius, dan
gaya tata letak berasal dari tabel di `src/lib/themes.ts`. Inilah yang menjaga
konsistensi visual dan membuat tata letak mustahil rusak meski keluaran model
bervariasi. Pengguna bebas mengganti tema kapan saja lewat panel **Desain**
tanpa membangkitkan ulang tulisan maupun foto.

| id | Nama | Karakter |
|---|---|---|
| `editorial` | Editorial Mewah | Serif besar, banyak ruang kosong, kesan majalah premium |
| `monokrom` | Minimalis Monokrom | Hitam putih, garis tegas, grid rapi |
| `botani` | Botani | Hijau tua dan gading, untuk produk alami |
| `terakota` | Terakota | Tanah liat hangat, untuk kerajinan |
| `noir` | Noir | Latar gelap dengan aksen emas, berkesan eksklusif |
| `samudra` | Samudra | Biru kehijauan yang bersih dan menenangkan |
| `pastel` | Pastel Lembut | Warna lembut, sudut membulat, ramah |
| `denim` | Denim Klasik | Navy dan putih gading, rapi dan terpercaya |
| `mocha` | Mocha | Cokelat kopi hangat, untuk kafe dan kuliner |
| `safir` | Safir | Ungu safir modern, untuk fesyen |

Tema bawaan disarankan otomatis menurut bidang usaha (lihat `SARAN_TEMA`),
tetapi keputusan akhir tetap di tangan pengguna.

### Unggah gambar

Tiga tempat gambar tersedia: **foto utama (hero)**, **foto tiap produk**, dan
**galeri** (maksimal 12 foto). Format yang diterima JPG, PNG, WebP, dan AVIF,
maksimal 5 MB per berkas.

Hal penting yang perlu kamu jelaskan saat sidang: **gambar tidak dibangkitkan
maupun dipilih oleh model**. Model hanya menghasilkan struktur dan teks. Berkas
gambar diunggah pengguna, disimpan sistem, lalu **disuntikkan ke dokumen setelah
validasi skema selesai** (lihat `generateSite()` di `src/lib/generator.ts`).
Pemisahan ini penting karena menjaga keluaran model tetap murni data teks yang
dapat divalidasi.

Alur teknisnya:

1. Berkas dikirim ke `POST /api/upload` (`src/app/api/upload/route.ts`).
2. Tipe MIME dan ukuran divalidasi; nama berkas dibangkitkan sistem memakai UUID
   sehingga nama asli dari pengguna tidak pernah dipakai — ini menutup celah
   *path traversal* (kebutuhan non-fungsional KNF-07).
3. Berkas disimpan di `data/uploads/`, lalu disajikan lewat
   `GET /api/media/<nama>`. Folder `public` sengaja tidak dipakai karena Next.js
   memetakan isinya saat peladen dijalankan, sehingga berkas yang diunggah
   setelah itu tidak akan terbaca.


---

## 4. Struktur berkas

```
03-aplikasi/
├── prisma/schema.prisma           Rancangan basis data (Tabel 3.6)
├── src/
│   ├── lib/
│   │   ├── themes.ts              Sepuluh preset tema desain
│   │   ├── schema.ts              Skema keluaran (Zod) — inti kontribusi TA
│   │   ├── prompt.ts              Penyusunan prompt berlapis + prompt perbaikan
│   │   ├── generator.ts           Pipeline 6 langkah + retry maksimal 3x
│   │   ├── mock.ts                Generator simulasi (mode tanpa API key)
│   │   └── store.ts               Penyimpanan JSON (pengganti PostgreSQL)
│   ├── components/
│   │   ├── SiteRenderer.tsx       Langkah 5: pemetaan data -> komponen React
│   │   └── Wizard.tsx             Antarmuka tiga langkah
│   └── app/
│       ├── page.tsx               Beranda
│       ├── buat/page.tsx          Halaman pembuatan
│       ├── dashboard/page.tsx     Dasbor
│       ├── s/[subdomain]/page.tsx Halaman website hasil (ISR)
│       └── api/
│           ├── generate/          Pipeline generasi
│           ├── site/              Tayangkan, pulihkan versi, ganti tema, simpan media
│           ├── upload/            Unggah gambar (validasi tipe & ukuran)
│           └── media/[nama]/      Penyajian gambar hasil unggahan
└── data/
    ├── db.json                    Dibuat otomatis saat pertama kali dipakai
    └── uploads/                   Gambar yang diunggah pengguna
```

---

## 5. Peta kode ke isi laporan

| Bagian laporan | Berkas |
|---|---|
| Subbab 2.2.6 — *schema-constrained output* | `src/lib/schema.ts` |
| Subbab 3.6.1 — arsitektur empat lapisan | seluruh `src/lib` + `src/app` |
| Subbab 3.6.2 — enam langkah mesin generator | `src/lib/generator.ts` |
| Subbab 3.6.3 — rancangan basis data | `prisma/schema.prisma`, `src/lib/store.ts` |
| Tabel 3.3 — kebutuhan fungsional KF-01…KF-12 | lihat komentar di tiap berkas |
| Subbab 4.2.2 — implementasi mesin generator | `src/lib/generator.ts`, `src/lib/mock.ts` |
| Subbab 2.2.4 — token desain Tailwind menjaga konsistensi | `src/lib/themes.ts` |
| KNF-07 — validasi & sanitasi masukan | `src/app/api/upload/route.ts` |
| Gambar L.4 — alur kerja generator | panel "Proses" di halaman `/buat` |

---

## 6. Catatan penting untuk sidang

**Yang sudah nyata dan bisa ditunjukkan:**
alur enam langkah, skema keluaran tertutup, validasi Zod, pengulangan otomatis
saat keluaran tidak sesuai skema, pemetaan ke komponen React, riwayat versi,
penayangan per subdomain, metadata SEO, dan tombol pesan WhatsApp.

**Yang perlu kamu kerjakan sendiri sebelum mengumpulkan laporan:**

1. **Angka-angka di Bab IV masih contoh format.** Skor SUS 81,63, Lighthouse 95,
   durasi 38,4 detik, dan tabel black-box harus diganti dengan hasil pengukuran
   yang benar-benar kamu lakukan. Struktur tabel dan rumusnya sudah benar,
   tinggal diisi data asli.
2. **Pengujian SUS** perlu 20 responden nyata. Kuesionernya sudah tersedia pada
   Lampiran L.9.
3. **Pengujian Lighthouse**: jalankan `npm run build && npm start`, buka
   halaman `/s/<subdomain>` di Chrome, tekan F12 -> tab **Lighthouse** ->
   pilih *Mobile* -> **Analyze page load**. Catat skornya ke Tabel 4.8.
4. **Autentikasi (KF-01)** belum diimplementasikan penuh; rancangannya sudah ada
   di `prisma/schema.prisma` dan disebut pada Tabel 3.5 sebagai NextAuth.
   Sebutkan ini sebagai batasan bila ditanya penguji — jangan diklaim selesai.
5. **Basis data**: runtime memakai berkas JSON agar mudah dijalankan.
   Bila penguji menanyakan PostgreSQL, tunjukkan `prisma/schema.prisma`
   sebagai rancangan produksinya.

---

## 7. Alamat website hasil dan penerbitan

Selama `NEXT_PUBLIC_DOMAIN_PUBLIK` belum diisi, website yang dihasilkan
bersifat **pratinjau lokal**: dapat dibuka di `/s/<subdomain>` pada komputer
tempat aplikasi berjalan, dan antarmuka menandainya secara terbuka. Website
tersebut belum terbit ke internet dan belum memiliki domain.

Mekanismenya sendiri sudah ada. `src/middleware.ts` membaca header `Host`,
mengambil label subdomain, lalu memetakannya ke `/s/<subdomain>` dengan
*rewrite* — sehingga alamat pada bilah peramban tetap berupa subdomain. Nama
`www`, `app`, `admin`, `api`, `mail`, `cdn`, dan `static` dicadangkan dan tidak
dipetakan ke website pengguna.

Yang diperlukan agar benar-benar publik:

1. Aplikasi dijalankan pada peladen yang menyala terus (VPS dianjurkan, karena
   aplikasi ini menulis berkas ke disk).
2. Domain dibeli dan data DNS wildcard `*` diarahkan ke peladen tersebut.
3. Sertifikat TLS wildcard dipasang.
4. `NEXT_PUBLIC_DOMAIN_PUBLIK` diisi dengan domain induk.

Langkah rincinya, termasuk perbandingan VPS dengan platform tanpa peladen serta
perkiraan biayanya, ada pada **PANDUAN-DEPLOY.md**.

---

## 8. Menyalin proyek ini ke komputer lain

Repositori ini **tidak menyertakan** `node_modules`, berkas `.env.local`, dan
data runtime — ketiganya sengaja dikecualikan lewat `.gitignore`. Setelah
mengunduh atau menggandakan repositori:

```bash
cd 03-aplikasi
npm install                 # sekitar 2-5 menit
cp .env.example .env.local  # lalu sunting isinya
npm run dev
```

Isi minimal `.env.local` agar aplikasi dapat langsung dicoba tanpa kunci API:

```
LLM_PROVIDER=mock
SESSION_SECRET=<nilai acak yang panjang>
```

Kunci API sungguhan **hanya** ditulis di `.env.local`, tidak pernah di
`.env.example` maupun di berkas lain yang ikut dikomit.

---

## 9. Jawaban untuk pertanyaan penguji yang mungkin muncul

**"Apa bedanya ini dengan Wix atau template biasa?"**
Pada *website builder* biasa, pengguna tetap harus menyusun struktur halaman dan
menulis sendiri isinya. Di sistem ini, struktur halaman dan seluruh teks
pemasaran dibangkitkan dari satu deskripsi bahasa alami. Selain itu sistem ini
dilokalkan untuk UMKM Indonesia: bahasa Indonesia, harga rupiah, dan WhatsApp
sebagai kanal transaksi utama.

**"Kenapa model tidak diminta langsung menulis HTML saja?"**
Karena keluaran model bersifat probabilistik. Bila model menulis HTML, satu
kesalahan kecil membuat tata letak rusak, dan ada risiko keamanan berupa
penyisipan skrip. Dengan membatasi keluaran pada skema JSON tertutup, keluaran
dapat divalidasi secara programatik, dan seluruh penanda HTML berasal dari
komponen yang sudah teruji.

**"Gambarnya dibuat AI juga?"**
Tidak. Model hanya menghasilkan struktur dan teks. Seluruh foto diunggah sendiri
oleh pelaku UMKM dan disuntikkan sistem setelah keluaran model lolos validasi
skema. Ini disengaja: keluaran model dijaga tetap berupa data teks yang bisa
divalidasi, sementara aset biner ditangani jalur terpisah yang punya
validasinya sendiri.

**"Kenapa temanya dibuat sepuluh preset, bukan dibebaskan ke AI?"**
Kalau model bebas menentukan warna dan ukuran huruf, hasilnya tidak konsisten
dan berpotensi merusak keterbacaan maupun kontras. Dengan preset, model hanya
memilih satu dari sepuluh id yang tervalidasi, sedangkan seluruh nilai desain
berasal dari tabel yang sudah diuji. Pengguna juga bisa menggantinya sendiri
tanpa membangkitkan ulang konten.

**"Bagaimana kalau AI-nya menghasilkan sesuatu yang salah?"**
Ada tiga lapis pengaman: pembatasan skema, validasi Zod, dan pengulangan
otomatis maksimal tiga kali dengan pesan kesalahan dikirim balik sebagai
konteks perbaikan. Bila tetap gagal, sistem menampilkan pesan galat dan tidak
merender apa pun. Demo di halaman `/buat` sengaja membuat percobaan pertama
gagal supaya mekanisme ini terlihat.

---

## Pembaruan pasca seminar proposal (Desember 2026)

Disesuaikan dengan proposal revisi pasca sempro (17 Desember 2026).

| Bagian proposal | Implementasi |
|---|---|
| 2.2.10 Writing and review agent | `src/lib/generator.ts`: agen penulis (Claude Haiku 5.5) menyusun JSON, agen peninjau (Claude Haiku 4.5) menilai kesesuaian, bahasa, kelengkapan, panjang (skor 1–5, layak bila semua ≥ 4). Bila belum layak, penulis merevisi paling banyak 2 kali, lalu draf terakhir divalidasi struktur dan keamanannya. Model diatur lewat `ANTHROPIC_MODEL_PENULIS` dan `ANTHROPIC_MODEL_PENINJAU`. |
| 2.2.8 Penyesuaian desain berbasis umpan balik | `src/lib/desain.ts`, `src/components/PanelDesain.tsx`: umpan balik bahasa alami (diterjemahkan Claude jadi parameter tema), tombol desain alternatif, pengaturan manual (palet, huruf, posisi judul, kartu, keunggulan, galeri, sudut, urutan bagian), riwayat versi dan pemulihan, penghitung putaran desain. Parameter divalidasi terhadap daftar nilai di `src/lib/themes.ts`. |
| 2.2.9 Keamanan website hasil generate | `src/lib/keamanan.ts`: filter kata kunci judi online beserta variasinya (angka pengganti huruf, huruf dipisah spasi/titik), penolakan URL dan HTML pada semua kolom teks, pemeriksaan ulang konten hasil AI dan hasil edit manual. Agen penulis diinstruksikan menolak data usaha perjudian. CSP di `next.config.mjs`. Gambar disimpan ulang dengan nama UUID tanpa metadata EXIF. Subdomain diberi akhiran acak; perubahan hanya dengan cookie sesi bertanda tangan (token kelola). |
| 2.2.20 & Tabel 3.1 Pengujian | `node scripts/uji-keamanan.mjs` menjalankan 9 skenario Tabel 3.1. `node scripts/uji-generate.mjs 30` mengukur tingkat keberhasilan generate, rata-rata waktu proses, revisi, dan skor; hasil CSV di `hasil-uji/`. Jalankan saat `npm run dev` aktif. |
