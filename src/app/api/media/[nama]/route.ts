import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const MIME: Record<string, string> = {
  webp: "image/webp", jpg: "image/jpeg", png: "image/png", avif: "image/avif",
};

/**
 * GET /api/media/<nama>
 * Menyajikan gambar yang diunggah pengguna dari data/uploads.
 * Nama berkas divalidasi ketat (UUID + ekstensi) sehingga tidak dapat dipakai
 * untuk menjangkau berkas di luar direktori tersebut.
 */
export async function GET(_req: Request, { params }: { params: { nama: string } }) {
  const nama = params.nama;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|avif)$/i.test(nama))
    return new Response("Nama berkas tidak valid", { status: 400 });

  const ext = nama.split(".").pop()!.toLowerCase();
  try {
    const buf = await fs.readFile(path.join(process.cwd(), "data", "uploads", nama));
    return new Response(new Uint8Array(buf), {
      headers: {
        "content-type": MIME[ext] ?? "application/octet-stream",
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Tidak ditemukan", { status: 404 });
  }
}
