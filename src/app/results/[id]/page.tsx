"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { ArrowLeft, FileText, Printer, Save, Waves } from "lucide-react";
import { CoherenceGrid, ProgressChart, PsdChart, TimeSeries, TopoMap, ZLegend, ZBar } from "@/components/viz";
import { BANDS, STATE_MAP, fmt, fmtZ, zColor, type AnalysisResult, type BandKey } from "@/lib/eeg";

interface Payload {
  session: {
    id: number;
    sessionNo: number;
    state: string;
    source: string;
    psychologistNote: string;
    createdAt: string;
    analysis: AnalysisResult;
    patientId: number;
  };
  patient: { firstName: string; lastName: string; age: number; gender: string; examDate: string; psychologist: string; complaint: string };
}

function zBg(z: number) {
  const [r, g, b] = zColor(z);
  return `rgb(${r},${g},${b})`;
}

export default function ResultDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<Payload | null>(null);
  const [trend, setTrend] = useState<{ sessionNo: number; bands: Record<BandKey, number>; worst: number; problemCount: number; date: string }[]>([]);
  const [band, setBand] = useState<BandKey>("theta");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    fetch(`/api/sessions/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Payload) => {
        setData(d);
        setNote(d.session.psychologistNote || "");
        const worst = [...BANDS].sort(
          (a, b) => Math.abs(d.session.analysis.global.bands[b.key].z) - Math.abs(d.session.analysis.global.bands[a.key].z),
        )[0];
        setBand(worst.key);
        return fetch(`/api/patients/${d.session.patientId}`);
      })
      .then((r) => r.json())
      .then((d: { sessions: { sessionNo: number; analysis: AnalysisResult; createdAt: string }[] }) => {
        setTrend(
          d.sessions
            .slice()
            .sort((a, b) => a.sessionNo - b.sessionNo)
            .map((s) => {
              const bands = {} as Record<BandKey, number>;
              let worst = 0;
              for (const b of BANDS) {
                const z = s.analysis.global.bands[b.key].z;
                bands[b.key] = Math.round(z * 100) / 100;
                worst = Math.max(worst, Math.abs(z));
              }
              return {
                sessionNo: s.sessionNo,
                bands,
                worst: Math.round(worst * 100) / 100,
                problemCount: s.analysis.problems.length,
                date: s.createdAt.slice(0, 10),
              };
            }),
        );
      })
      .catch(() => setErr("Seans tapılmadı."));
  }, [id]);

  useEffect(load, [load]);

  async function saveNote() {
    await fetch("/api/sessions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, psychologistNote: note }),
    }).catch(() => {});
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  }

  if (err) return <p className="text-alert">{err}</p>;
  if (!data) return <p className="text-slate">Nəticələr yüklənir…</p>;

  const a = data.session.analysis;
  const p = data.patient;
  const st = STATE_MAP[a.state];

  return (
    <div className="space-y-6">
      {/* Başlıq zolağı */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <Link href="/results" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate hover:text-ink">
            <ArrowLeft size={13} /> Nəticələr
          </Link>
          <h2 className="mt-1 font-display text-3xl leading-tight font-bold tracking-tight">
            {p.firstName} {p.lastName}
          </h2>
          <p className="tnum mt-1 text-[12.5px] text-slate">
            Seans № {data.session.sessionNo} · {st?.label} · {a.source} · {data.session.createdAt.slice(0, 10)} ·{" "}
            {a.duration.toFixed(1)} s · {a.fs} Hz
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/report/${data.session.id}`} className="btn btn-primary">
            <FileText size={15} /> PDF hesabat
          </Link>
          <button onClick={() => window.print()} className="btn btn-ghost no-print">
            <Printer size={15} /> Çap
          </button>
        </div>
      </div>

      {/* Xəritə konsentrasiyası */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <span className="micro">2D topoqrafik istilik xəritələri · 10-20 sistemi</span>
          <span className="micro">Z-score · normativ baza</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {BANDS.map((b) => (
            <button
              key={b.key}
              onClick={() => setBand(b.key)}
              className={`border bg-sheet p-2 text-left transition-all ${
                band === b.key ? "border-ink shadow-[0_10px_30px_-22px_rgba(20,24,29,0.9)]" : "border-rule hover:border-slate-2"
              }`}
            >
              <div className="flex items-center justify-between px-1">
                <span className="flex items-center gap-1.5 text-[12px] font-bold">
                  <i className="h-2.5 w-2.5" style={{ background: b.color }} />
                  {b.label}
                </span>
                <span className="tnum text-[10px] text-slate">{b.range}</span>
              </div>
              <div className="mt-1 flex justify-center">
                <TopoMap size={186} values={a.channels.map((c) => c.bands[b.key].z)} labels={false} />
              </div>
              <div className="tnum mt-0.5 flex justify-between px-1 text-[10px]">
                <span className="text-slate">z ort.</span>
                <span
                  className="font-semibold"
                  style={{ color: Math.abs(a.global.bands[b.key].z) >= 1.5 ? "#C2410C" : "#17A673" }}
                >
                  {fmtZ(a.global.bands[b.key].z)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Seçilmiş xəritə + izahat */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="border border-rule bg-sheet p-5 lg:col-span-4">
          <div className="flex items-baseline justify-between">
            <span className="micro">
              Seçilmiş zolaq · {BANDS.find((b) => b.key === band)?.label}
            </span>
            <span className="tnum text-[11px] text-slate">{BANDS.find((b) => b.key === band)?.range}</span>
          </div>
          <div className="mt-2 flex justify-center">
            <TopoMap size={330} values={a.channels.map((c) => c.bands[band].z)} />
          </div>
          <ZLegend title="Kənarlaşma (Z-score)" />
          <p className="mt-3 text-[12.5px] leading-relaxed text-slate">
            {st?.summary}
          </p>
        </div>

        <div className="lg:col-span-8">
          {/* Rəngli zolaq cədvəli */}
          <div className="overflow-x-auto border border-rule bg-sheet">
            <div className="border-b border-rule px-4 py-2.5">
              <span className="micro">Kanal × Zolaq · mütləq güc (µV²) və Z-score</span>
            </div>
            <table className="w-full text-[12px]">
              <thead>
                <tr className="border-b border-rule">
                  <th className="micro px-3 py-2 text-left font-normal">Kanal</th>
                  {BANDS.map((b) => (
                    <th key={b.key} className="micro px-2 py-2 text-center font-normal">
                      {b.label} · z
                    </th>
                  ))}
                  <th className="micro px-3 py-2 text-right font-normal">T/B</th>
                </tr>
              </thead>
              <tbody>
                {a.channels.map((c) => (
                  <tr key={c.name} className="border-b border-rule-2 last:border-0 hover:bg-paper/50">
                    <td className="tnum px-3 py-1.5 font-bold">{c.name}</td>
                    {BANDS.map((b) => {
                      const s = c.bands[b.key];
                      const az = Math.abs(s.z);
                      const white = az >= 2.2;
                      return (
                        <td key={b.key} className="px-1.5 py-1">
                          <div
                            className="flex items-center justify-between gap-1 px-1.5 py-1"
                            style={{ background: zBg(s.z), color: white ? "#FFFDF8" : "#14181D" }}
                            title={`${c.name} · ${b.label}: ${fmt(s.abs, 1)} µV², z=${fmtZ(s.z)}`}
                          >
                            <span className="tnum text-[10.5px] opacity-80">{fmt(s.abs, 0)}</span>
                            <span className="tnum text-[11px] font-bold">{fmtZ(s.z)}</span>
                          </div>
                        </td>
                      );
                    })}
                    <td className="tnum px-3 py-1.5 text-right font-semibold">{fmt(c.tbr, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Problemli nahiyələr */}
          <div className="mt-4 border border-rule bg-sheet p-4">
            <div className="flex items-center justify-between">
              <span className="micro">Problemlü nahiyələr · korreksiya prioriteti</span>
              <span className="tnum text-[11px] text-slate">{a.problems.length} kənarlaşma</span>
            </div>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {a.problems.length === 0 && (
                <p className="text-[13px] text-ok">
                  Aktiv problemli nahiyə yoxdur — bütün 19 kanal üzrə göstəricilər norma intervalındadır ✓
                </p>
              )}
              {a.problems.slice(0, 12).map((pr, i) => {
                const b = BANDS.find((x) => x.key === pr.band)!;
                return (
                  <div
                    key={`${pr.channel}-${pr.band}-${i}`}
                    className="flex items-center gap-3 border px-3 py-2"
                    style={{ borderColor: `${pr.color}55`, background: `${pr.color}12` }}
                  >
                    <span className="tnum w-10 text-[12.5px] font-bold" style={{ color: pr.color }}>
                      {pr.channel}
                    </span>
                    <span className="text-[12px] font-semibold" style={{ color: b.color }}>
                      {b.label}
                    </span>
                    <span className="tnum ml-auto text-[12px] font-bold" style={{ color: pr.color }}>
                      {fmtZ(pr.z)}
                    </span>
                    <ZBar z={pr.z} width={72} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Dalğa formaları */}
      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <span className="micro">Kanal dalğa formaları (time-series)</span>
          <span className="tnum text-[10px] text-slate">{a.fs} Hz · 0.5–45 Hz · notch 50 Hz</span>
        </div>
        <TimeSeries channels={a.channels.map((c) => ({ name: c.name, trace: c.trace }))} />
      </section>

      {/* Spektr + koherensiya */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <PsdChart
            freqs={a.psd.freqs}
            avg={a.psd.avg}
            channel={a.psd.perChannel[a.channels.findIndex((c) => c.name === bandChannel(a, band))]}
            channelLabel={`${bandChannel(a, band)} · ${BANDS.find((b) => b.key === band)?.label}`}
          />
        </div>
        <div className="lg:col-span-5">
          <CoherenceGrid labels={a.coherence.labels} matrix={a.coherence.matrix} />
        </div>
      </section>

      {/* Korreksiya dinamikası */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {trend.length > 1 ? (
            <ProgressChart
              trend={trend}
              bands={BANDS.map((b) => ({ key: b.key, label: b.label, color: b.color }))}
            />
          ) : (
            <div className="flex h-56 items-center justify-center border border-rule bg-sheet text-center text-[13px] text-slate">
              Bu pasientdə hələ bir seans var.
              <br />
              10 seanslıq korreksiya dinamikası üçün yeni seanslar əlavə edin.
            </div>
          )}
        </div>
        <aside className="lg:col-span-4">
          <div className="border border-rule bg-sheet p-5">
            <span className="micro">Psixoloqun rəyi və tövsiyələri</span>
            <textarea
              rows={7}
              className="field mt-2 resize-none text-[13px]"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Seansın gedişi, davranış müşahidələri, ev tapşırıqları və növbəti seans üçün tövsiyə…"
            />
            <button onClick={saveNote} className="btn btn-primary mt-2 w-full justify-center">
              <Save size={15} /> {saved ? "Yadda saxlandı ✓" : "Rəyi saxla"}
            </button>
            <div className="mt-4 border-t border-rule pt-3 text-[12px] text-slate">
              <div className="micro mb-1">Ümumi</div>
              <p className="leading-relaxed">
                Teta/Beta nisbəti <b className="tnum text-ink">{fmt(a.global.tbr, 2)}</b> · Alfa zirvə{" "}
                <b className="tnum text-ink">{fmt(a.global.peakAlpha, 1)} Hz</b> · Ort. koherensiya{" "}
                <b className="tnum text-ink">{fmt(a.global.meanCoherence, 2)}</b> · Problemli nahiyə{" "}
                <b className="tnum text-ink">{a.problems.length}</b>
              </p>
            </div>
          </div>
        </aside>
      </section>

      <div className="flex items-center gap-2 border-t border-rule pt-4 text-[12px] text-slate">
        <Waves size={14} className="text-breath" />
        Filtr: {a.quality.bandpass} bandpass · {a.quality.notch} Hz notch · FFT (Hann) · Welch koherensiya
      </div>
    </div>
  );
}

function bandChannel(a: AnalysisResult, band: BandKey): string {
  const worst = a.problems.find((p) => p.band === band);
  if (worst) return worst.channel;
  return "Cz";
}
