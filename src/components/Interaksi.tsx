"use client";

import { useEffect } from "react";

/**
 * Tiga perilaku kecil yang membuat halaman muka terasa hidup.
 * Semuanya dimatikan otomatis bila pengguna memilih "reduce motion".
 *
 *  1. Tombol magnetik  — tombol bergeser sedikit mengikuti kursor.
 *  2. Kemunculan       — elemen muncul halus saat masuk layar.
 *  3. Angka menghitung — statistik menghitung naik sekali saat terlihat.
 */
export default function Interaksi() {
  useEffect(() => {
    const kurangiGerak =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------------------- kemunculan saat digulir ---------------------- */
    const item = Array.from(document.querySelectorAll<HTMLElement>(".mkt-rv"));
    if (kurangiGerak || typeof IntersectionObserver === "undefined") {
      item.forEach((el) => el.classList.add("tampil"));
    } else {
      const pengamat = new IntersectionObserver(
        (entri) => entri.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add("tampil"); pengamat.unobserve(e.target); }
        }),
        { threshold: 0.08, rootMargin: "0px 0px 15% 0px" },
      );
      item.forEach((el) => pengamat.observe(el));
      var lepasPengamat = () => pengamat.disconnect();
    }

    /* --------------------------- angka menghitung ------------------------ */
    const angka = Array.from(document.querySelectorAll<HTMLElement>("[data-hitung]"));
    const hitung = (el: HTMLElement) => {
      const target = el.dataset.hitung ?? "";
      const cocok = target.match(/-?\d+/);
      if (!cocok || kurangiGerak) { el.textContent = target; return; }
      const akhir = parseInt(cocok[0], 10);
      const awalan = target.slice(0, cocok.index);
      const akhiran = target.slice((cocok.index ?? 0) + cocok[0].length);
      const mulai = performance.now();
      const durasi = 1100;
      const langkah = (kini: number) => {
        const p = Math.min((kini - mulai) / durasi, 1);
        const halus = 1 - Math.pow(1 - p, 3);
        el.textContent = awalan + Math.round(akhir * halus) + akhiran;
        if (p < 1) requestAnimationFrame(langkah);
      };
      requestAnimationFrame(langkah);
    };
    let lepasAngka: (() => void) | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      const pa = new IntersectionObserver(
        (entri) => entri.forEach((e) => {
          if (e.isIntersecting) { hitung(e.target as HTMLElement); pa.unobserve(e.target); }
        }),
        { threshold: 0.5 },
      );
      angka.forEach((el) => pa.observe(el));
      lepasAngka = () => pa.disconnect();
    } else {
      angka.forEach(hitung);
    }

    /* ---------------------------- tombol magnetik ------------------------ */
    const magnet = Array.from(document.querySelectorAll<HTMLElement>(".mkt-magnet"));
    const pelepas: (() => void)[] = [];
    if (!kurangiGerak && window.matchMedia("(pointer: fine)").matches) {
      magnet.forEach((el) => {
        const gerak = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          const x = e.clientX - (r.left + r.width / 2);
          const y = e.clientY - (r.top + r.height / 2);
          el.style.transform = `translate(${x * 0.16}px, ${y * 0.22}px)`;
        };
        const pulih = () => { el.style.transform = ""; };
        el.addEventListener("pointermove", gerak);
        el.addEventListener("pointerleave", pulih);
        pelepas.push(() => {
          el.removeEventListener("pointermove", gerak);
          el.removeEventListener("pointerleave", pulih);
        });
      });
    }

    return () => {
      lepasPengamat?.();
      lepasAngka?.();
      pelepas.forEach((f) => f());
    };
  }, []);

  return null;
}
