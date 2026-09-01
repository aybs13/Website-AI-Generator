/**
 * ============================================================================
 *  PEMUATAN FONT
 * ----------------------------------------------------------------------------
 *  Semula tema hanya menyebut nama font pada tumpukan CSS, misalnya
 *  "Playfair Display". Karena font tersebut tidak terpasang pada Windows,
 *  seluruh tema jatuh ke Georgia atau Segoe UI — akibatnya kesepuluh tema
 *  tampil dengan wajah huruf yang sama dan hanya berbeda warna.
 *
 *  Berkas font kini disertakan langsung di dalam proyek melalui paket npm
 *  @fontsource. Pilihan ini diambil, bukan next/font/google, karena:
 *    - berkas font ikut terpasang bersama dependensi, sehingga build tidak
 *      pernah memerlukan koneksi ke peladen Google
 *    - aplikasi tetap berjalan sepenuhnya luring, termasuk saat demonstrasi
 *    - tidak ada permintaan ke pihak ketiga saat halaman dibuka, sehingga
 *      tidak ada kebocoran data pengunjung
 *
 *  Seluruh berkas memakai varian "variable" agar satu berkas mencakup semua
 *  ketebalan huruf, sehingga jumlah unduhan tetap kecil.
 * ============================================================================
 */

export const FONT = {
  SERIF_KLASIK: '"Playfair Display Variable", "Iowan Old Style", Georgia, "Times New Roman", serif',
  SERIF_MODERN: '"Newsreader Variable", Charter, Georgia, serif',
  SANS_NETRAL: '"Inter Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif',
  SANS_GEOMETRI: '"Poppins", "Century Gothic", "Trebuchet MS", "Segoe UI", sans-serif',
  SANS_GROTESK: '"Space Grotesk Variable", "Archivo", "Segoe UI", Helvetica, Arial, sans-serif',
} as const;
