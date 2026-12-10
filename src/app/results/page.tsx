"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FileText, Map } from "lucide-react";

interface Row {
  id: number;
  sessionNo: number;
  stateLabel: string;
  source: string;
  date: string;
  patient: string;
  patientId: number;
  problems: number;
  worstZ: number;
  worstBand: string;
  worstColor: string;
  tbr: number;
}

export default function ResultsIndex() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then(setRows)
      .catch(() => setRows([]));
  }, []);

  const filtered = (rows ?? []).filter((r) =>
    `${r.patient} ${r.stateLabel} ${r.source}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="micro">Bütün seanslar · 19 kanal</span>
          <h2 className="font-display text-3xl font-bold tracking-tight">Nəticələr və Xəritələr</h2>
        </div>
        <input className="field w-64" placeholder="Pasient / vəziyyət axtar…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="overflow-x-auto border border-rule bg-sheet">
        <table className="w-full text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-rule">
              <th className="micro px-5 py-2.5 font-normal">Seans</th>
              <th className="micro px-5 py-2.5 font-normal">Pasient</th>
              <th className="micro px-5 py-2.5 font-normal">Vəziyyət</th>
              <th className="micro px-5 py-2.5 font-normal">Mənbə</th>
              <th className="micro px-5 py-2.5 font-normal">Tarix</th>
              <th className="micro px-5 py-2.5 font-normal">Ən kənar z</th>
              <th className="micro px-5 py-2.5 font-normal">T/B</th>
              <th className="micro px-5 py-2.5 font-normal">Problem</th>
              <th className="px-5 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {!rows && (
              <tr>
                <td colSpan={9} className="px-5 py-10 text-center text-slate">
                  Yüklənir…
                </td>
              </tr>
            )}
            {rows && filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="px-5 py-10 text-center text-slate">
                  Seans tapılmadı.
                </td>
              </tr>
            )}
            {filtered.map((r) => (
              <tr key={r.id} className="border-b border-rule-2 last:border-0 hover:bg-paper/60">
                <td className="tnum px-5 py-3 font-bold">№ {r.sessionNo}</td>
                <td className="px-5 py-3">
                  <Link href={`/patients/${r.patientId}`} className="font-semibold hover:text-breath hover:underline">
                    {r.patient}
                  </Link>
                </td>
                <td className="px-5 py-3 text-slate">{r.stateLabel}</td>
                <td className="px-5 py-3 text-[12px] text-slate">{r.source}</td>
                <td className="tnum px-5 py-3 text-slate">{r.date}</td>
                <td className="px-5 py-3">
                  <span className="tnum font-semibold" style={{ color: r.worstColor }}>
                    {r.worstZ.toFixed(2)}
                  </span>{" "}
                  <span className="text-[11px] text-slate">({r.worstBand})</span>
                </td>
                <td className="tnum px-5 py-3 text-slate">{r.tbr.toFixed(2)}</td>
                <td className="px-5 py-3">
                  {r.problems === 0 ? (
                    <span className="text-[11.5px] font-semibold text-ok">yoxdur ✓</span>
                  ) : (
                    <span className="tnum text-[11.5px] font-semibold text-alert">{r.problems}</span>
                  )}
                </td>
                <td className="px-5 py-3 text-right whitespace-nowrap">
                  <Link href={`/results/${r.id}`} className="mr-3 text-[12px] font-semibold text-breath hover:underline">
                    <Map size={12} className="mr-1 inline" />
                    Xəritə
                  </Link>
                  <Link href={`/report/${r.id}`} className="text-[12px] font-semibold hover:text-breath hover:underline">
                    <FileText size={12} className="mr-1 inline" />
                    Hesabat
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
