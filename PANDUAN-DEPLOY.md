# Panduan Penerbitan: Domain, Deploy, dan Subdomain

Dokumen ini menjelaskan apa yang perlu dilakukan agar website hasil generate
benar-benar dapat dibuka orang lain dari internet. Selama langkah-langkah di
sini belum dijalankan, aplikasi tetap berfungsi penuh — hanya saja website yang
dihasilkan bersifat **pratinjau lokal**, dan antarmuka aplikasi sudah mengatakan
hal itu secara terbuka.

---

## 1. Keadaan sekarang

| Hal | Status |
| --- | --- |
| Aplikasi generator | Berjalan di `localhost` melalui `npm run dev` / `npm start` |
| Website hasil | Disimpan sebagai JSON di folder `data/`, dirender di `/s/<subdomain>` |
| Tombol **Tayangkan** | Mengubah status dari `draft` menjadi `published` di data lokal |
| Domain | Belum ada |
| Dapat diakses publik | Belum |

Perlu ditegaskan: tombol *Tayangkan* **tidak** mengirim apa pun ke internet.
Fungsinya menandai bahwa sebuah versi sudah disetujui pemiliknya untuk
ditampilkan. Penerbitan ke internet adalah urusan infrastruktur, bukan urusan
kode aplikasi.

---

## 2. Tiga lapis yang dibutuhkan

### Lapis 1 — Peladen (hosting)

Aplikasi harus berjalan pada mesin yang menyala terus dan punya alamat IP
publik. Dua pilihan yang masuk akal:

**a. VPS (dianjurkan untuk sistem ini)**

Contoh penyedia lokal: Niagahoster, IDCloudHost, Biznet Gio. Spesifikasi 1 vCPU
/ 1 GB RAM sudah cukup. Kisaran Rp 40.000–80.000 per bulan.

```bash
# di VPS
git clone <repo> && cd 03-aplikasi
npm ci
npm run build
npm start          # jalankan di balik pm2 atau systemd agar tetap hidup
```

Alasan VPS lebih cocok: aplikasi ini menulis berkas ke disk — data website di
`data/` dan gambar unggahan di `data/uploads/`. VPS punya disk permanen.

**b. Vercel**

Lebih mudah dipasang, tetapi **ada satu masalah yang harus diselesaikan lebih
dulu**: sistem berkas Vercel bersifat sementara. Setiap kali fungsi dijalankan
ulang, isi `data/` hilang. Untuk memakai Vercel, penyimpanan harus dipindah ke
layanan luar terlebih dahulu:

- data website → Vercel KV, Postgres, atau Supabase
- gambar unggahan → Vercel Blob, Cloudflare R2, atau S3

Ini pekerjaan tambahan yang cukup berarti — mengubah `src/lib/store.ts` dan
`src/app/api/upload/route.ts`. Kalau tujuannya sekadar bisa didemokan saat
sidang, VPS jauh lebih cepat.

### Lapis 2 — Domain

Beli satu domain, lalu arahkan ke IP peladen.

| Jenis | Kisaran harga per tahun |
| --- | --- |
| `.my.id` | Rp 15.000 – 30.000 |
| `.com` | Rp 150.000 – 200.000 |
| `.id` | Rp 200.000 – 300.000 |

Untuk Tugas Akhir, `.my.id` sudah lebih dari cukup.

### Lapis 3 — DNS wildcard dan TLS

Agar **setiap** website hasil punya subdomainnya sendiri, diperlukan data DNS
wildcard:

```
A       @        <IP peladen>
A       *        <IP peladen>
```

Tanda `*` berarti `apa-pun.domainmu.my.id` ikut menunjuk ke peladen yang sama.
Tanpa ini, hanya domain induk yang dapat dibuka.

Sertifikat TLS juga harus wildcard, karena sertifikat biasa hanya berlaku untuk
satu nama. Dengan Certbot dan verifikasi DNS:

```bash
sudo certbot certonly --manual --preferred-challenges dns \
  -d domainmu.my.id -d '*.domainmu.my.id'
```

---

## 3. Konfigurasi di sisi aplikasi

Setelah domain siap, isi satu variabel pada `.env.local` di peladen:

```
NEXT_PUBLIC_DOMAIN_PUBLIK=domainmu.my.id
```

Yang berubah begitu variabel ini terisi:

1. `src/middleware.ts` mulai memetakan `<subdomain>.domainmu.my.id` ke rute
   `/s/<subdomain>` menggunakan *rewrite* — alamat pada bilah peramban tetap
   berupa subdomain, sedangkan yang dijalankan di peladen adalah halaman yang
   sama seperti sebelumnya.
2. Wizard dan dasbor berhenti menampilkan penanda "pratinjau lokal" dan mulai
   menampilkan alamat sungguhan yang dapat diklik.

Kalau variabel dikosongkan lagi, semuanya kembali ke keadaan lokal. Tidak ada
alamat yang dijanjikan tanpa benar-benar ada.

### Subdomain yang dicadangkan

`www`, `app`, `admin`, `api`, `mail`, `cdn`, dan `static` sengaja tidak
dipetakan ke website pengguna, agar tidak bertabrakan dengan kebutuhan sistem.
Daftarnya ada pada konstanta `DICADANGKAN` di `src/middleware.ts`.

---

## 4. Hasil pengujian pemetaan subdomain

Diuji pada build produksi dengan `NEXT_PUBLIC_DOMAIN_PUBLIK=umkm.my.id`,
menggunakan header `Host` buatan:

| Permintaan | Yang dilayani | Sesuai harapan |
| --- | --- | --- |
| `Host: umkm.my.id` → `/` | Halaman muka aplikasi generator | ya |
| `Host: kopilentera.umkm.my.id` → `/` | Website UMKM "Kopi Lentera" | ya |
| `Host: www.umkm.my.id` → `/` | Halaman muka aplikasi (bukan website) | ya |
| `Host: kopilentera.umkm.my.id` → `/buat` | Wizard aplikasi tetap dapat dicapai | ya |
| `Host: kopilentera.umkm.my.id` → `/api/site` | API berjalan normal | ya |

---

## 5. Kalimat siap pakai untuk Bab V (Keterbatasan)

> Sistem yang dibangun telah menyediakan mekanisme pemetaan subdomain melalui
> *middleware*, sehingga setiap website yang dihasilkan dapat disajikan pada
> alamat tersendiri berbentuk `<subdomain>.<domain>`. Namun demikian, penyebaran
> (*deployment*) ke peladen produksi serta pendaftaran nama domain berada di
> luar ruang lingkup penelitian ini, karena keduanya menuntut pembiayaan
> berkelanjutan dan bukan merupakan persoalan perancangan perangkat lunak.
> Dengan demikian pengujian dilakukan pada lingkungan lokal, dan website yang
> dihasilkan belum dapat diakses melalui internet publik.
>
> Keterbatasan lain yang berkaitan adalah penyimpanan data yang masih
> menggunakan sistem berkas lokal. Untuk penyebaran pada platform tanpa peladen
> (*serverless*), penyimpanan tersebut perlu dipindahkan ke basis data dan
> layanan penyimpanan objek terpisah.

---

## 6. Ringkasan biaya bila ingin benar-benar diterbitkan

| Komponen | Biaya |
| --- | --- |
| Domain `.my.id` | Rp 15.000 – 30.000 / tahun |
| VPS 1 vCPU / 1 GB | Rp 40.000 – 80.000 / bulan |
| Sertifikat TLS (Let's Encrypt) | gratis |
| **Total tahun pertama** | **± Rp 500.000 – 990.000** |
