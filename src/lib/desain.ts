import crypto from "node:crypto";
import { validasiParamTema, type ParamTemaDoc } from "./schema";
import {
  GAYA_TATA_LETAK, PALET, PALET_IDS, HURUF, HURUF_IDS, HERO_IDS, KARTU_IDS, FITUR_IDS, GALERI_IDS, SUDUT_IDS,
  URUTAN_IDS, nilaiEfektif,
} from "./themes";
import { desainSystemPrompt, desainUserPrompt } from "./prompt";
import { panggilModel, parseJsonModel, sedangMock, modelUntuk } from "./generator";
import { terjemahUmpanBalikMock } from "./mock";
import { periksaTeks, pesanTemuan } from "./keamanan";

/**
 * ============================================================================
 *  PENYESUAIAN DESAIN BERBASIS UMPAN BALIK  (Subbab 2.2.8)
 * ----------------------------------------------------------------------------
 *  Tiga cara mengubah tampilan, semuanya hanya menyentuh parameter tema:
 *    a. umpan balik berbahasa alami  -> Claude menerjemahkan jadi parameter
 *    b. desain alternatif            -> sistem mengacak kombinasi parameter
 *    c. pengaturan manual            -> panel pengaturan (tanpa AI)
 *  Konten teks TIDAK pernah dihasilkan ulang. Setiap hasil divalidasi terhadap
 *  daftar nilai yang diizinkan sebelum diterapkan, lalu disimpan sebagai versi
 *  baru sehingga pengguna dapat kembali ke desain sebelumnya.
 * ============================================================================
 */

/** Daftar parameter beserta nilai yang diizinkan, dikirim ke model sebagai acuan. */
export function daftarParameter(): string {
  return [
    `palet  : ${PALET_IDS.map((id) => `${id} (${PALET[id].nama}, ${PALET[id].nuansa})`).join("; ")}`,
    `huruf  : ${HURUF_IDS.map((id) => `${id} (${HURUF[id].kesan})`).join("; ")}`,
    `hero   : ${HERO_IDS.join(", ")}  (tengah, kiri = rata kiri, belah = dibagi dua dengan foto, poster = judul raksasa dan foto lebar, kolase = tumpukan foto miring, bingkai = foto berbingkai dengan kartu teks)`,
    `kartu  : ${KARTU_IDS.join(", ")}  (gaya produk; melayang = kartu menumpuk foto dengan label harga, menu = daftar harga bertitik ala papan menu)`,
    `fitur  : ${FITUR_IDS.join(", ")}  (gaya keunggulan; daftar = baris lebar dengan angka besar)`,
    `galeri : ${GALERI_IDS.join(", ")}  (susunan galeri; masonry = foto beragam tinggi seperti papan pin)`,
    `sudut  : ${SUDUT_IDS.join(", ")}  (bentuk sudut kartu dan tombol)`,
    `urutan : larik berisi ${URUTAN_IDS.join(", ")}  (urutan bagian di antara hero dan footer)`,
    `Kombinasi tata letak yang serasi (boleh dipakai bila pengguna minta tampilan "keren", "beda", atau menyebut gayanya): ${GAYA_TATA_LETAK.map((g) => `${g.nama} = ${JSON.stringify(g.param)}`).join("; ")}`,
  ].join("\n");
}

export type HasilUmpanBalik =
  | { ok: true; ubah: Partial<ParamTemaDoc>; ditolak: string[]; penjelasan: string; sumber: string }
  | { ok: false; galat: string[] };

export async function terjemahUmpanBalik(teks: string, sekarang: ParamTemaDoc): Promise<HasilUmpanBalik> {
  const bersih = String(teks ?? "").trim().slice(0, 400);
  if (bersih.length < 3) return { ok: false, galat: ["Tulis umpan balik minimal 3 huruf."] };

  // Pemeriksaan keamanan pada umpan balik itu sendiri.
  const temuan = periksaTeks(bersih);
  if (temuan.some((t) => t.jenis === "judi")) {
    return { ok: false, galat: temuan.filter((t) => t.jenis === "judi").map((t) => pesanTemuan("Umpan balik", t)) };
  }
  const ditolak: string[] = temuan.map((t) =>
    t.jenis === "tautan" ? "permintaan menyisipkan tautan ditolak" : "permintaan menyisipkan kode ditolak");

  // Tautan dan kode dibuang sebelum teks dikirim ke model.
  const untukModel = bersih
    .replace(/<[^>]*>?/g, " ")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, " ")
    .replace(/\b[a-z0-9-]{2,}\.(?:com|net|org|id|co|xyz|io|me|site|online|vip|top|link|ly|gg|bet|win)\S*/gi, " ");

  let mentah: { ubah?: unknown; penjelasan?: unknown };
  let sumber: string;
  if (sedangMock()) {
    mentah = terjemahUmpanBalikMock(bersih);
    sumber = "simulasi";
  } else {
    try {
      const raw = await panggilModel(
        "penulis",
        desainSystemPrompt(daftarParameter()),
        desainUserPrompt(nilaiEfektif(sekarang), untukModel),
        { maxTokens: 2000, temperature: 0.2 },
      );
      mentah = parseJsonModel(raw) as any;
      sumber = modelUntuk("penulis");
    } catch (e: any) {
      // Model tidak tersedia: penerjemah kata kunci tetap memberi hasil.
      mentah = terjemahUmpanBalikMock(bersih);
      sumber = `simulasi (model gagal: ${String(e.message).slice(0, 80)})`;
    }
  }

  const { sah, ditolak: tolakParam } = validasiParamTema(mentah?.ubah ?? {});
  // Preset tidak diubah lewat umpan balik; preset hanya dipilih dari daftar tema.
  delete (sah as any).preset;
  return {
    ok: true,
    ubah: sah,
    ditolak: [...ditolak, ...tolakParam],
    penjelasan: String(mentah?.penjelasan ?? "").replace(/<[^>]*>/g, "").slice(0, 300),
    sumber,
  };
}

const acak = <T,>(daftar: readonly T[], kecuali?: T): T => {
  const pilihan = daftar.filter((x) => x !== kecuali);
  return pilihan[crypto.randomInt(pilihan.length)];
};

/** Desain alternatif: kombinasi parameter baru dengan konten yang sama. */
export function desainAlternatif(sekarang: ParamTemaDoc): Partial<ParamTemaDoc> {
  const e = nilaiEfektif(sekarang);
  return {
    palet: acak(PALET_IDS, e.palet),
    huruf: acak(HURUF_IDS, e.huruf),
    hero: acak(HERO_IDS, e.hero),
    kartu: acak(KARTU_IDS, e.kartu),
    fitur: acak(FITUR_IDS, e.fitur),
    galeri: acak(GALERI_IDS),
    sudut: acak(SUDUT_IDS, e.sudut),
  };
}
