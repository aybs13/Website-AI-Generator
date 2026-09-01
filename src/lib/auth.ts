import { cookies } from "next/headers";
import crypto from "node:crypto";

/**
 * ============================================================================
 *  SESI PENGGUNA  (KF-01)
 * ----------------------------------------------------------------------------
 *  Implementasi ringan berbasis cookie bertanda tangan HMAC. Dipilih karena
 *  aplikasi ini memakai penyimpanan berkas, bukan basis data, sehingga
 *  pustaka sesi berbasis tabel seperti NextAuth belum diperlukan.
 *
 *  Yang dijamin mekanisme ini:
 *    - cookie tidak dapat dipalsukan tanpa mengetahui kunci rahasia peladen
 *    - cookie bertanda httpOnly sehingga tidak terbaca oleh JavaScript
 *      di sisi peramban, menutup pencurian sesi lewat XSS
 *    - setiap website terikat pada pemiliknya, dan dasbor hanya menampilkan
 *      milik pengguna yang sedang masuk
 *
 *  Untuk penggunaan produksi, mekanisme ini perlu dilengkapi kata sandi dan
 *  masa berlaku sesi. Rancangan tabel penggunanya sudah tersedia pada
 *  prisma/schema.prisma.
 * ============================================================================
 */

const NAMA_COOKIE = "sesi_umkm";
const UMUR = 60 * 60 * 24 * 30; // 30 hari

function kunci(): string {
  return process.env.SESSION_SECRET || "kunci-pengembangan-lokal-ganti-di-produksi";
}

function tandaTangan(nilai: string): string {
  return crypto.createHmac("sha256", kunci()).update(nilai).digest("base64url");
}

function bungkus(userId: string): string {
  return `${userId}.${tandaTangan(userId)}`;
}

function buka(cookieValue: string | undefined): string | null {
  if (!cookieValue) return null;
  const pisah = cookieValue.lastIndexOf(".");
  if (pisah < 1) return null;
  const userId = cookieValue.slice(0, pisah);
  const tanda = cookieValue.slice(pisah + 1);
  const harap = tandaTangan(userId);
  // Perbandingan waktu-tetap agar tidak bocor lewat pengukuran waktu.
  // Dibungkus sebagai Uint8Array — bukan Buffer langsung — karena definisi tipe
  // @types/node versi baru mempersempit parameter timingSafeEqual sehingga
  // Buffer ditolak oleh penyunting kode meski tetap sah saat dijalankan.
  const a = new Uint8Array(Buffer.from(tanda));
  const b = new Uint8Array(Buffer.from(harap));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return userId;
}

/** Mengembalikan id pengguna dari cookie, atau null bila belum masuk. */
export function penggunaSaatIni(): string | null {
  return buka(cookies().get(NAMA_COOKIE)?.value);
}

/**
 * Mengembalikan id pengguna; bila belum ada, membuat identitas baru.
 * Dipanggil dari Route Handler karena penulisan cookie hanya diizinkan
 * pada Server Action atau Route Handler, bukan pada Server Component.
 */
export function pastikanPengguna(): string {
  const ada = penggunaSaatIni();
  if (ada) return ada;
  const baru = crypto.randomUUID();
  cookies().set(NAMA_COOKIE, bungkus(baru), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: UMUR,
  });
  return baru;
}
