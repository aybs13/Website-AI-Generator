import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { SiteDocSchema, ThemeSchema, ringkasGalat, type SiteDoc, type Brief, type ParamTemaDoc } from "./schema";
import type { ThemeId } from "./themes";
import { periksaKonten } from "./keamanan";

/**
 * Penyimpanan berkas JSON.
 * Dipakai sebagai pengganti PostgreSQL agar aplikasi dapat dijalankan tanpa
 * memasang basis data. Struktur datanya mengikuti rancangan pada Tabel 3.6
 * dan prisma/schema.prisma, sehingga migrasi ke Prisma tinggal mengganti
 * implementasi fungsi-fungsi di bawah ini.
 */

export type Versi = { versi: number; catatan: string; createdAt: string; doc: SiteDoc };
export type SiteRecord = {
  /** ID acak website (UUID), tidak dapat ditebak dari nama usaha. */
  id?: string;
  subdomain: string;
  /** Pemilik website. Dasbor hanya menampilkan milik pengguna yang masuk. */
  userId: string;
  brief: Brief;
  status: "draft" | "published";
  publishedAt: string | null;
  versions: Versi[];
  logs: {
    durasiMs: number; percobaan: number; tokenKeluar: number; provider: string; at: string;
    revisi?: number; skor?: Record<string, number>;
  }[];
  /**
   * Jumlah putaran penyesuaian desain (ganti tema, umpan balik, alternatif,
   * pengaturan manual). Dipakai sebagai data efektivitas fitur penyesuaian
   * desain pada pengujian website hasil generate (Subbab 2.2.20).
   */
  putaranDesain?: number;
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

/**
 * Menjamin subdomain unik dan tidak dapat ditebak. Nama usaha diberi akhiran
 * acak, misalnya "kopilentera-k7q2m9", sehingga website orang lain tidak dapat
 * ditemukan hanya dengan menebak nama usahanya (Subbab 2.2.9 butir h).
 */
export function subdomainUnik(nama: string): string {
  const db = baca();
  const base = slugify(nama).slice(0, 20);
  const abjad = "abcdefghijkmnpqrstuvwxyz23456789";
  for (;;) {
    const akhiran = Array.from(crypto.randomBytes(6), (b) => abjad[b % abjad.length]).join("");
    const kandidat = `${base}-${akhiran}`;
    if (!db[kandidat]) return kandidat;
  }
}

export function simpanVersi(
  subdomain: string, brief: Brief, doc: SiteDoc, catatan: string,
  log?: SiteRecord["logs"][number], userId = "",
): SiteRecord {
  const db = baca();
  const rec: SiteRecord = db[subdomain] ?? {
    id: crypto.randomUUID(), subdomain, userId, brief, status: "draft", publishedAt: null, versions: [], logs: [],
    putaranDesain: 0,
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
/**
 * Mengganti preset tema tanpa membangkitkan ulang konten. Penyesuaian
 * parameter sebelumnya dilepas agar tema baru tampil utuh; urutan bagian
 * dipertahankan karena bukan bagian dari gaya tema.
 */
export function gantiTema(subdomain: string, preset: ThemeId): SiteRecord | null {
  const db = baca();
  const rec = db[subdomain];
  if (!rec) return null;
  const doc = JSON.parse(JSON.stringify(rec.versions[0].doc)) as SiteDoc;
  doc.theme = { preset, ...(doc.theme.urutan ? { urutan: doc.theme.urutan } : {}) };
  rec.versions.unshift({
    versi: rec.versions.length + 1,
    catatan: `Ganti tema ke "${preset}"`,
    createdAt: new Date().toISOString(),
    doc,
  });
  rec.putaranDesain = (rec.putaranDesain ?? 0) + 1;
  tulis(db);
  return rec;
}

/**
 * Menerapkan perubahan parameter tema sebagai versi baru. Parameter
 * divalidasi ulang dengan skema tema sebelum disimpan, dan konten teks
 * tidak disentuh sama sekali.
 */
export function terapkanDesain(
  subdomain: string, ubah: Partial<ParamTemaDoc>, catatan: string,
): SiteRecord | null {
  const db = baca();
  const rec = db[subdomain];
  if (!rec) return null;
  const doc = JSON.parse(JSON.stringify(rec.versions[0].doc)) as SiteDoc;
  const cek = ThemeSchema.safeParse({ ...doc.theme, ...ubah });
  if (!cek.success) return null;
  doc.theme = cek.data;
  rec.versions.unshift({
    versi: rec.versions.length + 1,
    catatan: catatan.slice(0, 160),
    createdAt: new Date().toISOString(),
    doc,
  });
  rec.putaranDesain = (rec.putaranDesain ?? 0) + 1;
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

/**
 * Menyimpan hasil edit teks manual oleh pengguna sebagai versi baru.
 * Hanya kolom TEKS yang diambil dari klien; struktur bagian (jenis dan
 * urutan), tema, gambar, urutan produk, dan kontak tetap dari dokumen
 * tersimpan. Hasil gabungan divalidasi ulang dengan skema yang sama
 * seperti keluaran AI, sehingga batas panjang dan format tetap terjaga.
 */
export function simpanKonten(
  subdomain: string,
  konten: { meta?: unknown; sections?: unknown; produk?: unknown },
): { site: SiteRecord } | { galat: string[] } {
  const db = baca();
  const rec = db[subdomain];
  if (!rec) return { galat: ["Website tidak ditemukan."] };
  const lama = rec.versions[0].doc;

  const sections = Array.isArray(konten.sections) ? konten.sections : [];
  const produk = Array.isArray(konten.produk) ? konten.produk : [];
  if (sections.length !== lama.sections.length ||
      sections.some((s: any, i) => s?.type !== lama.sections[i].type)) {
    return { galat: ["Susunan bagian website tidak boleh diubah dari menu edit teks."] };
  }
  if (produk.length !== lama.produk.length) {
    return { galat: ["Jumlah produk tidak boleh diubah dari menu edit teks."] };
  }

  const m: any = konten.meta ?? {};
  const kandidat = {
    ...lama,
    meta: { judul: String(m.judul ?? "").trim(), deskripsi: String(m.deskripsi ?? "").trim() },
    sections: lama.sections.map((s, i) => ({ type: s.type, props: rapikan((sections[i] as any).props) })),
    produk: lama.produk.map((p, i) => {
      const b: any = produk[i] ?? {};
      const deskripsi = String(b.deskripsi ?? "").trim();
      return {
        ...p,
        nama: String(b.nama ?? "").trim(),
        harga: Number(b.harga),
        deskripsi: deskripsi || undefined,
      };
    }),
  };

  const cek = SiteDocSchema.safeParse(kandidat);
  if (!cek.success) return { galat: ringkasGalat(cek.error).map((g) => terjemahGalat(g, lama)) };

  // Teks hasil edit manual melewati pemeriksaan keamanan yang sama dengan
  // keluaran AI: tanpa kata kunci judi online, tautan, maupun kode HTML.
  const aman = periksaKonten({ meta: cek.data.meta, sections: cek.data.sections, produk: cek.data.produk });
  if (aman.length) return { galat: aman.map((g) => terjemahGalat(g.replace(/\[(\d+)\]/g, ".$1"), lama)) };

  rec.versions.unshift({
    versi: rec.versions.length + 1,
    catatan: "Edit teks manual",
    createdAt: new Date().toISOString(),
    doc: cek.data,
  });
  tulis(db);
  return { site: rec };
}

/** Memangkas spasi di tepi setiap teks, termasuk di dalam daftar poin. */
function rapikan(x: unknown): unknown {
  if (typeof x === "string") return x.trim();
  if (Array.isArray(x)) return x.map(rapikan);
  if (x && typeof x === "object") {
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, rapikan(v)]));
  }
  return x;
}

/** Mengubah pesan galat skema menjadi kalimat yang mudah dipahami pengguna. */
function terjemahGalat(g: string, doc: SiteDoc): string {
  const pisah = g.indexOf(": ");
  const jalur = pisah < 0 ? g : g.slice(0, pisah);
  const pesan = pisah < 0 ? "" : g.slice(pisah + 2);
  const k = jalur.split(".");
  const KOLOM: Record<string, string> = {
    judul: "judul", tagline: "tagline", sub: "subjudul", cta: "teks tombol", teks: "teks",
    lead: "kalimat pengantar", oleh: "nama pemberi testimoni", nama: "nama", harga: "harga",
    deskripsi: "deskripsi",
  };
  let lokasi = jalur;
  if (k[0] === "meta") lokasi = k[1] === "judul" ? "Judul halaman" : "Deskripsi halaman";
  else if (k[0] === "sections") {
    const NAMA: Record<string, string> = {
      hero: "utama", tentang: "tentang", produk: "produk", keunggulan: "keunggulan",
      testimoni: "testimoni", galeri: "galeri", kontak: "kontak", footer: "kaki halaman",
    };
    const jenis = NAMA[doc.sections[Number(k[1])]?.type ?? ""] ?? "website";
    lokasi = k[3] === "items"
      ? `Bagian ${jenis}, poin ${Number(k[4]) + 1}, ${KOLOM[k[5]] ?? k[5]}`
      : `Bagian ${jenis}, ${KOLOM[k[3]] ?? k[3]}`;
  } else if (k[0] === "produk") lokasi = `Produk ${Number(k[1]) + 1}, ${KOLOM[k[2]] ?? k[2]}`;

  const maks = pesan.match(/at most (\d+)/);
  const min = pesan.match(/at least (\d+)/);
  if (maks) return `${lokasi}: maksimal ${maks[1]} karakter.`;
  if (min) return min[1] === "1" ? `${lokasi}: tidak boleh kosong.` : `${lokasi}: minimal ${min[1]} karakter.`;
  return `${lokasi}: ${pesan}`;
}
