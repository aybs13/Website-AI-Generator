import { NextResponse } from "next/server";
import { tayangkan, pulihkan, ambil, semua, gantiTema, simpanMedia, simpanKonten, milikPengguna } from "@/lib/store";
import { penggunaSaatIni } from "@/lib/auth";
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
  const { aksi, subdomain, versi, preset, media, produkGambar, konten } = await req.json();

  // Setiap aksi yang mengubah data wajib melewati pemeriksaan kepemilikan.
  if (!userId || !milikPengguna(subdomain, userId)) {
    return NextResponse.json({ error: "Tidak berwenang" }, { status: 403 });
  }

  const selesai = (site: unknown) => {
    revalidatePath(`/s/${subdomain}`);
    return NextResponse.json({ site });
  };

  if (aksi === "tayangkan") return selesai(tayangkan(subdomain));
  if (aksi === "pulihkan") return selesai(pulihkan(subdomain, versi));
  if (aksi === "tema") return selesai(gantiTema(subdomain, preset));
  if (aksi === "media") return selesai(simpanMedia(subdomain, media ?? {}, produkGambar));
  if (aksi === "konten") {
    const hasil = simpanKonten(subdomain, konten ?? {});
    if ("galat" in hasil) return NextResponse.json({ galat: hasil.galat }, { status: 400 });
    return selesai(hasil.site);
  }
  return NextResponse.json({ error: "aksi tidak dikenal" }, { status: 400 });
}
