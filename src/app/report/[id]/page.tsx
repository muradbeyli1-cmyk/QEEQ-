"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowLeft, Printer, FileDown } from "lucide-react";
import { TopoMap, PsdChart } from "@/components/viz";
import { BANDS, STATE_MAP, fmt, fmtZ, bandColorOf, type AnalysisResult } from "@/lib/eeg";
import { CENTER, bandExplanation, problemRows, recommendationText, summaryText } from "@/lib/report";

interface Payload {
  session: {
    id: number;
    sessionNo: number;
    state: string;
    source: string;
    psychologist?: string;
    psychologistNote: string;
    createdAt: string;
    analysis: AnalysisResult;
    patientId: number;
  };
  patient: {
    firstName: string;
    lastName: string;
    age: number;
    gender: string;
    examDate: string;
    psychologist: string;
    complaint: string;
  };
}

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<Payload | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch(`/api/sessions/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setErr("Hesabat yüklənmədi."));
  }, [id]);

  if (err) return <p className="text-alert">{err}</p>;
  if (!data) return <p className="text-slate">Hesabat hazırlanır…</p>;

  const a = data.session.analysis;
  const p = data.patient;
  const st = STATE_MAP[a.state];
  const dateStr = data.session.createdAt.slice(0, 10);
  const psychologist =
    (data.session as { psychologist?: string }).psychologist || p.psychologist || "—";

  return (
    <div className="page-print">
      {/* Alət paneli */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/results/${data.session.id}`}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate hover:text-ink"
        >
          <ArrowLeft size={14} /> Xəritələrə qayıt
        </Link>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="btn btn-ghost">
            <Printer size={15} /> Çap / PDF
          </button>
          <button onClick={() => window.print()} className="btn btn-primary">
            <FileDown size={15} /> PDF kimi yüklə
          </button>
        </div>
      </div>

      {/* A4 vərəq */}
      <div className="overflow-x-auto pb-8">
      <article className="sheet-a4 mx-auto print-plain">
        {/* HEADER */}
        <header className="border-b-2 border-ink pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="text-breath">
                <svg width="42" height="42" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                  <path
                    d="M20 3.2c8.7 0 15.7 6.5 15.7 14.8 0 5.2-2.6 8.6-5.3 11.3-1.4 1.4-2.2 2.5-2.4 4.3-.2 1.7-1.2 2.9-3.2 2.9h-6.6c-2 0-3-1.2-3.2-2.9-.2-1.8-1-2.9-2.4-4.3C7.1 26.6 4.3 23.2 4.3 18 4.3 9.7 11.3 3.2 20 3.2Z"
                    stroke="currentColor"
                    strokeWidth="2.1"
                  />
                  <path
                    d="M8.6 19.2c2.3 0 2.8-6.1 5.2-6.1 2.3 0 2.8 9.5 5.2 9.5 2.3 0 2.8-6.7 5.2-6.7 1.5 0 2.4 2.1 3.2 3.1"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <div>
                <h1 className="font-display text-[20px] leading-none font-bold tracking-tight">
                  {CENTER.name}
                </h1>
                <p className="mt-1.5 text-[12.5px] font-semibold text-breath">{CENTER.subtitle}</p>
                <p className="micro mt-1">{CENTER.address}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="micro">Hesabat №</div>
              <div className="tnum text-[15px] font-bold">
                QEEG-{String(data.session.id).padStart(5, "0")}
              </div>
              <div className="tnum mt-1 text-[11px] text-slate">Seans ID: {data.session.id}</div>
              <div className="tnum text-[11px] text-slate">Tarix: {dateStr}</div>
            </div>
          </div>
        </header>

        {/* PASIENT ANKETİ */}
        <section className="mt-4">
          <div className="micro mb-1.5 border-b border-rule pb-1">Pasient anketi</div>
          <dl className="grid grid-cols-4 gap-x-4 gap-y-1.5 text-[12px]">
            {[
              ["Ad", p.firstName],
              ["Soyad", p.lastName],
              ["Yaş", String(p.age)],
              ["Cins", p.gender],
              ["Müayinə tarixi", p.examDate],
              ["Seans №", String(data.session.sessionNo)],
              ["Vəziyyət", st?.label ?? a.state],
              ["Psixoloq", psychologist],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-dotted border-rule py-0.5">
                <dt className="text-slate">{k}</dt>
                <dd className="tnum font-semibold">{v}</dd>
              </div>
            ))}
            <div className="col-span-4 flex gap-3 pt-1">
              <span className="shrink-0 text-slate">İlkin şikayət:</span>
              <span className="text-ink">{p.complaint || "—"}</span>
            </div>
          </dl>
        </section>

        {/* RƏQƏMSAL CƏDVƏL */}
        <section className="mt-4">
          <div className="micro mb-1.5 border-b border-rule pb-1">
            Zolaq gücünün rəqəmsal göstəriciləri · mütləq (µV²), nisbi (%) və Z-score
          </div>
          <table className="w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-[#F1ECE1]">
                <th className="border border-rule px-2 py-1 text-left">Zolaq</th>
                <th className="border border-rule px-2 py-1">Tezlik</th>
                <th className="border border-rule px-2 py-1">Mütləq güc</th>
                <th className="border border-rule px-2 py-1">Nisbi güc</th>
                <th className="border border-rule px-2 py-1">Z-score</th>
                <th className="border border-rule px-2 py-1">Qiymət</th>
              </tr>
            </thead>
            <tbody>
              {BANDS.map((b) => {
                const s = a.global.bands[b.key];
                const c = bandColorOf(s.z);
                return (
                  <tr key={b.key}>
                    <td className="border border-rule px-2 py-1">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <i className="h-2.5 w-2.5" style={{ background: b.color }} />
                        {b.label}
                      </span>
                    </td>
                    <td className="tnum border border-rule px-2 py-1 text-center">{b.range}</td>
                    <td className="tnum border border-rule px-2 py-1 text-right">{fmt(s.abs, 1)}</td>
                    <td className="tnum border border-rule px-2 py-1 text-right">{fmt(s.rel * 100, 1)}%</td>
                    <td
                      className="tnum border border-rule px-2 py-1 text-center font-bold"
                      style={{ background: `${c}22`, color: c }}
                    >
                      {fmtZ(s.z)}
                    </td>
                    <td className="border border-rule px-2 py-1 text-center" style={{ color: c }}>
                      {Math.abs(s.z) < 1.5 ? "norma" : Math.abs(s.z) < 2.5 ? "orta kənarlaşma" : "problemli"}
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-[#F1ECE1]">
                <td className="border border-rule px-2 py-1 font-bold" colSpan={2}>
                  Teta / Beta nisbəti
                </td>
                <td className="tnum border border-rule px-2 py-1 text-center font-bold" colSpan={3}>
                  {fmt(a.global.tbr, 2)} <span className="font-normal text-slate">(norma 1.5–4.5)</span>
                </td>
                <td
                  className="border border-rule px-2 py-1 text-center font-semibold"
                  style={{ color: a.global.tbr > 4.5 ? "#C2410C" : "#17A673" }}
                >
                  {a.global.tbr > 4.5 ? "yüksək" : a.global.tbr < 1.2 ? "alçaq" : "norma"}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* XƏRİTƏLƏR */}
        <section className="mt-4">
          <div className="micro mb-1.5 border-b border-rule pb-1">
            2D topoqrafik beyin xəritələri · 19 kanal · Z-score
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            {BANDS.map((b) => (
              <div key={b.key} className="text-center">
                <TopoMap size={132} values={a.channels.map((c) => c.bands[b.key].z)} labels={false} />
                <div className="mt-0.5 text-[10px] font-bold" style={{ color: b.color }}>
                  {b.label}
                </div>
                <div className="tnum text-[9.5px] text-slate">
                  z {fmtZ(a.global.bands[b.key].z)}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="micro">Skala</span>
            <div
              className="h-2 flex-1"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgb(23,65,168), rgb(62,123,224), rgb(214,226,240), rgb(244,239,227), rgb(246,224,196), rgb(232,138,61), rgb(194,65,12))",
              }}
            />
            <span className="tnum text-[9.5px] text-slate">−3.5 · norma · +3.5</span>
          </div>
        </section>

        {/* SPEKTR */}
        <section className="mt-4">
          <div className="micro mb-1.5 border-b border-rule pb-1">
            Tezlik spektri (PSD) · 19 kanalın ortalaması
          </div>
          <PsdChart freqs={a.psd.freqs} avg={a.psd.avg} />
        </section>

        {/* PROBLEMLİ NƏHİYƏLƏR */}
        <section className="mt-4">
          <div className="micro mb-1.5 border-b border-rule pb-1">
            Problemlü nahiyələr və korreksiya prioriteti
          </div>
          {problemRows(a).length === 0 ? (
            <p className="text-[11.5px] text-ok">
              Aktiv problemli nahiyə aşkarlanmamışdır — bütün göstəricilər normativ interval daxilindədir.
            </p>
          ) : (
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#F1ECE1]">
                  <th className="border border-rule px-2 py-1 text-left">Kanal</th>
                  <th className="border border-rule px-2 py-1">Zolaq</th>
                  <th className="border border-rule px-2 py-1">Z-score</th>
                  <th className="border border-rule px-2 py-1">Dərəcə</th>
                  <th className="border border-rule px-2 py-1 text-left">Qeyd</th>
                </tr>
              </thead>
              <tbody>
                {problemRows(a).map((r, i) => (
                  <tr key={`${r.channel}-${r.band}-${i}`}>
                    <td className="border border-rule px-2 py-1 font-bold">{r.channel}</td>
                    <td className="border border-rule px-2 py-1 text-center" style={{ color: BANDS.find((b) => b.key === r.band)?.color }}>
                      {r.bandLabel}
                    </td>
                    <td
                      className="tnum border border-rule px-2 py-1 text-center font-bold"
                      style={{ background: `${r.color}22`, color: r.color }}
                    >
                      {fmtZ(r.z)}
                    </td>
                    <td className="border border-rule px-2 py-1 text-center" style={{ color: r.color }}>
                      {r.severity}
                    </td>
                    <td className="border border-rule px-2 py-1">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* İZAHAT */}
        <section className="mt-4">
          <div className="micro mb-1.5 border-b border-rule pb-1">
            Neyro-psixoloji texniki izahat · avtomatik generasiya
          </div>
          <p className="text-[11.5px] leading-[1.55] text-ink">{summaryText(a, p.age)}</p>
          <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 xl:grid-cols-2">
            {BANDS.map((b) => {
              const s = a.global.bands[b.key];
              const ex = bandExplanation(b.key, s.z, a.state, "qlobal");
              return (
                <div key={b.key} className="border-l-2 pl-2" style={{ borderColor: b.color }}>
                  <div className="text-[11px] font-bold" style={{ color: b.color }}>
                    {ex.title}
                  </div>
                  <p className="text-[10.8px] leading-[1.5] text-slate">{ex.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* PSİXOLOQUN RƏYİ */}
        <section className="mt-4">
          <div className="micro mb-1.5 border-b border-rule pb-1">Psixoloqun rəyi və tövsiyələri</div>
          <div className="min-h-[52px] border border-rule bg-[#FBF9F3] p-2 text-[11.5px] leading-[1.55]">
            {data.session.psychologistNote?.trim() || recommendationText(a)}
          </div>
        </section>

        {/* İMZALAR */}
        <footer className="mt-5 border-t-2 border-ink pt-3">
          <div className="grid grid-cols-2 gap-6 text-[11.5px]">
            <div>
              <div className="flex justify-between border-b border-dotted border-rule py-1">
                <span className="text-slate">Müəssisə</span>
                <span className="font-bold">İkinci Nəfəs Psixologiya Mərkəzi</span>
              </div>
              <div className="flex justify-between border-b border-dotted border-rule py-1">
                <span className="text-slate">Psixoloq</span>
                <span className="tnum font-bold">{psychologist}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate">Hesabat tarixi</span>
                <span className="tnum font-bold">{dateStr}</span>
              </div>
            </div>
            <div className="flex flex-col justify-end">
              <div className="text-[11.5px]">İmza və Möhür yeri:</div>
              <div className="mt-6 border-b border-ink" />
              <div className="mt-1 text-[9.5px] text-slate">
                ________________________ · möhür
              </div>
            </div>
          </div>
          <p className="mt-3 border-t border-rule pt-2 text-[9.5px] leading-snug text-slate">
            <b className="text-ink">Hüquqi qeyd:</b> {CENTER.legal}
          </p>
          <p className="micro mt-1 text-center">
            {CENTER.name} · {CENTER.subtitle}
          </p>
        </footer>
      </article>
      </div>
    </div>
  );
}
