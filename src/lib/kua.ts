// Pilihan KUA untuk filter admin. Harus sama persis dengan KUA_OPTIONS
// di backend (solusi_kemenag/src/lib/kua.ts) karena dipakai sebagai nilai query.
export const KUA_OPTIONS = [
    "KUA Wonoasih",
    "KUA Kedopok",
    "KUA Kanigaran",
    "KUA Kademangan",
    "KUA Mayangan",
] as const;

// "all" = tanpa filter (Semua), "kantor" = data tanpa KUA (milik kantor).
export const DEFAULT_KUA_FILTER = "kantor";

/** Nilai query `kua` untuk API. null = jangan kirim param (Semua). */
export function kuaQueryParam(filter: string): string | null {
    return filter === "all" ? null : filter;
}
