import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteRenderer from "@/components/SiteRenderer";
import { ambil } from "@/lib/store";

/**
 * LANGKAH 6 — PENAYANGAN.
 * Pada produksi halaman ini dapat disajikan melalui subdomain (mis. kopilentera.umkm.my.id)
 * dengan strategi Incremental Static Regeneration. Pada mode pengembangan lokal,
 * halaman diakses melalui /s/<subdomain>.
 */
export const revalidate = 60; // ISR: halaman dibangun ulang tiap 60 detik

export async function generateMetadata(
  { params }: { params: { subdomain: string } },
): Promise<Metadata> {
  const rec = ambil(params.subdomain);
  if (!rec) return { title: "Website tidak ditemukan" };
  const doc = rec.versions[0].doc;
  return {
    title: doc.meta.judul,
    description: doc.meta.deskripsi,
    openGraph: { title: doc.meta.judul, description: doc.meta.deskripsi, type: "website" },
  };
}

export default function Page({ params }: { params: { subdomain: string } }) {
  const rec = ambil(params.subdomain);
  if (!rec) notFound();
  return <SiteRenderer doc={rec.versions[0].doc} />;
}
