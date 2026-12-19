import { NextResponse } from "next/server";
import { tayangkan, pulihkan, ambil, semua, gantiTema, simpanMedia, simpanKonten, milikPengguna, terapkanDesain } from "@/lib/store";
import { penggunaSaatIni } from "@/lib/auth";
import { validasiParamTema } from "@/lib/schema";
import { THEME_IDS, type ThemeId } from "@/lib/themes";
import { terjemahUmpanBalik, desainAlternatif } from "@/lib/desain";
import { lolosBatas } from "@/lib/ratelimit";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const userId = penggunaSaatIni();
  if (!userId) return NextResponse.json({ sites: [] });
  const sub = new URL(req.url).searchParams.get("subdomain");
  if (sub) {
    return NextResponse.json({ site: milikPengguna(sub, userId) ? ambil(sub) : null });
  }
  return NextResponse.json({ sites: semua(userId) });
}

export async function POST(req: Request) {
  const userId = penggunaSaatIni();
  const body = await req.json().catch(() => ({}));
  const { aksi, subdomain, versi, preset, media, produkGambar, konten, param, umpanBalik } = body ?? {};

  // Setiap aksi yang mengubah data wajib melewati pemeriksaan kepemilikan:
  // cookie sesi bertanda tangan HMAC berperan sebagai token kelola. Tanpa
  // token yang benar, perubahan ditolak (skenario uji keamanan 9).
  if (!userId || !milikPengguna(subdomain, userId)) {
    return NextResponse.json({ error: "Tidak berwenang" }, { status: 403 });
  }

  const selesai = (site: unknown) => {
    revalidatePath(`/s/${subdomain}`);
    return NextResponse.json({ site });
  };

  if (aksi === "tayangkan") return selesai(tayangkan(subdomain));
  if (aksi === "pulihkan") return selesai(pulihkan(subdomain, versi));
  if (aksi === "tema") {
    if (!THEME_IDS.includes(preset)) return NextResponse.json({ galat: ["Tema tidak dikenal."] }, { status: 400 });
    return selesai(gantiTema(subdomain, preset as ThemeId));
  }

  /* ------------------- penyesuaian desain (Subbab 2.2.8) ------------------- */
  const temaSekarang = () => ambil(subdomain)!.versions[0].doc.theme;

  // c. Pengaturan manual lewat panel, tanpa AI.
  if (aksi === "desain-manual") {
    const { sah, ditolak } = validasiParamTema(param);
    delete (sah as any).preset;
    if (Object.keys(sah).length === 0)
      return NextResponse.json({ galat: ditolak.length ? ditolak : ["Tidak ada perubahan."] }, { status: 400 });
    const site = terapkanDesain(subdomain, sah, `Pengaturan manual: ${Object.keys(sah).join(", ")}`);
    revalidatePath(`/s/${subdomain}`);
    return NextResponse.json({ site, diterapkan: sah, ditolak });
  }

  // b. Desain alternatif: kombinasi parameter baru, konten sama.
  if (aksi === "desain-alternatif") {
    const ubah = desainAlternatif(temaSekarang());
    const site = terapkanDesain(subdomain, ubah, "Desain alternatif");
    revalidatePath(`/s/${subdomain}`);
    return NextResponse.json({ site, diterapkan: ubah, ditolak: [] });
  }

  // a. Umpan balik berbahasa alami, diterjemahkan Claude menjadi parameter tema.
  if (aksi === "desain-umpan-balik") {
    const batas = lolosBatas("desain:" + userId, 20, 60_000);
    if (!batas.ok)
      return NextResponse.json({ galat: [`Terlalu banyak permintaan. Coba lagi dalam ${batas.sisaDetik} detik.`] }, { status: 429 });
    const hasil = await terjemahUmpanBalik(String(umpanBalik ?? ""), temaSekarang());
    if (!hasil.ok) return NextResponse.json({ galat: hasil.galat }, { status: 400 });
    if (Object.keys(hasil.ubah).length === 0) {
      return NextResponse.json({
        site: ambil(subdomain), diterapkan: {}, ditolak: hasil.ditolak,
        penjelasan: hasil.penjelasan || "Tidak ada perubahan tampilan yang dikenali.", sumber: hasil.sumber,
      });
    }
    const site = terapkanDesain(subdomain, hasil.ubah, `Umpan balik: "${String(umpanBalik).trim().slice(0, 80)}"`);
    revalidatePath(`/s/${subdomain}`);
    return NextResponse.json({
      site, diterapkan: hasil.ubah, ditolak: hasil.ditolak, penjelasan: hasil.penjelasan, sumber: hasil.sumber,
    });
  }

  if (aksi === "media") return selesai(simpanMedia(subdomain, media ?? {}, produkGambar));
  if (aksi === "konten") {
    const hasil = simpanKonten(subdomain, konten ?? {});
    if ("galat" in hasil) return NextResponse.json({ galat: hasil.galat }, { status: 400 });
    return selesai(hasil.site);
  }
  return NextResponse.json({ error: "aksi tidak dikenal" }, { status: 400 });
}
