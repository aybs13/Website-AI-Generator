"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import SiteRenderer from "./SiteRenderer";
import EditKonten from "./EditKonten";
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
  alamat: "Jl. Sam Ratulangi No. 12, Makassar",
  whatsapp: "081234567890",
};

/**
 * Gambar contoh bawaan untuk tombol "Isi contoh data", disimpan di
 * public/contoh. Foto produk dicocokkan ke nama produk hasil generasi
 * berdasarkan kata kunci, karena urutan produk dari AI bisa berbeda.
 */
const CONTOH_GAMBAR = {
  logo: "/contoh/logo-kopi-lentera.webp",
  hero: "/contoh/hero-interior.webp",
  galeri: [
    "/contoh/galeri-latte-art.webp",
    "/contoh/galeri-tampak-depan.webp",
    "/contoh/galeri-meja-kerja.webp",
    "/contoh/galeri-biji-kopi.webp",
  ],
  produk: [
    ["susu", "/contoh/produk-kopi-susu-gula-aren.webp"],
    ["americano", "/contoh/produk-americano.webp"],
    ["roti", "/contoh/produk-roti-bakar-cokelat.webp"],
    ["tubruk", "/contoh/produk-kopi-tubruk.webp"],
  ] as [string, string][],
};

const KOSONG: Brief = {
  namaUsaha: "", kategori: "kuliner", produk: "", keunggulan: "", wilayah: "", alamat: "", whatsapp: "",
};

export default function Wizard() {
  const [brief, setBrief] = useState<Brief>(KOSONG);
  const [langkah, setLangkah] = useState<1 | 2 | 3>(1);
  const [sibuk, setSibuk] = useState(false);
  const [unggahSibuk, setUnggahSibuk] = useState(false);
  const [log, setLog] = useState<LangkahLog[]>([]);
  const [doc, setDoc] = useState<SiteDoc | null>(null);
  // Versi terakhir yang tersimpan di server; `doc` bisa berisi ketikan yang belum disimpan.
  const [tersimpan, setTersimpan] = useState<SiteDoc | null>(null);
  const [meta, setMeta] = useState<any>(null);
  const [sub, setSub] = useState("");
  const [galat, setGalat] = useState<string[]>([]);
  const [lebar, setLebar] = useState<"desktop" | "mobile">("desktop");
  const [tab, setTab] = useState<"proses" | "teks" | "desain" | "gambar" | "json">("proses");

  // aset gambar milik pengguna (belum masuk ke doc sampai digenerate/disimpan)
  const [logo, setLogo] = useState<string>("");
  // true bila formulir diisi dengan tombol "Isi contoh data": foto produk contoh
  // dipasangkan otomatis setelah website selesai dibuat.
  const [pakaiContoh, setPakaiContoh] = useState(false);
  const [hero, setHero] = useState<string>("");
  const [galeri, setGaleri] = useState<string[]>([]);

  /**
   * Menerima dokumen dari server. Bila `pertahankanTeks`, ketikan yang belum
   * disimpan di tab Teks tidak ikut tertimpa (dipakai saat menyimpan gambar).
   */
  function dariServer(d: SiteDoc, pertahankanTeks = false) {
    setTersimpan(d);
    setDoc((lama) => !pertahankanTeks || !lama ? d : {
      ...d,
      meta: lama.meta,
      sections: lama.sections,
      produk: d.produk.map((p, i) => lama.produk[i]
        ? { ...p, nama: lama.produk[i].nama, harga: lama.produk[i].harga, deskripsi: lama.produk[i].deskripsi }
        : p),
    });
  }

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
  async function simpanMedia(next: { logo?: string; hero?: string; galeri?: string[]; produkGambar?: Record<number, string> }) {
    if (!sub) return;
    const r = await fetch("/api/site", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        aksi: "media", subdomain: sub,
        media: { logo: next.logo ?? logo, hero: next.hero ?? hero, galeri: next.galeri ?? galeri },
        produkGambar: next.produkGambar,
      }),
    });
    const j = await r.json();
    if (j.site) dariServer(j.site.versions[0].doc, true);
  }

  /* ------------------------------ generasi ------------------------------ */
  async function generate(simulasiCacat = true) {
    setSibuk(true); setGalat([]); setLog([]);
    try {
      const r = await fetch("/api/generate", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          brief, simulasiCacat, subdomain: sub || undefined,
          media: { logo: logo || undefined, hero: hero || undefined, galeri },
        }),
      });
      const j = await r.json();
      setLog(j.log ?? []);
      if (!j.ok) { setGalat(j.galat ?? ["Terjadi kesalahan."]); return; }
      dariServer(j.doc); setMeta(j.meta); setSub(j.subdomain); setLangkah(2);
      if (pakaiContoh) await pasangFotoProdukContoh(j.subdomain, j.doc);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) {
      setGalat([e.message]);
    } finally {
      setSibuk(false);
    }
  }

  /** Memasangkan foto produk contoh ke produk hasil generasi berdasarkan nama. */
  async function pasangFotoProdukContoh(subdomain: string, d: SiteDoc) {
    const produkGambar: Record<number, string> = {};
    d.produk.forEach((p, i) => {
      const cocok = CONTOH_GAMBAR.produk.find(([k]) => p.nama.toLowerCase().includes(k));
      if (cocok) produkGambar[i] = cocok[1];
    });
    if (Object.keys(produkGambar).length === 0) return;
    const r = await fetch("/api/site", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ aksi: "media", subdomain, media: {}, produkGambar }),
    });
    const j = await r.json();
    if (j.site) dariServer(j.site.versions[0].doc, true);
  }

  function isiContoh() {
    setBrief(CONTOH);
    setLogo(CONTOH_GAMBAR.logo);
    setHero(CONTOH_GAMBAR.hero);
    setGaleri(CONTOH_GAMBAR.galeri);
    setPakaiContoh(true);
  }

  async function gantiTema(preset: ThemeId) {
    if (!doc) return;
    setDoc({ ...doc, theme: { preset } });   // pratinjau langsung
    setTersimpan((t) => (t ? { ...t, theme: { preset } } : t));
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
      <Link href="/" className="text-sm text-slate-500 transition-colors hover:text-violet-600">← Beranda</Link>

      <ol className="my-6 flex gap-2">
        {["Ceritakan Usaha", "Atur Tampilan", "Tayangkan"].map((t, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          const on = langkah === n, done = langkah > n;
          return (
            <li key={t} className={`flex flex-1 items-center gap-2.5 rounded-xl border px-4 py-2.5 text-[13.5px] font-semibold transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${
              on ? "border-violet-500/40 bg-gradient-to-br from-[#6a48e6] to-[#9475ff] text-white shadow-[0_12px_30px_-14px_rgba(106,72,230,.9)]"
                 : done ? "border-violet-200/70 bg-violet-50/70 text-violet-600"
                        : "border-violet-200/70 bg-white/60 text-slate-500"}`}>
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-bold transition-colors duration-500 ${
                on ? "bg-white/25 text-white"
                   : done ? "bg-violet-600 text-white" : "bg-violet-100 text-slate-500"}`}>{done ? "✓" : n}</span>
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
              <p className="mb-8 mt-1.5 max-w-md text-[14.5px] leading-relaxed text-slate-500">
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

              <Field label="Alamat usaha (opsional)" hint="Ditampilkan di bagian kontak beserta tombol Buka di Google Maps.">
                <input className={inp} value={brief.alamat} onChange={set("alamat")} placeholder="Contoh: Jl. Sam Ratulangi No. 12, Makassar" />
              </Field>

              {/* ---------- gambar ---------- */}
              <div className="mt-2 rounded-xl border border-violet-200/70 bg-white/70 p-4">
                <b className="text-sm">Logo &amp; foto (opsional)</b>
                <p className="mb-3 mt-0.5 text-xs text-slate-500">
                  JPG, PNG, atau WebP. Maksimal 5 MB per berkas. Kalau dikosongkan,
                  website tetap jadi dan foto bisa ditambahkan kapan saja.
                </p>

                <div className="grid gap-4 md:grid-cols-3">
                  <PilihGambar
                    label="Logo usaha"
                    hint="PNG transparan paling bagus. Tampil di navigasi dan kaki halaman."
                    nilai={logo ? [logo] : []}
                    sibuk={unggahSibuk}
                    onPilih={async (fl) => { const u = await unggah(fl); if (u[0]) setLogo(u[0]); }}
                    onHapus={() => setLogo("")}
                  />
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
                <ul className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-700">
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
                <button onClick={isiContoh} className={btnO}>Isi contoh data</button>
              </div>
            </section>
          )}

          {/* ======================= LANGKAH 2 & 3 : PRATINJAU ======================= */}
          {langkah > 1 && doc && (
            <section className="kaca naik overflow-hidden rounded-2xl">
              <div className="flex flex-wrap items-center gap-2 border-b border-violet-200/70 bg-violet-50/70 px-4 py-3">
                <button onClick={() => setLangkah(1)} className={btnSm}>← Ubah Data</button>
                <div className="flex overflow-hidden rounded-lg border border-violet-200/70">
                  {(["desktop", "mobile"] as const).map((v) => (
                    <button key={v} onClick={() => setLebar(v)}
                      className={`px-3 py-1.5 text-sm transition-colors ${lebar === v ? "bg-violet-600 text-white font-semibold" : "bg-transparent text-slate-500 hover:text-slate-800"}`}>
                      {v === "desktop" ? "Desktop" : "Seluler"}
                    </button>
                  ))}
                </div>
                {/* Alamat yang ditampilkan mengikuti konfigurasi sebenarnya:
                    jalur lokal bila domain belum dipasang, subdomain penuh
                    bila sudah. Tidak ada alamat yang dijanjikan tanpa ada. */}
                <code className="hidden flex-1 items-center gap-2 truncate rounded-lg border border-violet-200/70 bg-violet-50/80 px-3 py-1.5 text-xs text-slate-500 md:flex">
                  {!PUNYA_DOMAIN && (
                    <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                      pratinjau lokal
                    </span>
                  )}
                  <span className="truncate">{alamatPublik(sub).teks}</span>
                </code>
                <button onClick={() => setTab("teks")} className={btnSm}>Edit Teks</button>
                <button onClick={() => setTab("desain")} className={btnSm}>Ganti Tema</button>
                <button onClick={() => generate(false)} disabled={sibuk} className={btnSm}>Buat Ulang</button>
                {langkah === 2
                  ? <button onClick={tayangkan} className={`${btnSm} !border-violet-600 !bg-violet-600 !text-white`}>Tayangkan</button>
                  : <a href={`/s/${sub}`} target="_blank" rel="noopener" className={btnSm}>Buka Website ↗</a>}
              </div>

              <div className="bg-[radial-gradient(120%_100%_at_50%_0%,rgba(155,123,255,.16),transparent_70%)] p-4 md:p-6">
                <div className={`mx-auto overflow-hidden border bg-white shadow-[0_1px_2px_rgba(58,32,140,.06),0_40px_80px_-34px_rgba(76,46,170,.55)] border-violet-200/80 transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)] ${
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
          <div className="mb-4 flex flex-wrap gap-1 rounded-xl border border-violet-200/70 bg-white p-1">
            {([["proses", "Proses"], ["teks", "Teks"], ["desain", "Desain"], ["gambar", "Gambar"], ["json", "JSON"]] as const)
              .map(([id, t]) => (
                <button key={id} onClick={() => setTab(id)} className={tabCls(tab === id)}>{t}</button>
              ))}
          </div>

          {/* ---------- PROSES ---------- */}
          {tab === "proses" && (
            <>
              <div className="gulir max-h-[300px] overflow-auto rounded-xl bg-[#1d1733] p-3.5 font-mono text-[11.5px] leading-relaxed text-slate-300 ring-1 ring-inset ring-violet-900/40">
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
              <p className="mt-3 text-xs text-slate-500">
                Panel ini merekam alur enam langkah mesin generator (Gambar L.4).
              </p>
            </>
          )}

          {/* ---------- TEKS (edit konten manual) ---------- */}
          {tab === "teks" && (
            <>
              {!doc && <p className="text-sm text-slate-500">Buat website dulu, lalu tulisannya bisa diedit di sini.</p>}
              {doc && tersimpan && (
                <EditKonten doc={doc} tersimpan={tersimpan} sub={sub}
                  onUbah={setDoc} onTersimpan={(d) => dariServer(d)} />
              )}
            </>
          )}

          {/* ---------- DESAIN ---------- */}
          {tab === "desain" && (
            <>
              {!doc && <p className="text-sm text-slate-500">Buat website dulu, lalu tema bisa diganti di sini.</p>}
              {doc && (
                <>
                  <p className="mb-3 text-xs text-slate-500">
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
                            aktif ? "border-violet-500/50 bg-violet-500/10 ring-1 ring-violet-500/25"
                                  : "border-violet-200/70 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50"}`}>
                          <span className="flex shrink-0 overflow-hidden rounded-lg border border-violet-200 shadow-sm">
                            {[th.c.bg, th.c.accent, th.c.ink].map((c, i) => (
                              <span key={i} style={{ background: c }} className="h-10 w-4" />
                            ))}
                          </span>
                          <span className="min-w-0">
                            <b className="block text-sm" style={{ fontFamily: th.f.head }}>{th.nama}</b>
                            <span className="block text-[11.5px] leading-snug text-slate-500 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">{th.deskripsi}</span>
                          </span>
                          {aktif && <span className="ml-auto text-xs font-bold text-violet-600">aktif</span>}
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
              {!doc && <p className="text-sm text-slate-500">Buat website dulu, lalu foto bisa diatur di sini.</p>}
              {doc && (
                <div className="space-y-4">
                  <PilihGambar
                    label="Logo usaha"
                    hint="Menggantikan lambang inisial di navigasi dan kaki halaman."
                    nilai={doc.media?.logo ? [doc.media.logo] : []}
                    sibuk={unggahSibuk}
                    onPilih={async (fl) => {
                      const u = await unggah(fl);
                      if (u[0]) { setLogo(u[0]); await simpanMedia({ logo: u[0] }); }
                    }}
                    onHapus={async () => { setLogo(""); await simpanMedia({ logo: "" }); }}
                  />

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
                    <p className="mb-2 mt-0.5 text-xs text-slate-500">Satu foto untuk satu produk.</p>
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
              <pre className="gulir max-h-[440px] overflow-auto rounded-xl bg-[#1d1733] p-3.5 font-mono text-[11px] leading-relaxed text-violet-200 ring-1 ring-inset ring-violet-900/40">
                {doc ? JSON.stringify(doc, null, 2) : "// belum ada keluaran"}
              </pre>
              <p className="mt-2 text-xs text-slate-500">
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
      {hint && <p className="mb-2 mt-0.5 text-xs text-slate-500">{hint}</p>}

      <div className="flex flex-wrap gap-2">
        {nilai.map((src, i) => (
          <span key={i} className="group relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-16 w-20 rounded-lg border border-violet-200 object-cover" />
            <button onClick={() => onHapus(i)} type="button" aria-label="Hapus foto"
              className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-white text-xs text-slate-900 opacity-0 transition group-hover:opacity-100">
              ×
            </button>
          </span>
        ))}
        {(banyak || nilai.length === 0) && (
          <button type="button" onClick={() => ref.current?.click()} disabled={sibuk}
            className="grid h-16 w-20 place-items-center rounded-lg border border-dashed border-violet-300 bg-white/70 text-xs text-slate-500 transition-colors hover:border-violet-500/60 hover:text-violet-600 disabled:opacity-50">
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
    <div className="flex items-center gap-2.5 rounded-lg border border-violet-200/70 bg-white/60 p-2">
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" className="h-11 w-14 rounded-md object-cover" />
        : <span className="grid h-11 w-14 place-items-center rounded-md bg-violet-50 text-[10px] text-slate-500">kosong</span>}
      <span className="min-w-0 flex-1 truncate text-sm">{nama}</span>
      <button type="button" onClick={() => ref.current?.click()} disabled={sibuk}
        className="rounded-md border border-violet-200 px-2.5 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-violet-50 disabled:opacity-50">
        {url ? "Ganti" : "Pilih"}
      </button>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden
        onChange={(e) => { onPilih(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

const EASE = "duration-500 ease-[cubic-bezier(.16,1,.3,1)]";

const inp =
  "w-full rounded-xl border border-violet-200 bg-white px-3.5 py-3 text-[15px] text-slate-800 outline-none " +
  "transition-all duration-300 placeholder:text-slate-500 " +
  "hover:border-violet-300 focus:border-violet-500/60 focus:bg-white focus:ring-4 focus:ring-violet-500/15";

const btn =
  "group inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#6a48e6] to-[#9475ff] px-6 py-3 font-semibold text-white " +
  `transition-all ${EASE} hover:-translate-y-0.5 hover:brightness-110 ` +
  "shadow-[0_12px_34px_-14px_rgba(106,72,230,.85)] disabled:pointer-events-none disabled:opacity-50";

const btnO =
  "inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-6 py-3 font-semibold text-slate-800 " +
  `transition-all ${EASE} hover:-translate-y-0.5 hover:bg-violet-50`;

const btnSm =
  "inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-1.5 " +
  "text-[13px] font-semibold text-slate-800 transition-colors duration-300 hover:bg-violet-50 disabled:opacity-50";

const tabCls = (on: boolean) =>
  "rounded-lg px-3 py-1.5 text-[13px] transition-colors duration-300 " +
  (on ? "bg-white shadow-sm ring-1 ring-violet-200 font-semibold text-violet-700" : "text-slate-500 hover:bg-violet-50 hover:text-slate-800");

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="mb-5 block">
      <span className="mb-1.5 block text-[13.5px] font-semibold">{label}</span>
      {hint && <span className="mb-2 block text-[12.5px] leading-relaxed text-slate-500">{hint}</span>}
      {children}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-dashed border-violet-200/70 py-1.5 last:border-0">
      <dt className="text-slate-500">{k}</dt>
      <dd className="font-semibold tabular-nums">{v}</dd>
    </div>
  );
}
