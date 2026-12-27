"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * Menu navigasi untuk layar di bawah 700px. Di layar lebar tautan tampil
 * langsung di navigasi, jadi komponen ini disembunyikan lewat CSS.
 * Menu dapat ditutup dengan tombol yang sama, tombol Escape, atau dengan
 * memilih salah satu tautan.
 */
export default function MenuSeluler() {
  const [buka, setBuka] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!buka) return;
    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBuka(false);
        tombol.current?.focus();
      }
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [buka]);

  const tutup = () => setBuka(false);

  return (
    <div className="mkt-menu">
      <button
        ref={tombol}
        type="button"
        className="mkt-menu-tombol"
        aria-expanded={buka}
        aria-controls="mkt-menu-panel"
        aria-label={buka ? "Tutup menu" : "Buka menu"}
        onClick={() => setBuka((b) => !b)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {buka
            ? <path d="M6 6l12 12M18 6 6 18" />
            : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {buka && (
        <div id="mkt-menu-panel" className="mkt-menu-panel">
          <a href="#cara-kerja" onClick={tutup}>Cara kerja</a>
          <a href="#alur" onClick={tutup}>Alur</a>
          <Link href="/dashboard" onClick={tutup}>Dasbor</Link>
          <Link href="/buat" className="mkt-menu-cta" onClick={tutup}>Mulai buat website</Link>
        </div>
      )}
    </div>
  );
}
