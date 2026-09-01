import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["Georgia", "Times New Roman", "serif"],
        sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"],
      },
    },
  },
  // Token warna tema dibangkitkan mesin AI; daftar berikut menjaga kelas
  // dinamis tetap ikut ter-build oleh Tailwind (lihat Subbab 2.2.4).
  safelist: [
    { pattern: /(bg|text|border|from|to)-(amber|violet|stone|sky|emerald)-(50|100|500|600|700|800|900)/ },
  ],
  plugins: [],
};
export default config;
