"use client";

import { useState } from "react";
import type { SiteDoc, Section } from "@/lib/schema";

/**
 * ============================================================================
 *  EDIT KONTEN MANUAL
 * ----------------------------------------------------------------------------
 *  Pelaku UMKM dapat memperbaiki tulisan hasil AI tanpa membangkitkan ulang.
 *  Hanya TEKS yang dapat diubah; struktur bagian, tema, gambar, dan nomor
 *  WhatsApp tetap dikendalikan sistem. Perubahan tampil langsung di
 *  pratinjau, lalu divalidasi ulang di server dengan skema yang sama
 *  (SiteDocSchema) sebelum disimpan sebagai versi baru.
 * ============================================================================
 */

/** Batas panjang tiap kolom, mengikuti lib/schema.ts. */
const BATAS: Record<string, Record<string, number>> = {
  hero: { judul: 60, tagline: 90, sub: 320, cta: 40 },
  tentang: { judul: 70, teks: 600 },
  produk: { judul: 70, lead: 180 },
  keunggulan: { judul: 70 },
  testimoni: { judul: 70, teks: 300, oleh: 60 },
  galeri: { judul: 70, lead: 180 },
  kontak: { judul: 70, teks: 220, cta: 40 },
  footer: { teks: 160 },
};

const NAMA_BAGIAN: Record<Section["type"], string> = {
  hero: "Bagian utama",
  tentang: "Tentang usaha",
  produk: "Judul bagian produk",
  keunggulan: "Keunggulan",
  testimoni: "Testimoni",
  galeri: "Galeri",
  kontak: "Kontak",
  footer: "Kaki halaman",
};

const NAMA_KOLOM: Record<string, string> = {
  judul: "Judul",
  tagline: "Tagline",
  sub: "Subjudul",
  cta: "Teks tombol",
  teks: "Teks",
  lead: "Kalimat pengantar",
  oleh: "Nama pemberi testimoni",
};

const salin = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export default function EditKonten({
  doc, tersimpan, sub, onUbah, onTersimpan,
}: {
  /** Dokumen yang sedang tampil di pratinjau (bisa berisi ketikan belum disimpan). */
  doc: SiteDoc;
  /** Dokumen terakhir yang sudah tersimpan di server, acuan tombol "Batalkan". */
  tersimpan: SiteDoc;
  sub: string;
  /** Dipanggil setiap ketikan agar pratinjau ikut berubah. */
  onUbah: (d: SiteDoc) => void;
  /** Dipanggil setelah server menyimpan versi baru. */
  onTersimpan: (d: SiteDoc) => void;
}) {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string[]>([]);
  const [pesan, setPesan] = useState("");

  const teksSaja = (d: SiteDoc) => JSON.stringify({
    m: d.meta, s: d.sections,
    p: d.produk.map(({ nama, harga, deskripsi }) => ({ nama, harga, deskripsi: deskripsi ?? "" })),
  });
  const berubah = teksSaja(doc) !== teksSaja(tersimpan);

  function ubah(fn: (d: SiteDoc) => void) {
    const d = salin(doc);
    fn(d);
    setPesan("");
    onUbah(d);
  }

  async function simpan() {
    setSibuk(true); setGalat([]); setPesan("");
    try {
      const r = await fetch("/api/site", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          aksi: "konten", subdomain: sub,
          konten: { meta: doc.meta, sections: doc.sections, produk: doc.produk },
        }),
      });
      const j = await r.json();
      if (!r.ok || !j.site) { setGalat(j.galat ?? [j.error ?? "Gagal menyimpan."]); return; }
      onTersimpan(j.site.versions[0].doc as SiteDoc);
      setPesan(`Tersimpan sebagai versi ${j.site.versions[0].versi}.`);
    } catch (e: any) {
      setGalat([e.message]);
    } finally {
      setSibuk(false);
    }
  }

  function batalkan() {
    onUbah(salin(tersimpan));
    setGalat([]); setPesan("");
  }

  return (
    <div>
      <p className="mb-3 text-xs text-slate-500">
        Perbaiki tulisan hasil AI di sini. Pratinjau berubah langsung; klik
        <b> Simpan</b> agar perubahan tersimpan sebagai versi baru.
      </p>

      <div className="gulir max-h-[520px] space-y-3 overflow-auto pr-1.5">
        <Kelompok judul="Info halaman">
          <Kolom label="Judul halaman (tab peramban)" maks={60} nilai={doc.meta.judul}
            onUbah={(v) => ubah((d) => { d.meta.judul = v; })} />
          <Kolom label="Deskripsi singkat (mesin pencari)" maks={160} nilai={doc.meta.deskripsi}
            onUbah={(v) => ubah((d) => { d.meta.deskripsi = v; })} />
        </Kelompok>

        {doc.sections.map((s, si) => (
          <Kelompok key={si} judul={NAMA_BAGIAN[s.type]}>
            {Object.entries(BATAS[s.type]).map(([k, maks]) => (
              <Kolom key={k} label={NAMA_KOLOM[k] ?? k} maks={maks}
                nilai={String((s.props as any)[k] ?? "")}
                onUbah={(v) => ubah((d) => { (d.sections[si].props as any)[k] = v; })} />
            ))}
            {s.type === "keunggulan" && s.props.items.map((it, ii) => (
              <div key={ii} className="rounded-lg border border-violet-200/70 bg-white/60 p-2.5">
                <span className="mb-1.5 block text-[11.5px] font-semibold text-slate-500">Poin {ii + 1}</span>
                <Kolom label="Judul poin" maks={40} nilai={it.judul}
                  onUbah={(v) => ubah((d) => { (d.sections[si].props as any).items[ii].judul = v; })} />
                <Kolom label="Penjelasan" maks={160} nilai={it.teks}
                  onUbah={(v) => ubah((d) => { (d.sections[si].props as any).items[ii].teks = v; })} />
              </div>
            ))}
          </Kelompok>
        ))}

        {doc.produk.length > 0 && (
          <Kelompok judul="Daftar produk">
            {doc.produk.map((p, pi) => (
              <div key={pi} className="rounded-lg border border-violet-200/70 bg-white/60 p-2.5">
                <span className="mb-1.5 block text-[11.5px] font-semibold text-slate-500">Produk {pi + 1}</span>
                <Kolom label="Nama produk" maks={80} nilai={p.nama}
                  onUbah={(v) => ubah((d) => { d.produk[pi].nama = v; })} />
                <label className="mb-2 block">
                  <span className="mb-1 block text-[12px] font-semibold text-slate-700">Harga (Rp)</span>
                  <input type="number" min={0} step={500} value={p.harga}
                    onChange={(e) => ubah((d) => { d.produk[pi].harga = Math.max(0, Math.round(Number(e.target.value) || 0)); })}
                    className={inp} />
                </label>
                <Kolom label="Deskripsi produk" maks={160} nilai={p.deskripsi ?? ""} boleKosong
                  onUbah={(v) => ubah((d) => { d.produk[pi].deskripsi = v; })} />
              </div>
            ))}
          </Kelompok>
        )}
      </div>

      {galat.length > 0 && (
        <ul className="mt-3 list-disc space-y-0.5 rounded-xl border border-red-200 bg-red-50 py-2.5 pl-7 pr-3 text-xs text-red-800">
          {galat.map((g, i) => <li key={i}>{g}</li>)}
        </ul>
      )}
      {pesan && <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{pesan}</p>}

      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={simpan} disabled={sibuk || !berubah}
          className="rounded-lg bg-violet-600 px-4 py-2 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50">
          {sibuk ? "Menyimpan…" : "Simpan"}
        </button>
        <button type="button" onClick={batalkan} disabled={sibuk || !berubah}
          className="rounded-lg border border-violet-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-800 transition hover:bg-violet-50 disabled:opacity-50">
          Batalkan
        </button>
        {berubah && !sibuk && <span className="text-[11.5px] text-amber-700">Ada perubahan yang belum disimpan.</span>}
      </div>
    </div>
  );
}

function Kelompok({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <details open className="rounded-xl border border-violet-200/70 bg-violet-50/40 p-3">
      <summary className="cursor-pointer select-none text-sm font-semibold">{judul}</summary>
      <div className="mt-2.5 space-y-2">{children}</div>
    </details>
  );
}

function Kolom({
  label, maks, nilai, onUbah, boleKosong,
}: { label: string; maks: number; nilai: string; onUbah: (v: string) => void; boleKosong?: boolean }) {
  const panjang = nilai.length;
  const salah = panjang > maks || (!boleKosong && panjang === 0);
  const Tag = maks > 100 ? "textarea" : "input";
  return (
    <label className="mb-2 block">
      <span className="mb-1 flex justify-between text-[12px] font-semibold text-slate-700">
        {label}
        <span className={`font-normal tabular-nums ${salah ? "text-red-600" : "text-slate-400"}`}>{panjang}/{maks}</span>
      </span>
      <Tag value={nilai} onChange={(e: any) => onUbah(e.target.value)}
        rows={maks > 300 ? 6 : 3}
        className={`${inp} ${salah ? "!border-red-400" : ""} ${Tag === "textarea" ? "resize-y" : ""}`} />
    </label>
  );
}

const inp =
  "w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-[13.5px] text-slate-800 outline-none " +
  "transition-colors focus:border-violet-500/60 focus:ring-4 focus:ring-violet-500/15";
