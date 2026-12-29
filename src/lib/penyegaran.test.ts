import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ALAMAT_CEK_SERVER,
  BATAS_CEK_SERVER_MS,
  JEDA_PENYEGARAN_MS,
  mulaiPenyegaran,
  serverTerjangkau,
} from "./penyegaran";

class DokumenUji extends EventTarget {
  visibilityState: DocumentVisibilityState = "visible";
  ubah(keadaan: DocumentVisibilityState) {
    this.visibilityState = keadaan;
    this.dispatchEvent(new Event("visibilitychange"));
  }
}

const selaluOk = () => Promise.resolve(true);
/** Maju waktu dan selesaikan promise (cek server) di dalamnya. */
const maju = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe("mulaiPenyegaran", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("menyegarkan tiap 60 detik selama tab terlihat dan server terjangkau", async () => {
    const segarkan = vi.fn();
    const berhenti = mulaiPenyegaran(segarkan, new DokumenUji(), selaluOk);
    await maju(JEDA_PENYEGARAN_MS - 1);
    expect(segarkan).not.toHaveBeenCalled();
    await maju(1);
    expect(segarkan).toHaveBeenCalledTimes(1);
    await maju(JEDA_PENYEGARAN_MS * 2);
    expect(segarkan).toHaveBeenCalledTimes(3);
    berhenti();
  });

  it("tidak menyegarkan (dan tidak mengecek server) saat tab tersembunyi", async () => {
    const segarkan = vi.fn();
    const periksa = vi.fn(selaluOk);
    const dok = new DokumenUji();
    const berhenti = mulaiPenyegaran(segarkan, dok, periksa);
    dok.ubah("hidden");
    await maju(JEDA_PENYEGARAN_MS * 5);
    expect(periksa).not.toHaveBeenCalled();
    expect(segarkan).not.toHaveBeenCalled();
    berhenti();
  });

  it("langsung menyegarkan saat tab kembali terlihat bila sudah lewat 60 detik", async () => {
    const segarkan = vi.fn();
    const dok = new DokumenUji();
    const berhenti = mulaiPenyegaran(segarkan, dok, selaluOk);
    dok.ubah("hidden");
    await maju(JEDA_PENYEGARAN_MS * 3);
    dok.ubah("visible");
    await maju(0);
    expect(segarkan).toHaveBeenCalledTimes(1);
    berhenti();
  });

  it("tidak menyegarkan saat tab kembali terlihat sebelum 60 detik", async () => {
    const segarkan = vi.fn();
    const dok = new DokumenUji();
    const berhenti = mulaiPenyegaran(segarkan, dok, selaluOk);
    dok.ubah("hidden");
    await maju(10_000);
    dok.ubah("visible");
    await maju(0);
    expect(segarkan).not.toHaveBeenCalled();
    berhenti();
  });

  it("server tidak terjangkau: putaran dilewati, dicoba lagi di putaran berikutnya", async () => {
    const segarkan = vi.fn();
    const periksa = vi.fn<() => Promise<boolean>>()
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error("jaringan putus"))
      .mockResolvedValue(true);
    const berhenti = mulaiPenyegaran(segarkan, new DokumenUji(), periksa);
    await maju(JEDA_PENYEGARAN_MS * 2);
    expect(periksa).toHaveBeenCalledTimes(2);
    expect(segarkan).not.toHaveBeenCalled();
    await maju(JEDA_PENYEGARAN_MS);
    expect(periksa).toHaveBeenCalledTimes(3);
    expect(segarkan).toHaveBeenCalledTimes(1);
    berhenti();
  });

  it("setelah cek gagal, kembali ke tab langsung mencoba lagi", async () => {
    const segarkan = vi.fn();
    const periksa = vi.fn<() => Promise<boolean>>().mockResolvedValueOnce(false).mockResolvedValue(true);
    const dok = new DokumenUji();
    const berhenti = mulaiPenyegaran(segarkan, dok, periksa);
    await maju(JEDA_PENYEGARAN_MS); // gagal
    dok.ubah("hidden");
    await maju(1_000);
    dok.ubah("visible");
    await maju(0);
    expect(segarkan).toHaveBeenCalledTimes(1);
    berhenti();
  });

  it("cek yang lambat tidak tumpang tindih dengan putaran berikutnya", async () => {
    const segarkan = vi.fn();
    let selesaikan: (ok: boolean) => void = () => {};
    const periksa = vi.fn(() => new Promise<boolean>((r) => (selesaikan = r)));
    const berhenti = mulaiPenyegaran(segarkan, new DokumenUji(), periksa);
    await maju(JEDA_PENYEGARAN_MS * 3);
    expect(periksa).toHaveBeenCalledTimes(1);
    selesaikan(true);
    await maju(0);
    expect(segarkan).toHaveBeenCalledTimes(1);
    berhenti();
  });

  it("tidak menyegarkan bila tab disembunyikan atau dihentikan selama cek berjalan", async () => {
    const segarkan = vi.fn();
    let selesaikan: (ok: boolean) => void = () => {};
    const periksa = () => new Promise<boolean>((r) => (selesaikan = r));
    const dok = new DokumenUji();
    const berhenti = mulaiPenyegaran(segarkan, dok, periksa);
    await maju(JEDA_PENYEGARAN_MS);
    dok.ubah("hidden");
    selesaikan(true);
    await maju(0);
    expect(segarkan).not.toHaveBeenCalled();

    dok.ubah("visible");
    await maju(JEDA_PENYEGARAN_MS);
    berhenti();
    selesaikan(true);
    await maju(0);
    expect(segarkan).not.toHaveBeenCalled();
  });

  it("berhenti total setelah fungsi berhenti dipanggil", async () => {
    const segarkan = vi.fn();
    const dok = new DokumenUji();
    mulaiPenyegaran(segarkan, dok, selaluOk)();
    await maju(JEDA_PENYEGARAN_MS * 3);
    dok.ubah("hidden");
    dok.ubah("visible");
    await maju(0);
    expect(segarkan).not.toHaveBeenCalled();
  });
});

describe("serverTerjangkau", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("true bila server menjawab 2xx, tanpa cache", async () => {
    const ambil = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    expect(await serverTerjangkau(ambil as unknown as typeof fetch)).toBe(true);
    expect(ambil).toHaveBeenCalledWith(ALAMAT_CEK_SERVER, expect.objectContaining({ cache: "no-store" }));
  });

  it("false bila jawaban galat atau jaringan putus", async () => {
    const galat = () => Promise.resolve(new Response(null, { status: 502 }));
    const putus = () => Promise.reject(new TypeError("Failed to fetch"));
    expect(await serverTerjangkau(galat as unknown as typeof fetch)).toBe(false);
    expect(await serverTerjangkau(putus as unknown as typeof fetch)).toBe(false);
  });

  it("false dan permintaan dibatalkan bila lewat batas waktu", async () => {
    let sinyal: AbortSignal | undefined;
    const ambil = (_: string, init?: RequestInit) => {
      sinyal = init?.signal ?? undefined;
      return new Promise<Response>(() => {});
    };
    const hasil = serverTerjangkau(ambil as unknown as typeof fetch);
    await vi.advanceTimersByTimeAsync(BATAS_CEK_SERVER_MS - 1);
    expect(sinyal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await hasil).toBe(false);
    expect(sinyal?.aborted).toBe(true);
  });
});
