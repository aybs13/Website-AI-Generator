"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * ============================================================================
 *  GERAK HALAMAN MUKA — GSAP ScrollTrigger + kartu 3D
 * ----------------------------------------------------------------------------
 *  Penanda yang dikenali (hanya di dalam .mkt):
 *    .mkt-rv              muncul naik + memudar saat masuk layar
 *    [data-g="kartu"]     masuk berurutan dengan putaran 3D
 *    [data-g="panggung"]  maket peramban: lapisan [data-lapis] terpisah lalu merakit diri
 *    [data-g="apung"]     kartu melayang yang bergeser (paralaks) saat digulir
 *    [data-g="alur"]      garis alur yang terisi mengikuti gulir
 *    [data-tilt]          kartu miring mengikuti kursor (efek 3D)
 *    [data-hitung]        angka menghitung naik sekali saat terlihat
 *    .mkt-magnet          tombol bergeser sedikit mengikuti kursor
 *
 *  Semua dimatikan bila pengguna memilih "reduce motion".
 * ============================================================================
 */
export default function GerakBeranda() {
  useEffect(() => {
    const akar = document.querySelector<HTMLElement>(".mkt");
    if (!akar) return;
    const kurangiGerak = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const presisi = window.matchMedia?.("(pointer: fine)").matches;

    if (kurangiGerak) {
      akar.querySelectorAll(".mkt-rv").forEach((el) => el.classList.add("tampil"));
      return;
    }

    const ctx = gsap.context(() => {
      /* ---------------------------- muncul naik ---------------------------- */
      gsap.utils.toArray<HTMLElement>(".mkt-rv").forEach((el) => {
        gsap.fromTo(el, { y: 44, opacity: 0 }, {
          y: 0, opacity: 1, duration: 1.1, ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      /* ------------------------ kartu masuk (3D) --------------------------- */
      gsap.set("[data-g='kartu']", { opacity: 0 });
      ScrollTrigger.batch("[data-g='kartu']", {
        start: "top 90%", once: true,
        onEnter: (els) => gsap.fromTo(els,
          { y: 80, opacity: 0, rotateX: -28, transformPerspective: 1100, transformOrigin: "50% 100%" },
          { y: 0, opacity: 1, rotateX: 0, duration: 1.25, ease: "expo.out", stagger: 0.1, clearProps: "transform" }),
      });

      /* ----------- maket peramban: lapisan terpisah → merakit diri ----------- *
       *  Awalnya maket miring (seperti dilihat dari samping atas) dan setiap
       *  bagian website — header, konten AI, gambar, katalog — melayang
       *  terpisah di kedalaman berbeda (exploded view) dengan label kecil.
       *  Saat digulir, semuanya turun dan menyatu menjadi satu halaman utuh,
       *  menggambarkan alur "dari cerita menjadi website".                    */
      const panggung = akar.querySelector<HTMLElement>("[data-g='panggung']");
      if (panggung) {
        const lapis = gsap.utils.toArray<HTMLElement>("[data-lapis]", panggung);
        const rakit = gsap.timeline({
          scrollTrigger: { trigger: panggung, start: "top 92%", end: "top 18%", scrub: 0.9 },
        });
        rakit.fromTo(panggung,
          { rotateX: 48, rotateZ: -9, scale: 0.8, y: 70, transformPerspective: 1800, transformOrigin: "50% 40%" },
          { rotateX: 0, rotateZ: 0, scale: 1, y: 0, ease: "power2.inOut", duration: 1 }, 0);
        lapis.forEach((el) => {
          const n = Number(el.dataset.lapis || 1);
          // Kedalaman ditiru dengan skala + geser di dalam bidang yang
          // dimiringkan, bukan translateZ di 3D bertingkat (preserve-3d).
          // Hasil visualnya mirip, tetapi peramban cukup menyusun satu bidang
          // 3D sehingga jauh lebih ringan (frame tersendat turun ±50%).
          rakit.fromTo(el,
            { scale: 1 + n * 0.045, y: -26 * n, x: (n % 2 ? -1 : 1) * 6 * n },
            { scale: 1, y: 0, x: 0, ease: "power3.inOut", duration: 0.85 }, 0.15 - n * 0.02);
        });
        // Label, garis putus-putus, dan bayangan tiap lapisan hanya dipudarkan
        // lewat opacity (dikerjakan GPU). Versi sebelumnya menganimasikan
        // variabel CSS sehingga semua lapisan digambar ulang setiap frame.
        rakit.fromTo(gsap.utils.toArray<HTMLElement>(".mkt-lapis-bingkai", panggung),
          { opacity: 1 }, { opacity: 0, ease: "power2.in", duration: 0.6 }, 0.35);
      }

      /* ------------------- kartu melayang (paralaks) ----------------------- */
      gsap.utils.toArray<HTMLElement>("[data-g='apung']").forEach((el) => {
        const k = Number(el.dataset.kuat ?? 60);
        gsap.fromTo(el, { y: k }, {
          y: -k, ease: "none",
          scrollTrigger: { trigger: el.closest("section") ?? el, start: "top bottom", end: "bottom top", scrub: 1 },
        });
      });

      /* -------------------------- garis alur ------------------------------- */
      gsap.utils.toArray<HTMLElement>("[data-g='alur']").forEach((wadah) => {
        const isi = wadah.querySelector<HTMLElement>(".mkt-alur-isi");
        if (isi) {
          gsap.fromTo(isi, { scaleY: 0 }, {
            scaleY: 1, ease: "none",
            scrollTrigger: { trigger: wadah, start: "top 70%", end: "bottom 60%", scrub: 0.5 },
          });
        }
        wadah.querySelectorAll<HTMLElement>(".mkt-langkah").forEach((l) => {
          ScrollTrigger.create({
            trigger: l, start: "top 62%",
            onEnter: () => l.classList.add("nyala"),
            onLeaveBack: () => l.classList.remove("nyala"),
          });
        });
      });

      gsap.to(".mkt-hero-isi", {
        y: -80, opacity: 0.15, ease: "none",
        scrollTrigger: { trigger: ".mkt-hero", start: "top top", end: "bottom top", scrub: true },
      });
    }, akar);

    /* --------------------------- angka menghitung -------------------------- */
    const angka = Array.from(akar.querySelectorAll<HTMLElement>("[data-hitung]"));
    const pemicuAngka = angka.map((el) => ScrollTrigger.create({
      trigger: el, start: "top 92%", once: true,
      onEnter: () => {
        const target = el.dataset.hitung ?? "";
        const cocok = target.match(/-?\d+/);
        if (!cocok) return;
        const akhir = parseInt(cocok[0], 10);
        const awalan = target.slice(0, cocok.index);
        const akhiran = target.slice((cocok.index ?? 0) + cocok[0].length);
        const o = { v: 0 };
        gsap.to(o, {
          v: akhir, duration: 1.3, ease: "power3.out",
          onUpdate: () => { el.textContent = awalan + Math.round(o.v) + akhiran; },
        });
      },
    }));

    /* ---------------------- kartu 3D & tombol magnetik --------------------- */
    const pelepas: (() => void)[] = [];
    if (presisi) {
      akar.querySelectorAll<HTMLElement>("[data-tilt]").forEach((el) => {
        const maks = Number(el.dataset.tilt || 9);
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

      akar.querySelectorAll<HTMLElement>(".mkt-magnet").forEach((el) => {
        const keX = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
        const keY = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
        let r = el.getBoundingClientRect();
        const masuk = () => { r = el.getBoundingClientRect(); };
        const gerak = (e: PointerEvent) => {
          keX((e.clientX - (r.left + r.width / 2)) * 0.18);
          keY((e.clientY - (r.top + r.height / 2)) * 0.25);
        };
        const pulih = () => { keX(0); keY(0); };
        el.addEventListener("pointerenter", masuk);
        el.addEventListener("pointermove", gerak);
        el.addEventListener("pointerleave", pulih);
        pelepas.push(() => { el.removeEventListener("pointerenter", masuk); el.removeEventListener("pointermove", gerak); el.removeEventListener("pointerleave", pulih); });
      });
    }

    const segarkan = () => ScrollTrigger.refresh();
    window.addEventListener("load", segarkan);
    const jeda = window.setTimeout(segarkan, 500);

    return () => {
      ctx.revert();
      pemicuAngka.forEach((p) => p.kill());
      pelepas.forEach((f) => f());
      window.removeEventListener("load", segarkan);
      window.clearTimeout(jeda);
    };
  }, []);

  return null;
}
