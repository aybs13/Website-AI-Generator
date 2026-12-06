import { z } from "zod";
import { THEME_IDS } from "./themes";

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

export const SiteDocSchema = z.object({
  meta: z.object({
    judul: z.string().min(1).max(60),
    deskripsi: z.string().min(1).max(160),
  }),
  /** Model hanya memilih ID preset; seluruh nilai desain ada di themes.ts. */
  theme: z.object({ preset: z.enum(THEME_IDS) }),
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

/** Masukan pengguna dari formulir terpandu (enam pertanyaan). */
export const BriefSchema = z.object({
  namaUsaha: z.string().min(2, "Nama usaha wajib diisi").max(60),
  kategori: z.enum(KATEGORI),
  produk: z.string().min(2, "Isi minimal satu produk"),
  keunggulan: z.string().max(400).optional().default(""),
  wilayah: z.string().max(80).optional().default(""),
  alamat: z.string().max(200).optional().default(""),
  whatsapp: z.string().min(9, "Nomor WhatsApp minimal 9 angka"),
});
export type Brief = z.infer<typeof BriefSchema>;

/** Ringkasan pesan galat Zod agar dapat dikirim balik ke model sebagai konteks. */
export function ringkasGalat(err: z.ZodError): string[] {
  return err.issues.map((i) => `${i.path.join(".") || "root"}: ${i.message}`);
}
