import Link from "next/link";
// Gaya halaman muka dipisah agar tidak ikut terunduh oleh website hasil.
// Next.js memuat berkas ini hanya pada rute ini.
import "./beranda.css";
import dynamic from "next/dynamic";
import Interaksi from "@/components/Interaksi";
import { THEMES, THEME_IDS } from "@/lib/themes";

// Adegan 3D hanya dimuat di peramban. Dengan ssr:false, berkas three.js tidak
// pernah ikut dirender di peladen dan tidak menghambat muatan awal halaman.
const Adegan3D = dynamic(() => import("@/components/Adegan3D"), { ssr: false });

const JUDUL = ["Punya", "website", "sendiri,", "cukup", "dengan", "bercerita."];

export default function Beranda() {
  return (
    <div className="mkt">
      <Interaksi />

      {/* butiran halus di seluruh halaman — menghilangkan kesan gradasi yang "plastik" */}
      <div className="mkt-butir" aria-hidden="true" />

      {/* ============================ HERO ============================ */}
      <section className="mkt-hero">
        <div className="mkt-aurora" aria-hidden="true">
          <span className="mkt-noda mkt-noda-1" />
          <span className="mkt-noda mkt-noda-2" />
          <span className="mkt-noda mkt-noda-3" />
        </div>
        <Adegan3D />

        <div className="mkt-hero-isi">
          <p className="mkt-lencana mkt-naik" style={{ animationDelay: "60ms" }}>
            <span className="mkt-titik" />
            Tugas Akhir · Ayub Rantesalu · 220611226
          </p>

          <h1 className="mkt-h1">
            {JUDUL.map((k, i) => (
              <span key={i} className="mkt-kata">
                <span className="mkt-kata-isi" style={{ animationDelay: `${140 + i * 70}ms` }}>
                  {i >= 3 ? <em>{k}</em> : k}
                </span>
              </span>
            ))}
          </h1>

          <p className="mkt-sub mkt-naik" style={{ animationDelay: "640ms" }}>
            Ceritakan usahamu dalam bahasa sehari-hari. Dalam hitungan menit, sistem
            menyusun website profil dan katalog produk yang siap dibagikan ke pelanggan —
            tanpa perlu tahu apa pun soal HTML, domain, atau hosting.
          </p>

          <div className="mkt-aksi mkt-naik" style={{ animationDelay: "760ms" }}>
            <Link href="/buat" className="mkt-tombol mkt-magnet">
              <span>Mulai Buat Website</span>
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 10h11M10.5 5.5 15 10l-4.5 4.5" />
              </svg>
            </Link>
            <Link href="/dashboard" className="mkt-tombol mkt-tombol-hantu mkt-magnet">
              <span>Lihat Dasbor</span>
            </Link>
          </div>

          <dl className="mkt-angka mkt-naik" style={{ animationDelay: "880ms" }}>
            {[["10", "tema desain"], ["< 60", "detik per generasi"], ["3", "lapis validasi"], ["100", "skor aksesibilitas"]]
              .map(([a, b]) => (
                <div key={b}>
                  <dt data-hitung={a}>{a}</dt>
                  <dd>{b}</dd>
                </div>
              ))}
          </dl>
        </div>

        <span className="mkt-gulir" aria-hidden="true" />
      </section>

      {/* ======================= PITA NAMA TEMA ======================= */}
      <div className="mkt-pita" aria-hidden="true">
        <div className="mkt-pita-jalur">
          {[0, 1].map((n) => (
            <div className="mkt-pita-set" key={n}>
              {THEME_IDS.map((id) => (
                <span key={id}>
                  <i style={{ background: THEMES[id].c.accent }} />
                  {THEMES[id].nama}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ============================ BENTO ============================ */}
      <section className="mkt-sec">
        <header className="mkt-kepala mkt-rv">
          <p className="mkt-mata">Cara kerjanya</p>
          <h2>Bukan penyunting halaman.<br />Sebuah mesin yang menyusun.</h2>
        </header>

        <div className="mkt-bento">
          <article className="mkt-kotak mkt-kotak-lebar mkt-rv">
            <span className="mkt-no">01</span>
            <h3>Enam pertanyaan, bukan enam jam</h3>
            <p>
              Nama usaha, bidang, produk unggulan, keunggulan, wilayah, nomor WhatsApp.
              Tidak ada istilah teknis. Sisanya dikerjakan sistem.
            </p>
            <div className="mkt-tiruan" aria-hidden="true">
              {["Nama usaha", "Bidang usaha", "Produk unggulan"].map((t, i) => (
                <span key={t} style={{ animationDelay: `${i * 220}ms` }}>{t}</span>
              ))}
            </div>
          </article>

          <article className="mkt-kotak mkt-rv">
            <span className="mkt-no">02</span>
            <h3>Keluaran terkendali</h3>
            <p>
              Model mengisi struktur data bervalidasi, bukan menulis HTML bebas.
              Keluaran yang melanggar skema ditolak dan diminta ulang otomatis.
            </p>
            <code className="mkt-kode" aria-hidden="true">
              <b>sections[3].type</b>
              <em>carousel_promo</em>
              <s>ditolak</s>
              <u>diperbaiki pada percobaan ke-2</u>
            </code>
          </article>

          <article className="mkt-kotak mkt-rv">
            <span className="mkt-no">03</span>
            <h3>Sepuluh tema, sepuluh struktur</h3>
            <p>
              Bukan sekadar ganti warna. Bentuk hero, gaya kartu, susunan galeri —
              semuanya ikut berubah.
            </p>
            <div className="mkt-swatch" aria-hidden="true">
              {THEME_IDS.map((id) => (
                <i key={id} style={{ background: THEMES[id].c.accent }} />
              ))}
            </div>
          </article>

          <article className="mkt-kotak mkt-kotak-lebar mkt-rv">
            <span className="mkt-no">04</span>
            <h3>Siap dipakai jualan hari itu juga</h3>
            <p>
              Katalog produk, tombol pesan WhatsApp, metadata pencarian, dan foto
              yang otomatis diperkecil jadi WebP di bawah 100 KB.
            </p>
            <div className="mkt-tanda" aria-hidden="true">
              {["Performa 99", "Aksesibilitas 100", "SEO 100"].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* ============================ PENUTUP ============================ */}
      <section className="mkt-sec mkt-tutup">
        <div className="mkt-rv">
          <p className="mkt-mata">Siap mencoba?</p>
          <h2>Satu deskripsi usaha.<br />Satu website.</h2>
          <Link href="/buat" className="mkt-tombol mkt-magnet" style={{ marginTop: 34 }}>
            <span>Mulai Sekarang</span>
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 10h11M10.5 5.5 15 10l-4.5 4.5" />
            </svg>
          </Link>
        </div>
      </section>
    </div>
  );
}
