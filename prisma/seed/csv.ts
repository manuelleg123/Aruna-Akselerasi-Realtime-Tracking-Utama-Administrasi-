/**
 * Pengurai CSV kecil untuk file di prisma/seed-data/ (RFC 4180: koma,
 * tanda kutip ganda, dan baris baru di dalam kutip). Tidak butuh library.
 */
export function uraiCsv(teks: string): string[][] {
  const baris: string[][] = [];
  let kolom: string[] = [];
  let isi = "";
  let dalamKutip = false;
  // Buang BOM yang biasa ditambahkan Excel.
  const t = teks.replace(/^\uFEFF/, "");

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dalamKutip) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          isi += '"';
          i++;
        } else {
          dalamKutip = false;
        }
      } else {
        isi += c;
      }
    } else if (c === '"') {
      dalamKutip = true;
    } else if (c === ",") {
      kolom.push(isi);
      isi = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      kolom.push(isi);
      baris.push(kolom);
      kolom = [];
      isi = "";
    } else {
      isi += c;
    }
  }
  if (dalamKutip) throw new Error("Tanda kutip tidak ditutup.");
  if (isi !== "" || kolom.length > 0) {
    kolom.push(isi);
    baris.push(kolom);
  }
  // Baris kosong (misalnya di akhir file) diabaikan.
  return baris.filter((b) => !(b.length === 1 && b[0].trim() === ""));
}

/**
 * CSV dengan baris judul menjadi objek per baris. Semua kolom di `kolomWajib`
 * harus ada di judul, dan setiap baris harus sama panjang dengan judul.
 */
export function csvKeObjek<K extends string>(
  teks: string,
  kolomWajib: readonly K[],
  namaFile: string,
): { baris: number; data: Record<K, string> }[] {
  const [judul, ...isi] = uraiCsv(teks);
  if (!judul) throw new Error(`${namaFile}: file kosong.`);
  const nama = judul.map((j) => j.trim());
  const hilang = kolomWajib.filter((k) => !nama.includes(k));
  if (hilang.length > 0) {
    throw new Error(`${namaFile}: kolom ${hilang.join(", ")} tidak ada di baris judul.`);
  }
  return isi.map((kolom, i) => {
    // Nomor baris di file, termasuk baris judul.
    const baris = i + 2;
    if (kolom.length !== nama.length) {
      throw new Error(
        `${namaFile} baris ${baris}: ada ${kolom.length} kolom, seharusnya ${nama.length}.`,
      );
    }
    const data = {} as Record<K, string>;
    for (const k of kolomWajib) data[k] = kolom[nama.indexOf(k)].trim();
    return { baris, data };
  });
}
