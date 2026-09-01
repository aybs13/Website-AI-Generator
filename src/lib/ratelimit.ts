/**
 * Pembatasan laju sederhana berbasis memori (algoritma jendela geser).
 *
 * Tujuannya menutup penyalahgunaan endpoint generasi: tanpa pembatasan,
 * satu orang dapat memanggil model berulang kali dan menghabiskan saldo API
 * pemilik aplikasi. Untuk penerapan pada banyak peladen sekaligus, penghitung
 * ini perlu dipindahkan ke penyimpanan bersama seperti Redis.
 */
const jejak = new Map<string, number[]>();

export function lolosBatas(
  kunci: string, maksimal: number, jendelaMs: number,
): { ok: boolean; sisaDetik: number } {
  const kini = Date.now();
  const daftar = (jejak.get(kunci) ?? []).filter((t) => kini - t < jendelaMs);

  if (daftar.length >= maksimal) {
    const sisaDetik = Math.ceil((jendelaMs - (kini - daftar[0])) / 1000);
    jejak.set(kunci, daftar);
    return { ok: false, sisaDetik };
  }

  daftar.push(kini);
  jejak.set(kunci, daftar);

  // Membuang kunci lama agar peta tidak tumbuh tanpa batas.
  if (jejak.size > 5000) {
    for (const [k, v] of jejak) {
      if (v.every((t) => kini - t >= jendelaMs)) jejak.delete(k);
    }
  }
  return { ok: true, sisaDetik: 0 };
}
