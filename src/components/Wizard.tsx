"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import SiteRenderer from "./SiteRenderer";
import type { SiteDoc, Brief, Kategori } from "@/lib/schema";
import type { LangkahLog } from "@/lib/generator";
import { THEMES, THEME_IDS, type ThemeId } from "@/lib/themes";
import { alamatPublik, PUNYA_DOMAIN } from "@/lib/alamat";

const KATEGORI: [Kategori, string][] = [
  ["kuliner", "Kuliner / Makanan & Minuman"],
  ["fesyen", "Fesyen / Pakaian"],
  ["kerajinan", "Kerajinan / Handmade"],
  ["jasa", "Jasa"],
  ["pertanian", "Pertanian / Hasil Bumi"],
];

const CONTOH: Brief = {
  namaUsaha: "Kopi Lentera",
  kategori: "kuliner",
  produk: "Kopi susu gula aren 18000, Americano 15000, Roti bakar cokelat 20000, Kopi tubruk 12000",
  keunggulan: "biji kopi dari petani Toraja, digiling setiap pagi, tempatnya nyaman buat kerja",
  wilayah: "Makassar dan sekitarnya",
  whatsapp: "081234567890",
};

const KOSONG: Brief = {
  namaUsaha: "", kategori: "kuliner", produk: "", keunggulan: "", wilayah: "", whatsapp: "",
};

export default function Wizard() {
  const [brief, setBrief] = useState<Brief>(KOSONG);
  const [langkah, setLangkah] = useState<1 | 2 | 3>(1);
  const [sibuk, setSibuk] = useState(false);
  const [unggahSibuk, setUnggahSibuk] = useState(false);
  const [log, setLog] = useState<LangkahLog[]>([]);
  const [doc, setDoc] = useState<SiteDoc | null>(null);
  const [meta, setMeta] = useState<any>(null);
  const [sub, setSub] = useState("");
  const [galat, setGalat] = useState<string[]>([]);
  const [lebar, setLebar] = useState<"desktop" | "mobile">("desktop");
  const [tab, setTab] = useState<"proses" | "desain" | "gambar" | "json">("proses");

  // aset gambar milik pengguna (belum masuk ke doc sampai digenerate/disimpan)
  const [hero, setHero] = useState<string>("");
  const [galeri, setGaleri] = useState<string[]>([]);

  const set = (k: keyof Brief) => (e: any) => setBrief({ ...brief, [k]: e.target.value });

  /* ---------------------------- unggah gambar ---------------------------- */
  async function unggah(files: FileList | null): Promise<string[]> {
    if (!files || files.length === 0) return [];
    setUnggahSibuk(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("file", f));
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const j = await r.json();
      if (j.ditolak?.length) setGalat(j.ditolak);
      return j.urls ?? [];
    } finally {
      setUnggahSibuk(false);
    }
  }

  /** Menyimpan perubahan gambar ke dokumen aktif tanpa membangkitkan ulang teks. */
  async function simpanMedia(next: { hero?: string; galeri?: string[]; produkGambar?: Record<number, string> }) {
    if (!sub) return;
    const r = await fetch("/api/site", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        aksi: "media", subdomain: sub,
        media: { hero: next.hero ?? hero, galeri: next.galeri ?? galeri },
        produkGambar: next.produkGambar,
      }),
    });
    const j = await r.json();
    if (j.site) setDoc(j.site.versions[0].doc);
  }

  /* ------------------------------ generasi ------------------------------ */
  async function generate(simulasiCacat = true) {
    setSibuk(true); setGalat([]); setLog([]);
    try {
      const r = await fetch("/api/generate", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          brief, simulasiCacat, subdomain: sub || undefined,
          media: { hero: hero || undefined, galeri },
        }),
      });
      const j = await r.json();
      setLog(j.log ?? []);
      if (!j.ok) { setGalat(j.galat ?? ["Terjadi kesalahan."]); return; }
      setDoc(j.doc); setMeta(j.meta); setSub(j.subdomain); setLangkah(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) {
      setGalat([e.message]);
    } finally {
      setSibuk(false);
    }
  }

  async function gantiTema(preset: ThemeId) {
    if (!doc) return;
    setDoc({ ...doc, theme: { preset } });   // pratinjau langsung
    await fetch("/api/site", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ aksi: "tema", subdomain: sub, preset }),
    });
  }

  async function tayangkan() {
    await fetch("/api/site", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ aksi: "tayangkan", subdomain: sub }),
    });
    setLangkah(3);
  }

  /* -------------------------------- render ------------------------------- */
  return (
    <main className="app mx-auto max-w-[1400px] px-6 py-8">
      <Link href="/" className="text-sm text-slate-400 transition-colors hover:text-emerald-300">← Beranda</Link>

      <ol className="my-6 flex gap-2">
        {["Ceritakan Usaha", "Atur Tampilan", "Tayangkan"].map((t, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          const on = langkah === n, done = langkah > n;
          return (
            <li key={t} className={`flex flex-1 items-center gap-2.5 rounded-xl border px-4 py-2.5 text-[13.5px] font-semibold transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${
              on ? "border-emerald-400/40 bg-gradient-to-br from-emerald-400 to-emerald-600 text-emerald-950 shadow-[0_12px_30px_-14px_rgba(52,211,166,.9)]"
                 : done ? "border-white/10 bg-white/[.04] text-emerald-300"
                        : "border-white/10 bg-white/[.02] text-slate-400"}`}>
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-bold transition-colors duration-500 ${
                on ? "bg-emerald-950/80 text-emerald-200"
                   : done ? "bg-emerald-400 text-emerald-950" : "bg-white/10 text-slate-400"}`}>{done ? "✓" : n}</span>
              <span className="truncate">{t}</span>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* minmax(0,1fr) mencegah kolom pratinjau melebar melampaui grid */}
        <div className="min-w-0">
          {/* ============================ LANGKAH 1 ============================ */}
          {langkah === 1 && (
            <section className="kaca naik rounded-2xl p-7 md:p-9">
              <h1 className="text-[22px] font-semibold">Ceritakan usahamu</h1>
              <p className="mb-8 mt-1.5 max-w-md text-[14.5px] leading-relaxed text-slate-400">
                Jawab enam pertanyaan, lalu tambahkan foto bila ada. Tidak perlu tahu apa pun
                soal HTML, domain, atau hosting.
              </p>

              <div className="grid gap-x-5 md:grid-cols-2">
                <Field label="Nama usaha">
                  <input className={inp} value={brief.namaUsaha} onChange={set("namaUsaha")} placeholder="Contoh: Kopi Lentera" />
                </Field>
                <Field label="Bidang usaha">
                  <select className={inp} value={brief.kategori} onChange={set("kategori")}>
                    {KATEGORI.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                </Field>
              </div>

              <Field label="Produk unggulan" hint="Pisahkan dengan koma. Boleh sekalian harganya, contoh: Kopi susu 18000">
                <textarea className={`${inp} min-h-[80px]`} value={brief.produk} onChange={set("produk")} />
              </Field>
              <Field label="Apa yang bikin usahamu beda?">
                <textarea className={`${inp} min-h-[70px]`} value={brief.keunggulan} onChange={set("keunggulan")} />
              </Field>

              <div className="grid gap-x-5 md:grid-cols-2">
                <Field label="Wilayah layanan">
                  <input className={inp} value={brief.wilayah} onChange={set("wilayah")} placeholder="Contoh: Makassar dan sekitarnya" />
                </Field>
                <Field label="Nomor WhatsApp">
                  <input className={inp} value={brief.whatsapp} onChange={set("whatsapp")} placeholder="08xxxxxxxxxx" />
                </Field>
              </div>

              {/* ---------- gambar ---------- */}
              <div className="mt-2 rounded-xl border border-white/10 bg-white/[.03] p-4">
                <b className="text-sm">Foto (opsional)</b>
                <p className="mb-3 mt-0.5 text-xs text-slate-400">
                  JPG, PNG, atau WebP. Maksimal 5 MB per berkas. Kalau dikosongkan,
                  website tetap jadi dan foto bisa ditambahkan kapan saja.
                </p>

                <div className="grid gap-4 md:grid-cols-2">
                  <PilihGambar
                    label="Foto utama (hero)"
                    hint="Satu foto mendatar yang paling mewakili usahamu."
                    nilai={hero ? [hero] : []}
                    sibuk={unggahSibuk}
                    onPilih={async (fl) => { const u = await unggah(fl); if (u[0]) setHero(u[0]); }}
                    onHapus={() => setHero("")}
                  />
                  <PilihGambar
                    label="Foto galeri"
                    hint="Bisa pilih beberapa sekaligus, maksimal 12 foto."
                    banyak
                    nilai={galeri}
                    sibuk={unggahSibuk}
                    onPilih={async (fl) => { const u = await unggah(fl); setGaleri((g) => [...g, ...u].slice(0, 12)); }}
                    onHapus={(i) => setGaleri((g) => g.filter((_, x) => x !== i))}
                  />
                </div>
              </div>

              {galat.length > 0 && (
                <ul className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-300">
                  {galat.map((g, i) => <li key={i}>• {g}</li>)}
                </ul>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                <button onClick={() => generate(true)} disabled={sibuk} className={btn}>
                  {sibuk ? "Sedang membuat…" : "Buatkan Website Saya"}
                  {!sibuk && (
                    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor"
                      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                      className="transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-1">
                      <path d="M4 10h11M10.5 5.5 15 10l-4.5 4.5" />
                    </svg>
                  )}
                </button>
                <button onClick={() => setBrief(CONTOH)} className={btnO}>Isi contoh data</button>
              </div>
            </section>
          )}

          {/* ======================= LANGKAH 2 & 3 : PRATINJAU ======================= */}
          {langkah > 1 && doc && (
            <section className="kaca naik overflow-hidden rounded-2xl">
              <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-white/[.04] px-4 py-3 backdrop-blur">
                <button onClick={() => setLangkah(1)} className={btnSm}>← Ubah Data</button>
                <div className="flex overflow-hidden rounded-lg border border-white/10">
                  {(["desktop", "mobile"] as const).map((v) => (
                    <button key={v} onClick={() => setLebar(v)}
                      className={`px-3 py-1.5 text-sm transition-colors ${lebar === v ? "bg-emerald-400 text-emerald-950 font-semibold" : "bg-transparent text-slate-400 hover:text-slate-200"}`}>
                      {v === "desktop" ? "Desktop" : "Seluler"}
                    </button>
                  ))}
                </div>
                {/* Alamat yang ditampilkan mengikuti konfigurasi sebenarnya:
                    jalur lokal bila domain belum dipasang, subdomain penuh
                    bila sudah. Tidak ada alamat yang dijanjikan tanpa ada. */}
                <code className="hidden flex-1 items-center gap-2 truncate rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-slate-400 md:flex">
                  {!PUNYA_DOMAIN && (
                    <span className="shrink-0 rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                      pratinjau lokal
                    </span>
                  )}
                  <span className="truncate">{alamatPublik(sub).teks}</span>
                </code>
                <button onClick={() => setTab("desain")} className={btnSm}>Ganti Tema</button>
                <button onClick={() => generate(false)} disabled={sibuk} className={btnSm}>Buat Ulang</button>
                {langkah === 2
                  ? <button onClick={tayangkan} className={`${btnSm} !border-emerald-800 !bg-emerald-800 !text-white`}>Tayangkan</button>
                  : <a href={`/s/${sub}`} target="_blank" rel="noopener" className={btnSm}>Buka Website ↗</a>}
              </div>

              <div className="bg-[radial-gradient(120%_100%_at_50%_0%,rgba(255,255,255,.06),transparent_70%)] p-4 md:p-6">
                <div className={`mx-auto overflow-hidden border bg-white shadow-[0_1px_2px_rgba(0,0,0,.4),0_30px_70px_-24px_rgba(0,0,0,.85)] border-white/10 transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)] ${
                  lebar === "mobile" ? "max-w-[400px] rounded-[26px]" : "max-w-full rounded-2xl"}`}>
                  <SiteRenderer doc={doc} />
                </div>
              </div>
            </section>
          )}

          {langkah === 3 && (PUNYA_DOMAIN ? (
              <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <b>Website sudah tayang.</b> Alamatnya{" "}
                <a className="underline" href={alamatPublik(sub).href} target="_blank" rel="noopener">
                  {alamatPublik(sub).teks}
                </a>{" "}
                dan sudah dapat dibuka siapa pun.
              </p>
            ) : (
              <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <b>Website sudah ditandai tayang di sistem ini.</b> Alamatnya{" "}
                <a className="underline" href={`/s/${sub}`}>/s/{sub}</a> — hanya dapat dibuka dari
                komputer tempat aplikasi ini dijalankan. Website <b>belum</b> terbit ke internet
                dan belum memiliki domain. Untuk menerbitkannya, aplikasi perlu di-<i>deploy</i> ke
                peladen dan variabel <code>NEXT_PUBLIC_DOMAIN_PUBLIK</code> diisi dengan domain yang
                sudah dimiliki.
              </p>
            ))}
        </div>

        {/* ============================ PANEL KANAN ============================ */}
        <aside className="kaca naik naik-2 h-fit rounded-2xl p-5 xl:sticky xl:top-6">
          <div className="mb-4 flex flex-wrap gap-1 rounded-xl border border-white/10 bg-black/25 p-1">
            {([["proses", "Proses"], ["desain", "Desain"], ["gambar", "Gambar"], ["json", "JSON"]] as const)
              .map(([id, t]) => (
                <button key={id} onClick={() => setTab(id)} className={tabCls(tab === id)}>{t}</button>
              ))}
          </div>

          {/* ---------- PROSES ---------- */}
          {tab === "proses" && (
            <>
              <div className="gulir max-h-[300px] overflow-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11.5px] leading-relaxed text-slate-300 ring-1 ring-inset ring-white/10">
                {log.length === 0
                  ? <span className="text-slate-400">// menunggu masukan pengguna…</span>
                  : log.map((l, i) => (
                      <div key={i} className={
                        l.level === "ok" ? "text-emerald-300"
                        : l.level === "warn" ? "text-amber-300"
                        : l.level === "error" ? "text-red-300" : "text-sky-300"}>
                        <span className="text-slate-400">[{l.tahap}]</span> {l.pesan}
                      </div>
                    ))}
              </div>
              {meta && (
                <dl className="mt-3 space-y-1 text-sm">
                  <Row k="Provider" v={meta.provider} />
                  <Row k="Durasi generasi" v={(meta.durasiMs / 1000).toFixed(1) + " detik"} />
                  <Row k="Percobaan validasi" v={meta.percobaan + " dari 3"} />
                  <Row k="Token keluaran" v={"± " + meta.tokenKeluar} />
                  <Row k="Jumlah bagian" v={doc ? doc.sections.length + " bagian" : "—"} />
                </dl>
              )}
              <p className="mt-3 text-xs text-slate-400">
                Panel ini merekam alur enam langkah mesin generator (Gambar L.4).
              </p>
            </>
          )}

          {/* ---------- DESAIN ---------- */}
          {tab === "desain" && (
            <>
              {!doc && <p className="text-sm text-slate-400">Buat website dulu, lalu tema bisa diganti di sini.</p>}
              {doc && (
                <>
                  <p className="mb-3 text-xs text-slate-400">
                    Sepuluh tema siap pakai. Mengganti tema tidak mengubah tulisan
                    maupun foto — hanya tampilannya.
                  </p>
                  <div className="gulir grid max-h-[520px] gap-2 overflow-auto pr-1.5">
                    {THEME_IDS.map((id) => {
                      const th = THEMES[id];
                      const aktif = doc.theme.preset === id;
                      return (
                        <button key={id} onClick={() => gantiTema(id)}
                          className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all duration-400 ease-[cubic-bezier(.16,1,.3,1)] ${
                            aktif ? "border-emerald-400/50 bg-emerald-400/10 ring-1 ring-emerald-400/25"
                                  : "border-white/10 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[.05]"}`}>
                          <span className="flex shrink-0 overflow-hidden rounded-lg border border-white/15 shadow-sm">
                            {[th.c.bg, th.c.accent, th.c.ink].map((c, i) => (
                              <span key={i} style={{ background: c }} className="h-10 w-4" />
                            ))}
                          </span>
                          <span className="min-w-0">
                            <b className="block text-sm" style={{ fontFamily: th.f.head }}>{th.nama}</b>
                            <span className="block text-[11.5px] leading-snug text-slate-400 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">{th.deskripsi}</span>
                          </span>
                          {aktif && <span className="ml-auto text-xs font-bold text-emerald-300">aktif</span>}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}

          {/* ---------- GAMBAR ---------- */}
          {tab === "gambar" && (
            <>
              {!doc && <p className="text-sm text-slate-400">Buat website dulu, lalu foto bisa diatur di sini.</p>}
              {doc && (
                <div className="space-y-4">
                  <PilihGambar
                    label="Foto utama (hero)"
                    hint="Tampil sebagai latar bagian paling atas."
                    nilai={doc.media?.hero ? [doc.media.hero] : []}
                    sibuk={unggahSibuk}
                    onPilih={async (fl) => {
                      const u = await unggah(fl);
                      if (u[0]) { setHero(u[0]); await simpanMedia({ hero: u[0] }); }
                    }}
                    onHapus={async () => { setHero(""); await simpanMedia({ hero: "" }); }}
                  />

                  <PilihGambar
                    label="Foto galeri"
                    hint="Maksimal 12 foto. Foto pertama tampil lebih besar."
                    banyak
                    nilai={doc.media?.galeri ?? []}
                    sibuk={unggahSibuk}
                    onPilih={async (fl) => {
                      const u = await unggah(fl);
                      const g = [...(doc.media?.galeri ?? []), ...u].slice(0, 12);
                      setGaleri(g); await simpanMedia({ galeri: g });
                    }}
                    onHapus={async (i) => {
                      const g = (doc.media?.galeri ?? []).filter((_, x) => x !== i);
                      setGaleri(g); await simpanMedia({ galeri: g });
                    }}
                  />

                  <div>
                    <b className="text-sm">Foto tiap produk</b>
                    <p className="mb-2 mt-0.5 text-xs text-slate-400">Satu foto untuk satu produk.</p>
                    <div className="space-y-2">
                      {doc.produk.map((p, i) => (
                        <FotoProduk key={i} nama={p.nama} url={p.gambarUrl} sibuk={unggahSibuk}
                          onPilih={async (fl) => {
                            const u = await unggah(fl);
                            if (u[0]) await simpanMedia({ produkGambar: { [i]: u[0] } });
                          }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ---------- JSON ---------- */}
          {tab === "json" && (
            <>
              <pre className="gulir max-h-[440px] overflow-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-200 ring-1 ring-inset ring-white/10">
                {doc ? JSON.stringify(doc, null, 2) : "// belum ada keluaran"}
              </pre>
              <p className="mt-2 text-xs text-slate-400">
                Model hanya mengisi struktur ini. Nilai <code>media</code> dan
                <code> gambarUrl</code> disuntikkan sistem dari berkas yang kamu unggah,
                bukan dari model.
              </p>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}

/* =========================== potongan UI kecil =========================== */

function PilihGambar({
  label, hint, nilai, banyak, sibuk, onPilih, onHapus,
}: {
  label: string; hint?: string; nilai: string[]; banyak?: boolean; sibuk: boolean;
  onPilih: (f: FileList | null) => void | Promise<void>;
  onHapus: (i: number) => void | Promise<void>;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="mb-3">
      <b className="text-sm">{label}</b>
      {hint && <p className="mb-2 mt-0.5 text-xs text-slate-400">{hint}</p>}

      <div className="flex flex-wrap gap-2">
        {nilai.map((src, i) => (
          <span key={i} className="group relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-16 w-20 rounded-lg border border-white/15 object-cover" />
            <button onClick={() => onHapus(i)} type="button" aria-label="Hapus foto"
              className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-white text-xs text-slate-900 opacity-0 transition group-hover:opacity-100">
              ×
            </button>
          </span>
        ))}
        {(banyak || nilai.length === 0) && (
          <button type="button" onClick={() => ref.current?.click()} disabled={sibuk}
            className="grid h-16 w-20 place-items-center rounded-lg border border-dashed border-white/20 bg-white/[.03] text-xs text-slate-400 transition-colors hover:border-emerald-400/60 hover:text-emerald-300 disabled:opacity-50">
            {sibuk ? "…" : "+ Foto"}
          </button>
        )}
      </div>

      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/avif"
        multiple={banyak} hidden
        onChange={(e) => { onPilih(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

function FotoProduk({
  nama, url, sibuk, onPilih,
}: { nama: string; url?: string; sibuk: boolean; onPilih: (f: FileList | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[.02] p-2">
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" className="h-11 w-14 rounded-md object-cover" />
        : <span className="grid h-11 w-14 place-items-center rounded-md bg-white/[.06] text-[10px] text-slate-500">kosong</span>}
      <span className="min-w-0 flex-1 truncate text-sm">{nama}</span>
      <button type="button" onClick={() => ref.current?.click()} disabled={sibuk}
        className="rounded-md border border-white/12 px-2.5 py-1 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[.07] disabled:opacity-50">
        {url ? "Ganti" : "Pilih"}
      </button>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden
        onChange={(e) => { onPilih(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

const EASE = "duration-500 ease-[cubic-bezier(.16,1,.3,1)]";

const inp =
  "w-full rounded-xl border border-white/12 bg-black/25 px-3.5 py-3 text-[15px] text-slate-100 outline-none " +
  "transition-all duration-300 placeholder:text-slate-500 " +
  "hover:border-white/25 focus:border-emerald-400/60 focus:bg-black/40 focus:ring-4 focus:ring-emerald-400/15";

const btn =
  "group inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-emerald-300 to-emerald-500 px-6 py-3 font-semibold text-emerald-950 " +
  `transition-all ${EASE} hover:-translate-y-0.5 hover:brightness-110 ` +
  "shadow-[0_12px_34px_-14px_rgba(52,211,166,.85)] disabled:pointer-events-none disabled:opacity-50";

const btnO =
  "inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[.05] px-6 py-3 font-semibold text-slate-100 " +
  `transition-all ${EASE} hover:-translate-y-0.5 hover:bg-white/[.09]`;

const btnSm =
  "inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[.05] px-3 py-1.5 " +
  "text-[13px] font-semibold text-slate-100 transition-colors duration-300 hover:bg-white/[.1] disabled:opacity-50";

const tabCls = (on: boolean) =>
  "rounded-lg px-3 py-1.5 text-[13px] transition-colors duration-300 " +
  (on ? "bg-white/[.12] font-semibold text-white" : "text-slate-400 hover:bg-white/[.06] hover:text-slate-200");

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="mb-5 block">
      <span className="mb-1.5 block text-[13.5px] font-semibold">{label}</span>
      {hint && <span className="mb-2 block text-[12.5px] leading-relaxed text-slate-400">{hint}</span>}
      {children}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-dashed border-white/10 py-1.5 last:border-0">
      <dt className="text-slate-400">{k}</dt>
      <dd className="font-semibold tabular-nums">{v}</dd>
    </div>
  );
}
