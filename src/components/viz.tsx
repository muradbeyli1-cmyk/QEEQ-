"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  BANDS,
  CHANNELS,
  topomapGrid,
  zColor,
  bandColorOf,
  fmt,
  fmtZ,
  type BandKey,
} from "@/lib/eeg";

/* ============ 2D topoqrafik istilik xəritəsi ============ */
export function TopoMap({
  values,
  size = 300,
  labels = true,
}: {
  values: number[];
  size?: number;
  labels?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || values.length !== CHANNELS.length) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = size * dpr;
    cv.height = size * dpr;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const pad = 30;
    const half = size / 2 - pad;
    const cx = size / 2;
    const cy = size / 2;

    // interpolasiya edilmiş rəng torusu
    const S = 88;
    const grid = topomapGrid(values, S, 3.5);
    const off = document.createElement("canvas");
    off.width = S;
    off.height = S;
    const octx = off.getContext("2d");
    if (!octx) return;
    const img = octx.createImageData(S, S);
    for (let i = 0; i < S * S; i++) {
      const [r, g, b] = zColor(grid.data[i]);
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = g;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = grid.mask[i] ? 255 : 0;
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(off, cx - half, cy - half, half * 2, half * 2);

    const R = half * 0.94;

    // baş konturu, burun və qulaqlar
    ctx.strokeStyle = "#14181D";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - R + 2);
    ctx.lineTo(cx, cy - R - 13);
    ctx.lineTo(cx + 9, cy - R + 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - R, cy, 11, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + R, cy, 11, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    // elektrodlar
    CHANNELS.forEach((ch) => {
      const px = cx + ch.x * half;
      const py = cy + ch.y * half;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFDF8";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#14181D";
      ctx.stroke();
    });

    // kanal adları
    if (labels) {
      ctx.font = "600 10px ui-monospace, 'DejaVu Sans Mono', monospace";
      ctx.fillStyle = "#14181D";
      ctx.textBaseline = "middle";
      CHANNELS.forEach((ch) => {
        const px = cx + ch.x * half * 1.17;
        const py = cy + ch.y * half * 1.17;
        ctx.textAlign = ch.x > 0.2 ? "left" : ch.x < -0.2 ? "right" : "center";
        ctx.fillText(ch.name, px + (ch.x > 0.2 ? 3 : ch.x < -0.2 ? -3 : 0), py);
      });
    }
  }, [values, size, labels]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      className="block"
      role="img"
      aria-label="Topoqrafik beyin xəritəsi"
    />
  );
}

export function ZLegend({ title = "Z-score" }: { title?: string }) {
  const stops = [-3.5, -2.5, -1.5, -0.6, 0, 0.6, 1.5, 2.5, 3.5];
  const grad = stops
    .map((z, i) => {
      const [r, g, b] = zColor(z);
      const p = ((z + 3.5) / 7) * 100;
      return `rgb(${r},${g},${b}) ${p}%${i < stops.length - 1 ? "" : ""}`;
    })
    .join(", ");
  return (
    <div className="w-full">
      <div className="micro mb-1 flex justify-between">
        <span>{title}</span>
        <span>−3.5 … +3.5</span>
      </div>
      <div className="h-2.5 w-full" style={{ backgroundImage: `linear-gradient(to right, ${grad})` }} />
      <div className="tnum mt-1 flex justify-between text-[9px] text-slate">
        <span>alçaq</span>
        <span>norma</span>
        <span>yuxarı</span>
      </div>
    </div>
  );
}

/* ============ Dalğa formaları (time-series) ============ */
export function TimeSeries({
  channels,
  rowH = 26,
  color = "#14181D",
}: {
  channels: { name: string; trace: number[] }[];
  rowH?: number;
  color?: string;
}) {
  const W = 600;
  return (
    <div className="overflow-hidden border border-rule bg-sheet">
      <div className="flex items-center justify-between border-b border-rule px-3 py-1.5">
        <span className="micro">Kanal · Dalğa forması · 0.5–45 Hz filtrli</span>
        <span className="tnum text-[10px] text-slate">
          {channels.length} kanal · ↓3 nümunə
        </span>
      </div>
      <div>
        {channels.map((c, i) => {
          const max = c.trace.reduce((a, v) => Math.max(a, Math.abs(v)), 0.001);
          const h = rowH;
          let d = "";
          const n = c.trace.length;
          for (let k = 0; k < n; k++) {
            const x = (k / (n - 1)) * W;
            const y = h / 2 - (c.trace[k] / max) * h * 0.44;
            d += `${k === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(2)}`;
          }
          return (
            <div key={c.name} className="flex items-center gap-2 border-b border-rule-2 last:border-0">
              <span className="tnum w-11 shrink-0 pl-3 text-[10px] font-semibold text-ink">
                {c.name}
              </span>
              <svg
                className="flex-1"
                style={{ height: h }}
                viewBox={`0 0 ${W} ${h}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <line x1="0" y1={h / 2} x2={W} y2={h / 2} stroke="#EBE6DA" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                  pathLength={1}
                  className="trace"
                  style={{ animationDelay: `${Math.min(i * 26, 500)}ms` }}
                />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============ Tezlik spektri (PSD) ============ */
export function PsdChart({
  freqs,
  avg,
  channel,
  channelLabel,
}: {
  freqs: number[];
  avg: number[];
  channel?: number[];
  channelLabel?: string;
}) {
  const W = 760;
  const H = 300;
  const ml = 54;
  const mr = 16;
  const mt = 26;
  const mb = 40;
  const pw = W - ml - mr;
  const ph = H - mt - mb;

  const all = channel ? [...avg, ...channel] : avg;
  const maxV = Math.max(...all, 0.1);
  const minV = Math.max(Math.min(...all.filter((v) => v > 0), 0.01) * 0.6, 0.001);
  const yLog = (v: number) => {
    const t = (Math.log10(Math.max(v, minV)) - Math.log10(minV)) / (Math.log10(maxV) - Math.log10(minV));
    return mt + ph - t * ph;
  };
  const xOf = (f: number) => ml + (f / 45) * pw;

  const path = (arr: number[]) =>
    arr.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(freqs[i]).toFixed(1)} ${yLog(v).toFixed(1)}`).join("");

  const ticks = [0.001, 0.01, 0.1, 1, 10, 100, 1000].filter(
    (t) => t >= minV && t <= maxV,
  );

  return (
    <div className="border border-rule bg-sheet p-3">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="micro">Tezlik spektri · PSD (µV²/Hz)</span>
        <span className="tnum text-[10px] text-slate">
          {channelLabel ? `— ${channelLabel}` : "— 19 kanalın ortalaması"}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Tezlik spektri">
        {BANDS.map((b) => (
          <g key={b.key}>
            <rect x={xOf(b.lo)} y={mt} width={xOf(b.hi) - xOf(b.lo)} height={ph} fill={b.color} opacity="0.09" />
            <text
              x={(xOf(b.lo) + xOf(b.hi)) / 2}
              y={mt - 8}
              textAnchor="middle"
              fontSize="10"
              fontFamily="var(--font-mono)"
              fill={b.color}
              letterSpacing="1"
            >
              {b.label.toUpperCase()}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={ml} y1={yLog(t)} x2={W - mr} y2={yLog(t)} stroke="#EBE6DA" />
            <text x={ml - 7} y={yLog(t) + 3} textAnchor="end" fontSize="9" fontFamily="var(--font-mono)" fill="#8B93A0">
              {t < 1 ? t.toFixed(3) : t.toString()}
            </text>
          </g>
        ))}
        {[0, 10, 20, 30, 40].map((f) => (
          <g key={f}>
            <line x1={xOf(f)} y1={mt} x2={xOf(f)} y2={mt + ph} stroke="#EBE6DA" />
            <text x={xOf(f)} y={mt + ph + 15} textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#5C6470">
              {f} Hz
            </text>
          </g>
        ))}
        <path d={path(avg)} fill="none" stroke="#14181D" strokeWidth="1.6" opacity="0.75" />
        {channel && <path d={path(channel)} fill="none" stroke="#0E6B63" strokeWidth="2" />}
        <line x1={ml} y1={mt} x2={ml} y2={mt + ph} stroke="#14181D" />
        <line x1={ml} y1={mt + ph} x2={W - mr} y2={mt + ph} stroke="#14181D" />
      </svg>
    </div>
  );
}

/* ============ 10 seanslıq korreksiya dinamikası ============ */
export function ProgressChart({
  trend,
  bands,
}: {
  trend: { sessionNo: number; bands: Record<BandKey, number>; worst: number }[];
  bands: { key: BandKey; label: string; color: string }[];
}) {
  const W = 760;
  const H = 320;
  const ml = 46;
  const mr = 18;
  const mt = 24;
  const mb = 42;
  const pw = W - ml - mr;
  const ph = H - mt - mb;
  const lo = -3.5;
  const hi = 3.5;
  const yOf = (z: number) => mt + ph - ((Math.max(lo, Math.min(hi, z)) - lo) / (hi - lo)) * ph;
  const n = Math.max(trend.length, 2);
  const xOf = (i: number) => ml + (i / (n - 1)) * pw;

  if (!trend.length) return null;

  return (
    <div className="border border-rule bg-sheet p-3">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <span className="micro">Korreksiya dinamikası · Z-score (normativ baza)</span>
        <span className="tnum text-[10px] text-slate">{trend.length} seans</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Seanslar üzrə korreksiya">
        {/* norma intervalı */}
        <rect x={ml} y={yOf(1.5)} width={pw} height={yOf(-1.5) - yOf(1.5)} fill="#17A673" opacity="0.1" />
        <text x={W - mr - 4} y={yOf(1.5) - 5} textAnchor="end" fontSize="9" fontFamily="var(--font-mono)" fill="#17A673">
          NORMA INTERVALI (|z| &lt; 1.5)
        </text>

        {[-3, -2, -1, 0, 1, 2, 3].map((z) => (
          <g key={z}>
            <line
              x1={ml}
              y1={yOf(z)}
              x2={W - mr}
              y2={yOf(z)}
              stroke={z === 0 ? "#14181D" : "#EBE6DA"}
              strokeDasharray={z === 0 ? "4 3" : undefined}
            />
            <text x={ml - 7} y={yOf(z) + 3} textAnchor="end" fontSize="9" fontFamily="var(--font-mono)" fill="#8B93A0">
              {z > 0 ? `+${z}` : z}
            </text>
          </g>
        ))}

        {trend.map((t, i) => (
          <g key={t.sessionNo}>
            <line x1={xOf(i)} y1={mt} x2={xOf(i)} y2={mt + ph} stroke="#F1ECE1" />
            <text x={xOf(i)} y={mt + ph + 16} textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#5C6470">
              {t.sessionNo}
            </text>
          </g>
        ))}
        <text x={ml + pw / 2} y={H - 8} textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#8B93A0" letterSpacing="1.4">
          SEANS NÖMRƏSİ
        </text>

        {bands.map((b) => {
          const d = trend
            .map((t, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)} ${yOf(t.bands[b.key]).toFixed(1)}`)
            .join("");
          return <path key={b.key} d={d} fill="none" stroke={b.color} strokeWidth="1.8" opacity="0.9" />;
        })}
        {bands.map((b) =>
          trend.map((t, i) => {
            const z = t.bands[b.key];
            return (
              <circle
                key={b.key + i}
                cx={xOf(i)}
                cy={yOf(z)}
                r="3.4"
                fill={bandColorOf(z)}
                stroke="#FFFDF8"
                strokeWidth="1.2"
              >
                <title>{`${b.label} · Seans ${t.sessionNo}: z = ${fmtZ(z)}`}</title>
              </circle>
            );
          }),
        )}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {bands.map((b) => (
          <span key={b.key} className="flex items-center gap-1.5 text-[11px] text-slate">
            <i className="h-0.5 w-4" style={{ background: b.color }} />
            {b.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-[11px] text-slate">
          <i className="h-2 w-2 rounded-full" style={{ background: "#C2410C" }} />
          problemli (|z| ≥ 2.5)
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-slate">
          <i className="h-2 w-2 rounded-full" style={{ background: "#E8A33D" }} />
          orta (1.5–2.5)
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-slate">
          <i className="h-2 w-2 rounded-full" style={{ background: "#17A673" }} />
          norma
        </span>
      </div>
    </div>
  );
}

/* ============ Koherensiya matrisi (19 × 19) ============ */
export function CoherenceGrid({ labels, matrix }: { labels: string[]; matrix: number[][] }) {
  const cell = 26;
  const gutter = 34;
  const size = gutter + labels.length * cell;
  const color = (v: number) => {
    const t = Math.max(0, Math.min(1, v));
    const from = [244, 241, 234];
    const to = [10, 79, 74];
    const c = from.map((f, i) => Math.round(f + (to[i] - f) * Math.pow(t, 0.85)));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };
  return (
    <div className="overflow-x-auto border border-rule bg-sheet p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="micro">Funksional koherensiya matrisi · Alfa (8–13 Hz)</span>
        <span className="tnum text-[10px] text-slate">MSC 0.00 – 1.00</span>
      </div>
      <svg width={size} height={size} role="img" aria-label="Koherensiya matrisi">
        {labels.map((l, i) => (
          <text
            key={`c${l}`}
            x={gutter - 6}
            y={gutter + i * cell + cell / 2 + 3}
            textAnchor="end"
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill="#5C6470"
          >
            {l}
          </text>
        ))}
        {labels.map((l, j) => (
          <text
            key={`r${l}`}
            x={gutter + j * cell + cell / 2}
            y={gutter - 7}
            textAnchor="middle"
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill="#5C6470"
          >
            {l}
          </text>
        ))}
        {matrix.map((row, i) =>
          row.map((v, j) => (
            <g key={`${i}-${j}`}>
              <rect
                x={gutter + j * cell}
                y={gutter + i * cell}
                width={cell - 1}
                height={cell - 1}
                fill={color(v)}
              />
              <text
                x={gutter + j * cell + (cell - 1) / 2}
                y={gutter + i * cell + (cell - 1) / 2 + 3}
                textAnchor="middle"
                fontSize="7.5"
                fontFamily="var(--font-mono)"
                fill={v > 0.55 ? "#F4F1EA" : "#5C6470"}
              >
                {v.toFixed(2)}
              </text>
              <title>{`${labels[i]} ↔ ${labels[j]}: ${v.toFixed(3)}`}</title>
            </g>
          )),
        )}
      </svg>
    </div>
  );
}

/* ============ Z-score zolağı ============ */
export function ZBar({ z, width = 160 }: { z: number; width?: number }) {
  const clamped = Math.max(-3.5, Math.min(3.5, z));
  const pct = Math.abs(clamped) / 3.5;
  const positive = clamped >= 0;
  const c = bandColorOf(z);
  return (
    <div className="relative h-3.5 bg-[#F1ECE1]" style={{ width }}>
      <div className="absolute inset-y-0 left-1/2 w-px bg-ink/40" />
      <div
        className="absolute top-0 bottom-0 transition-[width] duration-500 ease-out"
        style={{
          left: positive ? "50%" : `${50 - pct * 50}%`,
          width: `${pct * 50}%`,
          background: c,
        }}
      />
    </div>
  );
}

/* ============ Rəngli problem çipi ============ */
export function SevChip({ z }: { z: number }) {
  const c = bandColorOf(z);
  const az = Math.abs(z);
  const label = az >= 2.5 ? "problemli" : az >= 1.5 ? "orta" : az >= 1 ? "mülayim" : "norma";
  return (
    <span
      className="tnum inline-flex items-center gap-1.5 px-1.5 py-0.5 text-[10px] font-semibold"
      style={{ background: `${c}1f`, color: c, border: `1px solid ${c}55` }}
    >
      <i className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />
      {label} {fmtZ(z)}
    </span>
  );
}

export function useReducedMotion() {
  return useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    [],
  );
}
