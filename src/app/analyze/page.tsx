"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Cpu, Upload, Save, Loader2, TriangleAlert } from "lucide-react";
import { TopoMap, ZLegend, SevChip } from "@/components/viz";
import { BANDS, STATES, analyze, simulate, fmt, fmtZ, type AnalysisResult, type BandKey, type StateKey } from "@/lib/eeg";
import { parseCSV, parseEDF } from "@/lib/edf";

interface Patient {
  id: number;
  firstName: string;
  lastName: string;
  age: number;
  psychologist: string;
}

function AnalyzeInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientId, setPatientId] = useState(Number(params.get("patient")) || 0);
  const [state, setState] = useState<StateKey>("adhd");
  const [sessionNo, setSessionNo] = useState(1);
  const [mode, setMode] = useState<"sim" | "file">("sim");
  const [fileName, setFileName] = useState("");
  const [fileData, setFileData] = useState<{ data: Float64Array[]; fs: number } | null>(null);
  const [psychologist, setPsychologist] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<AnalysisResult | null>(null);
  const [band, setBand] = useState<BandKey>("theta");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/patients")
      .then((r) => r.json())
      .then((rows: Patient[]) => {
        setPatients(rows);
        setPatientId((prev) => prev || rows[0]?.id || 0);
      })
      .catch(() => setErr("Pasient bazası yüklənmədi."));
  }, []);

  const patient = useMemo(() => patients.find((p) => p.id === patientId), [patients, patientId]);

  useEffect(() => {
    if (patient?.psychologist && !psychologist) setPsychologist(patient.psychologist);
  }, [patient, psychologist]);

  async function onFile(file: File) {
    setErr("");
    setFileName(file.name);
    try {
      const parsed = file.name.toLowerCase().endsWith(".edf")
        ? parseEDF(await file.arrayBuffer())
        : parseCSV(await file.text());
      const limit = Math.round(parsed.fs * 16);
      const data = parsed.data.map((d) => d.slice(0, limit));
      if (data[0].length < 512) throw new Error("Siqnal çox qısadır (min 2.5 saniyə).");
      setFileData({ data, fs: parsed.fs });
      setMode("file");
      setPreview(null);
    } catch (e) {
      setFileData(null);
      setErr(e instanceof Error ? e.message : "Fayl oxunmadı.");
    }
  }

  const run = useCallback(() => {
    setBusy(true);
    setErr("");
    setSaved(false);
    window.setTimeout(() => {
      try {
        const meta = { source: mode === "sim" ? "Daxili EEG simulyatoru" : fileName, state, sessionNo };
        if (mode === "file" && !fileData) throw new Error("Əvvəlcə düzgün .edf və ya .csv faylı yükləyin.");
        const res =
          mode === "sim"
            ? simulate({ state, sessionNo, seed: 424242 + sessionNo * 7717, source: meta.source }).analysis
            : analyze(fileData!.data, fileData!.fs, meta);
        setPreview(res);
        const worst = [...BANDS].sort(
          (a, b) => Math.abs(res.global.bands[b.key].z) - Math.abs(res.global.bands[a.key].z),
        )[0];
        setBand(worst.key);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Analiz zamanı xəta.");
      } finally {
        setBusy(false);
      }
    }, 30);
  }, [mode, fileData, fileName, state, sessionNo]);

  async function save() {
    if (!preview || !patientId) return;
    setBusy(true);
    try {
      const r = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          state,
          sessionNo,
          psychologist,
          psychologistNote: note,
          analysis: preview,
        }),
      });
      if (!r.ok) throw new Error();
      const row = await r.json();
      router.push(`/results/${row.id}`);
    } catch {
      setErr("Seans yadda saxlanmadı.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="micro">Simulyator · .edf / .csv · 19 kanal 10-20</span>
        <h2 className="font-display text-3xl font-bold tracking-tight">Yeni Analiz</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* ——— İdarəetmə ——— */}
        <section className="space-y-5 lg:col-span-5">
          <div className="border border-rule bg-sheet p-5">
            <span className="micro">1 · Pasient</span>
            <select
              className="field mt-2"
              value={patientId}
              onChange={(e) => setPatientId(Number(e.target.value))}
            >
              {patients.length === 0 && <option value={0}>Pasient yoxdur</option>}
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} · {p.age} yaş
                </option>
              ))}
            </select>
            {patients.length === 0 && (
              <Link href="/patients" className="mt-2 inline-block text-[12.5px] font-semibold text-breath hover:underline">
                + Pasient qeydiyyatı
              </Link>
            )}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label>
                <span className="micro">Psixoloq</span>
                <input
                  className="field mt-1"
                  value={psychologist}
                  onChange={(e) => setPsychologist(e.target.value)}
                  placeholder="Ad, Soyad"
                />
              </label>
              <label>
                <span className="micro">Seans № (1–10)</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="field tnum mt-1"
                  value={sessionNo}
                  onChange={(e) => setSessionNo(Math.min(10, Math.max(1, Number(e.target.value))))}
                />
              </label>
            </div>
            <p className="mt-2 text-[11.5px] leading-snug text-slate">
              Seans №1 tam kənarlaşma, <b className="text-ok">№10 tam korreksiya</b> göstərir —
              problemli nahiyələrin z-skoru norma intervalına enir.
            </p>
          </div>

          <div className="border border-rule bg-sheet p-5">
            <span className="micro">2 · Mənbə</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                onClick={() => setMode("sim")}
                className={`flex items-center justify-center gap-2 border px-3 py-2.5 text-[12.5px] font-semibold transition-colors ${
                  mode === "sim" ? "border-breath bg-breath/10 text-breath" : "border-rule text-slate hover:border-ink"
                }`}
              >
                <Cpu size={14} /> Daxili simulyator
              </button>
              <label
                className={`flex cursor-pointer items-center justify-center gap-2 border px-3 py-2.5 text-[12.5px] font-semibold transition-colors ${
                  mode === "file" ? "border-breath bg-breath/10 text-breath" : "border-rule text-slate hover:border-ink"
                }`}
              >
                <Upload size={14} /> Fayl yüklə
                <input
                  type="file"
                  accept=".edf,.csv"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
                />
              </label>
            </div>
            {fileName && (
              <p className="tnum mt-2 text-[11.5px] text-slate">
                {fileName} · {fileData ? `${fileData.fs} Hz · ${fileData.data.length} kanal ✓` : "oxunmayıb"}
              </p>
            )}
          </div>

          <div className="border border-rule bg-sheet p-5">
            <span className="micro">3 · Klinik vəziyyət (simulyasiya / izahat)</span>
            <div className="mt-2 space-y-2">
              {STATES.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setState(s.key)}
                  className={`block w-full border px-3.5 py-3 text-left transition-colors ${
                    state === s.key ? "border-ink bg-paper" : "border-rule hover:border-slate-2"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold">{s.label}</span>
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        background:
                          s.key === "normal"
                            ? "#17A673"
                            : s.key === "stress"
                              ? "#C2410C"
                              : s.key === "adhd"
                                ? "#E8A33D"
                                : "#4C5FD5",
                      }}
                    />
                  </div>
                  <p className="mt-1 text-[11.5px] leading-snug text-slate">{s.summary}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="border border-rule bg-sheet p-5">
            <span className="micro">4 · Psixoloqun rəyi və tövsiyələri</span>
            <textarea
              rows={4}
              className="field mt-2 resize-none"
              placeholder="Klinik müşahidə, seans üzrə rəy və ev tapşırıqları…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button onClick={run} disabled={busy || !patientId} className="btn btn-primary">
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Cpu size={15} />}
              {preview ? "Yenidən analiz et" : "Analizi apar"}
            </button>
            <button onClick={save} disabled={busy || !preview} className="btn btn-ghost disabled:opacity-40">
              <Save size={15} /> Nəticəni yadda saxla
            </button>
          </div>

          {err && (
            <p className="flex items-start gap-2 border border-alert/40 bg-alert/10 px-3 py-2 text-[12.5px] text-alert">
              <TriangleAlert size={14} className="mt-0.5 shrink-0" /> {err}
            </p>
          )}
        </section>

        {/* ——— Önizləmə ——— */}
        <section className="lg:col-span-7">
          {!preview ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center border border-rule bg-sheet p-8 text-center">
              <img src="images/trace.jpg" alt="" className="mb-5 h-40 w-full max-w-md object-cover opacity-70 grayscale-[0.35]" />
              <h3 className="font-display text-xl font-bold">Analiz gözlənilir</h3>
              <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-slate">
                Simulyator 19 kanallı realistik EEG siqnalı generasiya edəcək: filtrasiya → FFT →
                Z-score → topoqrafik xəritə. və ya hazır <span className="tnum">.edf</span> /{" "}
                <span className="tnum">.csv</span> faylını yükləyin.
              </p>
            </div>
          ) : (
            <div className="space-y-4 rise">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="border border-rule bg-sheet p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="micro">Xəritə · {BANDS.find((b) => b.key === band)?.label}</span>
                    <span className="tnum text-[10px] text-slate">{preview.source}</span>
                  </div>
                  <div className="mt-1 flex justify-center">
                    <TopoMap
                      size={300}
                      values={preview.channels.map((c) => c.bands[band].z)}
                    />
                  </div>
                  <ZLegend />
                </div>

                <div className="border border-rule bg-sheet p-4">
                  <span className="micro">Qlobal zolaq göstəriciləri</span>
                  <table className="mt-2 w-full text-[12.5px]">
                    <thead>
                      <tr className="border-b border-rule-2">
                        <th className="micro py-1 text-left font-normal">Zolaq</th>
                        <th className="micro py-1 text-right font-normal">µV²</th>
                        <th className="micro py-1 text-right font-normal">Nisbi</th>
                        <th className="micro py-1 text-right font-normal">Z</th>
                      </tr>
                    </thead>
                    <tbody>
                      {BANDS.map((b) => {
                        const s = preview.global.bands[b.key];
                        return (
                          <tr key={b.key} className="border-b border-rule-2 last:border-0">
                            <td className="py-1.5">
                              <span className="flex items-center gap-2 font-semibold">
                                <i className="h-2.5 w-2.5" style={{ background: b.color }} />
                                {b.label}
                              </span>
                            </td>
                            <td className="tnum py-1.5 text-right">{fmt(s.abs, 1)}</td>
                            <td className="tnum py-1.5 text-right">{fmt(s.rel * 100, 1)}%</td>
                            <td className="tnum py-1.5 text-right font-semibold" style={{ color: Math.abs(s.z) >= 1.5 ? "#C2410C" : "#17A673" }}>
                              {fmtZ(s.z)}
                            </td>
                          </tr>
                        );
                      })}
                      <tr>
                        <td className="py-2 font-semibold">Teta/Beta</td>
                        <td className="tnum py-2 text-right" colSpan={2}>
                          {fmt(preview.global.tbr, 2)}
                        </td>
                        <td className="py-2 text-right text-[11px] text-slate">norma 1.5–4.5</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border border-rule bg-sheet p-4">
                <div className="flex items-center justify-between">
                  <span className="micro">Problemlü nahiyələr · rəng kodu</span>
                  <span className="tnum text-[11px] text-slate">
                    {preview.problems.length} kənarlaşma · koherensiya {fmt(preview.global.meanCoherence, 2)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {preview.problems.length === 0 && (
                    <span className="text-[12.5px] text-ok">Bütün göstəricilər norma daxilindədir ✓</span>
                  )}
                  {preview.problems.slice(0, 20).map((p, i) => (
                    <span
                      key={`${p.channel}-${p.band}-${i}`}
                      className="tnum px-2 py-1 text-[11px] font-semibold"
                      style={{ background: `${p.color}1a`, color: p.color, border: `1px solid ${p.color}55` }}
                    >
                      {p.channel} · {BANDS.find((b) => b.key === p.band)?.label} {fmtZ(p.z)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="micro">Zolaq seçin:</span>
                {BANDS.map((b) => (
                  <button
                    key={b.key}
                    onClick={() => setBand(b.key)}
                    className={`border px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                      band === b.key ? "border-ink bg-ink text-paper" : "border-rule text-slate hover:border-ink"
                    }`}
                    style={band === b.key ? { background: b.color, borderColor: b.color } : undefined}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {preview.problems.slice(0, 6).map((p, i) => (
                  <SevChip key={i} z={p.z} />
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AnalyzePage() {
  return (
    <Suspense fallback={<p className="text-slate">Yüklənir…</p>}>
      <AnalyzeInner />
    </Suspense>
  );
}
