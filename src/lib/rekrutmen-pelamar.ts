const SHEET_ID = "1C-Ms3wX_xkN9L8aJRBtALpG2G8gtD83xsvZkjArRXLU";

// Privasi: hanya kolom "Pilihan Lamaran" (K) yang diminta dari Google Sheets.
// Nama, nomor WA, alamat, dan kolom pribadi lain tidak pernah diambil.
const SHEET_ENDPOINT =
    `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq` +
    `?tqx=out:json&headers=1&tq=${encodeURIComponent("select K")}`;

// Cache singkat supaya tetap mendekati realtime tanpa membanjiri Google.
const CACHE_TTL_MS = 60_000;

export type JumlahPelamar = {
    satpam: number;
    kebersihan: number;
    total: number;
    updatedAt: Date;
};

type GvizCell = { v?: unknown };
type GvizRow = { c?: GvizCell[] };

let cache: JumlahPelamar | null = null;

function summarize(rows: unknown[]): Omit<JumlahPelamar, "updatedAt"> {
    let satpam = 0;
    let kebersihan = 0;

    for (const row of rows) {
        const value = (row as GvizRow)?.c?.[0]?.v;
        if (typeof value !== "string") continue;

        // Normalisasi: "Petugas Kemanan" (typo di sheet) ikut terhitung satpam.
        const key = value.toLowerCase().replace(/[^a-z]/g, "");
        if (!key) continue;

        if (key.includes("kebersihan")) {
            kebersihan += 1;
        } else if (
            key.includes("satpam") ||
            key.includes("kemanan") ||
            key.includes("keamanan")
        ) {
            satpam += 1;
        }
    }

    return { satpam, kebersihan, total: satpam + kebersihan };
}

export async function getJumlahPelamar(): Promise<JumlahPelamar | null> {
    if (cache && Date.now() - cache.updatedAt.getTime() < CACHE_TTL_MS) {
        return cache;
    }

    try {
        const res = await fetch(SHEET_ENDPOINT, {
            headers: { Accept: "application/json" },
        });
        if (!res.ok) return cache;

        const text = await res.text();
        const start = text.indexOf("{");
        const end = text.lastIndexOf("}");
        if (start === -1 || end === -1) return cache;

        const payload = JSON.parse(text.slice(start, end + 1));
        const rows: unknown = payload?.table?.rows;
        if (!Array.isArray(rows)) return cache;

        cache = { ...summarize(rows), updatedAt: new Date() };
        return cache;
    } catch {
        // Jaringan/Sheets gagal → pakai cache terakhir bila ada.
        return cache;
    }
}
