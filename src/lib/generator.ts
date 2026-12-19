import { SiteDocSchema, ringkasGalat, type Brief, type SiteDoc } from "./schema";
import {
  SYSTEM_PROMPT, userPrompt, repairPrompt, promptHash,
  REVIEW_SYSTEM_PROMPT, reviewPrompt, revisiPrompt, KRITERIA_TINJAUAN, AMBANG_LAYAK,
} from "./prompt";
import { generateMock, tinjauMock, type HasilTinjauan } from "./mock";
import { periksaKonten } from "./keamanan";

/**
 * ============================================================================
 *  MESIN GENERATOR DENGAN WRITING AND REVIEW AGENT  (Subbab 2.2.10)
 * ----------------------------------------------------------------------------
 *  1. Masukan & validasi keamanan  -> keamanan.ts (formulir data usaha)
 *  2. Penyusunan prompt            -> prompt.ts
 *  3. Agen penulis                 -> Claude Haiku 5.5, keluaran JSON
 *                                     (validasi skema Zod, perbaikan maks. 3x)
 *  4. Agen peninjau                -> Claude Haiku 4.5, empat kriteria;
 *                                     bila belum layak, penulis merevisi
 *                                     paling banyak 2 kali
 *  5. Validasi akhir               -> struktur (Zod) dan keamanan konten
 *  6. Pemetaan & penayangan        -> SiteRenderer.tsx, app/s/[subdomain]
 * ============================================================================
 */

export const MAX_PERCOBAAN = 3;
/** Batas revisi oleh agen penulis berdasarkan catatan agen peninjau. */
export const MAKS_REVISI = 2;

export type LangkahLog = { t: number; tahap: string; pesan: string; level: "info" | "ok" | "warn" | "error" };

export type Tinjauan = HasilTinjauan & { putaran: number };

export type HasilGenerasi = {
  ok: boolean;
  doc?: SiteDoc;
  galat?: string[];
  /** true bila agen penulis menolak data usaha (mis. mengarah ke perjudian). */
  ditolakAgen?: boolean;
  log: LangkahLog[];
  meta: {
    provider: string; percobaan: number; durasiMs: number; promptHash: string; tokenKeluar: number;
    modelPenulis?: string; modelPeninjau?: string; revisi?: number; tinjauan?: Tinjauan[];
  };
};

type Provider = "mock" | "anthropic" | "openai";
type OpsiPanggil = { maxTokens: number; temperature: number };
export type Peran = "penulis" | "peninjau";

/**
 * Konfigurasi penyedia yang memakai format OpenAI-compatible.
 * BazaarLink, OpenAI, dan sebagian besar gerbang API lain memakai format yang
 * sama, sehingga cukup satu implementasi klien dengan base URL yang berbeda.
 */
function konfigOpenAI(): { url: string; key: string; model: string; label: string } | null {
  const p = (process.env.LLM_PROVIDER || "mock").toLowerCase();

  if (p === "bazaarlink") {
    const key = process.env.BAZAARLINK_API_KEY || process.env.OPENAI_API_KEY || "";
    if (!key) return null;
    return {
      url: (process.env.BAZAARLINK_BASE_URL || "https://api.bazaarlink.ai/v1").replace(/\/$/, ""),
      key,
      model: process.env.BAZAARLINK_MODEL || "auto:free",
      label: "bazaarlink",
    };
  }

  if (p === "openai" || p === "openai-compatible") {
    const key = process.env.OPENAI_API_KEY || "";
    if (!key) return null;
    return {
      url: (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
      key,
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      label: p === "openai" ? "openai" : "openai-compatible",
    };
  }

  return null;
}

function providerAktif(): Provider {
  const p = (process.env.LLM_PROVIDER || "mock").toLowerCase();
  if (p === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (konfigOpenAI()) return "openai";
  return "mock";
}

/** Nama penyedia untuk ditampilkan pada panel proses dan dicatat di log. */
function labelProvider(): string {
  const p = providerAktif();
  if (p === "openai") return konfigOpenAI()!.label;
  return p;
}

/** Menerjemahkan kode status HTTP menjadi pesan yang mudah ditindaklanjuti. */
function jelaskanGalat(status: number, model: string): string {
  if (status === 401 || status === 403)
    return "kunci API ditolak. Periksa nilai API key pada .env.local";
  if (status === 402)
    return `saldo tidak mencukupi untuk model "${model}". Isi saldo, atau ganti ` +
           "ke model gratis dengan mengisi BAZAARLINK_MODEL=auto:free pada .env.local";
  if (status === 429)
    return "kuota permintaan terlampaui. Tunggu sebentar lalu coba lagi " +
           "(model gratis dibatasi 10 permintaan per menit dan 50 per hari)";
  if (status === 404)
    return `model "${model}" tidak ditemukan pada penyedia ini`;
  return "permintaan ditolak penyedia";
}

/** Membersihkan pagar kode yang kadang tetap ditambahkan model. */
function bersihkanJson(raw: string): string {
  const t = raw.trim();
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = m ? m[1] : t;
  const a = body.indexOf("{");
  const b = body.lastIndexOf("}");
  return a >= 0 && b > a ? body.slice(a, b + 1) : body;
}

/** Model yang menolak parameter temperature, dicatat saat pertama kali ditolak. */
const TANPA_SUHU = new Set<string>();

async function callAnthropic(sys: string, user: string, model: string, opsi: OpsiPanggil): Promise<string> {
  /**
   * Kunci API Anthropic jenis "identity-linked" (personal maupun service
   * account) yang tidak dibatasi ke satu workspace mewajibkan header
   * anthropic-workspace-id pada setiap permintaan. Kunci lama jenis
   * "workspace key" tidak memerlukannya karena sudah terikat sejak dibuat.
   * Header hanya dikirim bila nilainya tersedia.
   */
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-api-key": process.env.ANTHROPIC_API_KEY!,
    "anthropic-version": "2023-06-01",
  };
  const workspace = process.env.ANTHROPIC_WORKSPACE_ID?.trim();
  if (workspace) headers["anthropic-workspace-id"] = workspace;

  const kirim = (pakaiSuhu: boolean) => fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      max_tokens: opsi.maxTokens,
      // Suhu rendah menjaga konsistensi keluaran. Model generasi baru
      // (mis. Claude Haiku 5.5) tidak lagi menerima parameter ini.
      ...(pakaiSuhu ? { temperature: opsi.temperature } : {}),
      system: sys,
      messages: [{ role: "user", content: user }],
    }),
  });

  let r = await kirim(!TANPA_SUHU.has(model));
  if (r.status === 400 && !TANPA_SUHU.has(model)) {
    const teks = await r.clone().text();
    if (/temperature/i.test(teks)) {
      // Diingat per model agar permintaan berikutnya langsung tanpa temperature.
      TANPA_SUHU.add(model);
      r = await kirim(false);
    }
  }
  if (!r.ok) {
    const teks = (await r.text()).slice(0, 400);

    // Galat yang paling sering muncul pada kunci berjenis identity-linked.
    if (/anthropic-workspace-id is required/i.test(teks)) {
      throw new Error(
        "kunci API ini berjenis identity-linked dan belum dibatasi ke satu " +
        "workspace, sehingga setiap permintaan wajib menyertakan id workspace. " +
        "Buka https://platform.claude.com -> Settings -> Workspaces, salin nilai " +
        "pada kolom ID (berawalan wrkspc_), lalu tambahkan baris " +
        "ANTHROPIC_WORKSPACE_ID=wrkspc_xxxx pada berkas .env.local dan " +
        "jalankan ulang npm run dev",
      );
    }
    throw new Error(`anthropic ${r.status}: ${jelaskanGalat(r.status, model)} - ${teks}`);
  }
  const j = await r.json();
  /**
   * Respons dapat berisi beberapa blok konten. Pada model generasi baru, blok
   * pertama bisa berupa blok penalaran (thinking) tanpa teks, sehingga yang
   * diambil adalah gabungan seluruh blok bertipe "text".
   */
  const teks = (Array.isArray(j.content) ? j.content : [])
    .filter((b: any) => b?.type === "text" && typeof b.text === "string")
    .map((b: any) => b.text)
    .join("")
    .trim();
  if (j.stop_reason === "max_tokens") {
    throw new Error(`keluaran model terpotong karena mencapai batas ${opsi.maxTokens} token (stop_reason=max_tokens)`);
  }
  if (!teks) {
    const jenis = (j.content ?? []).map((b: any) => b?.type).join(", ") || "kosong";
    throw new Error(`model tidak mengembalikan teks (blok: ${jenis}, stop_reason=${j.stop_reason ?? "-"})`);
  }
  return teks;
}

/**
 * Klien OpenAI-compatible. Dipakai untuk OpenAI, BazaarLink, dan gerbang API
 * lain yang memakai format yang sama.
 *
 * Tidak semua model di balik sebuah gerbang mendukung `response_format`.
 * Karena itu permintaan pertama dikirim dengan mode JSON, dan bila ditolak
 * dengan galat 4xx, permintaan diulang tanpa parameter tersebut. Keluaran
 * tetap aman karena masih melewati pembersihan pagar kode dan validasi skema.
 */
async function callOpenAICompatible(sys: string, user: string, model: string, opsi: OpsiPanggil): Promise<string> {
  const cfg = konfigOpenAI();
  if (!cfg) throw new Error("Konfigurasi penyedia tidak lengkap");

  const kirim = async (pakaiJsonMode: boolean) => {
    const body: Record<string, unknown> = {
      model,
      temperature: opsi.temperature,
      max_tokens: opsi.maxTokens,
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
    };
    if (pakaiJsonMode) body.response_format = { type: "json_object" };

    return fetch(`${cfg.url}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${cfg.key}`,
      },
      body: JSON.stringify(body),
    });
  };

  let r = await kirim(true);
  if (!r.ok && r.status >= 400 && r.status < 500) r = await kirim(false);
  if (!r.ok) {
    const teks = (await r.text()).slice(0, 300);
    throw new Error(`${cfg.label} ${r.status}: ${jelaskanGalat(r.status, model)}: ${teks}`);
  }

  const j = await r.json();
  return j.choices?.[0]?.message?.content ?? "";
}

export type MediaPengguna = { logo?: string; hero?: string; galeri?: string[] };

/** Hanya berkas unggahan sistem sendiri, atau gambar contoh bawaan, yang diterima. */
const asetSah = (u?: string) =>
  typeof u === "string" && (u.startsWith("/api/media/") || u.startsWith("/contoh/")) ? u : undefined;

/**
 * Data milik pengguna — logo, foto, dan alamat usaha — TIDAK berasal dari
 * model. Nilainya disuntikkan di sini, setelah validasi, sehingga model tidak
 * pernah dapat mengarang alamat atau menyisipkan tautan gambar.
 */
function suntikDataPengguna(doc: SiteDoc, brief: Brief, media?: MediaPengguna) {
  doc.media = {
    logo: asetSah(media?.logo),
    hero: asetSah(media?.hero),
    galeri: (media?.galeri ?? []).map(asetSah).filter((u): u is string => !!u).slice(0, 12),
  };
  const alamat = (brief.alamat ?? "").trim();
  doc.kontak = { ...doc.kontak, alamat: alamat || undefined };

  // Nama dan harga produk diambil dari tabel isian pengguna, bukan dari model,
  // agar harga yang tampil di website pasti sama dengan yang diisi. Dari model
  // hanya diambil deskripsi produk (dicocokkan lewat nama, lalu urutan).
  const daftar = brief.daftarProduk ?? [];
  if (daftar.length) {
    const dariModel = doc.produk;
    const kunci = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    doc.produk = daftar.map((p, i) => {
      const m = dariModel.find((x) => kunci(x.nama) === kunci(p.nama)) ?? dariModel[i];
      const deskripsi = (m?.deskripsi || p.deskripsi || "").slice(0, 160) || undefined;
      return { nama: p.nama, harga: p.harga, urutan: i + 1, ...(deskripsi ? { deskripsi } : {}) };
    });
  }
}

/**
 * Pengaman setelah validasi (lihat audit antislop 001, nomor 1 dan 5):
 *  - bagian "testimoni" dibuang, karena sistem tidak punya data testimoni asli
 *    dan ulasan buatan model termasuk konten fiktif;
 *  - tanda pisah panjang diganti koma agar teks website tetap wajar.
 */
function rapikanKonten(doc: SiteDoc, catat: (tahap: string, pesan: string, level?: any) => void) {
  const awal = doc.sections.length;
  doc.sections = doc.sections.filter((s) => s.type !== "testimoni");
  if (doc.sections.length < awal) catat("5/6", "Bagian testimoni dibuang: tidak ada data testimoni asli", "warn");
  const bersih = (v: unknown): unknown => {
    if (typeof v === "string") return v.replace(/\s*—\s*/g, ", ");
    if (Array.isArray(v)) return v.map(bersih);
    if (v && typeof v === "object") {
      for (const k of Object.keys(v)) (v as any)[k] = bersih((v as any)[k]);
    }
    return v;
  };
  bersih(doc);
}

/** Model untuk setiap peran agen. Agen peninjau sengaja memakai model berbeda. */
export function modelUntuk(peran: Peran): string {
  const p = providerAktif();
  if (p === "anthropic") {
    return peran === "penulis"
      ? process.env.ANTHROPIC_MODEL_PENULIS || process.env.ANTHROPIC_MODEL || "claude-haiku-5-5"
      : process.env.ANTHROPIC_MODEL_PENINJAU || "claude-haiku-4-5";
  }
  if (p === "openai") {
    const cfg = konfigOpenAI()!;
    if (peran === "penulis") return cfg.model;
    const kunci = cfg.label === "bazaarlink" ? "BAZAARLINK_MODEL_PENINJAU" : "OPENAI_MODEL_PENINJAU";
    return process.env[kunci] || cfg.model;
  }
  return peran === "penulis" ? "simulasi-penulis" : "simulasi-peninjau";
}

/** Satu pintu pemanggilan model untuk seluruh agen. */
export async function panggilModel(
  peran: Peran, sys: string, user: string, opsi: OpsiPanggil = { maxTokens: 8000, temperature: 0.3 },
): Promise<string> {
  const p = providerAktif();
  const model = modelUntuk(peran);
  if (p === "anthropic") return callAnthropic(sys, user, model, opsi);
  if (p === "openai") return callOpenAICompatible(sys, user, model, opsi);
  throw new Error("mode simulasi tidak memanggil model");
}

export function sedangMock(): boolean {
  return providerAktif() === "mock";
}

export function parseJsonModel(raw: string): unknown {
  return JSON.parse(bersihkanJson(raw));
}

type Catat = (tahap: string, pesan: string, level?: LangkahLog["level"]) => void;

/**
 * AGEN PENULIS. Menghasilkan satu draf yang lolos validasi skema.
 * Galat skema dikirim balik sebagai konteks, paling banyak MAX_PERCOBAAN kali.
 */
async function agenPenulis(
  brief: Brief, pesanDasar: string, catat: Catat, label: string,
  opsi: { simulasiCacat: boolean; drafMock?: () => unknown },
): Promise<{ doc?: SiteDoc; raw: string; percobaan: number; galat: string[]; ditolak?: string }> {
  const provider = providerAktif();
  let percobaan = 0;
  let galat: string[] = [];
  let raw = "";

  while (percobaan < MAX_PERCOBAAN) {
    percobaan++;
    const pesan = percobaan === 1 ? pesanDasar : pesanDasar + "\n\n" + repairPrompt(galat, raw);
    catat(label, `Agen penulis (${modelUntuk("penulis")}) menyusun draf · percobaan ${percobaan}/${MAX_PERCOBAAN}`);
    let kandidat: unknown;
    try {
      if (provider === "mock") {
        await new Promise((r) => setTimeout(r, 300));
        kandidat = opsi.drafMock ? opsi.drafMock() : generateMock(brief, opsi.simulasiCacat && percobaan === 1);
        raw = JSON.stringify(kandidat);
      } else {
        raw = await panggilModel("penulis", SYSTEM_PROMPT, pesan);
        kandidat = parseJsonModel(raw);
      }
    } catch (e: any) {
      galat = [`pemanggilan agen penulis gagal: ${e.message}`];
      catat(label, galat[0], "error");
      continue;
    }

    if (kandidat && typeof kandidat === "object" && (kandidat as any).ditolak === true) {
      const alasan = String((kandidat as any).alasan ?? "data usaha tidak dapat diproses").slice(0, 200);
      catat(label, `Agen penulis MENOLAK data usaha: ${alasan}`, "error");
      return { raw, percobaan, galat: [alasan], ditolak: alasan };
    }

    const hasil = SiteDocSchema.safeParse(kandidat);
    if (hasil.success) {
      catat(label, `Draf diterima · ${raw.length} karakter · valid terhadap skema`, "ok");
      return { doc: hasil.data, raw, percobaan, galat: [] };
    }
    galat = ringkasGalat(hasil.error);
    galat.slice(0, 6).forEach((g) => catat(label, "✗ " + g, "error"));
    if (percobaan < MAX_PERCOBAAN) catat(label, "Mengirim ulang permintaan disertai pesan kesalahan skema", "warn");
  }
  return { raw, percobaan, galat };
}

/** AGEN PENINJAU. Menilai draf pada empat kriteria. */
async function agenPeninjau(
  brief: Brief, doc: SiteDoc, paksaBelumLayak: boolean,
): Promise<HasilTinjauan> {
  if (providerAktif() === "mock") {
    await new Promise((r) => setTimeout(r, 200));
    return tinjauMock(brief, doc, paksaBelumLayak);
  }
  const raw = await panggilModel("peninjau", REVIEW_SYSTEM_PROMPT, reviewPrompt(brief, doc), { maxTokens: 2000, temperature: 0 });
  const j: any = parseJsonModel(raw);
  const skor: any = {};
  for (const k of KRITERIA_TINJAUAN) {
    const v = Number(j?.skor?.[k]);
    skor[k] = Number.isFinite(v) ? Math.min(5, Math.max(1, Math.round(v))) : 1;
  }
  const catatan = Array.isArray(j?.catatan) ? j.catatan.map((c: unknown) => String(c).slice(0, 300)).slice(0, 5) : [];
  // Keputusan layak dihitung ulang dari skor agar tidak bergantung pada satu field saja.
  const layak = KRITERIA_TINJAUAN.every((k) => skor[k] >= AMBANG_LAYAK);
  return { skor, layak, catatan: layak ? catatan : (catatan.length ? catatan : ["Perbaiki kriteria yang skornya di bawah ambang."]) };
}

const ringkasSkor = (s: HasilTinjauan["skor"]) =>
  `kesesuaian ${s.kesesuaian}, bahasa ${s.bahasa}, kelengkapan ${s.kelengkapan}, panjang ${s.panjang}`;

/**
 * Menjalankan seluruh pipeline generasi.
 * @param simulasiCacat (mode mock) memaksa percobaan pertama gagal skema dan
 *        tinjauan pertama belum layak, agar mekanisme perbaikan terlihat saat demo.
 */
export async function generateSite(
  brief: Brief,
  simulasiCacat = false,
  media?: MediaPengguna,
): Promise<HasilGenerasi> {
  const t0 = Date.now();
  const log: LangkahLog[] = [];
  const provider = providerAktif();
  const label = labelProvider();
  const catat: Catat = (tahap, pesan, level = "info") => log.push({ t: Date.now() - t0, tahap, pesan, level });
  const modelPenulis = modelUntuk("penulis");
  const modelPeninjau = modelUntuk("peninjau");

  catat("1/6", `Masukan diterima dan lolos validasi keamanan · kategori=${brief.kategori}`, "ok");
  const base = userPrompt(brief);
  catat("2/6", `Prompt berlapis disusun · provider=${label} · penulis=${modelPenulis} · peninjau=${modelPeninjau}`, "ok");

  const metaDasar = { provider: label, promptHash: promptHash(SYSTEM_PROMPT + base), modelPenulis, modelPeninjau };
  const tinjauan: Tinjauan[] = [];
  let totalPercobaan = 0;
  let totalRaw = 0;

  // ---------------------------- 3. agen penulis ----------------------------
  let draf = await agenPenulis(brief, base, catat, "3/6", { simulasiCacat });
  totalPercobaan += draf.percobaan;
  totalRaw += draf.raw.length;

  if (draf.ditolak) {
    return {
      ok: false, ditolakAgen: true,
      galat: [`Data usaha ditolak oleh agen AI: ${draf.ditolak}`],
      log,
      meta: { ...metaDasar, percobaan: totalPercobaan, durasiMs: Date.now() - t0, tokenKeluar: 0, revisi: 0, tinjauan },
    };
  }

  let revisi = 0;
  if (draf.doc) {
    // ------------------- 4. agen peninjau + revisi (maks. 2) -------------------
    let doc = draf.doc;
    for (let putaran = 1; ; putaran++) {
      catat("4/6", `Agen peninjau (${modelPeninjau}) menilai draf · putaran ${putaran}`);
      let hasil: HasilTinjauan;
      try {
        hasil = await agenPeninjau(brief, doc, simulasiCacat && putaran === 1);
      } catch (e: any) {
        catat("4/6", `Agen peninjau tidak dapat dipakai (${e.message}). Draf diteruskan ke validasi akhir.`, "warn");
        break;
      }
      tinjauan.push({ ...hasil, putaran });
      catat("4/6", `Skor: ${ringkasSkor(hasil.skor)} · ${hasil.layak ? "LAYAK" : "BELUM LAYAK"}`, hasil.layak ? "ok" : "warn");
      if (hasil.layak) break;
      hasil.catatan.forEach((c) => catat("4/6", "• " + c, "warn"));
      if (revisi >= MAKS_REVISI) {
        catat("4/6", `Batas ${MAKS_REVISI} kali revisi tercapai. Draf terakhir diteruskan ke validasi akhir.`, "warn");
        break;
      }
      revisi++;
      const drafRevisi = await agenPenulis(brief, base + "\n\n" + revisiPrompt(hasil.catatan, doc), catat, "4/6", {
        simulasiCacat: false,
        drafMock: () => generateMock(brief, false),
      });
      totalPercobaan += drafRevisi.percobaan;
      totalRaw += drafRevisi.raw.length;
      if (drafRevisi.ditolak || !drafRevisi.doc) {
        catat("4/6", `Revisi ke-${revisi} gagal. Draf sebelumnya dipertahankan.`, "warn");
        break;
      }
      doc = drafRevisi.doc;
      catat("4/6", `Revisi ke-${revisi} selesai`, "ok");
    }

    // ------------------- 5. validasi akhir: struktur & keamanan -------------------
    rapikanKonten(doc, catat);
    const struktur = SiteDocSchema.safeParse(doc);
    const keamanan = periksaKonten(doc);
    if (struktur.success && keamanan.length === 0) {
      catat("5/6", "Validasi akhir: struktur sesuai skema dan konten lolos pemeriksaan keamanan", "ok");
      suntikDataPengguna(struktur.data, brief, media);
      if (media?.logo || media?.hero || (media?.galeri?.length ?? 0) > 0 || brief.alamat?.trim())
        catat("5/6", `Data pengguna disuntikkan (logo: ${media?.logo ? "ada" : "-"}, hero: ${media?.hero ? "ada" : "-"}, galeri: ${media?.galeri?.length ?? 0} foto, alamat: ${brief.alamat?.trim() ? "ada" : "-"})`, "ok");
      catat("6/6", `${struktur.data.sections.length} bagian dipetakan ke pustaka komponen · siap dirender`, "ok");
      return {
        ok: true, doc: struktur.data, log,
        meta: { ...metaDasar, percobaan: totalPercobaan, durasiMs: Date.now() - t0, tokenKeluar: Math.round(totalRaw / 3.6), revisi, tinjauan },
      };
    }
    if (!struktur.success) ringkasGalat(struktur.error).forEach((g) => catat("5/6", "✗ " + g, "error"));
    keamanan.forEach((g) => catat("5/6", "✗ keamanan: " + g, "error"));
    // Konten yang gagal pemeriksaan keamanan TIDAK pernah ditampilkan.
    if (keamanan.length) {
      return {
        ok: false, galat: ["Konten hasil AI tidak lolos pemeriksaan keamanan.", ...keamanan], log,
        meta: { ...metaDasar, percobaan: totalPercobaan, durasiMs: Date.now() - t0, tokenKeluar: 0, revisi, tinjauan },
      };
    }
    draf = { ...draf, galat: struktur.success ? [] : ringkasGalat(struktur.error) };
  }

  catat("3/6", `Gagal: draf tidak valid setelah ${totalPercobaan} percobaan`, "error");

  // Cadangan: bila penyedia sungguhan gagal (saldo habis, kuota, jaringan),
  // sistem beralih ke generator simulasi agar demonstrasi tetap berjalan.
  // Peralihan ini DICATAT secara terbuka pada log dan pada meta.provider.
  const bolehCadangan = (process.env.LLM_FALLBACK_MOCK ?? "1") !== "0";
  if (provider !== "mock" && bolehCadangan) {
    catat("!", `Penyedia "${label}" tidak dapat dipakai. Beralih ke mode simulasi agar proses tetap selesai.`, "warn");
    const cadangan = SiteDocSchema.safeParse(generateMock(brief, false));
    if (cadangan.success) {
      suntikDataPengguna(cadangan.data, brief, media);
      catat("5/6", "Valid: dihasilkan oleh generator simulasi, bukan model sungguhan", "warn");
      catat("6/6", "Dokumen siap dirender", "ok");
      return {
        ok: true, doc: cadangan.data, log,
        meta: { ...metaDasar, provider: `${label} → mock (cadangan)`, percobaan: totalPercobaan, durasiMs: Date.now() - t0, tokenKeluar: 0, revisi, tinjauan },
      };
    }
  }

  return {
    ok: false, galat: draf.galat, log,
    meta: { ...metaDasar, percobaan: totalPercobaan, durasiMs: Date.now() - t0, tokenKeluar: 0, revisi, tinjauan },
  };
}
