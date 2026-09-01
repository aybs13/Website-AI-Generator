/**
 * ============================================================================
 *  ALAMAT PUBLIK WEBSITE HASIL
 * ----------------------------------------------------------------------------
 *  Sebelumnya antarmuka menampilkan teks "namausaha.generator.id" seolah-olah
 *  setiap website yang dihasilkan langsung memperoleh subdomain sungguhan.
 *  Domain tersebut tidak pernah didaftarkan, sehingga alamat itu menyesatkan:
 *  pembaca yang mencoba membukanya tidak akan menemukan apa pun.
 *
 *  Berkas ini menjadikan alamat publik sebagai sesuatu yang bergantung pada
 *  konfigurasi, bukan pada teks yang ditulis mati di dalam komponen.
 *
 *    - Bila NEXT_PUBLIC_DOMAIN_PUBLIK belum diisi (keadaan pengembangan lokal
 *      dan keadaan bawaan), yang ditampilkan adalah jalur nyata "/s/<sub>".
 *    - Bila variabel tersebut diisi, misalnya "umkm.my.id", barulah alamat
 *      "https://<sub>.umkm.my.id" ditampilkan — dan pada saat itu alamat
 *      tersebut memang sudah dapat dibuka, karena middleware.ts memetakannya.
 *
 *  Dengan begitu tidak ada satu pun bagian antarmuka yang menjanjikan alamat
 *  yang belum benar-benar ada.
 * ============================================================================
 */

/** Domain induk untuk subdomain website hasil. Kosong berarti belum dipasang. */
export const DOMAIN_PUBLIK = (process.env.NEXT_PUBLIC_DOMAIN_PUBLIK ?? "").trim();

/** Benar bila aplikasi sudah dikonfigurasi dengan domain sungguhan. */
export const PUNYA_DOMAIN = DOMAIN_PUBLIK.length > 0;

/**
 * Alamat yang layak ditampilkan kepada pengguna untuk sebuah website.
 *
 * @param sub  subdomain website, misalnya "kopi-lestari"
 * @returns    objek berisi teks yang ditampilkan, tautan yang dapat diklik,
 *             dan penanda apakah alamat tersebut sudah publik
 */
export function alamatPublik(sub: string): {
  teks: string;
  href: string;
  publik: boolean;
} {
  if (PUNYA_DOMAIN) {
    return {
      teks: `${sub}.${DOMAIN_PUBLIK}`,
      href: `https://${sub}.${DOMAIN_PUBLIK}`,
      publik: true,
    };
  }
  return { teks: `/s/${sub}`, href: `/s/${sub}`, publik: false };
}

/** Label pendek untuk menandai bahwa website belum terbit ke internet. */
export const LABEL_LOKAL = "pratinjau lokal";
