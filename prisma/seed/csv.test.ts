import { describe, expect, it } from "vitest";
import { csvKeObjek, uraiCsv } from "./csv";

describe("uraiCsv", () => {
  it("memisahkan kolom dan baris, termasuk CRLF dan BOM", () => {
    expect(uraiCsv("\uFEFFa,b\r\n1,2\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("menangani koma, kutip ganda, dan baris baru di dalam kutip", () => {
    expect(uraiCsv('nama,jabatan\n"Budi, SE","Pelaksana, ""TU""\nbaru"\n')).toEqual([
      ["nama", "jabatan"],
      ["Budi, SE", 'Pelaksana, "TU"\nbaru'],
    ]);
  });

  it("kolom kosong tetap dihitung", () => {
    expect(uraiCsv("a,,c\n,,\n")).toEqual([
      ["a", "", "c"],
      ["", "", ""],
    ]);
  });

  it("menolak kutip yang tidak ditutup", () => {
    expect(() => uraiCsv('a\n"b')).toThrow(/kutip/);
  });
});

describe("csvKeObjek", () => {
  it("memetakan kolom menurut judul dan memangkas spasi", () => {
    expect(csvKeObjek("aktif,nama\ntrue, Sosial \n", ["nama", "aktif"], "tim.csv")).toEqual([
      { baris: 2, data: { nama: "Sosial", aktif: "true" } },
    ]);
  });

  it("menolak kolom wajib yang hilang dan baris yang panjangnya beda", () => {
    expect(() => csvKeObjek("nama\nA\n", ["nama", "aktif"], "tim.csv")).toThrow(
      "tim.csv: kolom aktif tidak ada di baris judul.",
    );
    expect(() => csvKeObjek("nama,aktif\nA\n", ["nama", "aktif"], "tim.csv")).toThrow(
      "tim.csv baris 2: ada 1 kolom, seharusnya 2.",
    );
  });
});
