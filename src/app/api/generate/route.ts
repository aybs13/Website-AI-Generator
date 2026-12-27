import { NextResponse } from "next/server";
import { BriefSchema, ringkasGalat } from "@/lib/schema";
import { generateSite } from "@/lib/generator";
import { simpanVersi, subdomainUnik, ambil, milikPengguna } from "@/lib/store";
import { pastikanPengguna } from "@/lib/auth";
import { lolosBatas } from "@/lib/ratelimit";
import { periksaBrief } from "@/lib/keamanan";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/generate
 * Seluruh pemanggilan API LLM terjadi DI SISI PELADEN, sehingga kunci API tidak
 * pernah sampai ke peramban pengguna (kebutuhan non-fungsional KNF-06).
 */
export async function POST(req: Request) {
  const userId = pastikanPengguna();

  // Membatasi laju agar satu pengguna tidak dapat menghabiskan saldo API.
  const batas = lolosBatas("generate:" + userId, 12, 60_000);
  if (!batas.ok) {
    return NextResponse.json(
      { ok: false, galat: [`Terlalu banyak permintaan. Coba lagi dalam ${batas.sisaDetik} detik.`] },
      { status: 429 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = BriefSchema.safeParse(body?.brief);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, galat: ringkasGalat(parsed.error) }, { status: 400 });
  }

  const brief = parsed.data;

  // Skenario uji keamanan 1–3: kata kunci judi online (beserta variasi
  // penulisannya), tautan, dan kode HTML ditolak sebelum sampai ke model.
  const temuan = periksaBrief(brief);
  if (temuan.length) {
    return NextResponse.json({ ok: false, galat: temuan, keamanan: true }, { status: 400 });
  }

  // simulasiCacat=true membuat percobaan pertama sengaja gagal validasi agar
  // mekanisme pengulangan otomatis terlihat saat demonstrasi (mode mock saja).
  const hasil = await generateSite(brief, body?.simulasiCacat === true, body?.media);

  if (!hasil.ok || !hasil.doc) {
    return NextResponse.json(
      { ok: false, galat: hasil.galat, log: hasil.log, meta: hasil.meta, ditolakAgen: hasil.ditolakAgen === true },
      { status: 422 },
    );
  }

  // Subdomain yang dikirim klien hanya dipakai bila memang milik pengguna ini.
  const subdomain = body?.subdomain && milikPengguna(body.subdomain, userId)
    ? body.subdomain
    : subdomainUnik(brief.namaUsaha);

  simpanVersi(subdomain, brief, hasil.doc, body?.catatan || "Hasil generasi", {
    durasiMs: hasil.meta.durasiMs,
    percobaan: hasil.meta.percobaan,
    tokenKeluar: hasil.meta.tokenKeluar,
    provider: hasil.meta.provider,
    at: new Date().toISOString(),
    revisi: hasil.meta.revisi,
    skor: hasil.meta.tinjauan?.at(-1)?.skor,
  }, userId);

  // Tanpa ini, halaman tayang menyajikan versi lama sampai masa ISR habis.
  revalidatePath(`/s/${subdomain}`);

  return NextResponse.json({ ok: true, subdomain, doc: hasil.doc, log: hasil.log, meta: hasil.meta });
}
