/* .EDF / .CSV oxuyucu — brauzerdə, heç bir server olmadan.
   EDF (European Data Format): 256 bayt başlıq + kanal başına 256 bayt,
   ardınca little-endian 16-bit nümunələr. */

export interface ParsedSignal {
  fs: number;
  labels: string[];
  data: Float64Array[]; // hər kanal üçün xam siqnal
  source: string;
}

const EDF_ORDER = [
  "Fp1", "Fp2", "F7", "F3", "Fz", "F4", "F8",
  "T3", "C3", "Cz", "C4", "T4",
  "T5", "P3", "Pz", "P4", "T6",
  "O1", "O2",
];

function decode(buf: Uint8Array, start: number, len: number): string {
  let s = "";
  for (let i = 0; i < len; i++) s += String.fromCharCode(buf[start + i]);
  return s.trim();
}

export function parseEDF(buf: ArrayBuffer): ParsedSignal {
  const b = new Uint8Array(buf);
  if (b.length < 256) throw new Error("Fayl çox qısadır — EDF başlığı tapılmadı.");
  const version = decode(b, 0, 8);
  if (!/^EDF/.test(version)) throw new Error("Bu fayl düzgün EDF formatında deyil.");
  const nSignals = parseInt(decode(b, 252, 4), 10);
  if (!nSignals || nSignals < 1) throw new Error("EDF başlığında kanal sayı tapılmadı.");
  const headerBytes = 256 + nSignals * 256;

  const labels: string[] = [];
  const gains: number[] = [];
  const physMins: number[] = [];
  const physMaxs: number[] = [];
  const digMins: number[] = [];
  const digMaxs: number[] = [];
  const samplesPerRecord: number[] = [];

  for (let i = 0; i < nSignals; i++) {
    const o = 256 + i * 256;
    labels.push(decode(b, o, 16));
    gains.push(parseFloat(decode(b, o + 84, 8)) || 1);
    physMins.push(parseFloat(decode(b, o + 96, 8)) || 0);
    physMaxs.push(parseFloat(decode(b, o + 104, 8)) || 1);
    digMins.push(parseFloat(decode(b, o + 112, 8)) || -32768);
    digMaxs.push(parseFloat(decode(b, o + 120, 8)) || 32767);
    samplesPerRecord.push(parseInt(decode(b, o + 216, 8), 10) || 1);
  }

  const recordDuration = parseFloat(decode(b, 244, 8)) || 1;
  const samplesInFirst = samplesPerRecord[0];
  const fs = Math.round((samplesInFirst / recordDuration) * 100) / 100;
  const recordSize = samplesPerRecord.reduce((a, s) => a + s * 2, 0);

  const nRecords = Math.floor((b.length - headerBytes) / recordSize);
  if (nRecords < 1) throw new Error("EDF məlumat blokları tapılmadı.");

  const out: Float64Array[] = labels.map((_, i) => new Float64Array(nRecords * samplesPerRecord[i]));
  const offsets: number[] = [];
  let acc = 0;
  for (let i = 0; i < nSignals; i++) {
    offsets.push(acc);
    acc += samplesPerRecord[i] * 2;
  }

  const view = new DataView(buf);
  for (let r = 0; r < nRecords; r++) {
    const base = headerBytes + r * recordSize;
    for (let s = 0; s < nSignals; s++) {
      const scale =
        (physMaxs[s] - physMins[s]) / (digMaxs[s] - digMins[s] || 1) / (gains[s] || 1);
      const start = base + offsets[s];
      const dst = out[s];
      const cnt = samplesPerRecord[s];
      for (let k = 0; k < cnt; k++) {
        const dig = view.getInt16(start + k * 2, true);
        dst[r * cnt + k] = (dig - digMins[s]) * scale + physMins[s];
      }
    }
  }

  // 19 kanallı 10-20 montajına uyğunlaşdır
  const mapped = EDF_ORDER.map((name) => {
    const idx = labels.findIndex((l) => l.trim().toLowerCase() === name.toLowerCase());
    return idx >= 0 ? out[idx] : null;
  });
  const present = mapped.filter(Boolean) as Float64Array[];
  if (present.length < 10) throw new Error("Faylda 10-20 sisteminin 19 kanalı tam tapılmadı.");
  if (present.length === 19) return { fs, labels: EDF_ORDER, data: present, source: "EDF faylı" };

  // qismən montaj — 19 kanala tamamla (sıfırla)
  const full = EDF_ORDER.map((_, i) => mapped[i] ?? new Float64Array(out[0].length));
  return { fs, labels: EDF_ORDER, data: full, source: `EDF faylı (${present.length}/19 kanal)` };
}

export function parseCSV(text: string): ParsedSignal {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 3) throw new Error("CSV faylında kifayət qədər sətir yoxdur.");
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const header = lines[0].split(sep).map((h) => h.trim().replace(/^"|"$/g, ""));
  const numericHeader = header.every((h) => h === "" || !isNaN(parseFloat(h)));
  const colNames = numericHeader ? header.map((_, i) => `Ch${i + 1}`) : header;
  const startRow = numericHeader ? 0 : 1;

  const cols = colNames.length;
  const rows: number[][] = Array.from({ length: cols }, () => []);
  for (let i = startRow; i < lines.length; i++) {
    const parts = lines[i].split(sep);
    for (let c = 0; c < cols; c++) {
      const v = parseFloat((parts[c] ?? "").replace(/^"|"$/g, ""));
      rows[c].push(isFinite(v) ? v : 0);
    }
  }

  // fs təxminən: "t" sütunu varsa ondan, yoxsa 200 Hz
  let fs = 200;
  const tIdx = colNames.findIndex((n) => /^(t|time|zaman|sec|s)$/i.test(n));
  if (tIdx >= 0 && rows[tIdx].length > 2) {
    const dt = rows[tIdx][1] - rows[tIdx][0];
    if (dt > 0) fs = Math.round((1 / dt) * 100) / 100;
  }
  const dataCols = rows.filter((_, i) => i !== tIdx);
  const labels = colNames.filter((_, i) => i !== tIdx);

  const data = EDF_ORDER.map((name) => {
    const idx = labels.findIndex((l) => l.toLowerCase() === name.toLowerCase());
    if (idx >= 0) return Float64Array.from(dataCols[idx]);
    return null;
  });
  const present = data.filter(Boolean).length;
  if (present < 10) {
    // montaj adları yoxduran — ilk 19 sütunu 10-20 ardıcıllığına mənimsə
    const full = EDF_ORDER.map((_, i) =>
      dataCols[i] ? Float64Array.from(dataCols[i]) : new Float64Array(dataCols[0]?.length ?? 0),
    );
    return { fs, labels: EDF_ORDER, data: full, source: `CSV faylı (${Math.min(dataCols.length, 19)}/19 kanal)` };
  }
  return {
    fs,
    labels: EDF_ORDER,
    data: data.map((d) => d ?? new Float64Array(dataCols[0].length)),
    source: `CSV faylı (${present}/19 kanal)`,
  };
}
