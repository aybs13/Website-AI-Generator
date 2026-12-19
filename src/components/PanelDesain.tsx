"use client";

import { useEffect, useState } from "react";
import type { SiteDoc } from "@/lib/schema";
import {
  THEMES, THEME_IDS, PALET, PALET_IDS, HURUF, HURUF_IDS, HERO_IDS, KARTU_IDS, FITUR_IDS,
  GALERI_IDS, SUDUT_IDS, LABEL_BAGIAN, GAYA_TATA_LETAK, nilaiEfektif, type ThemeId, type UrutanId,
} from "@/lib/themes";

/**
 * ============================================================================
 *  PANEL PENYESUAIAN DESAIN  (Subbab 2.2.8, Subbab 3.3.2)
 * ----------------------------------------------------------------------------
 *  Tiga cara mengubah tampilan tanpa mengubah tulisan:
 *    a. umpan balik berbahasa alami (diterjemahkan Claude AI)
 *    b. permintaan desain alternatif
 *    c. pengaturan manual warna, huruf, dan tata letak
 *  Setiap perubahan tersimpan sebagai versi baru; riwayat versi di bagian
 *  bawah dapat dipakai untuk kembali ke desain sebelumnya.
 * ============================================================================
 */

type Versi = { versi: number; catatan: string; createdAt: string; doc: SiteDoc };
type Site = { versions: Versi[]; putaranDesain?: number };

const LABEL: Record<string, Record<string, string>> = {
  hero: { tengah: "Tengah", kiri: "Rata kiri", belah: "Dibagi dua", poster: "Poster", kolase: "Kolase", bingkai: "Bingkai" },
  kartu: { kotak: "Kotak", garis: "Bergaris", polos: "Polos", melayang: "Melayang", menu: "Papan menu" },
  fitur: { nomor: "Bernomor", "garis-atas": "Garis atas", kartu: "Kartu", daftar: "Daftar" },
  galeri: { bento: "Bento", seragam: "Seragam", "pita-lebar": "Pita lebar", masonry: "Papan pin" },
  sudut: { tajam: "Tajam", halus: "Halus", bulat: "Bulat" },
};

const CONTOH_UMPAN = ["Warnanya dibuat lebih cerah", "Hurufnya lebih elegan", "Produk taruh paling atas", "Pakai warna gelap yang mewah"];

export default function PanelDesain({
  doc, sub, onTersimpan,
}: { doc: SiteDoc; sub: string; onTersimpan: (d: SiteDoc) => void }) {
  const [umpan, setUmpan] = useState("");
  const [sibuk, setSibuk] = useState<"" | "umpan" | "alternatif" | "manual" | "pulih">("");
  const [pesan, setPesan] = useState<{ jenis: "ok" | "warn" | "error"; teks: string[] } | null>(null);
  const [site, setSite] = useState<Site | null>(null);
  const e = nilaiEfektif(doc.theme);

  useEffect(() => {
    if (!sub) return;
    fetch(`/api/site?subdomain=${encodeURIComponent(sub)}`)
      .then((r) => r.json()).then((j) => j.site && setSite(j.site)).catch(() => {});
  }, [sub]);

  async function kirim(body: Record<string, unknown>, jenis: typeof sibuk) {
    setSibuk(jenis); setPesan(null);
    try {
      const r = await fetch("/api/site", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ subdomain: sub, ...body }),
      });
      const j = await r.json();
      if (!r.ok) { setPesan({ jenis: "error", teks: j.galat ?? [j.error ?? "Gagal menyimpan."] }); return null; }
      if (j.site) { setSite(j.site); onTersimpan(j.site.versions[0].doc); }
      return j;
    } catch (err: any) {
      setPesan({ jenis: "error", teks: [err.message] });
      return null;
    } finally {
      setSibuk("");
    }
  }

  async function terapkanUmpan() {
    const j = await kirim({ aksi: "desain-umpan-balik", umpanBalik: umpan }, "umpan");
    if (!j) return;
    const berubah = Object.keys(j.diterapkan ?? {}).length > 0;
    const teks = [j.penjelasan || (berubah ? "Tampilan diperbarui." : "Tidak ada perubahan.")];
    if (j.ditolak?.length) teks.push("Ditolak: " + j.ditolak.join("; ") + ".");
    setPesan({ jenis: berubah ? (j.ditolak?.length ? "warn" : "ok") : "warn", teks });
    if (berubah) setUmpan("");
  }

  async function alternatif() {
    const j = await kirim({ aksi: "desain-alternatif" }, "alternatif");
    if (j) setPesan({ jenis: "ok", teks: ["Desain alternatif diterapkan. Tulisan dan foto tidak berubah."] });
  }

  const manual = (param: Record<string, unknown>) => kirim({ aksi: "desain-manual", param }, "manual");
  const preset = (id: ThemeId) => kirim({ aksi: "tema", preset: id }, "manual");
  const pulihkan = (versi: number) => kirim({ aksi: "pulihkan", versi }, "pulih");

  function geser(i: number, arah: -1 | 1) {
    const u = [...e.urutan] as UrutanId[];
    const j = i + arah;
    if (j < 0 || j >= u.length) return;
    [u[i], u[j]] = [u[j], u[i]];
    manual({ urutan: u });
  }

  return (
    <div className="gulir max-h-[640px] space-y-5 overflow-auto pr-1.5">
      {/* a. umpan balik */}
      <section>
        <b className="text-sm">Ubah dengan kata-kata</b>
        <p className="mb-2 mt-0.5 text-xs text-slate-500">Tulis maumu, AI mengubah warna, huruf, atau tata letaknya.</p>
        <textarea value={umpan} onChange={(ev) => setUmpan(ev.target.value)} rows={3} maxLength={400}
          placeholder="Contoh: warnanya dibuat lebih cerah dan hurufnya lebih elegan"
          className="w-full resize-none rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-violet-500/60 focus:ring-4 focus:ring-violet-500/15" />
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {CONTOH_UMPAN.map((c) => (
            <button key={c} type="button" onClick={() => setUmpan(c)}
              className="rounded-full border border-violet-200 bg-white px-2.5 py-1 text-[11.5px] text-slate-600 transition-colors hover:bg-violet-50 max-md:min-h-11">
              {c}
            </button>
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button onClick={terapkanUmpan} disabled={!!sibuk || umpan.trim().length < 3} className={btnUtama}>
            {sibuk === "umpan" ? "Menerapkan…" : "Terapkan"}
          </button>
          <button onClick={alternatif} disabled={!!sibuk} className={btnKecil}>
            {sibuk === "alternatif" ? "Mengacak…" : "Coba desain lain"}
          </button>
        </div>
        {pesan && (
          <div className={`mt-2.5 rounded-lg border p-2.5 text-xs leading-relaxed ${
            pesan.jenis === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : pesan.jenis === "warn" ? "border-amber-200 bg-amber-50 text-amber-900"
            : "border-red-200 bg-red-50 text-red-800"}`}>
            {pesan.teks.map((t, i) => <p key={i}>{t}</p>)}
          </div>
        )}
      </section>

      {/* gaya tata letak siap pakai */}
      <section>
        <b className="text-sm">Gaya tata letak</b>
        <p className="mb-2 mt-0.5 text-xs text-slate-500">Satu klik mengganti susunan halaman. Warna tetap.</p>
        <div className="grid grid-cols-2 gap-1.5">
          {GAYA_TATA_LETAK.map((g) => {
            const aktif = (Object.keys(g.param) as (keyof typeof g.param)[]).every((k) => (e as any)[k] === g.param[k]);
            return (
              <button key={g.id} type="button" disabled={!!sibuk}
                onClick={() => manual({ ...g.param })}
                className={`rounded-xl border p-2.5 text-left transition disabled:opacity-60 ${aktif
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-violet-200 bg-white hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50"}`}>
                <SketsaGaya id={g.id} />
                <b className="mt-1.5 block text-[12.5px]">{g.nama}</b>
                <span className={`block text-[11px] leading-snug ${aktif ? "text-violet-100" : "text-slate-500"}`}>{g.kesan}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* c. pengaturan manual */}
      <section>
        <b className="text-sm">Atur sendiri</b>
        <p className="mb-2 mt-0.5 text-xs text-slate-500">Perubahan langsung tersimpan sebagai versi baru.</p>

        <span className={lbl}>Warna</span>
        <div className="grid grid-cols-5 gap-1.5">
          {PALET_IDS.map((id) => {
            const p = PALET[id];
            const aktif = e.palet === id;
            return (
              <button key={id} type="button" title={p.nama} aria-label={`Palet ${p.nama}`} disabled={!!sibuk}
                onClick={() => manual({ palet: id })}
                className={`flex h-9 overflow-hidden rounded-lg border transition ${aktif ? "border-violet-600 ring-2 ring-violet-500/40" : "border-violet-200 hover:-translate-y-0.5"}`}>
                {[p.c.bg, p.c.accent, p.c.ink].map((c, i) => <span key={i} style={{ background: c }} className="flex-1" />)}
              </button>
            );
          })}
        </div>

        <span className={lbl}>Huruf</span>
        <div className="grid grid-cols-2 gap-1.5">
          {HURUF_IDS.map((id) => (
            <button key={id} type="button" disabled={!!sibuk} onClick={() => manual({ huruf: id })}
              className={pilihCls(e.huruf === id)} style={{ fontFamily: HURUF[id].f.head }}>
              {HURUF[id].nama}
            </button>
          ))}
        </div>

        {([["hero", "Judul utama", HERO_IDS], ["kartu", "Kartu produk", KARTU_IDS], ["fitur", "Keunggulan", FITUR_IDS],
           ["galeri", "Galeri", GALERI_IDS], ["sudut", "Sudut", SUDUT_IDS]] as const).map(([kunci, judul, daftar]) => (
          <div key={kunci}>
            <span className={lbl}>{judul}</span>
            <div className="grid grid-cols-3 gap-1.5">
              {daftar.map((v) => (
                <button key={v} type="button" disabled={!!sibuk} onClick={() => manual({ [kunci]: v })}
                  className={pilihCls((e as any)[kunci] === v)}>
                  {LABEL[kunci][v]}
                </button>
              ))}
            </div>
          </div>
        ))}

        <span className={lbl}>Urutan bagian</span>
        <ol className="space-y-1">
          {e.urutan.map((u, i) => (
            <li key={u} className="flex items-center gap-2 rounded-lg border border-violet-200/70 bg-white px-2.5 py-1.5 text-sm">
              <span className="w-4 text-xs text-slate-400 tabular-nums">{i + 1}</span>
              <span className="flex-1">{LABEL_BAGIAN[u]}</span>
              <button type="button" aria-label={`Naikkan ${LABEL_BAGIAN[u]}`} disabled={!!sibuk || i === 0} onClick={() => geser(i, -1)} className={btnPanah}>↑</button>
              <button type="button" aria-label={`Turunkan ${LABEL_BAGIAN[u]}`} disabled={!!sibuk || i === e.urutan.length - 1} onClick={() => geser(i, 1)} className={btnPanah}>↓</button>
            </li>
          ))}
        </ol>
      </section>

      {/* tema siap pakai */}
      <details className="group">
        <summary className="cursor-pointer text-sm font-semibold">Tema siap pakai</summary>
        <p className="mb-2 mt-1 text-xs text-slate-500">Memilih tema mengganti seluruh gaya sekaligus, kecuali urutan bagian.</p>
        <div className="grid gap-1.5">
          {THEME_IDS.map((id) => {
            const th = THEMES[id];
            const aktif = doc.theme.preset === id && Object.keys(doc.theme).every((k) => k === "preset" || k === "urutan");
            return (
              <button key={id} type="button" disabled={!!sibuk} onClick={() => preset(id)}
                className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${aktif ? "border-violet-500/50 bg-violet-500/10" : "border-violet-200/70 hover:bg-violet-50"}`}>
                <span className="flex shrink-0 overflow-hidden rounded-md border border-violet-200">
                  {[th.c.bg, th.c.accent, th.c.ink].map((c, i) => <span key={i} style={{ background: c }} className="h-8 w-3.5" />)}
                </span>
                <b className="text-sm" style={{ fontFamily: th.f.head }}>{th.nama}</b>
                {aktif && <span className="ml-auto text-xs font-bold text-violet-600">aktif</span>}
              </button>
            );
          })}
        </div>
      </details>

      {/* riwayat versi */}
      <section>
        <div className="flex items-baseline justify-between">
          <b className="text-sm">Riwayat versi</b>
          <span className="text-xs text-slate-500">Putaran desain: {site?.putaranDesain ?? 0}</span>
        </div>
        <ul className="mt-2 space-y-1">
          {(site?.versions ?? []).slice(0, 12).map((v, i) => (
            <li key={v.versi} className="flex items-center gap-2 rounded-lg border border-violet-200/70 bg-white px-2.5 py-1.5">
              <span className="w-7 text-xs font-semibold text-slate-400 tabular-nums">v{v.versi}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px]">{v.catatan}</span>
                <span className="block text-[11px] text-slate-400">
                  {new Date(v.createdAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                </span>
              </span>
              {i === 0
                ? <span className="text-[11px] font-semibold text-violet-600">aktif</span>
                : <button type="button" disabled={!!sibuk} onClick={() => pulihkan(v.versi)}
                    className="rounded-md border border-violet-200 px-2 py-0.5 text-[11.5px] font-semibold transition-colors hover:bg-violet-50 max-md:min-h-11">Pulihkan</button>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Sketsa kecil susunan halaman untuk setiap gaya tata letak. */
function SketsaGaya({ id }: { id: string }) {
  const k = "fill-current opacity-25";
  const t = "fill-current opacity-60";
  return (
    <svg viewBox="0 0 80 44" className="h-11 w-full" aria-hidden="true">
      <rect x="0.5" y="0.5" width="79" height="43" rx="4" className="fill-none stroke-current opacity-30" />
      {id === "poster" && (<><rect x="6" y="6" width="52" height="7" rx="1" className={t} /><rect x="6" y="15" width="40" height="7" rx="1" className={t} /><rect x="6" y="26" width="68" height="13" rx="2" className={k} /></>)}
      {id === "kolase" && (<><rect x="6" y="10" width="28" height="4" rx="1" className={t} /><rect x="6" y="17" width="22" height="3" rx="1" className={k} /><rect x="6" y="26" width="14" height="5" rx="2" className={t} /><rect x="44" y="9" width="20" height="26" rx="2" className={k} transform="rotate(-4 54 22)" /><rect x="60" y="5" width="13" height="14" rx="2" className={t} transform="rotate(6 66 12)" /><rect x="40" y="27" width="13" height="12" rx="2" className={t} transform="rotate(-7 46 33)" /></>)}
      {id === "menu" && (<><rect x="6" y="6" width="68" height="14" rx="3" className={k} /><rect x="10" y="12" width="20" height="4" rx="1" className={t} />{[25, 31, 37].map((y) => <g key={y}><rect x="6" y={y} width="16" height="2.5" rx="1" className={t} /><line x1="24" y1={y + 1.5} x2="62" y2={y + 1.5} className="stroke-current opacity-40" strokeDasharray="1 2" /><rect x="64" y={y} width="10" height="2.5" rx="1" className={t} /></g>)}</>)}
      {id === "butik" && (<><rect x="6" y="5" width="68" height="20" rx="4" className={k} /><rect x="10" y="12" width="26" height="10" rx="2" className={t} />{[6, 24, 42, 60].map((x) => <rect key={x} x={x} y="29" width="14" height="10" rx="2" className={k} />)}</>)}
      {id === "majalah" && (<><rect x="6" y="7" width="34" height="5" rx="1" className={t} /><rect x="6" y="14" width="26" height="5" rx="1" className={t} /><rect x="6" y="23" width="30" height="2.5" rx="1" className={k} />{[0, 1, 2].map((i) => <g key={i}><text x="44" y={14 + i * 11} fontSize="8" className={t}>{`0${i + 1}`}</text><rect x="56" y={9 + i * 11} width="18" height="2.5" rx="1" className={k} /></g>)}</>)}
    </svg>
  );
}

const lbl = "mb-1.5 mt-3.5 block text-[12px] font-semibold text-slate-600";
const pilihCls = (on: boolean) =>
  "rounded-lg border px-2 py-1.5 text-[12.5px] transition-colors disabled:opacity-60 max-md:min-h-11 " +
  (on ? "border-violet-600 bg-violet-600 font-semibold text-white" : "border-violet-200 bg-white text-slate-700 hover:bg-violet-50");
const btnUtama =
  "rounded-lg bg-violet-600 px-4 py-2 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50 max-md:min-h-11";
const btnKecil =
  "rounded-lg border border-violet-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-800 transition-colors hover:bg-violet-50 disabled:opacity-50 max-md:min-h-11";
const btnPanah =
  "grid h-7 w-7 place-items-center rounded-md border border-violet-200 text-xs transition-colors hover:bg-violet-50 disabled:opacity-30 max-md:h-11 max-md:w-11";
