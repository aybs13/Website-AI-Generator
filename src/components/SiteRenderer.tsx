import type { SiteDoc, Section } from "@/lib/schema";
import { THEMES, themeVars, rupiah, waLink, type Theme } from "@/lib/themes";
import Reveal from "./Reveal";

/**
 * ============================================================================
 *  LANGKAH 5 — PEMETAAN KOMPONEN
 * ----------------------------------------------------------------------------
 *  Setiap elemen "sections" dari keluaran model dipetakan ke komponen React
 *  yang telah teruji di berkas ini. Model tidak pernah menghasilkan penanda
 *  HTML maupun nilai warna, sehingga keluaran apa pun darinya aman dirender
 *  dan tata letak tidak mungkin rusak (Subbab 4.2.2).
 *
 *  Setiap tema membawa "kepribadian tata letak": bentuk hero, gaya kartu
 *  produk, perlakuan bagian keunggulan, testimoni, dan galeri. Tanpa itu,
 *  kesepuluh tema hanya akan terasa seperti satu desain yang diwarnai ulang.
 *  Seluruh varian tetap berasal dari tabel di src/lib/themes.ts, sehingga
 *  keluaran model tidak pernah menentukan bentuk halaman.
 * ============================================================================
 */
export default function SiteRenderer({ doc }: { doc: SiteDoc }) {
  const t = THEMES[doc.theme.preset] ?? THEMES.editorial;
  const nama = doc.sections.find((s) => s.type === "hero")?.props.judul ?? doc.meta.judul;
  const wa = waLink(doc.kontak.whatsapp, nama);
  const isi = doc.sections.filter((s) => s.type !== "footer");
  const kaki = doc.sections.filter((s) => s.type === "footer");
  const media = doc.media ?? { galeri: [] as string[] };

  return (
    <div style={themeVars(t)} className="site-root" data-tema={t.id} data-hero={t.hero}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="s-nav">
        <span className="s-merek">
          <Lambang nama={nama} logo={doc.media?.logo} />
          <span className="s-merek-teks">{nama}</span>
        </span>
        <nav>
          <a href="#tentang">Tentang</a>
          <a href="#produk">Produk</a>
          <a href="#kontak">Kontak</a>
        </nav>
      </header>

      <main>
        {isi.map((s, i) => <Bagian key={i} s={s} doc={doc} t={t} wa={wa} nama={nama} />)}
      </main>

      {kaki.map((s, i) => <Bagian key={"f" + i} s={s} doc={doc} t={t} wa={wa} nama={nama} />)}

      {/* Kunci berubah setiap tema, susunan, atau gambar berubah, sehingga Reveal
          dipasang ulang dan memindai elemen baru. Tanpa ini, elemen yang muncul
          setelah ganti tema di pratinjau tetap tersembunyi (opacity 0). */}
      <Reveal key={`${t.id}:${doc.sections.map((x) => x.type).join(",")}:${doc.produk.length}:${media.logo ?? ""}:${media.hero ?? ""}:${media.galeri?.length ?? 0}`} />
    </div>
  );
}

/**
 * Lambang usaha di navigasi dan kaki halaman. Bila pengguna mengunggah logo,
 * logo itulah yang tampil; bila tidak, dipakai dua huruf awal nama usaha.
 */
function Lambang({ nama, logo, kaki }: { nama: string; logo?: string; kaki?: boolean }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt={`Logo ${nama}`} className={`s-logo${kaki ? " s-logo-kaki" : ""}`} />;
  }
  return <span className={`s-lambang${kaki ? " s-lambang-kaki" : ""}`} aria-hidden="true">{inisial(nama)}</span>;
}

/** Tautan Google Maps dari alamat teks — tanpa API key dan tanpa skrip pihak ketiga. */
const petaLink = (alamat: string) =>
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(alamat);

/** Dua huruf awal dari nama usaha, dipakai sebagai lambang di navigasi. */
function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "??";
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return (kata[0][0] + kata[1][0]).toUpperCase();
}

/* ------------------------------------------------------------------------- */

function Eyebrow({ teks, gaya }: { teks: string; gaya: string }) {
  return <p className={`s-eyebrow s-eyebrow-${gaya}`}>{teks}</p>;
}

function Panah() {
  return (
    <svg className="s-panah" viewBox="0 0 20 20" width="15" height="15" fill="none"
         stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
         aria-hidden="true">
      <path d="M4 10h11M10.5 5.5 15 10l-4.5 4.5" />
    </svg>
  );
}

type Props = { s: Section; doc: SiteDoc; t: Theme; wa: string; nama: string };

function Bagian({ s, doc, t, wa, nama }: Props) {
  const media = doc.media ?? { galeri: [] };
  const caps = t.caps ? " s-caps" : "";
  const H2 = ({ children }: { children: string }) => <h2 className={`s-h2${caps}`}>{children}</h2>;

  switch (s.type) {
    /* ==================================================================== *
     *  HERO — tiga bentuk berbeda
     * ==================================================================== */
    case "hero": {
      const bg = media.hero;
      const isiHero = (
        <>
          <div className="s-rv" data-rv="1">
            <Eyebrow teks={doc.meta.judul.split("—")[1]?.trim() || "Selamat datang"} gaya={t.eyebrow} />
          </div>
          <h1 className={`s-h1 s-rv${caps}`} data-rv="2">{s.props.tagline}</h1>
          <p className="s-hero-sub s-rv" data-rv="3">{s.props.sub}</p>
          <div className="s-rv" data-rv="4">
            <a href={wa} target="_blank" rel="noopener" className="s-btn s-btn-utama">
              {s.props.cta}<Panah />
            </a>
          </div>
        </>
      );

      // Bentuk "belah": teks dan foto berdampingan, tanpa lapisan gelap.
      // Cocok untuk tema yang bernapas terang seperti Botani dan Pastel.
      if (t.hero === "belah") {
        return (
          <section className="s-hero s-hero-belah">
            <div className="s-hero-kolom">{isiHero}</div>
            <div className="s-hero-sisi s-rv" data-rv="2">
              {bg
                ? <img src={bg} alt="" className="s-hero-sisi-img" />
                : <span className="s-hero-sisi-kosong">Foto usaha</span>}
            </div>
          </section>
        );
      }

      // Bentuk "kiri" dan "tengah": foto sebagai latar penuh dengan lapisan gelap.
      return (
        <section className={`s-hero ${bg ? "s-hero-foto" : "s-hero-polos"} s-hero-${t.hero}`}>
          {bg && <div className="s-hero-media"><img src={bg} alt="" className="s-hero-img" /></div>}
          <div className="s-hero-isi">{isiHero}</div>
          <span className="s-scroll" aria-hidden="true" />
        </section>
      );
    }

    /* ------------------------------------------------------------- TENTANG */
    case "tentang":
      return (
        <section id="tentang" className="s-sec s-sec-tentang">
          <div className="s-split">
            <div className="s-split-teks s-rv">
              <Eyebrow teks="Tentang Kami" gaya={t.eyebrow} />
              <H2>{s.props.judul}</H2>
              <p className="s-prosa">{s.props.teks}</p>
            </div>
            <div className="s-split-sisi s-rv" data-rv="2">
              <figure className="s-figur">
                {media.galeri?.[0]
                  ? <img src={media.galeri[0]} alt="" loading="lazy" />
                  : <span className="s-figur-kosong">Foto usaha</span>}
              </figure>
            </div>
          </div>
        </section>
      );

    /* -------------------------------------------------------------- PRODUK */
    case "produk":
      return (
        <section id="produk" className="s-sec">
          <header className="s-kepala s-rv">
            <div>
              <Eyebrow teks="Katalog" gaya={t.eyebrow} />
              <H2>{s.props.judul}</H2>
            </div>
            <p className="s-lead">{s.props.lead}</p>
          </header>
          <div className={`s-produk-grid s-kartu-${t.kartu}`}>
            {doc.produk.map((p, i) => (
              <article key={i} className="s-kartu s-rv" data-rv={String((i % 4) + 1)}>
                <div className="s-kartu-foto">
                  {p.gambarUrl
                    ? <img src={p.gambarUrl} alt={p.nama} loading="lazy" />
                    : <span className="s-kartu-kosong">Foto produk</span>}
                </div>
                <div className="s-kartu-isi">
                  <h3>{p.nama}</h3>
                  {p.deskripsi && <p>{p.deskripsi}</p>}
                  <span className="s-harga">{rupiah(p.harga)}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      );

    /* ---------------------------------------------------------- KEUNGGULAN */
    case "keunggulan":
      return (
        <section className="s-sec s-sec-alt">
          <header className="s-kepala s-rv">
            <div>
              <Eyebrow teks="Keunggulan" gaya={t.eyebrow} />
              <H2>{s.props.judul}</H2>
            </div>
          </header>
          <div className={`s-fitur-grid s-fitur-${t.fitur}`}>
            {s.props.items.map((f, i) => (
              <div key={i} className="s-fitur s-rv" data-rv={String(i + 1)}>
                <span className="s-fitur-garis" />
                <span className="s-fitur-no">{String(i + 1).padStart(2, "0")}</span>
                <h3>{f.judul}</h3>
                <p>{f.teks}</p>
              </div>
            ))}
          </div>
        </section>
      );

    /* ----------------------------------------------------------- TESTIMONI */
    case "testimoni":
      return (
        <section className={`s-kutip-sec s-kutip-${t.kutipan}`}>
          <blockquote className="s-kutipan s-rv">
            <p>{s.props.teks}</p>
            <cite>{s.props.oleh}</cite>
          </blockquote>
        </section>
      );

    /* -------------------------------------------------------------- GALERI */
    case "galeri": {
      const g = media.galeri ?? [];
      const kelas = t.galeri === "bento" ? `s-galeri-bento s-b-${Math.min(g.length, 6)}`
                  : t.galeri === "seragam" ? "s-galeri-seragam"
                  : "s-galeri-pita";
      return (
        <section className={`s-sec ${t.galeri === "pita-lebar" ? "s-sec-lebar" : ""}`}>
          <header className="s-kepala s-rv">
            <div>
              <Eyebrow teks="Galeri" gaya={t.eyebrow} />
              <H2>{s.props.judul}</H2>
            </div>
            <p className="s-lead">{s.props.lead}</p>
          </header>
          {g.length > 0 ? (
            <div className={`s-galeri ${kelas}`}>
              {g.map((src, i) => (
                <figure key={i} className="s-rv" data-rv={String((i % 4) + 1)}>
                  <img src={src} alt="" loading="lazy" />
                </figure>
              ))}
            </div>
          ) : (
            <div className="s-galeri-kosong s-rv">
              Belum ada foto. Unggah beberapa foto agar bagian ini tampil.
            </div>
          )}
        </section>
      );
    }

    /* -------------------------------------------------------------- KONTAK */
    case "kontak":
      return (
        <section id="kontak" className="s-sec s-sec-kontak">
          <div className="s-rv">
            <Eyebrow teks="Hubungi Kami" gaya={t.eyebrow} />
            <H2>{s.props.judul}</H2>
            <p className="s-lead s-tengah">{s.props.teks}</p>
            <a href={wa} target="_blank" rel="noopener" className="s-btn s-btn-wa">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.5 14.2c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.6-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.8-4.4-4-.1-.2-1-1.4-1-2.6s.6-1.8.9-2.1c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.5c-.1.2-.3.3-.1.6.1.3.6 1.1 1.4 1.8 1 .8 1.7 1.1 2 1.2.2.1.4.1.5-.1l.7-.8c.2-.2.3-.2.5-.1l1.9.9c.2.1.4.2.4.3.1.1.1.6-.1 1.2Z" />
              </svg>
              {s.props.cta}
            </a>
            {doc.kontak.alamat && (
              <div className="s-lokasi">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
                     strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
                <div className="s-lokasi-teks">
                  <span className="s-lokasi-label">Lokasi usaha</span>
                  <address>{doc.kontak.alamat}</address>
                </div>
                <a href={petaLink(doc.kontak.alamat)} target="_blank" rel="noopener" className="s-btn s-btn-peta">
                  Buka di Google Maps<Panah />
                </a>
              </div>
            )}
          </div>
        </section>
      );

    /* -------------------------------------------------------------- FOOTER */
    case "footer":
      return (
        <footer className="s-footer">
          <Lambang nama={nama} logo={doc.media?.logo} kaki />
          <span>{s.props.teks}</span>
        </footer>
      );
  }
}

/* ========================================================================= */
const CSS = `
.site-root{
  container-type: inline-size;
  --pad-x: clamp(20px, 6vw, 88px);
  --pad-x: clamp(20px, 6cqi, 88px);
  --pad-y: clamp(72px, 11vw, 168px);
  --pad-y: clamp(72px, 11cqi, 168px);
  --maks: 1240px;
  --ease: cubic-bezier(.16,1,.3,1);
  background:var(--bg); color:var(--ink);
  font-family:var(--f-body); font-size:16.5px; line-height:1.72;
  letter-spacing:-.003em;
  -webkit-font-smoothing:antialiased; -moz-osx-font-smoothing:grayscale;
}
.site-root *{box-sizing:border-box}
.site-root img{display:block;max-width:100%}
.site-root h1,.site-root h2,.site-root h3{
  color:inherit;
  font-family:var(--f-head); font-weight:600; margin:0;
  letter-spacing:-.028em; line-height:1.08;
}
.s-caps{text-transform:uppercase; letter-spacing:.06em}

/* ---------- gerakan ---------- */
.s-rv{opacity:0; transform:translateY(14px)}
.s-rv.s-tampil{opacity:1; transform:none;
  transition:opacity .75s var(--ease), transform .75s var(--ease)}
.s-rv[data-rv="2"].s-tampil{transition-delay:.08s}
.s-rv[data-rv="3"].s-tampil{transition-delay:.16s}
.s-rv[data-rv="4"].s-tampil{transition-delay:.24s}
@media (prefers-reduced-motion: reduce){
  .s-rv{opacity:1 !important; transform:none !important}
}

/* ---------- navigasi ---------- */
.s-nav{
  position:sticky; top:0; z-index:20;
  display:flex; align-items:center; gap:28px;
  padding:16px var(--pad-x);
  background:color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter:saturate(180%) blur(14px);
  -webkit-backdrop-filter:saturate(180%) blur(14px);
  border-bottom:1px solid color-mix(in srgb, var(--line) 70%, transparent);
}
.s-merek{display:flex; align-items:center; gap:11px; min-width:0}
.s-merek-teks{
  font-family:var(--f-head); font-size:17px; font-weight:600;
  letter-spacing:-.02em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
/* Lambang dari inisial nama usaha — memberi identitas tanpa perlu logo. */
.s-lambang{
  flex:0 0 auto; width:34px; height:34px; border-radius:var(--radius);
  display:grid; place-items:center;
  background:var(--accent); color:var(--accent-ink);
  font-family:var(--f-head); font-size:13px; font-weight:700;
  letter-spacing:.02em;
}
.s-nav nav{margin-left:auto; display:flex; gap:30px}
.s-nav a{
  position:relative; color:var(--ink-soft); text-decoration:none;
  font-size:14px; letter-spacing:-.005em; transition:color .3s var(--ease);
}
.s-nav a::after{
  content:""; position:absolute; left:0; bottom:-5px; width:0; height:1px;
  background:var(--accent); transition:width .4s var(--ease);
}
.s-nav a:hover{color:var(--accent)}
.s-nav a:hover::after{width:100%}
@media(max-width:640px){ .s-nav nav{display:none} }

/* ================= HERO ================= */
.s-hero{position:relative; overflow:hidden; isolation:isolate}
.s-hero-polos{
  background:
    radial-gradient(120% 80% at 50% -10%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 70%),
    var(--surface);
  border-bottom:1px solid var(--line);
}
.s-hero-media{position:absolute; inset:0; z-index:-2; overflow:hidden}
.s-hero-img{width:100%; height:100%; object-fit:cover; transform:scale(1.04)}
.s-hero-foto::after{
  content:""; position:absolute; inset:0; z-index:-1;
  background:
    linear-gradient(180deg, rgba(0,0,0,.50) 0%, rgba(0,0,0,.30) 38%, rgba(0,0,0,.80) 100%),
    var(--scrim);
}
.s-hero-isi{
  position:relative; max-width:880px; margin:0 auto; text-align:center;
  padding:clamp(104px,16vw,208px) var(--pad-x) clamp(96px,14vw,184px);
  padding:clamp(78px,17cqi,208px) var(--pad-x) clamp(72px,15cqi,184px);
}
/* varian rata kiri: teks menepi, kolom lebih sempit, terasa seperti sampul majalah */
.s-hero-kiri .s-hero-isi{
  margin:0; max-width:min(760px, 68cqi); text-align:left;
}
.s-hero-kiri .s-eyebrow{justify-content:flex-start}
.s-hero-kiri .s-hero-sub{margin-left:0; margin-right:0}
.s-hero-tengah .s-eyebrow{justify-content:center}
.s-hero-foto .s-hero-isi{color:var(--hero-ink)}
.s-hero-foto .s-eyebrow{color:var(--hero-ink); opacity:.82}
.s-hero-foto .s-eyebrow-garis::before,
.s-hero-foto .s-eyebrow-titik::before{background:var(--hero-ink)}
.s-hero-foto .s-eyebrow-kotak::before{border-color:var(--hero-ink)}
.s-h1{
  font-size:clamp(2.5rem, 6.4vw, var(--hero-scale));
  font-size:clamp(1.9rem, 7.4cqi, var(--hero-scale));
  margin:0 0 22px; text-wrap:balance;
}
.s-hero-sub{
  font-size:clamp(1.02rem,1.45vw,1.185rem);
  font-size:clamp(.98rem,1.85cqi,1.185rem); line-height:1.62;
  color:var(--ink-soft); max-width:600px; margin:0 auto 38px; text-wrap:pretty;
}
.s-hero-foto .s-hero-sub{color:color-mix(in srgb, var(--hero-ink) 88%, transparent)}

/* varian terbelah: teks di kiri, foto di kanan, tanpa lapisan gelap */
.s-hero-belah{
  display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr);
  background:var(--surface); border-bottom:1px solid var(--line);
}
.s-hero-belah .s-hero-kolom{
  padding:clamp(64px,11cqi,132px) clamp(24px,5cqi,72px);
  display:flex; flex-direction:column; justify-content:center;
}
.s-hero-belah .s-hero-sub{margin-left:0; margin-right:0; max-width:46ch}
.s-hero-sisi{position:relative; min-height:min(88cqi,620px); background:var(--bg); overflow:hidden}
.s-hero-sisi-img{width:100%; height:100%; object-fit:cover}
.s-hero-sisi-kosong{
  position:absolute; inset:0; display:grid; place-items:center;
  font-size:11.5px; letter-spacing:.14em; text-transform:uppercase;
  color:var(--ink-soft);
}
@media(max-width:820px){
  .s-hero-belah{grid-template-columns:1fr}
  .s-hero-sisi{min-height:min(62cqi,340px); order:-1}
}

.s-scroll{
  position:absolute; left:50%; bottom:26px; width:1px; height:38px;
  background:linear-gradient(180deg, transparent, currentColor);
  opacity:.32; overflow:hidden;
}
.s-hero-foto .s-scroll{color:var(--hero-ink)}
.s-hero-polos .s-scroll{color:var(--ink)}
.s-scroll::after{
  content:""; position:absolute; inset:0; background:currentColor;
  animation:s-turun 2.4s var(--ease) infinite;
}
@keyframes s-turun{0%{transform:translateY(-100%)}60%,100%{transform:translateY(100%)}}
@media (prefers-reduced-motion: reduce){ .s-scroll::after{animation:none} }

/* ================= kerangka bagian ================= */
.s-sec{padding:var(--pad-y) var(--pad-x); max-width:var(--maks); margin:0 auto}
.s-sec-lebar{max-width:none}
.s-sec-lebar>.s-kepala{max-width:var(--maks); margin-inline:auto}
.s-sec-alt{
  max-width:none;
  background:linear-gradient(180deg, var(--surface), color-mix(in srgb, var(--surface) 60%, var(--bg)));
  border-block:1px solid var(--line);
}
.s-sec-alt>*{max-width:var(--maks); margin-inline:auto}

.s-eyebrow{
  display:flex; align-items:center; gap:10px; margin:0 0 14px;
  font-family:var(--f-body); font-size:11.5px; font-weight:600;
  letter-spacing:.16em; text-transform:uppercase; color:var(--accent);
}
.s-eyebrow-garis::before{content:""; width:28px; height:1px; background:var(--accent)}
.s-eyebrow-titik::before{content:""; width:6px; height:6px; border-radius:50%; background:var(--accent)}
.s-eyebrow-kotak::before{content:""; width:9px; height:9px; border:1.5px solid var(--accent)}

.s-h2{font-size:clamp(1.75rem, 3.6vw, 2.7rem); text-wrap:balance}
.s-h2{font-size:clamp(1.42rem, 4.2cqi, 2.7rem)}
.s-lead{color:var(--ink-soft); max-width:460px; margin:0; text-wrap:pretty}
.s-tengah{margin-inline:auto; text-align:center}

.s-kepala{
  display:grid; grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);
  gap:clamp(20px,4vw,64px); align-items:end;
  margin-bottom:clamp(36px,5vw,68px);
}
@media(max-width:760px){
  .s-kepala{grid-template-columns:1fr; gap:14px; align-items:start}
  .s-lead{max-width:none}
}

/* ---------- tentang ---------- */
.s-sec-tentang{border-bottom:1px solid var(--line)}
.s-split{
  display:grid; grid-template-columns:minmax(0,1.02fr) minmax(0,.98fr);
  gap:clamp(28px,6vw,88px); align-items:center;
}
@media(max-width:860px){ .s-split{grid-template-columns:1fr; gap:32px} }
.s-prosa{
  color:var(--ink-soft); font-size:clamp(1rem,1.35vw,1.09rem);
  font-size:clamp(.96rem,1.7cqi,1.09rem);
  line-height:1.78; margin:20px 0 0; max-width:56ch; text-wrap:pretty;
}
.s-figur{
  margin:0; aspect-ratio:4/5; overflow:hidden;
  border-radius:var(--radius); background:var(--surface); border:1px solid var(--line);
}
.s-figur img{width:100%; height:100%; object-fit:cover; transition:transform 1.1s var(--ease)}
.s-figur:hover img{transform:scale(1.035)}
/* Teks penampung tetap harus lolos ambang kontras WCAG. Sebelumnya
   opacity .5 menurunkan rasio kontras di bawah 4,5:1. */
.s-figur-kosong{
  display:grid; place-items:center; height:100%;
  font-size:11.5px; letter-spacing:.14em; text-transform:uppercase;
  color:var(--ink-soft);
}

/* ================= PRODUK — tiga gaya kartu ================= */
.s-produk-grid{
  display:grid; gap:clamp(16px,2.4vw,30px);
  grid-template-columns:repeat(auto-fill,minmax(218px,1fr));
}
.s-kartu-foto{aspect-ratio:4/3; background:var(--bg); overflow:hidden; display:grid; place-items:center}
.s-kartu-foto img{width:100%; height:100%; object-fit:cover; transition:transform .9s var(--ease)}
.s-kartu:hover .s-kartu-foto img{transform:scale(1.06)}
.s-kartu-kosong{
  font-size:11px; letter-spacing:.14em; text-transform:uppercase;
  color:var(--ink-soft);
}
.s-kartu-isi h3{font-size:1.06rem; letter-spacing:-.02em; margin:0 0 5px}
.s-kartu-isi p{margin:0 0 10px; font-size:14px; color:var(--ink-soft); line-height:1.55}
.s-harga{
  font-family:var(--f-head); font-size:1rem; font-weight:600;
  color:var(--accent); letter-spacing:-.01em;
}

/* kotak: kartu berbingkai yang terangkat saat disentuh */
.s-kartu-kotak .s-kartu{
  background:var(--surface); border:1px solid var(--line);
  border-radius:var(--radius); overflow:hidden;
  transition:transform .55s var(--ease), box-shadow .55s var(--ease), border-color .55s var(--ease);
}
.s-kartu-kotak .s-kartu:hover{
  transform:translateY(-5px);
  border-color:color-mix(in srgb, var(--accent) 35%, var(--line));
  box-shadow:0 1px 2px rgba(0,0,0,.04), 0 18px 44px -14px rgba(0,0,0,.22);
}
.s-kartu-kotak .s-kartu-isi{padding:18px 20px 22px}

/* garis: tanpa bingkai, hanya garis bawah — nama di kiri, harga di kanan */
.s-kartu-garis .s-kartu{background:none}
.s-kartu-garis .s-kartu-foto{border-radius:var(--radius)}
.s-kartu-garis .s-kartu-isi{
  display:flex; align-items:baseline; gap:12px; flex-wrap:wrap;
  padding:14px 0 16px; border-bottom:1px solid var(--ink);
}
.s-kartu-garis .s-kartu-isi h3{flex:1; margin:0}
.s-kartu-garis .s-kartu-isi p{flex-basis:100%; margin:2px 0 0}

/* polos: foto besar, teks menempel, tanpa garis apa pun */
.s-kartu-polos .s-kartu{background:none}
.s-kartu-polos .s-kartu-foto{aspect-ratio:3/4; border-radius:var(--radius)}
.s-kartu-polos .s-kartu-isi{padding:14px 2px 0}
.s-kartu-polos .s-harga{display:block; margin-top:2px}

/* ================= KEUNGGULAN — tiga perlakuan ================= */
.s-fitur-grid{
  display:grid; gap:clamp(26px,3.4vw,52px);
  grid-template-columns:repeat(auto-fit,minmax(206px,1fr));
}
.s-fitur h3{font-size:1.14rem; margin:0 0 8px; letter-spacing:-.02em}
.s-fitur p{margin:0; font-size:14.5px; line-height:1.68; color:var(--ink-soft)}

/* garis-atas: garis tipis yang memanjang saat bagian muncul */
.s-fitur-garis-atas .s-fitur{position:relative; padding-top:24px}
.s-fitur-garis-atas .s-fitur::before{
  content:""; position:absolute; top:0; left:0; right:0; height:2px; background:var(--line);
}
.s-fitur-garis-atas .s-fitur-garis{
  position:absolute; top:0; left:0; height:2px; width:0; background:var(--accent);
}
.s-fitur-garis-atas .s-fitur.s-tampil .s-fitur-garis{width:100%; transition:width 1s var(--ease) .1s}
.s-fitur-garis-atas .s-fitur-no{
  display:block; font-family:var(--f-head); font-size:12px; font-weight:600;
  letter-spacing:.14em; color:var(--accent); margin-bottom:12px;
}

/* nomor: angka besar transparan sebagai latar */
.s-fitur-nomor .s-fitur{position:relative; padding-left:clamp(48px,5cqi,66px)}
.s-fitur-nomor .s-fitur-garis{display:none}
.s-fitur-nomor .s-fitur-no{
  position:absolute; left:0; top:-.12em;
  font-family:var(--f-head); font-size:clamp(2.4rem,4.4cqi,3.4rem);
  font-weight:600; line-height:1; color:var(--accent); opacity:.26;
}

/* kartu: kotak berlatar dengan sudut mengikuti tema */
.s-fitur-kartu{gap:clamp(14px,1.8vw,22px)}
.s-fitur-kartu .s-fitur{
  background:var(--surface); border:1px solid var(--line);
  border-radius:var(--radius); padding:24px 24px 26px;
  transition:transform .55s var(--ease), box-shadow .55s var(--ease);
}
.s-fitur-kartu .s-fitur:hover{
  transform:translateY(-4px); box-shadow:0 16px 40px -18px rgba(0,0,0,.28);
}
.s-fitur-kartu .s-fitur-garis{display:none}
.s-fitur-kartu .s-fitur-no{
  display:grid; place-items:center; width:34px; height:34px; margin-bottom:14px;
  border-radius:var(--radius);
  background:color-mix(in srgb, var(--accent) 12%, transparent);
  color:var(--accent); font-family:var(--f-head); font-size:12.5px; font-weight:700;
}

/* ================= TESTIMONI — tiga perlakuan ================= */
.s-kutipan{margin:0; position:relative}
.s-kutipan p{
  font-family:var(--f-head); font-weight:500;
  letter-spacing:-.024em; margin:0 0 22px; text-wrap:balance;
}
.s-kutipan cite{
  font-style:normal; font-size:12px; letter-spacing:.16em;
  text-transform:uppercase; color:var(--ink-soft);
}

/* pita: latar bersemburat warna tema, selebar halaman */
.s-kutip-pita{
  padding:clamp(72px,10vw,140px) var(--pad-x);
  padding:clamp(60px,11cqi,140px) var(--pad-x);
  background:color-mix(in srgb, var(--accent) 7%, var(--bg));
  border-block:1px solid color-mix(in srgb, var(--accent) 16%, var(--line));
}
.s-kutip-pita .s-kutipan{max-width:920px; margin-inline:auto; text-align:center}
.s-kutip-pita .s-kutipan p{font-size:clamp(1.1rem,3.3cqi,1.95rem); line-height:1.42}

/* besar: tanpa latar, huruf sangat besar, tanda kutip menggantung */
.s-kutip-besar{padding:var(--pad-y) var(--pad-x); max-width:var(--maks); margin:0 auto}
.s-kutip-besar .s-kutipan{max-width:18ch}
.s-kutip-besar .s-kutipan::before{
  content:"\\201C"; display:block; font-family:var(--f-head);
  font-size:clamp(56px,11cqi,132px); line-height:.7; color:var(--accent);
  opacity:.22; margin-bottom:2px;
}
.s-kutip-besar .s-kutipan p{
  font-size:clamp(1.35rem,4.6cqi,2.85rem); line-height:1.22; max-width:none;
}

/* kartu: kotak melayang di tengah halaman */
.s-kutip-kartu{padding:var(--pad-y) var(--pad-x); max-width:var(--maks); margin:0 auto}
.s-kutip-kartu .s-kutipan{
  max-width:860px; margin-inline:auto; text-align:center;
  background:var(--surface); border:1px solid var(--line);
  border-radius:var(--radius);
  padding:clamp(34px,5cqi,60px) clamp(24px,5cqi,64px);
  box-shadow:0 1px 2px rgba(0,0,0,.03), 0 26px 60px -34px rgba(0,0,0,.3);
}
.s-kutip-kartu .s-kutipan p{font-size:clamp(1.08rem,2.9cqi,1.6rem); line-height:1.5}

/* ================= GALERI — tiga susunan ================= */
.s-galeri{display:grid; gap:clamp(10px,1.4vw,18px)}
.s-galeri figure{
  margin:0; overflow:hidden; border-radius:var(--radius);
  background:var(--surface); border:1px solid var(--line); aspect-ratio:4/3;
}
.s-galeri img{width:100%; height:100%; object-fit:cover; transition:transform 1s var(--ease)}
.s-galeri figure:hover img{transform:scale(1.055)}

.s-galeri-bento{grid-auto-flow:dense}
.s-b-2,.s-b-3{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.s-b-4{grid-template-columns:repeat(2,1fr)}
.s-b-5,.s-b-6{grid-template-columns:repeat(3,1fr)}
.s-b-5 figure:first-child,.s-b-6 figure:first-child{grid-column:span 2; grid-row:span 2; aspect-ratio:auto}

.s-galeri-seragam{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}
.s-galeri-seragam figure{aspect-ratio:1}

/* pita: deretan mendatar selebar layar, digulir menyamping */
.s-galeri-pita{
  display:flex; gap:clamp(10px,1.4vw,18px);
  overflow-x:auto; scroll-snap-type:x mandatory;
  padding:2px var(--pad-x) 16px;
  scrollbar-width:thin;
}
.s-galeri-pita figure{
  flex:0 0 clamp(240px, 34cqi, 420px); aspect-ratio:4/5; scroll-snap-align:start;
}
@media(max-width:720px){
  .s-b-4,.s-b-5,.s-b-6{grid-template-columns:repeat(2,1fr)}
  .s-b-5 figure:first-child,.s-b-6 figure:first-child{
    grid-column:span 2; grid-row:span 1; aspect-ratio:16/10;
  }
}
.s-galeri-kosong{
  border:1px dashed var(--line); border-radius:var(--radius);
  padding:clamp(40px,7vw,80px); text-align:center;
  color:var(--ink-soft); font-size:14px;
}

/* ---------- kontak ---------- */
.s-sec-kontak{text-align:center; border-top:1px solid var(--line)}
.s-sec-kontak .s-eyebrow{justify-content:center}
.s-sec-kontak .s-lead{margin-block:16px 34px}

/* ---------- tombol ---------- */
.s-btn{
  display:inline-flex; align-items:center; gap:10px; text-decoration:none;
  font-family:var(--f-body); font-weight:600; font-size:15px;
  letter-spacing:-.008em; padding:15px 30px; border-radius:var(--radius);
  transition:transform .45s var(--ease), box-shadow .45s var(--ease), opacity .3s var(--ease);
}
.s-btn:hover{transform:translateY(-2px); box-shadow:0 14px 30px -12px rgba(0,0,0,.4)}
.s-btn-utama{background:var(--accent); color:var(--accent-ink)}
.s-hero-foto .s-btn-utama{background:var(--hero-ink); color:#111}
.s-btn-wa{background:#25d366; color:#fff}
.s-panah{transition:transform .45s var(--ease)}
.s-btn:hover .s-panah{transform:translateX(4px)}

/* ---------- footer ---------- */
.s-footer{
  display:flex; align-items:center; justify-content:center; gap:14px;
  flex-wrap:wrap;
  padding:36px var(--pad-x); text-align:center;
  font-size:13px; letter-spacing:.01em; color:var(--ink-soft);
  border-top:1px solid var(--line); background:var(--surface);
}
.s-lambang-kaki{width:30px; height:30px; font-size:11.5px}

/* logo unggahan pengguna */
.s-logo{flex:0 0 auto; height:36px; width:auto; max-width:120px; object-fit:contain}
.s-logo-kaki{height:30px; max-width:96px}

/* ---------- lokasi usaha ---------- */
.s-lokasi{
  display:flex; align-items:center; gap:16px; flex-wrap:wrap; justify-content:center;
  max-width:640px; margin:34px auto 0; padding:18px 22px; text-align:left;
  background:var(--surface); border:1px solid var(--line); border-radius:var(--radius);
}
.s-lokasi > svg{flex:0 0 auto; color:var(--accent)}
.s-lokasi-teks{flex:1 1 220px; min-width:0}
.s-lokasi-label{
  display:block; font-size:11.5px; font-weight:600; letter-spacing:.14em;
  text-transform:uppercase; color:var(--accent); margin-bottom:2px;
}
.s-lokasi address{font-style:normal; color:var(--ink); line-height:1.5}
.s-btn-peta{
  padding:11px 20px; font-size:14px;
  background:transparent; color:var(--ink); border:1px solid var(--line);
}
.s-btn-peta:hover{border-color:var(--accent); color:var(--accent)}
`;
