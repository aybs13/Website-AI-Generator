import { SiteDocSchema, ringkasGalat, type Brief, type SiteDoc } from "./schema";
import { SYSTEM_PROMPT, userPrompt, repairPrompt, promptHash } from "./prompt";
import { generateMock } from "./mock";

/**
 * ============================================================================
 *  MESIN GENERATOR  —  enam langkah sesuai Subbab 3.6.2 / Gambar L.4
 * ----------------------------------------------------------------------------
 *  1. Pengumpulan masukan      (dilakukan di formulir terpandu)
 *  2. Penyusunan prompt        -> prompt.ts
 *  3. Pemanggilan model        -> callProvider()
 *  4. Validasi keluaran        -> SiteDocSchema.safeParse(), retry maks. 3x
 *  5. Pemetaan komponen        -> SiteRenderer.tsx
 *  6. Penayangan               -> app/s/[subdomain]/page.tsx
 * ============================================================================
 */

export const MAX_PERCOBAAN = 3;

export type LangkahLog = { t: number; tahap: string; pesan: string; level: "info" | "ok" | "warn" | "error" };

export type HasilGenerasi = {
  ok: boolean;
  doc?: SiteDoc;
  galat?: string[];
  log: LangkahLog[];
  meta: { provider: string; percobaan: number; durasiMs: number; promptHash: string; tokenKeluar: number };
};

type Provider = "mock" | "anthropic" | "openai";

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

async function callAnthropic(sys: string, user: string): Promise<string> {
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

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
      max_tokens: 4000,
      temperature: 0.3,          // suhu rendah menjaga konsistensi keluaran
      system: sys,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!r.ok) {
    const teks = (await r.text()).slice(0, 400);
    const model = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5-20251001";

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
  return j.content?.[0]?.text ?? "";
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
async function callOpenAICompatible(sys: string, user: string): Promise<string> {
  const cfg = konfigOpenAI();
  if (!cfg) throw new Error("Konfigurasi penyedia tidak lengkap");

  const kirim = async (pakaiJsonMode: boolean) => {
    const body: Record<string, unknown> = {
      model: cfg.model,
      temperature: 0.3,
      max_tokens: 4000,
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
    throw new Error(`${cfg.label} ${r.status}: ${jelaskanGalat(r.status, cfg.model)} — ${teks}`);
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
}

/**
 * Menjalankan seluruh pipeline generasi.
 * @param simulasiCacat memaksa percobaan pertama gagal validasi (untuk demo/pengujian).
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
  const catat = (tahap: string, pesan: string, level: LangkahLog["level"] = "info") =>
    log.push({ t: Date.now() - t0, tahap, pesan, level });

  catat("1/6", `Masukan diterima · kategori=${brief.kategori}`, "ok");

  const sys = SYSTEM_PROMPT;
  const base = userPrompt(brief);
  catat("2/6", `Prompt berlapis disusun · provider=${label}${provider !== "mock" ? " · model=" + (konfigOpenAI()?.model ?? process.env.ANTHROPIC_MODEL ?? "-") : ""}`, "ok");

  let percobaan = 0;
  let galat: string[] = [];
  let raw = "";

  while (percobaan < MAX_PERCOBAAN) {
    percobaan++;
    const pesanUser = percobaan === 1 ? base : base + "\n\n" + repairPrompt(galat, raw);

    catat("3/6", `Pemanggilan model (percobaan ${percobaan}/${MAX_PERCOBAAN}, temperature=0.3)`);
    let kandidat: unknown;
    try {
      if (provider === "mock") {
        await new Promise((r) => setTimeout(r, 350));
        kandidat = generateMock(brief, simulasiCacat && percobaan === 1);
        raw = JSON.stringify(kandidat);
      } else {
        raw = provider === "anthropic" ? await callAnthropic(sys, pesanUser) : await callOpenAICompatible(sys, pesanUser);
        kandidat = JSON.parse(bersihkanJson(raw));
      }
      catat("3/6", `Keluaran diterima · ${raw.length} karakter`, "ok");
    } catch (e: any) {
      galat = [`pemanggilan model gagal: ${e.message}`];
      catat("3/6", galat[0], "error");
      continue;
    }

    catat("4/6", "Validasi keluaran terhadap skema (Zod)");
    const hasil = SiteDocSchema.safeParse(kandidat);
    if (hasil.success) {
      catat("4/6", "Valid — seluruh atribut sesuai skema", "ok");
      // Aset gambar TIDAK berasal dari model. Nilainya disuntikkan di sini,
      // setelah validasi, dari berkas yang diunggah pengguna.
      suntikDataPengguna(hasil.data, brief, media);
      if (media?.logo || media?.hero || (media?.galeri?.length ?? 0) > 0 || brief.alamat?.trim())
        catat("5/6", `Data pengguna disuntikkan (logo: ${media?.logo ? "ada" : "-"}, hero: ${media?.hero ? "ada" : "-"}, galeri: ${media?.galeri?.length ?? 0} foto, alamat: ${brief.alamat?.trim() ? "ada" : "-"})`, "ok");
      catat("5/6", `${hasil.data.sections.length} bagian dipetakan ke pustaka komponen`, "ok");
      catat("6/6", "Dokumen siap dirender", "ok");
      return {
        ok: true,
        doc: hasil.data,
        log,
        meta: {
          provider: label, percobaan,
          durasiMs: Date.now() - t0,
          promptHash: promptHash(sys + base),
          tokenKeluar: Math.round(raw.length / 3.6),
        },
      };
    }

    galat = ringkasGalat(hasil.error);
    galat.forEach((g) => catat("4/6", "✗ " + g, "error"));
    if (percobaan < MAX_PERCOBAAN)
      catat("4/6", "Mengirim ulang permintaan disertai pesan kesalahan sebagai konteks", "warn");
  }

  catat("4/6", `Gagal: keluaran tidak valid setelah ${MAX_PERCOBAAN} percobaan`, "error");

  // Cadangan: bila penyedia sungguhan gagal (saldo habis, kuota, jaringan),
  // sistem beralih ke generator simulasi agar demonstrasi tetap berjalan.
  // Peralihan ini DICATAT secara terbuka pada log dan pada meta.provider,
  // sehingga tidak pernah disalahartikan sebagai keluaran model sungguhan.
  const bolehCadangan = (process.env.LLM_FALLBACK_MOCK ?? "1") !== "0";
  if (provider !== "mock" && bolehCadangan) {
    catat("!", `Penyedia "${label}" tidak dapat dipakai. Beralih ke mode simulasi agar proses tetap selesai.`, "warn");
    const cadangan = SiteDocSchema.safeParse(generateMock(brief, false));
    if (cadangan.success) {
      suntikDataPengguna(cadangan.data, brief, media);
      catat("4/6", "Valid — dihasilkan oleh generator simulasi, bukan model sungguhan", "warn");
      catat("6/6", "Dokumen siap dirender", "ok");
      return {
        ok: true,
        doc: cadangan.data,
        log,
        meta: {
          provider: `${label} → mock (cadangan)`,
          percobaan,
          durasiMs: Date.now() - t0,
          promptHash: promptHash(sys + base),
          tokenKeluar: 0,
        },
      };
    }
  }

  return {
    ok: false, galat, log,
    meta: { provider: label, percobaan, durasiMs: Date.now() - t0, promptHash: promptHash(sys + base), tokenKeluar: 0 },
  };
}
