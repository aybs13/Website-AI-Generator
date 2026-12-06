"use client";

import { useEffect, useRef, useState } from "react";

/**
 * ============================================================================
 *  ADEGAN TIGA DIMENSI PADA HALAMAN MUKA
 * ----------------------------------------------------------------------------
 *  Bentuk kaca yang berputar perlahan, dibangun dengan WebGL melalui three.js.
 *  Beberapa keputusan yang diambil dan alasannya:
 *
 *  1. Pustaka dimuat secara dinamis (import di dalam useEffect), sehingga
 *     berkas three.js tidak ikut pada muatan awal halaman dan tidak pernah
 *     dijalankan di sisi peladen.
 *  2. Lingkungan pencahayaan dibangkitkan secara prosedural memakai
 *     RoomEnvironment, bukan berkas HDR. Dengan begitu aplikasi tetap
 *     berjalan sepenuhnya luring dan tidak ada aset besar yang perlu diunduh.
 *  3. Adegan berhenti dianimasikan ketika tidak terlihat di layar, dan tidak
 *     dijalankan sama sekali bila pengguna memilih "reduce motion" atau
 *     perangkatnya tidak mendukung WebGL. Halaman tetap utuh tanpanya.
 *  4. Rasio piksel dibatasi 1,75 agar tidak memberatkan layar beresolusi
 *     tinggi.
 * ============================================================================
 */
export default function Adegan3D() {
  const wadah = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(false);

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;

    const kurangiGerak =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (kurangiGerak) return;

    /**
     * Adegan ini hanya hiasan, tetapi perendrannya memakai WebGL dan cukup
     * membebani prosesor. Pada perangkat tanpa akselerasi grafis — ponsel kelas
     * bawah, atau peramban yang jatuh ke perender perangkat lunak — biayanya
     * jauh melampaui manfaatnya: pengukuran Lighthouse pada mesin tanpa GPU
     * mencatat Total Blocking Time sampai puluhan detik.
     *
     * Karena itu adegan hanya dijalankan bila layar cukup lebar, penunjuk
     * presisi (tetikus, bukan sentuh) tersedia, dan perangkat melaporkan inti
     * prosesor serta memori yang memadai. Bila salah satu tidak terpenuhi,
     * halaman tetap tampil utuh dengan latar gradasi saja.
     */
    const nav = navigator as Navigator & { deviceMemory?: number };
    const layakGrafis =
      window.innerWidth >= 1024 &&
      window.matchMedia("(pointer: fine)").matches &&
      (nav.hardwareConcurrency ?? 2) >= 6 &&
      (nav.deviceMemory ?? 4) >= 8;
    if (!layakGrafis) return;

    let hidup = true;
    let bersihkan: (() => void) | undefined;
    let batalTunda: (() => void) | undefined;

    /**
     * Pustaka three.js berukuran sekitar 185 KB. Bila dimuat segera saat
     * komponen dipasang, berkasnya bersaing dengan perenderan teks utama dan
     * menaikkan Total Blocking Time — pengukuran Lighthouse sempat mencatat
     * 480 milidetik dan skor performa turun ke 78.
     *
     * Karena adegan ini hanya hiasan latar, pemuatannya ditunda sampai
     * peramban benar-benar senggang. Teks, tombol, dan statistik sudah bisa
     * dibaca dan diklik jauh sebelum adegan muncul.
     */
    const mulai = () => { void jalankan(); };
    if (typeof (window as any).requestIdleCallback === "function") {
      const id = (window as any).requestIdleCallback(mulai, { timeout: 2500 });
      batalTunda = () => (window as any).cancelIdleCallback?.(id);
    } else {
      const id = window.setTimeout(mulai, 1200);
      batalTunda = () => window.clearTimeout(id);
    }

    async function jalankan() {
      const wadahEl = el as HTMLDivElement;
      let THREE: typeof import("three");
      let RoomEnvironment: typeof import("three/examples/jsm/environments/RoomEnvironment.js")["RoomEnvironment"];
      try {
        THREE = await import("three");
        ({ RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js"));
      } catch {
        return; // pustaka gagal dimuat: halaman tetap tampil tanpa adegan
      }
      if (!hidup) return;

      let perender: import("three").WebGLRenderer;
      try {
        perender = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
      } catch {
        return; // perangkat tanpa WebGL
      }

      const lebar = () => wadahEl.clientWidth || 1;
      const tinggi = () => wadahEl.clientHeight || 1;

      perender.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
      perender.setSize(lebar(), tinggi());
      perender.toneMapping = THREE.ACESFilmicToneMapping;
      perender.toneMappingExposure = 1.15;
      wadahEl.appendChild(perender.domElement);

      const adegan = new THREE.Scene();
      const kamera = new THREE.PerspectiveCamera(42, lebar() / tinggi(), 0.1, 100);
      kamera.position.set(0, 0, 11.5);

      // Lingkungan prosedural — memberi pantulan yang membuat kaca terlihat nyata.
      const pmrem = new THREE.PMREMGenerator(perender);
      const lingkungan = pmrem.fromScene(new RoomEnvironment(), 0.06).texture;
      adegan.environment = lingkungan;

      // Bahan kaca: transmisi tinggi, sedikit iridescence agar tepiannya berwarna.
      const kaca = new THREE.MeshPhysicalMaterial({
        transmission: 1,
        thickness: 1.6,
        roughness: 0.08,
        metalness: 0,
        ior: 1.5,
        iridescence: 0.9,
        iridescenceIOR: 1.35,
        iridescenceThicknessRange: [120, 460],
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        color: new THREE.Color("#f1ebff"),
        attenuationColor: new THREE.Color("#9b7bff"),
        attenuationDistance: 3.2,
      });

      const induk = new THREE.Group();
      // Diperkecil dan digeser ke kanan agar tidak menutupi teks utama.
      // Objek 3D di sini berperan sebagai latar, bukan sebagai tokoh utama.
      induk.scale.setScalar(0.66);
      induk.position.x = 2.6;
      adegan.add(induk);

      const simpul = new THREE.Mesh(new THREE.TorusKnotGeometry(1.55, 0.46, 160, 24, 2, 3), kaca);
      induk.add(simpul);

      // Dua bentuk kecil sebagai pengiring agar komposisi tidak terlalu simetris.
      const logam = new THREE.MeshStandardMaterial({
        color: "#6a48e6", metalness: 1, roughness: 0.22,
      });
      const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), logam);
      bola.position.set(2.9, 1.35, -1.1);
      induk.add(bola);

      const cincin = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.055, 24, 96),
        new THREE.MeshStandardMaterial({ color: "#c4b0ff", metalness: 1, roughness: 0.3 }),
      );
      cincin.position.set(-2.95, -1.45, -0.6);
      cincin.rotation.set(0.9, 0.4, 0);
      induk.add(cincin);

      adegan.add(new THREE.AmbientLight(0xffffff, 0.35));
      const sorot = new THREE.DirectionalLight(0xffffff, 1.5);
      sorot.position.set(3, 4, 5);
      adegan.add(sorot);

      /* ------------------------- interaksi & animasi ------------------------- */
      const tikus = { x: 0, y: 0 };
      const tujuan = { x: 0, y: 0 };
      const padaTikus = (e: PointerEvent) => {
        tujuan.x = (e.clientX / window.innerWidth - 0.5) * 2;
        tujuan.y = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener("pointermove", padaTikus, { passive: true });

      let gulir = 0;
      const padaGulir = () => { gulir = window.scrollY; };
      window.addEventListener("scroll", padaGulir, { passive: true });

      const ubahUkuran = () => {
        kamera.aspect = lebar() / tinggi();
        kamera.updateProjectionMatrix();
        perender.setSize(lebar(), tinggi());
      };
      window.addEventListener("resize", ubahUkuran);

      // Berhenti menganimasikan saat adegan tidak terlihat, agar tidak memakan
      // daya prosesor secara sia-sia.
      let terlihat = true;
      const pengamat = new IntersectionObserver(
        ([e]) => { terlihat = e.isIntersecting; },
        { threshold: 0 },
      );
      pengamat.observe(wadahEl);

      const jam = new THREE.Clock();
      let bingkai = 0;

      const gambar = () => {
        bingkai = requestAnimationFrame(gambar);
        if (!terlihat) return;

        const t = jam.getElapsedTime();
        tikus.x += (tujuan.x - tikus.x) * 0.045;
        tikus.y += (tujuan.y - tikus.y) * 0.045;

        induk.rotation.y = t * 0.16 + tikus.x * 0.45 + gulir * 0.0011;
        induk.rotation.x = Math.sin(t * 0.22) * 0.13 + tikus.y * 0.28;
        induk.position.y = Math.sin(t * 0.55) * 0.14 - gulir * 0.0016;
        induk.position.x = 2.6 + tikus.x * 0.22;

        bola.position.y = 1.35 + Math.sin(t * 0.8) * 0.22;
        cincin.rotation.z = t * 0.5;

        perender.render(adegan, kamera);
      };
      gambar();
      setAktif(true);

      bersihkan = () => {
        cancelAnimationFrame(bingkai);
        pengamat.disconnect();
        window.removeEventListener("pointermove", padaTikus);
        window.removeEventListener("scroll", padaGulir);
        window.removeEventListener("resize", ubahUkuran);
        simpul.geometry.dispose();
        bola.geometry.dispose();
        cincin.geometry.dispose();
        kaca.dispose();
        logam.dispose();
        lingkungan.dispose();
        pmrem.dispose();
        perender.dispose();
        wadahEl.removeChild(perender.domElement);
      };
    }

    return () => { hidup = false; batalTunda?.(); bersihkan?.(); };
  }, []);

  // Opacity ditulis sebagai gaya sebaris, bukan kelas varian data-*, karena
  // varian tersebut tidak selalu ikut terbangkitkan pada berkas produksi —
  // akibatnya adegan sempat tampil penuh dan menutupi teks judul. Topeng radial
  // membuat tepi kiri adegan memudar sehingga judul tetap terbaca jelas.
  return (
    <div
      ref={wadah}
      aria-hidden="true"
      data-aktif={aktif ? "1" : "0"}
      style={{
        opacity: aktif ? 0.85 : 0,
        transition: "opacity 1200ms cubic-bezier(.16,1,.3,1)",
        maskImage: "radial-gradient(120% 100% at 78% 50%, #000 35%, transparent 78%)",
        WebkitMaskImage: "radial-gradient(120% 100% at 78% 50%, #000 35%, transparent 78%)",
      }}
      className="pointer-events-none absolute inset-0"
    />
  );
}
