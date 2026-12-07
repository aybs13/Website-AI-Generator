"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Tombol mode gelap/terang untuk halaman muka, wizard, dan dasbor.
 *
 * Mode disimpan di localStorage ("mode": "gelap" | "terang") dan dipasang
 * sebagai atribut data-mode pada <html>. Bila belum pernah dipilih, mode
 * mengikuti setelan sistem. Skrip kecil di layout.tsx memasang atribut ini
 * sebelum halaman tampil, sehingga tidak ada kilatan putih.
 *
 * Website hasil generate (/s/...) tidak memakai tombol ini: warnanya selalu
 * mengikuti tema website itu sendiri.
 *
 *   mengambang = tombol melayang di pojok (wizard & dasbor). Pada halaman
 *   muka tombol dipasang di dalam navigasi, jadi versi melayang disembunyikan.
 */
export default function TombolMode({ mengambang = false }: { mengambang?: boolean }) {
  const jalur = usePathname() ?? "/";
  const [gelap, setGelap] = useState(false);

  useEffect(() => {
    setGelap(document.documentElement.dataset.mode === "gelap");
  }, []);

  if (mengambang && (jalur === "/" || jalur.startsWith("/s/"))) return null;

  const ganti = () => {
    const baru = gelap ? "terang" : "gelap";
    const akar = document.documentElement;
    akar.classList.add("ganti-mode");
    akar.dataset.mode = baru;
    try { localStorage.setItem("mode", baru); } catch {}
    setGelap(!gelap);
    window.setTimeout(() => akar.classList.remove("ganti-mode"), 450);
  };

  return (
    <button
      type="button"
      onClick={ganti}
      className={`tombol-mode ${mengambang ? "tombol-mode-apung" : ""}`}
      aria-label={gelap ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={gelap ? "Mode terang" : "Mode gelap"}
    >
      {/* bulan */}
      <svg className="ikon-bulan" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.6 6.6 0 0 0 10.7 10.7Z" />
      </svg>
      {/* matahari */}
      <svg className="ikon-matahari" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
      </svg>
    </button>
  );
}
