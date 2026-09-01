/**
 * ============================================================================
 *  SISTEM TEMA DESAIN  —  10 preset
 * ----------------------------------------------------------------------------
 *  Model AI hanya MEMILIH salah satu id preset di bawah ini. Seluruh nilai
 *  warna, tipografi, radius, dan gaya tata letak berasal dari tabel ini, bukan
 *  dari keluaran model. Inilah yang menjaga konsistensi visual dan mencegah
 *  tata letak rusak, sekaligus tetap memberi variasi (Subbab 2.2.4 dan 4.2.2).
 *
 *  Pengguna dapat mengganti preset kapan saja tanpa membangkitkan ulang konten.
 * ============================================================================
 */

export const THEME_IDS = [
  "editorial", "monokrom", "botani", "terakota", "noir",
  "samudra", "pastel", "denim", "mocha", "safir",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export type Theme = {
  id: ThemeId;
  nama: string;
  deskripsi: string;
  /** Warna dalam format CSS. Dipasang sebagai custom property pada elemen akar. */
  c: {
    bg: string;        // latar halaman
    surface: string;   // latar kartu
    ink: string;       // teks utama
    inkSoft: string;   // teks sekunder
    line: string;      // garis pemisah
    accent: string;    // warna aksen
    accentInk: string; // teks di atas aksen
    heroInk: string;   // teks di atas hero
    scrim: string;     // lapisan gelap di atas foto hero
  };
  /** Tumpukan font. Nama font premium disebut lebih dulu; bila tidak terpasang
   *  di perangkat, otomatis jatuh ke font sistem yang tetap layak. */
  f: { head: string; body: string };
  /** Radius sudut: "tajam" | "halus" | "bulat" */
  radius: "0px" | "6px" | "16px";
  /** Gaya label kecil di atas judul bagian */
  eyebrow: "garis" | "titik" | "kotak";
  /** Skala huruf judul hero (rem) */
  heroScale: number;
  /** Huruf kapital pada judul bagian */
  caps: boolean;

  /* ------------------------------------------------------------------ *
   *  Kepribadian tata letak.
   *  Tanpa bagian ini, kesepuluh tema hanya berbeda warna dan huruf,
   *  sehingga terasa seperti satu desain yang diwarnai ulang. Atribut
   *  berikut membuat susunan halamannya benar-benar berbeda.
   * ------------------------------------------------------------------ */

  /** Bentuk bagian teratas halaman. */
  hero: "tengah" | "kiri" | "belah";
  /** Gaya kartu produk. */
  kartu: "kotak" | "garis" | "polos";
  /** Perlakuan bagian keunggulan. */
  fitur: "nomor" | "garis-atas" | "kartu";
  /** Perlakuan bagian testimoni. */
  kutipan: "pita" | "besar" | "kartu";
  /** Susunan galeri. */
  galeri: "bento" | "seragam" | "pita-lebar";
};

import { FONT } from "./fonts";

// Font sungguhan dimuat lewat next/font/google (lihat src/lib/fonts.ts),
// bukan sekadar disebut namanya pada tumpukan CSS.
const SERIF_KLASIK = FONT.SERIF_KLASIK;
const SERIF_MODERN = FONT.SERIF_MODERN;
const SANS_NETRAL = FONT.SANS_NETRAL;
const SANS_GEOMETRI = FONT.SANS_GEOMETRI;
const SANS_GROTESK = FONT.SANS_GROTESK;

export const THEMES: Record<ThemeId, Theme> = {
  editorial: {
    id: "editorial",
    nama: "Editorial Mewah",
    deskripsi: "Serif besar, banyak ruang kosong, kesan majalah premium.",
    c: { bg: "#faf7f2", surface: "#ffffff", ink: "#1c1917", inkSoft: "#6b625a",
         line: "#e7e0d6", accent: "#8a6a3b", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(28,25,23,.52)" },
    f: { head: SERIF_KLASIK, body: SERIF_MODERN },
    radius: "0px", eyebrow: "garis", heroScale: 4.0, caps: false,
    hero: "kiri", kartu: "polos", fitur: "nomor", kutipan: "besar", galeri: "bento",
  },

  monokrom: {
    id: "monokrom",
    nama: "Minimalis Monokrom",
    deskripsi: "Hitam putih, garis tegas, grid rapi. Sangat profesional.",
    c: { bg: "#ffffff", surface: "#ffffff", ink: "#0a0a0a", inkSoft: "#71717a",
         line: "#e4e4e7", accent: "#0a0a0a", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(10,10,10,.55)" },
    f: { head: SANS_GROTESK, body: SANS_NETRAL },
    radius: "0px", eyebrow: "kotak", heroScale: 3.6, caps: true,
    hero: "tengah", kartu: "garis", fitur: "garis-atas", kutipan: "pita", galeri: "seragam",
  },

  botani: {
    id: "botani",
    nama: "Botani",
    deskripsi: "Hijau tua dan gading. Cocok untuk hasil bumi dan produk alami.",
    c: { bg: "#f6f7f2", surface: "#ffffff", ink: "#1c2a1f", inkSoft: "#5c6b5e",
         line: "#dfe5da", accent: "#2f5d3a", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(20,38,25,.5)" },
    f: { head: SERIF_MODERN, body: SANS_NETRAL },
    radius: "6px", eyebrow: "titik", heroScale: 3.5, caps: false,
    hero: "belah", kartu: "kotak", fitur: "kartu", kutipan: "kartu", galeri: "bento",
  },

  terakota: {
    id: "terakota",
    nama: "Terakota",
    deskripsi: "Tanah liat hangat. Pas untuk kerajinan dan produk buatan tangan.",
    c: { bg: "#fdf6f1", surface: "#ffffff", ink: "#3d2418", inkSoft: "#7d6154",
         line: "#eddfd4", accent: "#b4552d", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(61,36,24,.5)" },
    f: { head: SERIF_KLASIK, body: SANS_NETRAL },
    radius: "6px", eyebrow: "garis", heroScale: 3.6, caps: false,
    hero: "kiri", kartu: "kotak", fitur: "nomor", kutipan: "kartu", galeri: "pita-lebar",
  },

  noir: {
    id: "noir",
    nama: "Noir",
    deskripsi: "Latar gelap dengan aksen emas. Berkesan eksklusif.",
    c: { bg: "#111112", surface: "#1a1a1c", ink: "#f5f3f0", inkSoft: "#a3a09b",
         line: "#2b2b2e", accent: "#c9a227", accentInk: "#111112",
         heroInk: "#ffffff", scrim: "rgba(8,8,9,.62)" },
    f: { head: SERIF_KLASIK, body: SANS_NETRAL },
    radius: "0px", eyebrow: "garis", heroScale: 3.9, caps: true,
    hero: "tengah", kartu: "polos", fitur: "garis-atas", kutipan: "besar", galeri: "pita-lebar",
  },

  samudra: {
    id: "samudra",
    nama: "Samudra",
    deskripsi: "Biru kehijauan yang bersih dan menenangkan.",
    c: { bg: "#f4f9fa", surface: "#ffffff", ink: "#0f2b33", inkSoft: "#54737c",
         line: "#d8e7ea", accent: "#0e6e7d", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(9,40,48,.5)" },
    f: { head: SANS_GROTESK, body: SANS_NETRAL },
    radius: "16px", eyebrow: "titik", heroScale: 3.4, caps: false,
    hero: "belah", kartu: "kotak", fitur: "kartu", kutipan: "pita", galeri: "seragam",
  },

  pastel: {
    id: "pastel",
    nama: "Pastel Lembut",
    deskripsi: "Warna lembut dan sudut membulat. Ramah dan mudah didekati.",
    // Warna teks sekunder dan aksen digelapkan agar rasio kontras terhadap
    // latar melewati ambang WCAG AA (4,5:1). Nilai sebelumnya 4,37 dan 4,21.
    c: { bg: "#fdf7fa", surface: "#ffffff", ink: "#3b2b38", inkSoft: "#756271",
         line: "#f0e2ea", accent: "#9c4a72", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(59,43,56,.45)" },
    f: { head: SANS_GEOMETRI, body: SANS_NETRAL },
    radius: "16px", eyebrow: "titik", heroScale: 3.3, caps: false,
    hero: "belah", kartu: "kotak", fitur: "kartu", kutipan: "kartu", galeri: "seragam",
  },

  denim: {
    id: "denim",
    nama: "Denim Klasik",
    deskripsi: "Biru navy dan putih gading. Rapi, tegas, terpercaya.",
    c: { bg: "#f7f8fa", surface: "#ffffff", ink: "#16233d", inkSoft: "#5d6b85",
         line: "#dde2ec", accent: "#22406e", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(14,25,48,.55)" },
    f: { head: SANS_NETRAL, body: SANS_NETRAL },
    radius: "6px", eyebrow: "kotak", heroScale: 3.4, caps: true,
    hero: "kiri", kartu: "garis", fitur: "garis-atas", kutipan: "pita", galeri: "bento",
  },

  mocha: {
    id: "mocha",
    nama: "Mocha",
    deskripsi: "Cokelat kopi yang hangat. Favorit untuk kafe dan kuliner.",
    c: { bg: "#faf6f1", surface: "#ffffff", ink: "#2e211a", inkSoft: "#7a6659",
         line: "#ecdfd4", accent: "#7a4a24", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(46,33,26,.52)" },
    f: { head: SERIF_MODERN, body: SANS_NETRAL },
    radius: "6px", eyebrow: "garis", heroScale: 3.6, caps: false,
    hero: "tengah", kartu: "kotak", fitur: "nomor", kutipan: "besar", galeri: "bento",
  },

  safir: {
    id: "safir",
    nama: "Safir",
    deskripsi: "Ungu safir modern dengan sentuhan tegas. Cocok untuk fesyen.",
    c: { bg: "#f8f7fc", surface: "#ffffff", ink: "#221a3a", inkSoft: "#6b6188",
         line: "#e4e0f0", accent: "#4c3a94", accentInk: "#ffffff",
         heroInk: "#ffffff", scrim: "rgba(26,19,50,.52)" },
    f: { head: SANS_GEOMETRI, body: SANS_NETRAL },
    radius: "16px", eyebrow: "kotak", heroScale: 3.5, caps: false,
    hero: "belah", kartu: "polos", fitur: "kartu", kutipan: "kartu", galeri: "pita-lebar",
  },
};

/** Saran tema bawaan menurut bidang usaha. Pengguna tetap bebas menggantinya. */
export const SARAN_TEMA: Record<string, ThemeId> = {
  kuliner: "mocha",
  fesyen: "safir",
  kerajinan: "terakota",
  jasa: "denim",
  pertanian: "botani",
};

/** Mengubah tema menjadi CSS custom property untuk dipasang di elemen akar. */
export function themeVars(t: Theme): React.CSSProperties {
  return {
    ["--bg" as any]: t.c.bg,
    ["--surface" as any]: t.c.surface,
    ["--ink" as any]: t.c.ink,
    ["--ink-soft" as any]: t.c.inkSoft,
    ["--line" as any]: t.c.line,
    ["--accent" as any]: t.c.accent,
    ["--accent-ink" as any]: t.c.accentInk,
    ["--hero-ink" as any]: t.c.heroInk,
    ["--scrim" as any]: t.c.scrim,
    ["--f-head" as any]: t.f.head,
    ["--f-body" as any]: t.f.body,
    ["--radius" as any]: t.radius,
    ["--hero-scale" as any]: `${t.heroScale}rem`,
  };
}

export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");

export function waLink(nomor: string, namaUsaha: string) {
  return `https://wa.me/${nomor}?text=` +
    encodeURIComponent(`Halo ${namaUsaha}, saya mau pesan.`);
}
