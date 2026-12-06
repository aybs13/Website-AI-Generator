"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Gerak untuk halaman aplikasi (dasbor): kartu masuk berurutan dengan putaran
 * 3D saat digulir (ScrollTrigger), lalu miring mengikuti kursor ([data-tilt]).
 * Dimatikan bila pengguna memilih "reduce motion".
 */
export default function GerakAplikasi() {
  useEffect(() => {
    const akar = document.querySelector<HTMLElement>(".app");
    if (!akar) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.set("[data-g='kartu']", { opacity: 0 });
      ScrollTrigger.batch("[data-g='kartu']", {
        start: "top 92%", once: true,
        onEnter: (els) => gsap.fromTo(els,
          { y: 60, opacity: 0, rotateX: -22, transformPerspective: 1000, transformOrigin: "50% 100%" },
          { y: 0, opacity: 1, rotateX: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, clearProps: "transform" }),
      });
    }, akar);

    const pelepas: (() => void)[] = [];
    if (window.matchMedia?.("(pointer: fine)").matches) {
      akar.querySelectorAll<HTMLElement>("[data-tilt]").forEach((el) => {
        const maks = Number(el.dataset.tilt || 8);
        // Posisi kartu dibaca sekali saat kursor masuk, lalu pembaruan gaya
        // dikumpulkan per frame (requestAnimationFrame). Membaca
        // getBoundingClientRect di setiap pointermove memaksa peramban
        // menghitung ulang tata letak berkali-kali per frame.
        let r = el.getBoundingClientRect();
        let raf = 0, cx = 0, cy = 0;
        const terapkan = () => {
          raf = 0;
          const px = (cx - r.left) / r.width;
          const py = (cy - r.top) / r.height;
          el.style.setProperty("--ry", `${(px - 0.5) * maks * 2}deg`);
          el.style.setProperty("--rx", `${(0.5 - py) * maks * 2}deg`);
          el.style.setProperty("--gx", `${px * 100}%`);
          el.style.setProperty("--gy", `${py * 100}%`);
        };
        const masuk = () => { r = el.getBoundingClientRect(); el.classList.add("aktif"); };
        const gerak = (e: PointerEvent) => {
          cx = e.clientX; cy = e.clientY;
          if (!raf) raf = requestAnimationFrame(terapkan);
        };
        const pulih = () => {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          el.style.setProperty("--rx", "0deg");
          el.style.setProperty("--ry", "0deg");
          el.classList.remove("aktif");
        };
        el.addEventListener("pointerenter", masuk);
        el.addEventListener("pointermove", gerak);
        el.addEventListener("pointerleave", pulih);
        pelepas.push(() => { el.removeEventListener("pointerenter", masuk); el.removeEventListener("pointermove", gerak); el.removeEventListener("pointerleave", pulih); });
      });
    }

    return () => { ctx.revert(); pelepas.forEach((f) => f()); };
  }, []);

  return null;
}
