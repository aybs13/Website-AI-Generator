import fs from "node:fs";
import path from "node:path";
import type { SiteDoc, Brief } from "./schema";
import type { ThemeId } from "./themes";

/**
 * Penyimpanan berkas JSON.
 * Dipakai sebagai pengganti PostgreSQL agar aplikasi dapat dijalankan tanpa
 * memasang basis data. Struktur datanya mengikuti rancangan pada Tabel 3.6
 * dan prisma/schema.prisma, sehingga migrasi ke Prisma tinggal mengganti
 * implementasi fungsi-fungsi di bawah ini.
 */

export type Versi = { versi: number; catatan: string; createdAt: string; doc: SiteDoc };
export type SiteRecord = {
  subdomain: string;
  /** Pemilik website. Dasbor hanya menampilkan milik pengguna yang masuk. */
  userId: string;
  brief: Brief;
  status: "draft" | "published";
  publishedAt: string | null;
  versions: Versi[];
  logs: { durasiMs: number; percobaan: number; tokenKeluar: number; provider: string; at: string }[];
};

const FILE = path.join(process.cwd(), "data", "db.json");

function baca(): Record<string, SiteRecord> {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}
function tulis(db: Record<string, SiteRecord>) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2), "utf8");
}

export function slugify(s: string): string {
  const base = s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "").slice(0, 24);
  return base || "usahaku";
}

/** Menjamin subdomain unik (setara constraint UNIQUE pada tabel sites). */
export function subdomainUnik(nama: string): string {
  const db = baca();
  const base = slugify(nama);
  if (!db[base]) return base;
  let i = 2;
  while (db[`${base}${i}`]) i++;
  return `${base}${i}`;
}

export function simpanVersi(
  subdomain: string, brief: Brief, doc: SiteDoc, catatan: string,
  log?: SiteRecord["logs"][number], userId = "",
): SiteRecord {
  const db = baca();
  const rec: SiteRecord = db[subdomain] ?? {
    subdomain, userId, brief, status: "draft", publishedAt: null, versions: [], logs: [],
  };
  if (!rec.userId) rec.userId = userId;
  rec.brief = brief;
  rec.versions.unshift({
    versi: rec.versions.length + 1, catatan,
    createdAt: new Date().toISOString(), doc,
  });
  if (log) rec.logs.unshift(log);
  db[subdomain] = rec;
  tulis(db);
  return rec;
}

export function ambil(subdomain: string): SiteRecord | null {
  return baca()[subdomain] ?? null;
}
/**
 * Daftar website. WAJIB diberi userId agar seorang pengguna tidak dapat
 * melihat data milik pengguna lain. Tanpa parameter ini, dasbor sebelumnya
 * menampilkan seluruh website beserta nomor WhatsApp pemiliknya.
 */
export function semua(userId: string): SiteRecord[] {
  return Object.values(baca())
    .filter((r) => r.userId === userId)
    .sort((a, b) => (b.versions[0]?.createdAt ?? "").localeCompare(a.versions[0]?.createdAt ?? ""));
}

/** Memastikan sebuah website memang milik pengguna tersebut. */
export function milikPengguna(subdomain: string, userId: string): boolean {
  const rec = baca()[subdomain];
  return !!rec && rec.userId === userId;
}
export function tayangkan(subdomain: string): SiteRecord | null {
  const db = baca();
  const rec = db[subdomain];
  if (!rec) return null;
  rec.status = "published";
  rec.publishedAt = new Date().toISOString();
  tulis(db);
  return rec;
}
/** Mengganti preset tema tanpa membangkitkan ulang konten. */
export function gantiTema(subdomain: string, preset: ThemeId): SiteRecord | null {
  const db = baca();
  const rec = db[subdomain];
  if (!rec) return null;
  const doc = JSON.parse(JSON.stringify(rec.versions[0].doc)) as SiteDoc;
  doc.theme.preset = preset;
  rec.versions.unshift({
    versi: rec.versions.length + 1,
    catatan: `Ganti tema ke "${preset}"`,
    createdAt: new Date().toISOString(),
    doc,
  });
  tulis(db);
  return rec;
}

/** Menyuntikkan aset gambar milik pengguna ke dalam dokumen aktif. */
export function simpanMedia(
  subdomain: string,
  media: { logo?: string; hero?: string; galeri?: string[] },
  produkGambar?: Record<number, string>,
): SiteRecord | null {
  const db = baca();
  const rec = db[subdomain];
  if (!rec) return null;
  const doc = JSON.parse(JSON.stringify(rec.versions[0].doc)) as SiteDoc;
  // Hanya berkas hasil unggahan sistem ("/api/media/..."), gambar contoh bawaan
  // ("/contoh/..."), atau string kosong (menghapus) yang diterima dari klien.
  const sah = (u?: string) =>
    u === "" || (typeof u === "string" && (u.startsWith("/api/media/") || u.startsWith("/contoh/"))) ? u : undefined;
  const logo = sah(media.logo), hero = sah(media.hero);
  doc.media = {
    logo: logo !== undefined ? (logo || undefined) : doc.media?.logo,
    hero: hero !== undefined ? (hero || undefined) : doc.media?.hero,
    galeri: media.galeri ? media.galeri.filter((u) => sah(u)).slice(0, 12) : doc.media?.galeri ?? [],
  };
  if (produkGambar) {
    doc.produk = doc.produk.map((p, i) =>
      produkGambar[i] !== undefined ? { ...p, gambarUrl: produkGambar[i] } : p);
  }
  rec.versions.unshift({
    versi: rec.versions.length + 1,
    catatan: "Pembaruan gambar",
    createdAt: new Date().toISOString(),
    doc,
  });
  tulis(db);
  return rec;
}

export function pulihkan(subdomain: string, versi: number): SiteRecord | null {
  const db = baca();
  const rec = db[subdomain];
  if (!rec) return null;
  const v = rec.versions.find((x) => x.versi === versi);
  if (!v) return null;
  rec.versions.unshift({
    versi: rec.versions.length + 1,
    catatan: `Pemulihan dari v${versi}`,
    createdAt: new Date().toISOString(),
    doc: v.doc,
  });
  tulis(db);
  return rec;
}
