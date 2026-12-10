"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { ArrowLeft, FileText, Map, Plus } from "lucide-react";
import { ProgressChart, SevChip } from "@/components/viz";
import type { AnalysisResult, BandKey, StateKey } from "@/lib/eeg";

interface Patient {
  id: number;
  firstName: string;
  lastName: string;
  age: number;
  gender: string;
  examDate: string;
  complaint: string;
  psychologist: string;
}
interface SessionRow {
  id: number;
  sessionNo: number;
  state: StateKey;
  source: string;
  createdAt: string;
  analysis: AnalysisResult;
}

export default function PatientDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [rows, setRows] = useState<SessionRow[]>([]);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/patients/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setPatient(d.patient);
        setRows(d.sessions);
        setNote(d.patient?.complaint ?? "");
      })
      .catch(() => setErr("Pasient tapılmadı."));
  }, [id]);

  useEffect(load, [load]);

  const trend = rows
    .slice()
    .sort((a, b) => a.sessionNo - b.sessionNo)
    .map((s) => {
      const bands = {} as Record<BandKey, number>;
      let worst = 0;
      for (const k of Object.keys(s.analysis.global.bands) as BandKey[]) {
        const z = s.analysis.global.bands[k].z;
        bands[k] = Math.round(z * 100) / 100;
        worst = Math.max(worst, Math.abs(z));
      }
      return { sessionNo: s.sessionNo, bands, worst: Math.round(worst * 100) / 100, problemCount: s.analysis.problems.length, date: s.createdAt.slice(0, 10) };
    });

  const bandDefs = trend.length
    ? Object.entries(rows[0].analysis.global.bands).map(([k, v]) => ({ key: k as BandKey, label: k, color: "" }))
    : [];
  const colors: Record<BandKey, string> = {
    delta: "#4C5FD5",
    theta: "#2E9BE0",
    alpha: "#17A673",
    beta: "#E8A33D",
    gamma: "#D64C9E",
  };
  const legend = (["delta", "theta", "alpha", "beta", "gamma"] as BandKey[]).map((k) => ({
    key: k,
    label: { delta: "Delta", theta: "Teta", alpha: "Alfa", beta: "Beta", gamma: "Qamma" }[k],
    color: colors[k],
  }));
  void bandDefs;

  async function saveNote() {
    await fetch(`/api/patients/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ complaint: note }),
    }).catch(() => {});
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (err) return <p className="text-slate">{err}</p>;
  if (!patient) return <p className="text-slate">Yüklənir…</p>;

  const first = trend[0];
  const last = trend[trend.length - 1];
  const improved = first && last && last.worst < first.worst;
  const lastSession = rows.slice().sort((a, b) => b.sessionNo - a.sessionNo)[0];

  return (
    <div className="space-y-6">
      <Link href="/patients" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate hover:text-ink">
        <ArrowLeft size={14} /> Pasientlər
      </Link>

      {/* Anket */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="border border-rule bg-sheet p-6 lg:col-span-7">
          <span className="micro">Pasient anketi</span>
          <h2 className="mt-1 font-display text-3xl leading-tight font-bold tracking-tight">
            {patient.firstName} {patient.lastName}
          </h2>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[13.5px] sm:grid-cols-3">
            {[
              ["Yaş", `${patient.age}`],
              ["Cins", patient.gender],
              ["Müayinə tarixi", patient.examDate],
              ["Psixoloq", patient.psychologist || "—"],
              ["Seans sayı", `${rows.length}`],
              ["Son seans", last ? `№ ${last.sessionNo}` : "—"],
            ].map(([k, v]) => (
              <div key={k} className="border-t border-rule-2 pt-2">
                <dt className="micro">{k}</dt>
                <dd className="tnum mt-0.5 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 border-t border-rule pt-4">
            <div className="micro">İlkin şikayət / qeyd</div>
            <p className="mt-1.5 text-[14px] leading-relaxed text-slate">{patient.complaint || "—"}</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 border-t border-rule pt-4">
            <Link href={`/analyze?patient=${patient.id}`} className="btn btn-primary">
              <Plus size={15} /> Yeni seans / simulyasiya
            </Link>
            {lastSession && (
              <Link href={`/report/${lastSession.id}`} className="btn btn-ghost">
                <FileText size={15} /> Son seansın hesabatı
              </Link>
            )}
            {lastSession && (
              <Link href={`/results/${lastSession.id}`} className="btn btn-ghost">
                <Map size={15} /> Xəritələr
              </Link>
            )}
          </div>
        </div>

        {/* Seans tarixçəsi */}
        <div className="border border-rule bg-sheet lg:col-span-5">
          <div className="border-b border-rule px-5 py-3">
            <span className="micro">Seans tarixçəsi · müqayisə</span>
          </div>
          <ul className="max-h-[420px] divide-y divide-[#EBE6DA] overflow-y-auto">
            {rows.length === 0 && <li className="px-5 py-8 text-center text-slate">Seans yoxdur.</li>}
            {rows
              .slice()
              .sort((a, b) => b.sessionNo - a.sessionNo)
              .map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="tnum w-14 shrink-0 text-[13px] font-bold">№ {s.sessionNo}</span>
                  <span className="w-24 shrink-0 truncate text-[12.5px] text-slate">
                    {s.analysis.source}
                  </span>
                  <span className="tnum shrink-0 text-[11.5px] text-slate-2">{s.createdAt.slice(0, 10)}</span>
                  <span className="ml-auto flex items-center gap-2">
                    <SevChip z={s.analysis.global.bands.theta.z} />
                    <Link href={`/results/${s.id}`} className="text-[12px] font-semibold text-breath hover:underline">
                      aç →
                    </Link>
                  </span>
                </li>
              ))}
          </ul>
        </div>
      </section>

      {/* Korreksiya */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {trend.length > 1 ? (
            <ProgressChart trend={trend} bands={legend} />
          ) : (
            <div className="flex h-56 items-center justify-center border border-rule bg-sheet text-sm text-slate">
              Müqayisə üçün ən azı 2 seans lazımdır.
            </div>
          )}
        </div>
        <aside className="lg:col-span-4">
          <div className="border border-rule bg-sheet p-5">
            <span className="micro">Korreksiya xülasəsi</span>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate">
              {improved ? (
                <>
                  Seans {first.sessionNo} → {last.sessionNo}: ən kənar Z-score{" "}
                  <b className="tnum text-ok">{first.worst.toFixed(2)}</b> →{" "}
                  <b className="tnum text-ok">{last.worst.toFixed(2)}</b>. Problemli nahiyələrin sayı{" "}
                  <b className="tnum">{first.problemCount}</b> → <b className="tnum">{last.problemCount}</b>.
                </>
              ) : trend.length > 1 ? (
                <>Dinamika qeydə alınıb; ilk və son seans arasında əhəmiyyətli fərq yoxdur.</>
              ) : (
                <>Bu pasient üçün hələ bir seans qeydə alınıb.</>
              )}
            </p>
            <div className="mt-4 border-t border-rule pt-4">
              <div className="micro mb-2">Psixoloqun qeydi</div>
              <textarea
                rows={4}
                className="field resize-none"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="İlkin şikayət və müşahidələr…"
              />
              <button onClick={saveNote} className="btn btn-ghost mt-2 w-full justify-center">
                {saved ? "Yadda saxlandı ✓" : "Qeydi saxla"}
              </button>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
