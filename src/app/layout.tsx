import type { Metadata } from "next";
import "./globals.css";
import "./gelap.css";
import TombolMode from "@/components/TombolMode";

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
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Memasang mode gelap/terang sebelum halaman tampil (tanpa kilatan putih). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem("mode");if(m!=="gelap"&&m!=="terang")m=matchMedia("(prefers-color-scheme: dark)").matches?"gelap":"terang";document.documentElement.dataset.mode=m}catch(e){}`,
          }}
        />
      </head>
      <body>
        <noscript>
          <style>{`.s-rv{opacity:1 !important;transform:none !important}`}</style>
        </noscript>
        {children}
        <TombolMode mengambang />
      </body>
    </html>
  );
}
