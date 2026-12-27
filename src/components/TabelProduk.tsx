"use client";

/**
 * ============================================================================
 *  TABEL PRODUK PADA FORMULIR
 * ----------------------------------------------------------------------------
 *  Produk diisi satu per satu: nama, harga, dan keterangan singkat. Pengguna
 *  menambah baris dengan tombol "+ Tambah produk". Nama dan harga dari tabel
 *  inilah yang tampil di website; AI hanya menulis deskripsi produknya.
 * ============================================================================
 */

export type BarisProduk = { nama: string; harga: string; deskripsi: string };

export const MAKS_PRODUK = 12;
export const barisKosong = (): BarisProduk => ({ nama: "", harga: "", deskripsi: "" });

/** Mengubah teks produk lama ("Kopi susu 18000, Americano 15000") menjadi baris tabel. */
export function barisDariTeks(teks: string): BarisProduk[] {
  return String(teks ?? "").split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean).slice(0, MAKS_PRODUK)
    .map((s) => {
      const m = s.match(/(\d[\d.]{2,})\s*$/);
      return m
        ? { nama: s.slice(0, m.index).replace(/[-–—:]\s*$/, "").trim(), harga: m[1].replace(/\./g, ""), deskripsi: "" }
        : { nama: s, harga: "", deskripsi: "" };
    });
}

/** Memeriksa tabel sebelum dikirim. Mengembalikan pesan galat (kosong berarti aman). */
export function periksaBaris(baris: BarisProduk[]): string[] {
  const terisi = baris.filter((b) => b.nama.trim() || b.harga.trim() || b.deskripsi.trim());
  if (terisi.length === 0) return ["Isi minimal satu produk."];
  const galat: string[] = [];
  baris.forEach((b, i) => {
    if (!(b.nama.trim() || b.harga.trim() || b.deskripsi.trim())) return;
    if (!b.nama.trim()) galat.push(`Produk ${i + 1}: nama produk belum diisi.`);
    if (!b.harga.trim()) galat.push(`Produk ${i + 1}: harga belum diisi.`);
  });
  return galat;
}

/** Baris tabel menjadi data yang dikirim ke server. Baris kosong dilewati. */
export function keDaftarProduk(baris: BarisProduk[]) {
  return baris
    .filter((b) => b.nama.trim())
    .map((b) => ({
      nama: b.nama.trim(),
      harga: parseInt(b.harga.replace(/\D/g, "") || "0", 10),
      deskripsi: b.deskripsi.trim(),
    }));
}

const rupiahKetik = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d ? Number(d).toLocaleString("id-ID") : "";
};

export default function TabelProduk({
  baris, onUbah, inp,
}: { baris: BarisProduk[]; onUbah: (b: BarisProduk[]) => void; inp: string }) {
  const ubah = (i: number, k: keyof BarisProduk, v: string) =>
    onUbah(baris.map((b, j) => (j === i ? { ...b, [k]: k === "harga" ? v.replace(/\D/g, "").slice(0, 10) : v } : b)));
  const hapus = (i: number) => onUbah(baris.length === 1 ? [barisKosong()] : baris.filter((_, j) => j !== i));
  const tambah = () => baris.length < MAKS_PRODUK && onUbah([...baris, barisKosong()]);

  return (
    <div className="mb-5">
      <span className="mb-1.5 block text-[13.5px] font-semibold">Produk unggulan</span>
      <span className="mb-2 block text-[12.5px] leading-relaxed text-slate-500">
        Satu baris untuk satu produk. Harga yang ditulis di sini yang tampil di website.
      </span>

      <div className="overflow-hidden rounded-xl border border-violet-200 bg-white">
        <div className="hidden grid-cols-[28px_minmax(0,1.3fr)_150px_minmax(0,1.5fr)_40px] gap-2 border-b border-violet-100 bg-violet-50/70 px-3 py-2 text-[12px] font-semibold text-slate-600 md:grid">
          <span>No</span><span>Nama produk</span><span>Harga</span><span>Keterangan (opsional)</span><span />
        </div>

        <ol>
          {baris.map((b, i) => (
            <li key={i}
              className="grid grid-cols-[28px_minmax(0,1fr)_40px] items-start gap-2 border-b border-violet-100 px-3 py-2.5 last:border-0 md:grid-cols-[28px_minmax(0,1.3fr)_150px_minmax(0,1.5fr)_40px] md:items-center">
              <span className="pt-3 text-xs font-semibold text-slate-400 tabular-nums md:pt-0">{i + 1}</span>

              <div className="grid gap-2 md:contents">
                <input aria-label={`Nama produk ${i + 1}`} className={inp} value={b.nama} maxLength={80}
                  onChange={(e) => ubah(i, "nama", e.target.value)} placeholder="Contoh: Kopi susu gula aren" />
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">Rp</span>
                  <input aria-label={`Harga produk ${i + 1}`} className={`${inp} pl-10 tabular-nums`} inputMode="numeric"
                    value={rupiahKetik(b.harga)} onChange={(e) => ubah(i, "harga", e.target.value)} placeholder="18.000" />
                </div>
                <input aria-label={`Keterangan produk ${i + 1}`} className={inp} value={b.deskripsi} maxLength={160}
                  onChange={(e) => ubah(i, "deskripsi", e.target.value)} placeholder="Contoh: pakai gula aren asli" />
              </div>

              <button type="button" onClick={() => hapus(i)} aria-label={`Hapus produk ${i + 1}`}
                className="mt-1.5 grid h-9 w-9 place-items-center rounded-lg text-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 md:mt-0 max-md:h-11 max-md:w-11">
                ×
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-2 flex items-center justify-between">
        <button type="button" onClick={tambah} disabled={baris.length >= MAKS_PRODUK}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-violet-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-violet-700 transition-colors hover:border-violet-500 hover:bg-violet-50 disabled:opacity-50 max-md:min-h-11">
          + Tambah produk
        </button>
        <span className="text-xs text-slate-400 tabular-nums">{baris.length}/{MAKS_PRODUK}</span>
      </div>
    </div>
  );
}
