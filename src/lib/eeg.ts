/* =============================================================
   İkinci Nəfəs Psixologiya Mərkəzi — QEEG nüvə kitabxanası
   Siqnal simulyasiyası, filtrasiya, Spektral analiz, Z-score,
   Koherensiya və 2D topoqrafik xəritələr (tamamilə TypeScript,
   heç bir xarici asılılıq olmadan — server və brauzer üçün eyni).
   ============================================================= */

/* ---------------- Tiplər ---------------- */
export type BandKey = "delta" | "theta" | "alpha" | "beta" | "gamma";
export type StateKey = "normal" | "stress" | "adhd" | "drowsy";

export interface BandDef {
  key: BandKey;
  label: string;
  range: string;
  lo: number;
  hi: number;
  center: number;
  sigma: number;
  color: string;
}

export interface ChannelDef {
  name: string;
  x: number;
  y: number;
  region: string;
}

export interface BandStat {
  abs: number; // mütləq güc (µV²)
  rel: number; // nisbi güc (0..1)
  z: number;   // normativ baza ilə kənarlaşma
}

export interface ChannelResult {
  name: string;
  region: string;
  bands: Record<BandKey, BandStat>;
  tbr: number; // Teta/Beta nisbəti
  peakAlpha: number;
  trace: number[]; // aşağı nümunələnmiş dalğa forması
}

export interface ProblemArea {
  channel: string;
  band: BandKey;
  z: number;
  severity: "ağır" | "orta" | "yüngül";
  color: string;
}

export interface AnalysisResult {
  fs: number;
  duration: number;
  source: string;
  state: StateKey;
  sessionNo: number;
  channels: ChannelResult[];
  global: {
    bands: Record<BandKey, BandStat>;
    tbr: number;
    meanCoherence: number;
    peakAlpha: number;
  };
  psd: { freqs: number[]; avg: number[]; perChannel: number[][] };
  coherence: { labels: string[]; matrix: number[][] };
  problems: ProblemArea[];
  quality: { notch: number; bandpass: string; lineNoise: number };
}

/* ---------------- 10-20 sistemi, 19 kanal ---------------- */
export const CHANNELS: ChannelDef[] = [
  { name: "Fp1", x: -0.31, y: -0.9, region: "Frontal" },
  { name: "Fp2", x: 0.31, y: -0.9, region: "Frontal" },
  { name: "F7", x: -0.81, y: -0.56, region: "Frontal" },
  { name: "F3", x: -0.42, y: -0.53, region: "Frontal" },
  { name: "Fz", x: 0.0, y: -0.55, region: "Frontal" },
  { name: "F4", x: 0.42, y: -0.53, region: "Frontal" },
  { name: "F8", x: 0.81, y: -0.56, region: "Frontal" },
  { name: "T3", x: -1.0, y: 0.0, region: "Temporal" },
  { name: "C3", x: -0.55, y: 0.0, region: "Central" },
  { name: "Cz", x: 0.0, y: 0.0, region: "Central" },
  { name: "C4", x: 0.55, y: 0.0, region: "Central" },
  { name: "T4", x: 1.0, y: 0.0, region: "Temporal" },
  { name: "T5", x: -0.81, y: 0.56, region: "Parietal" },
  { name: "P3", x: -0.42, y: 0.53, region: "Parietal" },
  { name: "Pz", x: 0.0, y: 0.55, region: "Parietal" },
  { name: "P4", x: 0.42, y: 0.53, region: "Parietal" },
  { name: "T6", x: 0.81, y: 0.56, region: "Parietal" },
  { name: "O1", x: -0.31, y: 0.9, region: "Occipital" },
  { name: "O2", x: 0.31, y: 0.9, region: "Occipital" },
];

export const BANDS: BandDef[] = [
  { key: "delta", label: "Delta", range: "0.5–4 Hz", lo: 0.5, hi: 4, center: 2.2, sigma: 1.0, color: "#4C5FD5" },
  { key: "theta", label: "Teta", range: "4–8 Hz", lo: 4, hi: 8, center: 6.2, sigma: 1.3, color: "#2E9BE0" },
  { key: "alpha", label: "Alfa", range: "8–13 Hz", lo: 8, hi: 13, center: 10.4, sigma: 1.6, color: "#17A673" },
  { key: "beta", label: "Beta", range: "13–30 Hz", lo: 13, hi: 30, center: 20, sigma: 4.6, color: "#E8A33D" },
  { key: "gamma", label: "Qamma", range: "30–45 Hz", lo: 30, hi: 45, center: 37, sigma: 4.4, color: "#D64C9E" },
];

export const BAND_MAP = Object.fromEntries(BANDS.map((b) => [b.key, b])) as Record<BandKey, BandDef>;

/* ---------------- Klinik vəziyyətlər ---------------- */
export interface StateDef {
  key: StateKey;
  label: string;
  short: string;
  summary: string;
}

export const STATES: StateDef[] = [
  {
    key: "normal",
    label: "Normal / Sağlam beyin aktivliyi",
    short: "Normal",
    summary:
      "Arxa bölgedə güclü 10 Hz alfa ritmi, frontal arxa dalğalanma balansı, teta/beta nisbəti fizioloji həddədir.",
  },
  {
    key: "stress",
    label: "Yüksək Təşviş / Stres",
    short: "Təşviş",
    summary:
      "Frontal-temporal bölgələrdə yüksək beta gücü, alfa suppression (basqın) və davamlı yüksək tonus gərginliyi.",
  },
  {
    key: "adhd",
    label: "Diqqət Əskikliyi / DEHB",
    short: "DEHB",
    summary:
      "Frontal-orta bölgələrdə teta artımı və beta azalması → yüksək Teta/Beta nisbəti (diqqət regulatoriyasının zəifləməsi).",
  },
  {
    key: "drowsy",
    label: "Yuxulu / Yorğun vəziyyət",
    short: "Yorğunluq",
    summary:
      "Delta-teta gücü yüksək, alfa bloklaşmış, beta sönmüş — yuxuya keçid mərhələsi (Stage N1) patterni.",
  },
];

export const STATE_MAP = Object.fromEntries(STATES.map((s) => [s.key, s])) as Record<StateKey, StateDef>;

/* ---------------- Normativ baza (şərti, 18–45 yaş) ---------------- */
export const NORM: Record<BandKey, { mean: number; sd: number }> = {
  delta: { mean: 118, sd: 38 },
  theta: { mean: 62, sd: 22 },
  alpha: { mean: 74, sd: 26 },
  beta: { mean: 24, sd: 9 },
  gamma: { mean: 6.5, sd: 2.6 },
};

/* Nahiyə üzrə normativ çoxalma (10-20 topologiyası):
   oksipital-arka alfa, frontal teta — real beynin paylanmasını əks etdirir.
   Hər zolaq üzrə 19 kanalın ortalaması ≈ 1.0 qalır. */
const REGION_FACTOR: Record<string, Record<BandKey, number>> = {
  Frontal: { delta: 1.05, theta: 1.12, alpha: 0.75, beta: 1.0, gamma: 1.0 },
  Central: { delta: 0.95, theta: 1.0, alpha: 0.95, beta: 1.05, gamma: 1.05 },
  Temporal: { delta: 1.0, theta: 0.95, alpha: 0.82, beta: 1.15, gamma: 1.2 },
  Parietal: { delta: 0.95, theta: 0.9, alpha: 1.28, beta: 0.95, gamma: 0.95 },
  Occipital: { delta: 0.9, theta: 0.82, alpha: 1.42, beta: 0.9, gamma: 0.85 },
};

/** Nahiyəyə uyğun normativ göstərici (z-score məhz buna qarşı hesablanır). */
export function normFor(region: string, band: BandKey): { mean: number; sd: number } {
  const f = REGION_FACTOR[region]?.[band] ?? 1;
  return { mean: NORM[band].mean * f, sd: NORM[band].sd * f };
}

/* Hər vəziyyət üçün bazalanmış kənarlaşma (z) + isti nöqtələr */
const STATE_Z: Record<StateKey, Record<BandKey, number>> = {
  normal: { delta: 0, theta: 0, alpha: 0, beta: 0, gamma: 0 },
  stress: { delta: 0.4, theta: 0.9, alpha: -1.9, beta: 2.7, gamma: 1.6 },
  adhd: { delta: 0.6, theta: 3.2, alpha: -1.3, beta: -2.5, gamma: -0.8 },
  drowsy: { delta: 3.0, theta: 2.5, alpha: -2.3, beta: -1.6, gamma: -1.1 },
};

/* Problemli (istirahət edən) nahiyələr — vəziyyətə görə gücləndirilir */
const HOTSPOTS: Record<StateKey, Partial<Record<BandKey, string[]>>> = {
  normal: {},
  stress: {
    beta: ["Fp1", "Fp2", "F7", "F8", "F3", "F4", "T3", "T4"],
    alpha: ["O1", "O2", "P3", "P4"],
    gamma: ["Fp1", "Fp2", "Fz"],
  },
  adhd: {
    theta: ["Fz", "F3", "F4", "Cz", "Fp1", "Fp2", "C3", "C4"],
    beta: ["Fz", "F3", "F4", "Cz", "C3", "C4"],
    alpha: ["P3", "P4", "O1", "O2"],
  },
  drowsy: {
    delta: ["Fp1", "Fp2", "F7", "F8", "T3", "T4", "O1", "O2"],
    theta: ["Fp1", "Fp2", "Cz", "Pz", "O1", "O2"],
    alpha: ["O1", "O2", "P3", "P4"],
    beta: ["Fp1", "Fp2", "Cz"],
  },
};

export const SEVERITY_COLOR: Record<string, string> = {
  ağır: "#C2410C",
  orta: "#E8A33D",
  yüngül: "#17A673",
};

/** 1 → tam kənarlaşma, 10 → tam düzəlmə (0.08 qalıq) */
export function progressFactor(sessionNo: number): number {
  const s = Math.min(Math.max(sessionNo, 1), 10);
  return 1 - 0.92 * ((s - 1) / 9);
}

/* ---------------- Rastəsadəf generasiya ---------------- */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gaussian(rnd: () => number) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/* ---------------- FFT (radix-2, Cooley–Tukey) ---------------- */
function fft(re: Float64Array, im: Float64Array, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k];
        const ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr;
        im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}
function nextPow2(n: number) {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

/* ---------------- RBJ Bi-quadrat filtrlər ---------------- */
type Biquad = { b0: number; b1: number; b2: number; a1: number; a2: number };

function lowpass(fc: number, fs: number, q = Math.SQRT1_2): Biquad {
  const w = (2 * Math.PI * fc) / fs;
  const c = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  const a0 = 1 + al;
  return { b0: ((1 - c) / 2) / a0, b1: (1 - c) / a0, b2: ((1 - c) / 2) / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0 };
}
function highpass(fc: number, fs: number, q = Math.SQRT1_2): Biquad {
  const w = (2 * Math.PI * fc) / fs;
  const c = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  const a0 = 1 + al;
  return { b0: ((1 + c) / 2) / a0, b1: (-(1 + c)) / a0, b2: ((1 + c) / 2) / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0 };
}
function notch(fc: number, fs: number, q = 16.7): Biquad {
  const w = (2 * Math.PI * fc) / fs;
  const c = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  const a0 = 1 + al;
  return { b0: 1 / a0, b1: (-2 * c) / a0, b2: 1 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0 };
}
function runBiquad(x: Float64Array, f: Biquad, reverse = false): Float64Array {
  const n = x.length;
  const out = new Float64Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const idx = (i: number) => (reverse ? n - 1 - i : i);
  for (let i = 0; i < n; i++) {
    const s = x[idx(i)];
    const y = f.b0 * s + f.b1 * x1 + f.b2 * x2 - f.a1 * y1 - f.a2 * y2;
    x2 = x1; x1 = s; y2 = y1; y1 = y;
    out[idx(i)] = y;
  }
  return out;
}
/** Əks-istiqamətli (filtfilt) tətbiq — fazası düz, 4-cü dərəcə effektiv. */
function applyFilter(x: Float64Array, f: Biquad): Float64Array {
  const pad = Math.min(120, Math.floor(x.length / 4));
  const head = x[1] ?? 0;
  const tail = x[x.length - 2] ?? 0;
  const padded = new Float64Array(x.length + 2 * pad);
  for (let i = 0; i < pad; i++) padded[i] = 2 * head - x[pad - i];
  padded.set(x, pad);
  for (let i = 0; i < pad; i++) padded[pad + x.length + i] = 2 * tail - x[x.length - 1 - i];
  let y = runBiquad(padded, f);
  y = runBiquad(y, f, true);
  return y.slice(pad, pad + x.length);
}

/** Tam emal zənciri: 50 Hz Notch + 0.5–45 Hz Bandpass */
export function preprocess(x: Float64Array, fs: number): Float64Array {
  let y = applyFilter(x, notch(50, fs));
  y = applyFilter(y, highpass(0.5, fs));
  y = applyFilter(y, lowpass(45, fs));
  return y;
}

/* ---------------- Spektr ---------------- */
export function periodogram(x: Float64Array, fs: number): { psd: Float64Array; df: number } {
  const n = nextPow2(x.length);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  let sw2 = 0;
  for (let i = 0; i < x.length; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (x.length - 1));
    sw2 += w * w;
    re[i] = x[i] * w;
  }
  fft(re, im);
  const half = n / 2;
  const psd = new Float64Array(half + 1);
  const norm = 2 / (fs * sw2);
  for (let i = 0; i <= half; i++) psd[i] = (re[i] * re[i] + im[i] * im[i]) * norm;
  return { psd, df: fs / n };
}

function bandSum(psd: Float64Array, df: number, lo: number, hi: number): number {
  let s = 0;
  const i0 = Math.max(1, Math.ceil(lo / df));
  const i1 = Math.min(psd.length - 1, Math.floor(hi / df));
  for (let i = i0; i <= i1; i++) s += psd[i] * df;
  return s;
}

function measureBands(x: Float64Array, fs: number): Record<BandKey, number> {
  const { psd, df } = periodogram(x, fs);
  const out = {} as Record<BandKey, number>;
  for (const b of BANDS) out[b.key] = bandSum(psd, df, b.lo, b.hi);
  return out;
}

/* ---------------- EEG simulyatoru ---------------- */
export interface SimulateOptions {
  state: StateKey;
  sessionNo?: number;
  seed?: number;
  fs?: number;
  seconds?: number;
  source?: string;
}

/** Hədəf gücləri spektral formaya çevirib mərhələli düzəlişlə dəqiq yerinə yetirir. */
export function synthChannel(
  target: Record<BandKey, number>,
  fs: number,
  n: number,
  rnd: () => number,
  extra?: Float64Array,
): Float64Array {
  const N = nextPow2(n);
  const df = fs / N;
  const phases = new Float64Array(N / 2 + 1);
  for (let i = 0; i <= N / 2; i++) phases[i] = rnd() * 2 * Math.PI;

  const shape = new Float64Array(N / 2 + 1);
  const buildShape = (gain: Record<BandKey, number>) => {
    shape.fill(0);
    for (const b of BANDS) {
      const p = target[b.key] * gain[b.key];
      // gaussian + 1/f fon
      for (let i = 1; i <= N / 2; i++) {
        const f = i * df;
        const g = Math.exp(-0.5 * Math.pow((f - b.center) / b.sigma, 2));
        shape[i] += p * g;
      }
    }
    const total = BANDS.reduce((a, b) => a + target[b.key], 0);
    for (let i = 1; i <= N / 2; i++) shape[i] += (total * 0.05) / (1 + Math.pow(i * df, 1.4));
    shape[0] = 0;
  };

  const synth = () => {
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    // IFFT normalizasiyası: |X| = N/√2 · √S → vaxt siqnalının gücü
    // birbaşa shape (µV²) dəyərinə bərabər olur. Beləliklə düzəliş
    // dövrü 1-2 keçiddə hədəfə çatır.
    const k = N / Math.SQRT2;
    for (let i = 1; i <= N / 2; i++) {
      const a = Math.sqrt(Math.max(shape[i], 0)) * k;
      re[i] = a * Math.cos(phases[i]);
      im[i] = a * Math.sin(phases[i]);
      if (i < N / 2) {
        re[N - i] = re[i];
        im[N - i] = -im[i];
      }
    }
    fft(re, im, true);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = re[i];
    return out;
  };

  const render = () => {
    const s = synth();
    if (extra) for (let i = 0; i < n; i++) s[i] += extra[i];
    return s;
  };

  let gain = { delta: 1, theta: 1, alpha: 1, beta: 1, gamma: 1 } as Record<BandKey, number>;
  buildShape(gain);
  let sig = render();
  // Ölçmə → düzəliş dövrü: artefaktlar da nəzərə alınmaqla hədəf gücə yaxınlaşırıq
  for (let pass = 0; pass < 6; pass++) {
    const meas = measureBands(preprocess(sig, fs), fs);

    let maxErr = 0;
    for (const b of BANDS) {
      const m = meas[b.key];
      if (m <= 1e-9) {
        gain[b.key] = Math.min(gain[b.key] * 12, 1e6);
        continue;
      }
      const err = Math.abs(target[b.key] - m) / target[b.key];
      maxErr = Math.max(maxErr, err);
      gain[b.key] *= Math.min(Math.max(target[b.key] / m, 0.02), 50);
    }
    buildShape(gain);
    sig = render();
    if (maxErr < 0.02) break;
  }
  return sig;
}

/** Tam simulyasiya: 19 kanallı xam siqnal + seçilmiş seans üçün effektiv analiz. */
export function simulate(opts: SimulateOptions): { raw: Float64Array[]; analysis: AnalysisResult } {
  const fs = opts.fs ?? 200;
  const seconds = opts.seconds ?? 6;
  const n = Math.round(fs * seconds);
  const sessionNo = opts.sessionNo ?? 1;
  const k = progressFactor(sessionNo);
  const rnd = mulberry32(opts.seed ?? 20260214 + sessionNo * 7919);

  const raw: Float64Array[] = [];
  for (const ch of CHANNELS) {
    const target = {} as Record<BandKey, number>;
    for (const b of BANDS) {
      const boost = HOTSPOTS[opts.state][b.key]?.includes(ch.name) ? 1.4 : 1;
      const jitter = (rnd() - 0.5) * (opts.state === "normal" ? 1.1 : 0.7) * (0.45 + 0.55 * k);
      const z = STATE_Z[opts.state][b.key] * k * boost + jitter;
      const nf = normFor(ch.region, b.key);
      target[b.key] = Math.max(nf.mean * 0.08, nf.mean + Math.max(-0.9, z) * nf.sd);
    }

    // Artefaktlar əvvəlcədən generasiya olunur ki, ölçmə-düzəliş dövrü
    // onların gücünü də hədəfə uyğunlaşdırsın (realistik dalğa forması + dəqiq Z-score).
    const extra = new Float64Array(n);

    // Göz qırpma artefaktı (frontal kanallar)
    if (ch.name === "Fp1" || ch.name === "Fp2" || ch.name === "F3" || ch.name === "F4") {
      const blinks = 2 + Math.floor(rnd() * 3);
      for (let b = 0; b < blinks; b++) {
        const c0 = Math.floor((0.12 + rnd() * 0.76) * n);
        const amp = 34 + rnd() * 26;
        const wid = 0.055 * fs;
        for (let i = 0; i < n; i++) {
          const d = (i - c0) / wid;
          if (Math.abs(d) < 3) extra[i] += amp * Math.exp(-d * d) * (1 - 0.35 * Math.cos(d * 1.6));
        }
      }
    }
    // EMG (temporal kanallar)
    if (ch.region === "Temporal") {
      for (let i = 0; i < n; i++) extra[i] += gaussian(rnd) * 2.6;
    }
    // Şəbəkə şumu (50 Hz) — notch filter onu aradan qaldırır
    const ph = rnd() * Math.PI * 2;
    for (let i = 0; i < n; i++) extra[i] += 3.2 * Math.sin((2 * Math.PI * 50 * i) / fs + ph);

    const sig = synthChannel(target, fs, n, rnd, extra);
    raw.push(sig);
  }

  const analysis = analyze(raw, fs, {
    source: opts.source ?? "Simulyator",
    state: opts.state,
    sessionNo,
  });
  return { raw, analysis };
}

/* ---------------- Analiz ---------------- */
export interface AnalyzeMeta {
  source: string;
  state: StateKey;
  sessionNo: number;
}

export function analyze(raw: Float64Array[], fs: number, meta: AnalyzeMeta): AnalysisResult {
  const n = raw[0]?.length ?? 0;
  const duration = n / fs;
  const filtered = raw.map((x) => preprocess(x, fs));
  const spectra = filtered.map((x) => periodogram(x, fs));
  const { df } = spectra[0];

  const channels: ChannelResult[] = [];
  const powerMatrix: Record<BandKey, number>[] = [];

  filtered.forEach((sig, i) => {
    const { psd } = spectra[i];
    const abs = {} as Record<BandKey, number>;
    for (const b of BANDS) abs[b.key] = bandSum(psd, df, b.lo, b.hi);
    powerMatrix.push(abs);
    const total = BANDS.reduce((a, b) => a + abs[b.key], 0) || 1;

    const bands = {} as Record<BandKey, BandStat>;
    for (const b of BANDS) {
      const nf = normFor(CHANNELS[i].region, b.key);
      bands[b.key] = {
        abs: abs[b.key],
        rel: abs[b.key] / total,
        z: (abs[b.key] - nf.mean) / nf.sd,
      };
    }

    // qüvvət zolağı üzrə zirvə alfa tezliyi
    let peak = 0;
    let best = 0;
    for (let f = 8; f <= 13; f += 0.25) {
      const idx = Math.round(f / df);
      if (psd[idx] > best) {
        best = psd[idx];
        peak = f;
      }
    }

    // aşağı nümunələnmiş dalğa forması (3 nümunədən 1-i)
    const step = 3;
    const trace: number[] = [];
    for (let j = 0; j < n; j += step) trace.push(Math.round(sig[j] * 100) / 100);

    channels.push({
      name: CHANNELS[i].name,
      region: CHANNELS[i].region,
      bands,
      tbr: abs.theta / (abs.beta || 1e-9),
      peakAlpha: peak,
      trace,
    });
  });

  // Qlobal göstəricilər (19 kanalın ortalaması)
  const globalBands = {} as Record<BandKey, BandStat>;
  for (const b of BANDS) {
    const mean = powerMatrix.reduce((a, m) => a + m[b.key], 0) / powerMatrix.length;
    const totalMean =
      powerMatrix.reduce((a, m) => a + BANDS.reduce((s, x) => s + m[x.key], 0), 0) / powerMatrix.length;
    globalBands[b.key] = {
      abs: mean,
      rel: mean / totalMean,
      z: (mean - NORM[b.key].mean) / NORM[b.key].sd,
    };
  }
  const globalTbr = globalBands.theta.abs / (globalBands.beta.abs || 1e-9);

  // Koherensiya (Welch, 512 nümunəlik pəncərələr, Alfa zolağı 8–13 Hz)
  const { matrix, mean } = coherenceMatrix(filtered, fs, 8, 13);

  // Spektr (0.5 Hz addımla, 19 kanalın ortalaması + hər kanal)
  const freqs: number[] = [];
  const avg: number[] = [];
  const perChannel: number[][] = channels.map(() => []);
  const binStep = Math.max(1, Math.round(0.5 / df));
  for (let i = 1; i * df <= 45; i += binStep) {
    const f = i * df;
    freqs.push(Math.round(f * 100) / 100);
    let s = 0;
    for (let c = 0; c < spectra.length; c++) {
      const v = spectra[c].psd[i];
      perChannel[c].push(Math.round(v * 1000) / 1000);
      s += v;
    }
    avg.push(Math.round((s / spectra.length) * 1000) / 1000);
  }

  // Problemli nahiyələr
  const problems: ProblemArea[] = [];
  channels.forEach((ch) => {
    for (const b of BANDS) {
      const z = ch.bands[b.key].z;
      const az = Math.abs(z);
      if (az >= 1.5) {
        const severity = az >= 2.5 ? "ağır" : az >= 2.0 ? "orta" : "yüngül";
        problems.push({
          channel: ch.name,
          band: b.key,
          z: Math.round(z * 100) / 100,
          severity,
          color: SEVERITY_COLOR[severity],
        });
      }
    }
  });
  problems.sort((a, b) => Math.abs(b.z) - Math.abs(a.z));

  return {
    fs,
    duration,
    source: meta.source,
    state: meta.state,
    sessionNo: meta.sessionNo,
    channels,
    global: {
      bands: globalBands,
      tbr: globalTbr,
      meanCoherence: mean,
      peakAlpha: channels.reduce((a, c) => a + c.peakAlpha, 0) / channels.length,
    },
    psd: { freqs, avg, perChannel },
    coherence: { labels: CHANNELS.map((c) => c.name), matrix },
    problems,
    quality: { notch: 50, bandpass: "0.5–45 Hz", lineNoise: 3.2 },
  };
}

/* ---------------- Koherensiya ---------------- */
function coherenceMatrix(
  filtered: Float64Array[],
  fs: number,
  lo: number,
  hi: number,
): { matrix: number[][]; mean: number } {
  const N = filtered.length;
  const win = 512;
  const hop = win / 2;
  const n = filtered[0].length;
  const starts: number[] = [];
  for (let s = 0; s + win <= n; s += hop) starts.push(s);
  if (starts.length === 0) starts.push(0);

  const hann = new Float64Array(win);
  for (let i = 0; i < win; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (win - 1));

  // hər kanal/pəncərə üçün spektr
  const spectra: Float64Array[][] = filtered.map(() => []);
  for (let c = 0; c < N; c++) {
    for (const s0 of starts) {
      const re = new Float64Array(win);
      const im = new Float64Array(win);
      for (let i = 0; i < win; i++) {
        const idx = Math.min(n - 1, s0 + i);
        re[i] = filtered[c][idx] * hann[i];
      }
      fft(re, im);
      const half = win / 2 + 1;
      const mag = new Float64Array(half);
      for (let i = 0; i < half; i++) mag[i] = Math.hypot(re[i], im[i]);
      spectra[c].push(mag);
    }
  }

  const i0 = Math.max(1, Math.ceil(lo / (fs / win)));
  const i1 = Math.min(win / 2, Math.floor(hi / (fs / win)));
  const matrix: number[][] = Array.from({ length: N }, () => new Array(N).fill(0));
  for (let a = 0; a < N; a++) {
    for (let b = a; b < N; b++) {
      let num = 0;
      let da = 0;
      let db = 0;
      for (let w = 0; w < starts.length; w++) {
        for (let i = i0; i <= i1; i++) {
          const xa = spectra[a][w][i];
          const xb = spectra[b][w][i];
          num += xa * xb;
          da += xa * xa;
          db += xb * xb;
        }
      }
      const c = da > 0 && db > 0 ? (num * num) / (da * db) : 0;
      matrix[a][b] = c;
      matrix[b][a] = c;
    }
  }
  let sum = 0;
  let cnt = 0;
  for (let a = 0; a < N; a++)
    for (let b = a + 1; b < N; b++) {
      sum += matrix[a][b];
      cnt++;
    }
  return { matrix, mean: cnt ? sum / cnt : 0 };
}

/* ---------------- 2D topoqrafik xəritə (IDW interpolasiya) ---------------- */
export interface TopoGrid {
  size: number;
  data: Float32Array; // z dəyərləri
  mask: Uint8Array;   // baş dairəsi daxilində
}

export function topomapGrid(
  values: number[],
  size = 84,
  scale = 3.5,
): TopoGrid {
  const data = new Float32Array(size * size);
  const mask = new Uint8Array(size * size);
  const R = 0.94;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = ((px + 0.5) / size) * 2 - 1;
      const y = ((py + 0.5) / size) * 2 - 1;
      const i = py * size + px;
      if (Math.hypot(x, y) > R) {
        mask[i] = 0;
        data[i] = 0;
        continue;
      }
      mask[i] = 1;
      let num = 0;
      let den = 0;
      for (let k = 0; k < CHANNELS.length; k++) {
        const d = Math.hypot(x - CHANNELS[k].x, y - CHANNELS[k].y);
        const w = 1 / Math.pow(d * d + 0.02, 1.5); // Shepard, p = 3
        num += w * values[k];
        den += w;
      }
      const v = num / den;
      data[i] = Math.max(-scale, Math.min(scale, v));
    }
  }
  return { size, data, mask };
}

/* Z-skala → rəng (mavi = normadan aşağı, sümük = norma, qırmızı = normadan yuxarı) */
const Z_STOPS: Array<[number, [number, number, number]]> = [
  [-3.5, [23, 65, 168]],
  [-2.5, [62, 123, 224]],
  [-1.5, [146, 186, 236]],
  [-0.6, [214, 226, 240]],
  [0, [244, 239, 227]],
  [0.6, [246, 224, 196]],
  [1.5, [240, 186, 130]],
  [2.5, [232, 138, 61]],
  [3.5, [194, 65, 12]],
  [5, [132, 32, 8]],
];

export function zColor(z: number): [number, number, number] {
  if (z <= Z_STOPS[0][0]) return Z_STOPS[0][1];
  const last = Z_STOPS[Z_STOPS.length - 1];
  if (z >= last[0]) return last[1];
  for (let i = 0; i < Z_STOPS.length - 1; i++) {
    const [a, ca] = Z_STOPS[i];
    const [b, cb] = Z_STOPS[i + 1];
    if (z >= a && z <= b) {
      const t = (z - a) / (b - a);
      return [
        Math.round(ca[0] + (cb[0] - ca[0]) * t),
        Math.round(ca[1] + (cb[1] - ca[1]) * t),
        Math.round(ca[2] + (cb[2] - ca[2]) * t),
      ];
    }
  }
  return [244, 239, 227];
}

export function zCss(z: number): string {
  const [r, g, b] = zColor(z);
  return `rgb(${r}, ${g}, ${b})`;
}

/* Səbəb rəngləri: problemlü sahələr müxtəlif rənglərlə */
export function bandColorOf(z: number): string {
  const az = Math.abs(z);
  if (az >= 3) return "#9A2B0C";
  if (az >= 2.5) return "#C2410C";
  if (az >= 2) return "#E0703A";
  if (az >= 1.5) return "#E8A33D";
  if (az >= 1) return "#7C8A57";
  return "#17A673";
}

export function fmt(v: number, d = 2): string {
  return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d);
}
export function fmtZ(v: number): string {
  const s = fmt(v, 2);
  return v > 0 ? `+${s}` : s;
}
