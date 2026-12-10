"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Users, Layers, Waves, TrendingUp } from "lucide-react";
import { ProgressChart, SevChip } from "@/components/viz";
import type { BandKey } from "@/lib/eeg";

interface Overview {
  counts: { patients: number; sessions: number; analyses: number };
  latest: {
    id: number;
    sessionNo: number;
    state: string;
    stateLabel: string;
    patient: string;
    patientId: number;
    date: string;
    problems: number;
    worstZ: number;
    worstBand: string;
    worstColor: string;
  }[];
  trend: { sessionNo: number; bands: Record<BandKey, number>; worst: number; problemCount: number; date: string }[];
  trendPatient: { id: number; name: string } | null;
  bands: { key: BandKey; label: string; range: string; color: string }[];
  recovered: boolean;
}

export default function Dashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/overview")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setErr("Məlumatlar yüklənmədi."));
  }, []);

  const first = data?.trend[0];
  const last = data?.trend[data.trend.length - 1];

  return (
    <div className="space-y-8">
      {/* ——— Hero ——— */}
      <section className="relative overflow-hidden border border-rule bg-sheet">
        <img
          src="images/cap.jpg"
          alt="10-20 sistemi EEG dəbilqəsi"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-paper via-paper/94 to-paper/25" />
        <div className="relative max-w-2xl px-6 py-9 lg:px-10 lg:py-14">
          <span className="micro">Kəmiyyət elektroensefaloqrafiyası · 19 kanal · 10-20</span>
          <h2 className="mt-3 font-display text-[34px] leading-[1.06] font-bold tracking-tight lg:text-[46px]">
            Beyin xəritəsi seans-seans,
            <br />
            <em className="text-breath">korreksiya isə rəqəmlə.</em>
          </h2>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate">
            Cihaz olmadan işləyən daxili EEG simulyatoru, hazır <span className="tnum">.edf</span> /{" "}
            <span className="tnum">.csv</span> fayllarının oxunması, beş zolaq üzrə Z-score analizi,
            2D topoqrafik xəritələr və mərkəzin rəsmi PDF hesabatı — hamısı bir sistemdə.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/analyze" className="btn btn-primary">
              Simulyatoru başlat <ArrowRight size={15} />
            </Link>
            <Link href="/patients" className="btn btn-ghost bg-sheet/70">
              Pasient siyahısı
            </Link>
          </div>
        </div>
      </section>

      {/* ——— Statistik zolağı ——— */}
      <section className="grid grid-cols-2 border border-rule bg-sheet lg:grid-cols-4">
        {[
          { icon: Users, label: "Qeydiyyatlı pasient", value: data?.counts.patients },
          { icon: Layers, label: "Yadda saxlanmış seans", value: data?.counts.sessions },
          { icon: Waves, label: "Tam analiz (19 kanal)", value: data?.counts.analyses },
          { icon: TrendingUp, label: "Korreksiya dinamikası", value: data?.recovered ? "Tam düzəlmə" : undefined },
        ].map((s, i) => (
          <div
            key={s.label}
            className={`px-5 py-5 ${i % 2 === 1 ? "border-l border-rule" : ""} ${i > 1 ? "border-t border-rule lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
          >
            <div className="flex items-center gap-2 text-slate">
              <s.icon size={14} />
              <span className="micro">{s.label}</span>
            </div>
            <div className="tnum mt-2 text-[30px] leading-none font-bold text-ink">
              {data ? (s.value ?? 0) : "—"}
            </div>
          </div>
        ))}
      </section>

      {/* ——— Korreksiya dinamikası ——— */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {data && data.trend.length > 1 ? (
            <ProgressChart trend={data.trend} bands={data.bands} />
          ) : (
            <div className="flex h-64 items-center justify-center border border-rule bg-sheet text-sm text-slate">
              {err || "Korreksiya dinamikası hesablanır…"}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="border border-rule bg-sheet p-5">
            <span className="micro">Nəticə · 10 seans</span>
            <h3 className="mt-2 font-display text-2xl leading-tight font-bold">
              {data?.recovered ? "Problemli nahiyələr tam düzəlib." : "Dinamika izlənir."}
            </h3>
            <p className="mt-3 text-[13.5px] leading-relaxed text-slate">
              {data?.trendPatient ? (
                <>
                  <b className="text-ink">{data.trendPatient.name}</b> üzərində aparılan{" "}
                  <b className="tnum text-ink">{data.trend.length}</b> seanslıq izləmə göstərir ki,
                  ən kənar dəyər <span className="tnum">{first?.worst.toFixed(2)}</span> z-dən{" "}
                  <span className="tnum">{last?.worst.toFixed(2)}</span> z-yə enib — bütün göstəricilər
                  norma intervalına (<span className="tnum">|z| &lt; 1.5</span>) daxil olub.
                </>
              ) : (
                <>Seanslar qeydə alındıqca korreksiya xətti avtomatik yenilənir.</>
              )}
            </p>

            <div className="mt-4 border-t border-rule pt-4">
              <div className="micro mb-2">Zolaq · Seans 1 → Seans {last?.sessionNo ?? 10}</div>
              <ul className="space-y-1.5">
                {data?.bands.map((b) => {
                  const a = first?.bands[b.key] ?? 0;
                  const z = last?.bands[b.key] ?? 0;
                  return (
                    <li key={b.key} className="flex items-center gap-2 text-[12.5px]">
                      <i className="h-2.5 w-2.5 shrink-0" style={{ background: b.color }} />
                      <span className="w-14 text-slate">{b.label}</span>
                      <span className="tnum w-14 text-right text-ink">
                        {a > 0 ? "+" : ""}
                        {a.toFixed(2)}
                      </span>
                      <span className="text-slate-2">→</span>
                      <span className="tnum w-14 font-semibold" style={{ color: Math.abs(z) < 1.5 ? "#17A673" : "#C2410C" }}>
                        {z > 0 ? "+" : ""}
                        {z.toFixed(2)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <Link href="/results" className="btn btn-ghost mt-4 w-full justify-center">
              Bütün nəticələr <ArrowRight size={14} />
            </Link>
          </div>
        </aside>
      </section>

      {/* ——— Mərkəz bandı ——— */}
      <section className="relative overflow-hidden border border-rule">
        <img
          src="images/room.jpg"
          alt="İkinci Nəfəs Psixologiya Mərkəzi — qəbul otağı"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/88 to-ink/25" />
        <div className="relative grid gap-6 px-6 py-8 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-7">
            <span className="micro text-slate-2">Müəssisə</span>
            <h3 className="mt-2 font-display text-2xl leading-tight font-bold text-paper lg:text-3xl">
              İkinci Nəfəs Psixologiya Mərkəzi
            </h3>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-paper/80">
              QEEG müayinəsi psixoloqun klinik müşahidəsi ilə birlikdə aparılır: siqnal emalı,
              normativ baza ilə müqayisə və topoqrafik xəritələr yalnız qiymətləndirmə üçün
              nəzərdə tutulub, tibbi diaqnoz əvəzi deyil.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 self-end lg:col-span-5">
            {[
              ["19", "kanal · 10-20"],
              ["5", "dalğa zolağı"],
              ["10", "seans izləməsi"],
            ].map(([v, l]) => (
              <div key={l} className="border-t border-white/25 pt-2">
                <div className="tnum text-3xl leading-none font-bold text-breath-lt">{v}</div>
                <div className="micro mt-1 text-slate-2">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ——— Son seanslar ——— */}
      <section className="border border-rule bg-sheet">
        <div className="flex items-center justify-between border-b border-rule px-5 py-3">
          <span className="micro">Son seanslar</span>
          <Link href="/analyze" className="text-[12px] font-semibold text-breath hover:underline">
            + Yeni analiz
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-rule-2 text-slate">
                <th className="micro px-5 py-2 font-normal">Seans</th>
                <th className="micro px-5 py-2 font-normal">Pasient</th>
                <th className="micro px-5 py-2 font-normal">Vəziyyət</th>
                <th className="micro px-5 py-2 font-normal">Tarix</th>
                <th className="micro px-5 py-2 font-normal">Ən kənar z</th>
                <th className="micro px-5 py-2 font-normal">Problem</th>
                <th className="px-5 py-2" />
              </tr>
            </thead>
            <tbody>
              {!data && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate">
                    Yüklənir…
                  </td>
                </tr>
              )}
              {data?.latest.map((s) => (
                <tr key={s.id} className="border-b border-rule-2 last:border-0 hover:bg-paper/60">
                  <td className="tnum px-5 py-3 font-semibold">№ {s.sessionNo}</td>
                  <td className="px-5 py-3">
                    <Link href={`/patients/${s.patientId}`} className="font-semibold hover:text-breath hover:underline">
                      {s.patient}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate">{s.stateLabel}</td>
                  <td className="tnum px-5 py-3 text-slate">{s.date}</td>
                  <td className="px-5 py-3">
                    <span className="tnum font-semibold" style={{ color: s.worstColor }}>
                      {s.worstZ.toFixed(2)}
                    </span>{" "}
                    <span className="text-[11px] text-slate">({s.worstBand})</span>
                  </td>
                  <td className="px-5 py-3">
                    {s.problems === 0 ? (
                      <span className="text-[11px] text-ok">yoxdur</span>
                    ) : (
                      <span className="tnum text-[11px] font-semibold text-alert">{s.problems} kənarlaşma</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link href={`/results/${s.id}`} className="text-[12px] font-semibold text-breath hover:underline">
                      Xəritələr →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {data && data.trend.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-[12px] text-slate">
          <span className="micro">Rəng kodu</span>
          <SevChip z={3.1} />
          <SevChip z={1.9} />
          <SevChip z={0.4} />
        </div>
      )}
    </div>
  );
}
