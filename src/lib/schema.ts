import { z } from "zod";
import {
  THEME_IDS, PALET_IDS, HURUF_IDS, HERO_IDS, KARTU_IDS, FITUR_IDS, GALERI_IDS, SUDUT_IDS, URUTAN_IDS,
} from "./themes";

/**
 * ============================================================================
 *  SKEMA KELUARAN MESIN GENERATOR  (schema-constrained output)
 * ----------------------------------------------------------------------------
 *  Model TIDAK PERNAH diminta menulis HTML atau JSX. Model hanya mengisi
 *  struktur data di bawah ini. Konsekuensinya:
 *    1. Keluaran deterministik dan dapat divalidasi secara programatik.
 *    2. Risiko penyisipan skrip berbahaya tertutup, karena tidak ada penanda
 *       HTML yang berasal dari model.
 *    3. Konsistensi visual terjaga, sebab seluruh komponen berasal dari
 *       pustaka yang telah teruji.
 *  Lihat Subbab 2.2.6 dan 4.2.2 pada laporan.
 * ============================================================================
 */

export const KATEGORI = ["kuliner", "fesyen", "kerajinan", "jasa", "pertanian"] as const;
export type Kategori = (typeof KATEGORI)[number];

/** Himpunan TERTUTUP tipe bagian. Nilai di luar daftar ini membuat validasi gagal. */
export const SECTION_TYPES = [
  "hero", "tentang", "produk", "keunggulan", "testimoni", "galeri", "kontak", "footer",
] as const;

const HeroProps = z.object({
  judul: z.string().min(1).max(60),
  tagline: z.string().min(1).max(90),
  sub: z.string().min(1).max(320),
  cta: z.string().min(1).max(40),
});

const TentangProps = z.object({
  judul: z.string().min(1).max(70),
  teks: z.string().min(20).max(600),
});

const ProdukProps = z.object({
  judul: z.string().min(1).max(70),
  lead: z.string().max(180),
});

const KeunggulanProps = z.object({
  judul: z.string().min(1).max(70),
  items: z.array(z.object({
    judul: z.string().min(1).max(40),
    teks: z.string().min(1).max(160),
  })).min(2).max(4),
});

const TestimoniProps = z.object({
  judul: z.string().min(1).max(70),
  teks: z.string().min(10).max(300),
  oleh: z.string().min(1).max(60),
});

const KontakProps = z.object({
  judul: z.string().min(1).max(70),
  teks: z.string().min(1).max(220),
  cta: z.string().min(1).max(40),
});

const GaleriProps = z.object({
  judul: z.string().min(1).max(70),
  lead: z.string().max(180),
});

const FooterProps = z.object({ teks: z.string().min(1).max(160) });

export const SectionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hero"), props: HeroProps }),
  z.object({ type: z.literal("tentang"), props: TentangProps }),
  z.object({ type: z.literal("produk"), props: ProdukProps }),
  z.object({ type: z.literal("keunggulan"), props: KeunggulanProps }),
  z.object({ type: z.literal("testimoni"), props: TestimoniProps }),
  z.object({ type: z.literal("galeri"), props: GaleriProps }),
  z.object({ type: z.literal("kontak"), props: KontakProps }),
  z.object({ type: z.literal("footer"), props: FooterProps }),
]);

/** Setiap parameter tema hanya menerima nilai dari daftar yang diizinkan. */
export const PARAM_TEMA = {
  preset: z.enum(THEME_IDS),
  palet: z.enum(PALET_IDS),
  huruf: z.enum(HURUF_IDS),
  hero: z.enum(HERO_IDS),
  kartu: z.enum(KARTU_IDS),
  fitur: z.enum(FITUR_IDS),
  galeri: z.enum(GALERI_IDS),
  sudut: z.enum(SUDUT_IDS),
  urutan: z.array(z.enum(URUTAN_IDS)).min(1).max(URUTAN_IDS.length)
    .refine((a) => new Set(a).size === a.length, "urutan tidak boleh berisi bagian ganda"),
} as const;

export const ThemeSchema = z.object({
  preset: PARAM_TEMA.preset,
  palet: PARAM_TEMA.palet.optional(),
  huruf: PARAM_TEMA.huruf.optional(),
  hero: PARAM_TEMA.hero.optional(),
  kartu: PARAM_TEMA.kartu.optional(),
  fitur: PARAM_TEMA.fitur.optional(),
  galeri: PARAM_TEMA.galeri.optional(),
  sudut: PARAM_TEMA.sudut.optional(),
  urutan: PARAM_TEMA.urutan.optional(),
});
export type ParamTemaDoc = z.infer<typeof ThemeSchema>;

/**
 * Memvalidasi perubahan parameter tema satu per satu (dari AI maupun klien).
 * Kunci yang tidak dikenal atau bernilai di luar daftar DITOLAK dan
 * dilaporkan; hanya parameter yang sah yang diterapkan (skenario uji 5).
 */
export function validasiParamTema(masukan: unknown): { sah: Partial<ParamTemaDoc>; ditolak: string[] } {
  const sah: Record<string, unknown> = {};
  const ditolak: string[] = [];
  if (!masukan || typeof masukan !== "object" || Array.isArray(masukan)) {
    return { sah: {}, ditolak: ["format parameter tidak valid"] };
  }
  for (const [k, v] of Object.entries(masukan as Record<string, unknown>)) {
    const skema = (PARAM_TEMA as Record<string, z.ZodTypeAny>)[k];
    if (!skema) { ditolak.push(`parameter "${k}" tidak dikenal`); continue; }
    const r = skema.safeParse(v);
    if (r.success) sah[k] = r.data;
    else ditolak.push(`nilai ${String(JSON.stringify(v)).slice(0, 40)} untuk "${k}" tidak diizinkan`);
  }
  return { sah: sah as Partial<ParamTemaDoc>, ditolak };
}

export const SiteDocSchema = z.object({
  meta: z.object({
    judul: z.string().min(1).max(60),
    deskripsi: z.string().min(1).max(160),
  }),
  /**
   * Parameter tema. Agen penulis hanya memilih preset; parameter lain diisi
   * melalui fitur penyesuaian desain. Semua nilai berasal dari daftar
   * tertutup di themes.ts (Subbab 2.2.8).
   */
  theme: ThemeSchema,
  sections: z.array(SectionSchema).min(3).max(9),
  produk: z.array(z.object({
    nama: z.string().min(1).max(80),
    harga: z.number().int().nonnegative(),
    deskripsi: z.string().max(160).optional(),
    urutan: z.number().int().positive(),
    /** Diisi oleh pengguna melalui unggah gambar, bukan oleh model. */
    gambarUrl: z.string().optional(),
  })).max(12),
  kontak: z.object({
    whatsapp: z.string().regex(/^\d{9,15}$/, "format nomor WhatsApp tidak valid"),
    /**
     * Alamat usaha. TIDAK dibangkitkan oleh model — diisi pengguna pada
     * formulir dan disuntikkan sistem setelah validasi, sama seperti media.
     */
    alamat: z.string().max(200).optional(),
  }),
  /**
   * Aset gambar milik pengguna. TIDAK dibangkitkan oleh model — nilainya
   * disuntikkan sistem setelah validasi, dari berkas yang diunggah pengguna.
   */
  media: z.object({
    logo: z.string().optional(),
    hero: z.string().optional(),
    galeri: z.array(z.string()).max(12).default([]),
  }).default({ galeri: [] }),
});

export type SiteDoc = z.infer<typeof SiteDocSchema>;
export type Section = z.infer<typeof SectionSchema>;

/** Satu baris produk dari tabel produk pada formulir. */
export const ProdukMasukanSchema = z.object({
  nama: z.string().trim().min(1, "Nama produk wajib diisi").max(80, "Nama produk maksimal 80 karakter"),
  harga: z.number({ invalid_type_error: "Harga harus berupa angka" })
    .int("Harga harus bilangan bulat").nonnegative("Harga tidak boleh negatif").max(1_000_000_000),
  deskripsi: z.string().trim().max(160, "Keterangan produk maksimal 160 karakter").optional().default(""),
});
export type ProdukMasukan = z.infer<typeof ProdukMasukanSchema>;

/**
 * Masukan pengguna dari formulir terpandu.
 * Produk diisi lewat tabel (daftarProduk: nama, harga, keterangan). Kolom
 * teks lama "produk" tetap diterima agar data yang sudah tersimpan masih
 * dapat dibuka; bila tabel terisi, kolom itu disusun ulang dari tabel.
 */
export const BriefSchema = z.object({
  namaUsaha: z.string().min(2, "Nama usaha wajib diisi").max(60),
  kategori: z.enum(KATEGORI),
  produk: z.string().optional().default(""),
  daftarProduk: z.array(ProdukMasukanSchema).max(12, "Maksimal 12 produk").optional().default([]),
  keunggulan: z.string().max(400).optional().default(""),
  wilayah: z.string().max(80).optional().default(""),
  alamat: z.string().max(200).optional().default(""),
  whatsapp: z.string().min(9, "Nomor WhatsApp minimal 9 angka"),
})
  .refine((b) => b.daftarProduk.length > 0 || b.produk.trim().length >= 2, {
    message: "Isi minimal satu produk", path: ["daftarProduk"],
  })
  .transform((b) => ({
    ...b,
    produk: b.daftarProduk.length
      ? b.daftarProduk.map((p) => `${p.nama} ${p.harga}`).join(", ")
      : b.produk,
  }));
export type Brief = z.output<typeof BriefSchema>;

/** Ringkasan pesan galat Zod agar dapat dikirim balik ke model sebagai konteks. */
export function ringkasGalat(err: z.ZodError): string[] {
  return err.issues.map((i) => `${i.path.join(".") || "root"}: ${i.message}`);
}
