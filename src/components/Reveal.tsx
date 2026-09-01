"use client";

import { useEffect, useRef } from "react";

/**
 * Memunculkan elemen ber-class `.s-rv` secara halus saat masuk layar.
 *
 * Diimplementasikan sebagai komponen klien, bukan tag <script> sebaris.
 * Alasannya: skrip yang disisipkan melalui innerHTML tidak pernah dieksekusi
 * peramban, sehingga pada pratinjau yang dirender di sisi klien seluruh
 * elemen akan tetap tak terlihat. Dengan useEffect, perilakunya sama baik
 * pada halaman yang dirender peladen maupun pada pratinjau.
 *
 * Pengguna yang memilih "reduce motion" pada sistem operasinya langsung
 * mendapatkan tampilan penuh tanpa animasi.
 */
export default function Reveal() {
  const jangkar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const akar = jangkar.current?.parentElement;
    if (!akar) return;

    const item = Array.from(akar.querySelectorAll<HTMLElement>(".s-rv"));
    const kurangiGerak =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (kurangiGerak || typeof IntersectionObserver === "undefined") {
      item.forEach((el) => el.classList.add("s-tampil"));
      return;
    }

    const pengamat = new IntersectionObserver(
      (entri) => {
        entri.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("s-tampil");
            pengamat.unobserve(e.target);
          }
        });
      },
      // Ambang rendah dan margin positif membuat elemen mulai muncul sedikit
      // sebelum benar-benar masuk layar, sehingga tidak pernah terlihat kosong.
      { threshold: 0.01, rootMargin: "0px 0px 20% 0px" },
    );

    item.forEach((el) => pengamat.observe(el));

    /**
     * Jaring pengaman.
     * IntersectionObserver melapor secara asinkron. Bila pengguna menggulir
     * sangat cepat, atau halaman ditangkap sebagai tangkapan layar penuh,
     * laporannya bisa tertinggal sehingga satu bagian sempat tampak kosong.
     * Pemeriksaan berkala di bawah ini menutup celah tersebut, lalu berhenti
     * sendiri begitu seluruh elemen sudah tampil.
     */
    let sisa = item.slice();
    let rafId = 0;
    const jam = window.setInterval(() => sapu(), 500);

    function sapu() {
      sisa = sisa.filter((el) => {
        const r = el.getBoundingClientRect();
        const terlihat =
          r.top < window.innerHeight * 1.2 && r.bottom > -window.innerHeight * 0.2;
        if (terlihat) { el.classList.add("s-tampil"); return false; }
        return true;
      });
      if (sisa.length === 0) berhenti();
    }

    function padaGulir() {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => { rafId = 0; sapu(); });
    }

    function berhenti() {
      window.clearInterval(jam);
      window.removeEventListener("scroll", padaGulir);
      window.removeEventListener("resize", padaGulir);
    }

    window.addEventListener("scroll", padaGulir, { passive: true });
    window.addEventListener("resize", padaGulir);
    sapu();

    return () => {
      pengamat.disconnect();
      berhenti();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <span ref={jangkar} hidden aria-hidden="true" />;
}
