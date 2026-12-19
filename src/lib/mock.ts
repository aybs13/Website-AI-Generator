import type { Brief, SiteDoc } from "./schema";
import { normalisasiWa } from "./prompt";
import { SARAN_TEMA, type ThemeId } from "./themes";

/**
 * GENERATOR SIMULASI (mode "mock").
 * Dipakai ketika LLM_PROVIDER=mock atau API key tidak tersedia, sehingga
 * aplikasi tetap dapat dijalankan dan didemonstrasikan tanpa biaya API.
 * Keluarannya melewati validator skema yang SAMA dengan keluaran model asli,
 * sehingga alur pengujian pada Bab IV tetap sahih untuk mendemonstrasikan
 * mekanisme validasi dan pengulangan otomatis.
 */

type Bank = {
  tag: string[];
  about: string;
  feats: [string, string][];
  galeri: [string, string];
};

const BANK: Record<string, Bank> = {
  kuliner: {
    tag: ["Rasa yang bikin balik lagi", "Dibuat segar setiap hari", "Nikmat dari dapur kami"],
    about: "menyajikan {p} yang dibuat segar setiap hari. Kami percaya rasa yang jujur lahir dari bahan yang dipilih dengan teliti.",
    feats: [["Bahan Segar", "Diolah setiap hari, tanpa bahan pengawet."],
            ["Harga Bersahabat", "Kualitas kafe, harga warung."],
            ["Pesan Cepat", "Langsung lewat WhatsApp, tanpa aplikasi."]],
    galeri: ["Suasana Tempat Kami", "Sedikit gambaran suasana dan proses di dapur kami."],
  },
  fesyen: {
    tag: ["Gaya yang jadi milikmu", "Dijahit rapi, dipakai percaya diri", "Busana untuk keseharianmu"],
    about: "menghadirkan {p} dengan jahitan rapi dan bahan yang nyaman dipakai seharian.",
    feats: [["Bahan Nyaman", "Dipilih agar adem dan tidak mudah kusut."],
            ["Jahitan Rapi", "Diperiksa satu per satu sebelum dikirim."],
            ["Bisa Custom", "Ukuran dan warna dapat disesuaikan."]],
    galeri: ["Galeri Koleksi", "Beberapa potret koleksi dan detail jahitan kami."],
  },
  kerajinan: {
    tag: ["Buatan tangan, bukan buatan mesin", "Karya yang punya cerita", "Detail yang dikerjakan sabar"],
    about: "membuat {p} secara handmade dengan perhatian pada detail yang sering terlewat di produk pabrikan.",
    feats: [["Handmade", "Dikerjakan satu per satu oleh perajin."],
            ["Bahan Lokal", "Mendukung pemasok di sekitar kami."],
            ["Bisa Custom", "Motif dan ukuran sesuai permintaan."]],
    galeri: ["Galeri Karya", "Beberapa karya yang pernah kami kerjakan."],
  },
  jasa: {
    tag: ["Beres tanpa ribet", "Dikerjakan orang yang paham", "Layanan yang bisa diandalkan"],
    about: "melayani {p} dengan proses yang jelas dari awal sampai selesai.",
    feats: [["Transparan", "Biaya dan tahapan dijelaskan di depan."],
            ["Tepat Waktu", "Selesai sesuai kesepakatan."],
            ["Bergaransi", "Ada perbaikan bila hasil belum sesuai."]],
    galeri: ["Galeri Pekerjaan", "Beberapa hasil pekerjaan yang pernah kami tangani."],
  },
  pertanian: {
    tag: ["Langsung dari kebun", "Segar sampai ke tanganmu", "Panen hari ini, kirim hari ini"],
    about: "menyediakan {p} yang dipanen langsung dari kebun sendiri.",
    feats: [["Panen Sendiri", "Dari kebun kami, bukan tengkulak."],
            ["Segar", "Dikirim di hari yang sama."],
            ["Harga Adil", "Untung petani, hemat pembeli."]],
    galeri: ["Galeri Kebun", "Suasana kebun dan proses panen kami."],
  },
};


/** Memotong teks pada batas kata agar kalimat tidak terputus di tengah. */
function potong(s: string, max: number): string {
  if (s.length <= max) return s;
  const p = s.slice(0, max);
  const i = p.lastIndexOf(" ");
  return (i > max * 0.6 ? p.slice(0, i) : p).replace(/[\s,;:.\-]+$/, "") + ".";
}

export function parseProduk(txt: string) {
  return String(txt)
    .split(/[,\n;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((s, i) => {
      const m = s.match(/(\d[\d.]{2,})\s*$/);
      let harga: number;
      let nama = s;
      if (m) {
        harga = parseInt(m[1].replace(/\./g, ""), 10);
        nama = s.slice(0, m.index).replace(/[-–—:]\s*$/, "").trim();
      } else {
        harga = [15000, 20000, 25000, 35000, 45000][i % 5];
      }
      return { nama: (nama || `Produk ${i + 1}`).slice(0, 80), harga, urutan: i + 1 };
    });
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * @param cacat bila true, sengaja menghasilkan keluaran yang melanggar skema.
 *        Dipakai untuk mendemonstrasikan validasi + pengulangan otomatis
 *        (lihat Tabel 4.4 pada laporan).
 */
export function generateMock(brief: Brief, cacat = false): unknown {
  const w = BANK[brief.kategori];
  const seed = hash(brief.namaUsaha + brief.kategori);
  const produk = brief.daftarProduk?.length
    ? brief.daftarProduk.map((p, i) => ({
        nama: p.nama, harga: p.harga, urutan: i + 1,
        ...(p.deskripsi ? { deskripsi: p.deskripsi.slice(0, 160) } : {}),
      }))
    : parseProduk(brief.produk);
  const daftar = produk.slice(0, 3).map((p) => p.nama.toLowerCase()).join(", ") || "produk pilihan";
  const beda = (brief.keunggulan || "").trim();
  const wil = (brief.wilayah || "").trim();

  const doc: any = {
    meta: {
      judul: potong(`${brief.namaUsaha}: ${w.tag[seed % w.tag.length]}`, 60).replace(/\.$/, ""),
      deskripsi: potong(`${brief.namaUsaha}${wil ? " di " + wil : ""} ${w.about.replace("{p}", daftar)}`, 160),
    },
    theme: { preset: (SARAN_TEMA[brief.kategori] ?? "editorial") as ThemeId },
    sections: [
      { type: "hero", props: {
          judul: brief.namaUsaha.slice(0, 60),
          tagline: w.tag[(seed + 1) % w.tag.length],
          sub: potong(`Kami ${w.about.replace("{p}", daftar)}${wil ? ` Melayani ${wil}.` : ""}`, 320),
          cta: "Pesan lewat WhatsApp" } },
      { type: "tentang", props: {
          judul: potong(`Tentang ${brief.namaUsaha}`, 70).replace(/\.$/, ""),
          teks: potong(`${beda ? beda.charAt(0).toUpperCase() + beda.slice(1) + ". " : ""}${brief.namaUsaha} berdiri dengan satu prinsip sederhana: kerjakan dengan benar, dan pelanggan akan kembali dengan sendirinya.`, 600) } },
      { type: "produk", props: { judul: "Produk Kami", lead: "Berikut pilihan yang paling sering dipesan pelanggan." } },
      { type: "keunggulan", props: { judul: "Kenapa Memilih Kami", items: w.feats.map(([judul, teks]) => ({ judul, teks })) } },
      { type: "galeri", props: { judul: w.galeri[0], lead: w.galeri[1] } },
      { type: "kontak", props: { judul: "Siap Pesan?", teks: "Klik tombol di bawah, pesananmu langsung masuk ke WhatsApp kami.", cta: "Pesan Sekarang" } },
      { type: "footer", props: { teks: `© ${new Date().getFullYear()} ${brief.namaUsaha}${wil ? ", " + wil : ""}`.slice(0, 160) } },
    ],
    produk,
    kontak: { whatsapp: normalisasiWa(brief.whatsapp) },
    media: { galeri: [] },
  };

  if (cacat) {
    // Kesalahan khas model: menyisipkan tipe bagian di luar himpunan yang diizinkan.
    doc.sections.splice(3, 0, { type: "carousel_promo", props: { judul: "Promo Spesial" } });
  }
  return doc as SiteDoc;
}

/* ============================================================================
 *  AGEN PENINJAU SIMULASI (mode "mock")
 * ----------------------------------------------------------------------------
 *  Meniru keluaran agen peninjau dengan aturan sederhana pada empat kriteria
 *  yang sama, agar alur writing and review agent tetap dapat didemonstrasikan
 *  tanpa API key.
 * ============================================================================ */
export type HasilTinjauan = {
  skor: { kesesuaian: number; bahasa: number; kelengkapan: number; panjang: number };
  layak: boolean;
  catatan: string[];
};

export function tinjauMock(brief: Brief, doc: SiteDoc, paksaBelumLayak = false): HasilTinjauan {
  const catatan: string[] = [];
  const skor = { kesesuaian: 5, bahasa: 5, kelengkapan: 5, panjang: 5 };
  const nama = brief.namaUsaha.toLowerCase();
  const semuaTeks = JSON.stringify(doc.sections).toLowerCase();

  if (!semuaTeks.includes(nama)) { skor.kesesuaian = 3; catatan.push("Nama usaha belum muncul pada konten."); }
  if (/revolusioner|terbaik di dunia|solusi terdepan|nomor satu/.test(semuaTeks)) {
    skor.bahasa = 3; catatan.push("Hilangkan klaim berlebihan seperti \"terbaik\" atau \"revolusioner\".");
  }
  const jumlahProduk = brief.daftarProduk?.length || parseProduk(brief.produk).length;
  if (doc.produk.length < jumlahProduk) {
    skor.kelengkapan = 3; catatan.push(`Baru ${doc.produk.length} dari ${jumlahProduk} produk yang dimuat.`);
  }
  for (const t of ["hero", "tentang", "keunggulan", "kontak"]) {
    if (!doc.sections.some((s) => s.type === t)) { skor.kelengkapan = Math.min(skor.kelengkapan, 3); catatan.push(`Bagian "${t}" belum ada.`); }
  }
  const tentang = doc.sections.find((s) => s.type === "tentang") as any;
  if (tentang && tentang.props.teks.length < 80) { skor.panjang = 3; catatan.push("Teks bagian tentang terlalu pendek."); }

  if (paksaBelumLayak && catatan.length === 0) {
    skor.bahasa = 3;
    catatan.push("Kalimat pembuka pada bagian hero dapat dibuat lebih ringkas dan konkret.");
  }
  return { skor, layak: Object.values(skor).every((v) => v >= 4), catatan };
}

/* ============================================================================
 *  PENERJEMAH UMPAN BALIK DESAIN SIMULASI (mode "mock")
 * ----------------------------------------------------------------------------
 *  Kata kunci umum dalam umpan balik dipetakan ke parameter tema. Di mode
 *  sungguhan, tugas ini dikerjakan Claude AI (lihat desain.ts).
 * ============================================================================ */
export function terjemahUmpanBalikMock(teks: string): { ubah: Record<string, unknown>; penjelasan: string } {
  const s = teks.toLowerCase();
  const ubah: Record<string, unknown> = {};
  const alasan: string[] = [];
  const ada = (...k: string[]) => k.some((x) => s.includes(x));

  if (ada("gelap", "hitam", "malam", "dark")) { ubah.palet = ada("emas", "mewah") ? "noir" : "malam"; alasan.push("warna dibuat gelap"); }
  else if (ada("cerah", "terang", "ceria", "hidup", "ngejreng")) {
    ubah.palet = ada("hijau") ? "segar" : ada("biru") ? "langit" : ada("merah", "pink", "merah muda") ? "mawar" : "ceria";
    alasan.push("warna dibuat lebih cerah");
  } else if (ada("hijau")) { ubah.palet = "botani"; alasan.push("warna hijau"); }
  else if (ada("biru")) { ubah.palet = ada("tua", "navy") ? "denim" : "samudra"; alasan.push("warna biru"); }
  else if (ada("cokelat", "coklat", "kopi")) { ubah.palet = "mocha"; alasan.push("warna cokelat"); }
  else if (ada("ungu")) { ubah.palet = "safir"; alasan.push("warna ungu"); }
  else if (ada("pink", "merah muda", "lembut", "pastel")) { ubah.palet = "pastel"; alasan.push("warna lembut"); }
  else if (ada("hitam putih", "monokrom", "polos")) { ubah.palet = "monokrom"; alasan.push("warna monokrom"); }

  if (ada("elegan", "mewah", "klasik", "anggun")) { ubah.huruf = ada("klasik") ? "klasik" : "elegan"; alasan.push("huruf lebih elegan"); }
  else if (ada("modern", "kekinian", "tegas")) { ubah.huruf = "grotesk"; alasan.push("huruf lebih modern"); }
  else if (ada("ramah", "santai", "imut", "lucu")) { ubah.huruf = "geometri"; alasan.push("huruf lebih ramah"); }
  else if (ada("rapi", "formal", "profesional")) { ubah.huruf = "netral"; alasan.push("huruf lebih rapi"); }

  if (ada("bulat", "melengkung", "tumpul")) { ubah.sudut = "bulat"; alasan.push("sudut membulat"); }
  else if (ada("kotak", "tajam", "siku")) { ubah.sudut = "tajam"; alasan.push("sudut tajam"); }

  if (ada("poster", "berani", "judul besar", "raksasa")) { Object.assign(ubah, { hero: "poster", kartu: "melayang", fitur: "daftar", galeri: "masonry" }); alasan.push("tata letak poster yang berani"); }
  else if (ada("kolase", "tumpuk", "miring")) { Object.assign(ubah, { hero: "kolase", galeri: "masonry" }); alasan.push("bagian atas berupa kolase foto"); }
  else if (ada("bingkai", "framed")) { ubah.hero = "bingkai"; alasan.push("foto utama berbingkai"); }
  else if (ada("keren", "beda", "unik", "kekinian")) { Object.assign(ubah, { hero: "poster", kartu: "melayang", galeri: "masonry" }); alasan.push("tata letak yang lebih mencolok"); }
  if (ada("papan menu", "daftar harga", "seperti menu", "ala menu", "menu kafe")) { ubah.kartu = "menu"; alasan.push("produk tampil seperti papan menu"); }
  else if (ada("melayang", "label harga")) { ubah.kartu = "melayang"; alasan.push("kartu produk melayang"); }
  if (ada("masonry", "papan pin", "pinterest")) { ubah.galeri = "masonry"; alasan.push("galeri ala papan pin"); }

  if (ubah.hero) { /* sudah ditentukan di atas */ }
  else if (ada("di tengah", "rata tengah", "tengah")) { ubah.hero = "tengah"; alasan.push("judul utama di tengah"); }
  else if (ada("rata kiri", "di kiri", "kiri")) { ubah.hero = "kiri"; alasan.push("judul utama rata kiri"); }
  else if (ada("dibagi dua", "belah", "samping")) { ubah.hero = "belah"; alasan.push("bagian atas dibagi dua"); }

  if ((ada("produk", "katalog", "menu")) && ada("atas", "duluan", "dulu", "pertama", "awal")) {
    ubah.urutan = ["produk", "tentang", "keunggulan", "galeri", "kontak"]; alasan.push("produk dipindah ke atas");
  }

  const tidakBisa = /tautan|link|url|html|script|iframe|kode|http|www\./.test(s);
  const penjelasan = (alasan.length ? `Diterapkan: ${alasan.join(", ")}.` : "Tidak ada perubahan tampilan yang dikenali dari umpan balik ini.")
    + (tidakBisa ? " Permintaan menambah tautan atau kode tidak dapat dilakukan." : "");
  return { ubah, penjelasan };
}
