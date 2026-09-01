import { NextResponse, type NextRequest } from "next/server";

/**
 * ============================================================================
 *  PEMETAAN SUBDOMAIN KE HALAMAN WEBSITE HASIL
 * ----------------------------------------------------------------------------
 *  Setiap website yang dihasilkan disimpan pada rute /s/<subdomain>. Agar
 *  pelaku UMKM memperoleh alamat yang wajar untuk dibagikan kepada pelanggan —
 *  misalnya "kopilentera.umkm.my.id" alih-alih "umkm.my.id/s/kopilentera" —
 *  permintaan yang datang ke subdomain dipetakan ulang ke rute tersebut.
 *
 *  Pemetaan dilakukan dengan rewrite, bukan redirect: alamat pada bilah
 *  peramban tetap menampilkan subdomain, sementara di sisi peladen yang
 *  dijalankan adalah halaman /s/<subdomain>. Dengan begitu satu berkas halaman
 *  melayani seluruh website tanpa penggandaan kode.
 *
 *  Berkas ini tidak melakukan apa pun selama NEXT_PUBLIC_DOMAIN_PUBLIK belum
 *  diisi, sehingga pengembangan lokal melalui localhost tidak terpengaruh.
 *
 *  Prasyarat di sisi infrastruktur (di luar kode):
 *    1. Domain sudah dimiliki dan diarahkan ke peladen aplikasi.
 *    2. Ada data DNS wildcard  *.domain  yang menunjuk ke peladen yang sama.
 *    3. Sertifikat TLS wildcard tersedia, agar HTTPS berlaku untuk semua
 *       subdomain, bukan hanya domain induk.
 *  Ketiganya dijelaskan pada dokumen PANDUAN-DEPLOY.md.
 * ============================================================================
 */

const DOMAIN = (process.env.NEXT_PUBLIC_DOMAIN_PUBLIK ?? "").trim().toLowerCase();

/** Subdomain yang tidak boleh dianggap sebagai nama website pengguna. */
const DICADANGKAN = new Set(["www", "app", "admin", "api", "mail", "cdn", "static"]);

/** Bentuk subdomain yang sah: huruf kecil, angka, dan tanda hubung di tengah. */
const POLA_SUBDOMAIN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function middleware(req: NextRequest) {
  // Belum ada domain yang dipasang: aplikasi berjalan apa adanya.
  if (!DOMAIN) return NextResponse.next();

  // Header Host dapat menyertakan nomor porta; bagian itu dibuang lebih dulu.
  const host = (req.headers.get("host") ?? "").toLowerCase().split(":")[0];

  // Permintaan ke domain induk sendiri dilayani seperti biasa.
  if (!host.endsWith(`.${DOMAIN}`)) return NextResponse.next();

  const label = host.slice(0, host.length - DOMAIN.length - 1);

  // Hanya satu tingkat subdomain yang dipetakan; "a.b.domain" diabaikan.
  if (label.includes(".")) return NextResponse.next();
  if (DICADANGKAN.has(label) || !POLA_SUBDOMAIN.test(label)) return NextResponse.next();

  const url = req.nextUrl.clone();

  // Jalur yang sudah menunjuk ke /s/ tidak dipetakan ulang agar tidak berlipat.
  if (url.pathname.startsWith("/s/")) return NextResponse.next();

  // Halaman muka subdomain menampilkan website; jalur lain diteruskan apa adanya
  // supaya rute aplikasi seperti /buat tetap dapat dicapai bila diperlukan.
  if (url.pathname === "/") {
    url.pathname = `/s/${label}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

/**
 * Middleware sengaja dilewati untuk berkas statis, gambar unggahan, dan rute
 * API. Menjalankannya di sana hanya menambah beban tanpa manfaat.
 */
export const config = {
  matcher: ["/((?!_next/static|_next/image|api/|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)"],
};
