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
  quote: [string, string];
  galeri: [string, string];
};

const BANK: Record<string, Bank> = {
  kuliner: {
    tag: ["Rasa yang bikin balik lagi", "Dibuat segar setiap hari", "Nikmat dari dapur kami"],
    about: "menyajikan {p} yang dibuat segar setiap hari. Kami percaya rasa yang jujur lahir dari bahan yang dipilih dengan teliti.",
    feats: [["Bahan Segar", "Diolah setiap hari, tanpa bahan pengawet."],
            ["Harga Bersahabat", "Kualitas kafe, harga warung."],
            ["Pesan Cepat", "Langsung lewat WhatsApp, tanpa aplikasi."]],
    quote: ["Sekali coba langsung jadi langganan. Rasanya konsisten dan pelayanannya ramah.", "Andi, pelanggan"],
    galeri: ["Suasana Tempat Kami", "Sedikit gambaran suasana dan proses di dapur kami."],
  },
  fesyen: {
    tag: ["Gaya yang jadi milikmu", "Dijahit rapi, dipakai percaya diri", "Busana untuk keseharianmu"],
    about: "menghadirkan {p} dengan jahitan rapi dan bahan yang nyaman dipakai seharian.",
    feats: [["Bahan Nyaman", "Dipilih agar adem dan tidak mudah kusut."],
            ["Jahitan Rapi", "Diperiksa satu per satu sebelum dikirim."],
            ["Bisa Custom", "Ukuran dan warna dapat disesuaikan."]],
    quote: ["Bahannya adem dan jahitannya rapi. Sudah tiga kali pesan dan tidak pernah kecewa.", "Nur, pelanggan"],
    galeri: ["Galeri Koleksi", "Beberapa potret koleksi dan detail jahitan kami."],
  },
  kerajinan: {
    tag: ["Buatan tangan, bukan buatan mesin", "Karya yang punya cerita", "Detail yang dikerjakan sabar"],
    about: "membuat {p} secara handmade dengan perhatian pada detail yang sering terlewat di produk pabrikan.",
    feats: [["Handmade", "Dikerjakan satu per satu oleh perajin."],
            ["Bahan Lokal", "Mendukung pemasok di sekitar kami."],
            ["Bisa Custom", "Motif dan ukuran sesuai permintaan."]],
    quote: ["Detailnya halus dan rapi. Cocok sekali untuk hadiah.", "Sinta, pelanggan"],
    galeri: ["Galeri Karya", "Beberapa karya yang pernah kami kerjakan."],
  },
  jasa: {
    tag: ["Beres tanpa ribet", "Dikerjakan orang yang paham", "Layanan yang bisa diandalkan"],
    about: "melayani {p} dengan proses yang jelas dari awal sampai selesai.",
    feats: [["Transparan", "Biaya dan tahapan dijelaskan di depan."],
            ["Tepat Waktu", "Selesai sesuai kesepakatan."],
            ["Bergaransi", "Ada perbaikan bila hasil belum sesuai."]],
    quote: ["Prosesnya jelas, hasilnya rapi, dan tidak ada biaya tambahan mendadak.", "Rudi, pelanggan"],
    galeri: ["Galeri Pekerjaan", "Beberapa hasil pekerjaan yang pernah kami tangani."],
  },
  pertanian: {
    tag: ["Langsung dari kebun", "Segar sampai ke tanganmu", "Panen hari ini, kirim hari ini"],
    about: "menyediakan {p} yang dipanen langsung dari kebun sendiri.",
    feats: [["Panen Sendiri", "Dari kebun kami, bukan tengkulak."],
            ["Segar", "Dikirim di hari yang sama."],
            ["Harga Adil", "Untung petani, hemat pembeli."]],
    quote: ["Sayurnya segar dan tahan lama di kulkas. Harganya juga masuk akal.", "Ibu Tati, pelanggan"],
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
  const produk = parseProduk(brief.produk);
  const daftar = produk.slice(0, 3).map((p) => p.nama.toLowerCase()).join(", ") || "produk pilihan";
  const beda = (brief.keunggulan || "").trim();
  const wil = (brief.wilayah || "").trim();

  const doc: any = {
    meta: {
      judul: potong(`${brief.namaUsaha} — ${w.tag[seed % w.tag.length]}`, 60).replace(/\.$/, ""),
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
      { type: "testimoni", props: { judul: "Kata Pelanggan", teks: w.quote[0], oleh: w.quote[1] } },
      { type: "galeri", props: { judul: w.galeri[0], lead: w.galeri[1] } },
      { type: "kontak", props: { judul: "Siap Pesan?", teks: "Klik tombol di bawah, pesananmu langsung masuk ke WhatsApp kami.", cta: "Pesan Sekarang" } },
      { type: "footer", props: { teks: `© ${new Date().getFullYear()} ${brief.namaUsaha}${wil ? " — " + wil : ""}`.slice(0, 160) } },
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
