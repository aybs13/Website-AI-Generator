import "../aplikasi.css";
import Link from "next/link";
import { semua } from "@/lib/store";
import { penggunaSaatIni } from "@/lib/auth";
import { alamatPublik, PUNYA_DOMAIN } from "@/lib/alamat";

export const dynamic = "force-dynamic";

export default function Dasbor() {
  // Hanya website milik pengguna yang sedang masuk. Sebelumnya halaman ini
  // menampilkan seluruh website beserta nomor WhatsApp pemiliknya.
  const userId = penggunaSaatIni();
  const sites = userId ? semua(userId) : [];

  return (
    <main className="app mx-auto max-w-5xl px-6 py-12">
      <Link href="/" className="text-sm text-slate-400 transition-colors hover:text-emerald-300">
        ← Beranda
      </Link>

      <header className="naik mb-9 mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-[.18em] text-emerald-400">
            Koleksi kamu
          </p>
          <h1 className="text-[clamp(1.8rem,4vw,2.6rem)] font-semibold tracking-tight">
            Website Saya
          </h1>
        </div>
        <Link href="/buat"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-emerald-300 to-emerald-500
            px-5 py-2.5 text-sm font-semibold text-emerald-950 shadow-[0_12px_34px_-14px_rgba(52,211,166,.85)]
            transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-0.5 hover:brightness-110">
          + Buat Baru
        </Link>
      </header>

      {sites.length === 0 && (
        <div className="naik naik-2 rounded-2xl border border-dashed border-white/15 bg-white/[.02] p-14 text-center">
          <p className="mx-auto max-w-sm text-[15px] leading-relaxed text-slate-400">
            {userId
              ? <>Belum ada website. Klik <b className="text-slate-200">Buat Baru</b> untuk memulai.</>
              : <>Belum ada sesi di peramban ini. Buat satu website dulu lewat{" "}
                 <b className="text-slate-200">Buat Baru</b>, lalu koleksimu akan muncul di sini.</>}
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {sites.map((s, i) => {
          const tayang = s.status === "published";
          return (
            <article key={s.subdomain}
              className="kaca naik group relative overflow-hidden rounded-2xl p-6 transition-all duration-500
                ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:border-emerald-400/30"
              style={{ animationDelay: `${i * 70}ms` }}>

              {/* cahaya lembut yang muncul saat kursor mendekat */}
              <span aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500
                  group-hover:opacity-100
                  [background:radial-gradient(360px_circle_at_50%_0%,rgba(52,211,166,.14),transparent_70%)]" />

              <div className="relative flex flex-wrap items-center gap-3">
                <b className="text-[17px] tracking-tight">{s.brief.namaUsaha}</b>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                  tayang
                    ? "bg-emerald-400/12 text-emerald-300 ring-1 ring-emerald-400/30"
                    : "bg-white/[.06] text-slate-400 ring-1 ring-white/10"}`}>
                  {tayang ? "Tayang" : "Draf"}
                </span>
              </div>

              <p className="relative mt-1.5 flex items-center gap-2 font-mono text-[11.5px] text-slate-500">
                {!PUNYA_DOMAIN && (
                  <span className="rounded bg-amber-400/12 px-1.5 py-0.5 text-[10px] font-semibold uppercase not-italic tracking-wide text-amber-300">
                    lokal
                  </span>
                )}
                {alamatPublik(s.subdomain).teks}
              </p>

              <dl className="relative mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-500">Produk</dt>
                  <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">
                    {s.versions[0].doc.produk.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-500">Versi</dt>
                  <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">{s.versions.length}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-500">Generasi</dt>
                  <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">
                    {s.logs[0] ? `${(s.logs[0].durasiMs / 1000).toFixed(1)} dtk` : "—"}
                  </dd>
                </div>
              </dl>

              {s.logs[0] && (
                <p className="relative mt-3 text-[12px] text-slate-500">
                  {s.logs[0].percobaan}× percobaan · provider {s.logs[0].provider}
                </p>
              )}

              <div className="relative mt-5 flex flex-wrap gap-2">
                <Link href={`/s/${s.subdomain}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[.05]
                    px-3 py-1.5 text-[13px] font-semibold text-slate-100 transition-colors hover:bg-white/[.1]">
                  Buka website ↗
                </Link>
                <Link href="/buat"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[.05]
                    px-3 py-1.5 text-[13px] font-semibold text-slate-100 transition-colors hover:bg-white/[.1]">
                  Buat baru
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
