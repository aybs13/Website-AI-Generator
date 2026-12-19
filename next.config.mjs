/**
 * Content-Security-Policy (Subbab 2.2.9 butir f, skenario uji keamanan 7).
 * Browser hanya diizinkan memuat script, gaya, gambar, dan font dari aplikasi
 * ini sendiri. Script dan iframe dari situs lain diblokir, sehingga meskipun
 * ada teks yang lolos, halaman tidak dapat dialihkan ke situs judi online.
 * 'unsafe-inline' masih diperlukan untuk script hidrasi bawaan Next.js 14;
 * 'unsafe-eval' dan ws: hanya dipakai saat pengembangan (hot reload).
 */
const dev = process.env.NODE_ENV !== "production";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${dev ? " ws: wss:" : ""}`,
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },

  webpack: (config, { dev }) => {
    /**
     * Menyembunyikan peringatan "Managed item ... isn't a directory or doesn't
     * contain a package.json" yang muncul memenuhi terminal saat dijalankan.
     *
     * Peringatan itu berasal dari mekanisme cache webpack yang memeriksa
     * seluruh paket opsional lintas sistem operasi — misalnya berkas biner
     * untuk macOS dan Linux yang memang sengaja tidak diunduh pada Windows.
     * Sifatnya kosmetik: tidak ada satu pun yang benar-benar hilang, dan
     * aplikasi berjalan normal. Ambang log dinaikkan ke "error" agar hanya
     * masalah sungguhan yang tampil.
     */
    config.infrastructureLogging = { level: "error" };
    if (dev) config.watchOptions = { ...config.watchOptions, ignored: /node_modules/ };
    return config;
  },
};

export default nextConfig;
