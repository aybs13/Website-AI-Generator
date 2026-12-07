"use client";

import { useEffect, useRef, useState } from "react";
import { THEMES, THEME_IDS } from "@/lib/themes";

/**
 * ============================================================================
 *  CINCIN 3D SEPULUH TEMA
 * ----------------------------------------------------------------------------
 *  Sepuluh mini-website, masing-masing memakai warna, huruf, dan radius dari
 *  tabel tema yang sebenarnya (src/lib/themes.ts), disusun melingkar dalam
 *  ruang 3D. Cincin berputar pelan, bisa diputar dengan seret (mouse/jari),
 *  dan sebuah kartu bisa diklik untuk dibawa ke depan.
 *
 *  Murni CSS 3D transform — tanpa WebGL. Rotasi diterapkan langsung lewat
 *  style (tanpa render ulang React); state hanya berubah saat tema yang ada
 *  di depan berganti. Loop berhenti ketika cincin tidak terlihat di layar,
 *  dan tidak berputar sendiri bila pengguna memilih "reduce motion".
 * ============================================================================
 */
const N = THEME_IDS.length;
const SUDUT = 360 / N;

export default function TemaCincin() {
  const panggung = useRef<HTMLDivElement>(null);
  const cincin = useRef<HTMLDivElement>(null);
  const kartu = useRef<(HTMLButtonElement | null)[]>([]);
  const [depan, setDepan] = useState(0);
  const tuju = useRef<number | null>(null);
  const putar = useRef(0);

  useEffect(() => {
    const wadah = panggung.current;
    const ring = cincin.current;
    if (!wadah || !ring) return;
    const diam = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let kec = 0, tarik = false, xAkhir = 0, geser = 0, raf = 0, tampil = false;
    let tAkhir = performance.now(), depanKini = -1;

    const jari = () => {
      const w = wadah.clientWidth;
      const lebar = w < 640 ? 150 : 210;
      wadah.style.setProperty("--lebar-kartu", `${lebar}px`);
      return Math.round(lebar / 2 / Math.tan(Math.PI / N) + (w < 640 ? 18 : 40));
    };
    let R = jari();

    const terapkan = () => {
      const t = putar.current;
      ring.style.transform = `translateZ(${-R}px) rotateY(${t}deg)`;
      kartu.current.forEach((el, i) => {
        if (!el) return;
        el.style.transform = `rotateY(${i * SUDUT}deg) translateZ(${R}px)`;
        // kartu yang menghadap ke depan terang, yang di belakang meredup
        const rel = ((i * SUDUT + t) % 360 + 360) % 360;
        const cos = Math.cos((rel * Math.PI) / 180);
        el.style.opacity = String(0.28 + 0.72 * Math.max(0, (cos + 1) / 2) ** 1.6);
        el.style.zIndex = String(Math.round(cos * 100) + 100);
      });
      const i = ((Math.round(-t / SUDUT) % N) + N) % N;
      if (i !== depanKini) { depanKini = i; setDepan(i); }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - tAkhir) / 1000);
      tAkhir = now;
      if (!tarik) {
        if (tuju.current !== null) {
          const beda = tuju.current - putar.current;
          putar.current += beda * Math.min(1, dt * 6);
          if (Math.abs(beda) < 0.05) { putar.current = tuju.current; tuju.current = null; }
          kec = 0;
        } else if (Math.abs(kec) > 0.5) {
          putar.current += kec * dt;
          kec *= Math.pow(0.04, dt); // gesekan setelah dilepas
        } else if (!diam) {
          putar.current -= 9 * dt; // putaran pelan otomatis
        }
      }
      terapkan();
      if (tampil) raf = requestAnimationFrame(loop);
    };

    const turun = (e: PointerEvent) => {
      tarik = true; geser = 0; xAkhir = e.clientX; kec = 0; tuju.current = null;
      wadah.setPointerCapture(e.pointerId);
      wadah.classList.add("ditarik");
    };
    const gerak = (e: PointerEvent) => {
      if (!tarik) return;
      const dx = e.clientX - xAkhir;
      xAkhir = e.clientX;
      geser += Math.abs(dx);
      putar.current += dx * 0.28;
      kec = dx * 0.28 * 60;
      if (!tampil) terapkan();
    };
    const naik = () => { tarik = false; wadah.classList.remove("ditarik"); };
    // Klik setelah menyeret tidak dianggap memilih kartu.
    const klikTangkap = (e: MouseEvent) => { if (geser > 6) { e.stopPropagation(); e.preventDefault(); } };

    const io = new IntersectionObserver(([en]) => {
      tampil = en.isIntersecting;
      cancelAnimationFrame(raf);
      if (tampil) { tAkhir = performance.now(); raf = requestAnimationFrame(loop); }
    }, { rootMargin: "80px" });
    io.observe(wadah);

    let jeda = 0;
    const ukurUlang = () => { clearTimeout(jeda); jeda = window.setTimeout(() => { R = jari(); terapkan(); }, 120); };

    terapkan();
    wadah.addEventListener("pointerdown", turun);
    wadah.addEventListener("click", klikTangkap, true);
    window.addEventListener("pointermove", gerak, { passive: true });
    window.addEventListener("pointerup", naik);
    window.addEventListener("pointercancel", naik);
    window.addEventListener("resize", ukurUlang);
    return () => {
      tampil = false;
      cancelAnimationFrame(raf);
      clearTimeout(jeda);
      io.disconnect();
      wadah.removeEventListener("pointerdown", turun);
      wadah.removeEventListener("click", klikTangkap, true);
      window.removeEventListener("pointermove", gerak);
      window.removeEventListener("pointerup", naik);
      window.removeEventListener("pointercancel", naik);
      window.removeEventListener("resize", ukurUlang);
    };
  }, []);

  /** Bawa kartu ke-i ke depan lewat jalur terpendek. */
  const kePilihan = (i: number) => {
    const kini = putar.current;
    const sasaran = -i * SUDUT;
    const beda = ((((sasaran - kini) % 360) + 540) % 360) - 180;
    tuju.current = kini + beda;
  };

  const aktif = THEMES[THEME_IDS[depan]];

  return (
    <div className="tc">
      <div className="tc-panggung" ref={panggung}>
        <div className="tc-cincin" ref={cincin}>
          {THEME_IDS.map((id, i) => {
            const t = THEMES[id];
            const r = t.radius;
            return (
              <button
                key={id}
                type="button"
                ref={(el) => { kartu.current[i] = el; }}
                className="tc-kartu"
                onClick={() => kePilihan(i)}
                aria-label={`Tema ${t.nama}`}
                style={{ background: t.c.bg, color: t.c.ink, borderColor: t.c.line, fontFamily: t.f.body }}
              >
                <span className="tc-nav">
                  <b style={{ fontFamily: t.f.head }}>Usaha Anda</b>
                  <i style={{ background: t.c.line }} /><i style={{ background: t.c.line }} />
                </span>
                <span className="tc-hero" style={{ borderRadius: r, background: t.c.accent }}>
                  <span className="tc-hero-scrim" style={{ background: t.c.scrim }} />
                  <strong style={{ fontFamily: t.f.head, color: t.c.heroInk, textTransform: t.caps ? "uppercase" : "none" }}>
                    {t.nama}
                  </strong>
                  <em style={{ background: t.c.surface, color: t.c.ink, borderRadius: r }}>Pesan</em>
                </span>
                <span className="tc-produk">
                  {[0, 1, 2].map((k) => (
                    <span key={k} style={{ background: t.c.surface, borderColor: t.c.line, borderRadius: r }}>
                      <i style={{ background: t.c.accent, opacity: 0.18 + k * 0.12, borderRadius: r }} />
                      <u style={{ background: t.c.inkSoft }} />
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="tc-lantai" aria-hidden="true" />
      </div>

      <div className="tc-info" aria-live="polite">
        <span className="tc-titik" style={{ background: aktif.c.accent }} />
        <div>
          <b>{aktif.nama}</b>
          <p>{aktif.deskripsi}</p>
        </div>
      </div>
      <p className="tc-petunjuk">Seret untuk memutar · klik kartu untuk memilih</p>
    </div>
  );
}
