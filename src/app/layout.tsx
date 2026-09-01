import type { Metadata } from "next";
import "./globals.css";

// Berkas font disertakan di dalam proyek (lihat src/lib/fonts.ts).
// Varian "variable" mencakup seluruh ketebalan dalam satu berkas.
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";

export const metadata: Metadata = {
  title: "Website Generator UMKM Berbasis AI",
  description:
    "Buat website profil dan katalog untuk UMKM hanya dari deskripsi usaha dalam bahasa Indonesia.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <noscript>
          <style>{`.s-rv{opacity:1 !important;transform:none !important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
