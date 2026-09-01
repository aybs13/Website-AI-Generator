/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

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
