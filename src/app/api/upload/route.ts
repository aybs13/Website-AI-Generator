import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PNG_AWAL = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Daftar putih berdasarkan ISI berkas, bukan tipe MIME kiriman klien. */
const TANDA_TANGAN: { ext: string; cocok: (b: Buffer) => boolean }[] = [
  { ext: "jpg",  cocok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  // Delapan byte pembuka PNG dibandingkan satu per satu, bukan lewat
  // Buffer.equals(), agar tidak bergantung pada definisi tipe Buffer yang
  // berubah antar versi @types/node.
  { ext: "png",  cocok: (b) => PNG_AWAL.every((v, i) => b[i] === v) },
  { ext: "webp", cocok: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  { ext: "avif", cocok: (b) => b.subarray(4, 8).toString() === "ftyp" && /avif|avis/.test(b.subarray(8, 12).toString()) },
];

const MAKS_BYTE = 8 * 1024 * 1024;   // batas berkas masuk
const LEBAR_MAKS = 1800;             // cukup untuk layar retina tanpa berlebihan
const MUTU_WEBP = 78;

/**
 * POST /api/upload  (multipart/form-data, field "file", boleh banyak)
 *
 * Alur pemrosesan:
 *   1. Ukuran berkas diperiksa terhadap batas maksimum.
 *   2. Tipe berkas ditentukan dari TANDA TANGAN BYTE, bukan dari header
 *      Content-Type yang dikirim klien — header tersebut mudah dipalsukan,
 *      sehingga pemeriksaan berbasis isi jauh lebih dapat dipercaya.
 *   3. Gambar diperkecil hingga lebar maksimum lalu dikonversi ke WebP.
 *      Langkah ini penting untuk performa: foto 5 MB dari kamera ponsel
 *      biasanya menyusut menjadi di bawah 200 KB tanpa penurunan mutu yang
 *      terlihat, sehingga skor Lighthouse tetap terjaga (KNF-02).
 *   4. Nama berkas dibangkitkan sistem memakai UUID; nama asli dari pengguna
 *      tidak pernah dipakai, sehingga celah path traversal tertutup (KNF-07).
 *   5. Gambar disimpan ulang (re-encode) sehingga seluruh metadata, termasuk
 *      EXIF lokasi GPS, terhapus. sharp tidak menyalin metadata kecuali
 *      .withMetadata() dipanggil, dan pemanggilan itu sengaja tidak dipakai
 *      (Subbab 2.2.9 butir g, skenario uji keamanan 8).
 *
 * Berkas disimpan di data/uploads dan disajikan lewat /api/media/<nama>,
 * bukan lewat folder public. Sebabnya, Next.js memetakan isi folder public
 * saat peladen dijalankan, sehingga berkas yang diunggah setelah itu tidak
 * akan terbaca.
 */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ ok: false, galat: "Bukan form-data" }, { status: 400 });

  const berkas = form.getAll("file").filter((f): f is File => f instanceof File);
  if (berkas.length === 0)
    return NextResponse.json({ ok: false, galat: "Tidak ada berkas" }, { status: 400 });
  if (berkas.length > 12)
    return NextResponse.json({ ok: false, galat: "Maksimal 12 berkas sekali unggah" }, { status: 400 });

  const dir = path.join(process.cwd(), "data", "uploads");
  await fs.mkdir(dir, { recursive: true });

  const urls: string[] = [];
  const ditolak: string[] = [];

  for (const f of berkas) {
    if (f.size > MAKS_BYTE) {
      ditolak.push(`${f.name}: melebihi batas 8 MB`);
      continue;
    }

    const asli = Buffer.from(await f.arrayBuffer());
    const jenis = TANDA_TANGAN.find((t) => t.cocok(asli));
    if (!jenis) {
      ditolak.push(`${f.name}: bukan berkas gambar yang dikenali`);
      continue;
    }

    try {
      const olahan = await sharp(asli)
        .rotate()                                   // hormati orientasi EXIF ponsel
        .resize({ width: LEBAR_MAKS, withoutEnlargement: true })
        .webp({ quality: MUTU_WEBP })
        .toBuffer();

      const nama = `${crypto.randomUUID()}.webp`;
      await fs.writeFile(path.join(dir, nama), olahan);
      urls.push(`/api/media/${nama}`);
    } catch {
      ditolak.push(`${f.name}: gagal diproses, berkas mungkin rusak`);
    }
  }

  return NextResponse.json({ ok: urls.length > 0, urls, ditolak });
}
