/**
 * ============================================================================
 *  KEAMANAN WEBSITE HASIL GENERATE  (Subbab 2.2.9, Tabel 3.1)
 * ----------------------------------------------------------------------------
 *  Website hasil generate dilihat oleh calon pelanggan, sehingga isinya harus
 *  bebas dari konten judi online, tautan tersembunyi, dan script berbahaya.
 *  Berkas ini menyediakan tiga pemeriksaan teks yang dipakai di seluruh pintu
 *  masuk data:
 *    1. filter kata kunci judi online beserta variasi penulisannya
 *       (angka pengganti huruf, spasi atau tanda baca di antara huruf);
 *    2. penolakan tautan (URL) pada kolom teks;
 *    3. penolakan kode HTML / script pada kolom teks.
 *
 *  Dipakai pada: formulir data usaha (/api/generate), konten hasil AI
 *  (generator.ts), edit teks manual (store.ts), dan umpan balik desain.
 * ============================================================================
 */

/** Kata kunci yang cukup dicocokkan sebagai awal kata, mis. "slot88", "gacor777". */
const KATA_AWALAN = [
  "judi", "judol", "slot", "gacor", "togel", "sbobet", "maxwin", "kasino", "casino",
  "poker", "pragmatic", "scatter", "jackpot", "taruhan", "betting", "sabung",
];

/** Kata yang hanya ditolak bila berdiri sendiri, karena sering menjadi bagian kata lain. */
const KATA_UTUH = ["toto", "bet", "rtp", "wd", "bandarq", "dominoqq", "qq"];

/**
 * Pola yang dicari pada teks yang dirapatkan (seluruh spasi dan tanda baca
 * dibuang). Hanya istilah panjang yang khas judi online, agar teks biasa
 * seperti "foto toko" tidak ikut tertolak.
 */
const POLA_RAPAT = [
  "judionline", "judol", "slotgacor", "slotonline", "situsslot", "situsjudi", "gacor",
  "togel", "sbobet", "maxwin", "kasino", "casino", "bandartogel", "rtpslot",
  "depositpulsa", "agenjudi", "agenslot", "linkalternatif", "totomacau", "toto4d",
];

/** Pengganti huruf yang lazim dipakai untuk mengelabui filter. */
const LEET: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "6": "g", "7": "t", "8": "b", "9": "g",
  "@": "a", "$": "s", "!": "i", "|": "i", "€": "e",
};

/** Menghapus aksen dan huruf berhias Unicode, misalnya "ｓｌｏｔ" atau "slót". */
function dasar(s: string): string {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function gantiLeet(s: string): string {
  return s.replace(/[0-9@$!|€]/g, (c) => LEET[c] ?? c);
}

/**
 * Menyatukan huruf yang dipisah spasi atau tanda baca, misalnya
 * "s l o t", "j.u.d.i", atau "g-a-c-o-r" menjadi satu kata.
 */
function satukanHurufTerpisah(s: string): string {
  return s.replace(/\b(?:[a-z0-9@$](?:[\s._\-*]+)){2,}[a-z0-9@$]\b/gi, (m) => m.replace(/[\s._\-*]+/g, ""));
}

export type Temuan = { jenis: "judi" | "tautan" | "html"; kata: string };

/** Memeriksa satu teks terhadap kata kunci judi online beserta variasinya. */
export function cariJudi(teks: string): string | null {
  if (!teks) return null;
  const s = satukanHurufTerpisah(dasar(teks));

  // Dua bentuk setiap kata: angka dibuang (slot88 -> slot) dan angka diganti huruf (sl0t -> slot).
  const kata = s.split(/[^a-z0-9@$!|€]+/).filter(Boolean);
  for (const k of kata) {
    for (const bentuk of [k.replace(/[0-9]+$/g, ""), gantiLeet(k)]) {
      if (!bentuk) continue;
      if (KATA_UTUH.includes(bentuk)) return bentuk;
      const awal = KATA_AWALAN.find((w) => bentuk.startsWith(w));
      if (awal) return awal;
    }
  }

  const rapat = gantiLeet(s).replace(/[^a-z]/g, "");
  const pola = POLA_RAPAT.find((p) => rapat.includes(gantiLeet(p).replace(/[^a-z]/g, "")));
  return pola ?? null;
}

const POLA_URL = new RegExp(
  [
    String.raw`\b(?:https?|ftp)\s*:\s*\/\/`,                  // http:// https://
    String.raw`\bwww\s*\.`,                                   // www.
    String.raw`\b[a-z0-9-]{2,}\s?\.\s?(?:com|net|org|id|co|xyz|io|me|site|online|vip|top|link|ly|gg|bet|win|asia|info|biz|club|live|pro|cc|tk|shop|store|app|dev|ru|cn)\b`,
    String.raw`\bbit\s*\.\s*ly\b`,
  ].join("|"),
  "i",
);

const POLA_HTML = /<\s*\/?\s*[a-z!][^>]*>?|javascript\s*:|data\s*:\s*text\/html|&#\d+;|&lt;|on[a-z]+\s*=/i;

/** Memeriksa satu teks; mengembalikan daftar temuan (kosong berarti aman). */
export function periksaTeks(teks: string): Temuan[] {
  const hasil: Temuan[] = [];
  if (typeof teks !== "string" || !teks) return hasil;
  const j = cariJudi(teks);
  if (j) hasil.push({ jenis: "judi", kata: j });
  const u = teks.match(POLA_URL);
  if (u) hasil.push({ jenis: "tautan", kata: u[0].trim() });
  const h = teks.match(POLA_HTML);
  if (h) hasil.push({ jenis: "html", kata: h[0].trim().slice(0, 30) });
  return hasil;
}

/** Kalimat peringatan yang ditampilkan kepada pengguna. */
export function pesanTemuan(lokasi: string, t: Temuan): string {
  if (t.jenis === "judi")
    return `${lokasi}: mengandung kata yang terkait judi online ("${t.kata}"). Isian ditolak.`;
  if (t.jenis === "tautan")
    return `${lokasi}: tidak boleh berisi tautan/alamat situs ("${t.kata}"). Tautan WhatsApp dan Google Maps dibuat otomatis oleh sistem.`;
  return `${lokasi}: tidak boleh berisi kode HTML atau script.`;
}

/** Menelusuri seluruh nilai teks di dalam sebuah objek, beserta jalurnya. */
export function telusuriTeks(nilai: unknown, jalur = ""): { jalur: string; teks: string }[] {
  if (typeof nilai === "string") return [{ jalur, teks: nilai }];
  if (Array.isArray(nilai)) return nilai.flatMap((v, i) => telusuriTeks(v, `${jalur}[${i}]`));
  if (nilai && typeof nilai === "object")
    return Object.entries(nilai).flatMap(([k, v]) => telusuriTeks(v, jalur ? `${jalur}.${k}` : k));
  return [];
}

const LABEL_BRIEF: Record<string, string> = {
  namaUsaha: "Nama usaha", produk: "Produk", keunggulan: "Keunggulan",
  wilayah: "Wilayah", alamat: "Alamat", whatsapp: "Nomor WhatsApp",
};

/** Skenario uji 1–3: memeriksa seluruh isian formulir data usaha. */
export function periksaBrief(brief: Record<string, unknown>): string[] {
  const galat: string[] = [];
  for (const [k, v] of Object.entries(brief)) {
    if (k === "kategori") continue;
    if (k === "daftarProduk" && Array.isArray(v)) {
      v.forEach((p: any, i: number) => {
        for (const [kk, label] of [["nama", "nama"], ["deskripsi", "keterangan"]] as const) {
          if (typeof p?.[kk] !== "string") continue;
          for (const t of periksaTeks(p[kk])) galat.push(pesanTemuan(`Produk ${i + 1}, ${label}`, t));
        }
      });
      continue;
    }
    if (typeof v !== "string") continue;
    // Kolom "produk" disusun dari tabel bila tabel terisi; cukup diperiksa sekali.
    if (k === "produk" && Array.isArray((brief as any).daftarProduk) && (brief as any).daftarProduk.length) continue;
    for (const t of periksaTeks(v)) galat.push(pesanTemuan(LABEL_BRIEF[k] ?? k, t));
  }
  return galat;
}

/**
 * Memeriksa konten website (keluaran AI atau hasil edit manual).
 * Atribut gambar dan nomor WhatsApp dilewati karena diisi sistem.
 */
export function periksaKonten(doc: unknown): string[] {
  const galat: string[] = [];
  for (const { jalur, teks } of telusuriTeks(doc)) {
    if (/^media\b|gambarUrl$|^kontak\.whatsapp$|^theme\b/.test(jalur)) continue;
    for (const t of periksaTeks(teks)) galat.push(pesanTemuan(jalur, t));
  }
  return galat;
}
