/**
 * ============================================================================
 *  DEKLARASI TIPE UNTUK BERKAS NON-TYPESCRIPT
 * ----------------------------------------------------------------------------
 *  Next.js hanya mendeklarasikan "*.module.css" pada berkas tipenya. Impor CSS
 *  biasa — misalnya `import "./globals.css"` atau `import
 *  "@fontsource/poppins/400.css"` — ditangani sepenuhnya oleh bundler dan tidak
 *  punya deklarasi tipe.
 *
 *  Kompilator `tsc` bawaan proyek tidak mempermasalahkannya, tetapi penyunting
 *  kode yang memakai TypeScript versi lebih baru menandainya sebagai galat
 *  "Cannot find module or type declarations for side-effect import". Deklarasi
 *  di bawah membuat impor tersebut sah di semua versi, tanpa mengubah perilaku
 *  program sedikit pun.
 * ============================================================================
 */

declare module "*.css";
declare module "*.scss";
