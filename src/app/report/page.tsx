"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FileText } from "lucide-react";

interface Row {
  id: number;
  sessionNo: number;
  stateLabel: string;
  date: string;
  patient: string;
  patientId: number;
  problems: number;
  worstZ: number;
  worstBand: string;
}

export default function ReportIndex() {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then(setRows)
      .catch(() => setRows([]));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <span className="micro">Rəsmi hesabat · A4 · Azərbaycan dili</span>
        <h2 className="font-display text-3xl font-bold tracking-tight">Detallı PDF Hesabat</h2>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-slate">
          Hesabat mərkəzin rəsmi başlığı, pasient anketi, beş zolaq üzrə rəqəmsal cədvəl, 2D beyin
          xəritələri, tezlik spektri, avtomatik neyro-psixoloji izahat, psixoloqun rəyi, imza/möhür
          yeri və hüquqi qeyd ilə A4 formatında hazırlanır.
        </p>
      </div>

      <div className="overflow-x-auto border border-rule bg-sheet">
        <table className="w-full text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-rule">
              <th className="micro px-5 py-2.5 font-normal">Seans</th>
              <th className="micro px-5 py-2.5 font-normal">Pasient</th>
              <th className="micro px-5 py-2.5 font-normal">Vəziyyət</th>
              <th className="micro px-5 py-2.5 font-normal">Tarix</th>
              <th className="micro px-5 py-2.5 font-normal">Ən kənar z</th>
              <th className="px-5 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {!rows && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-slate">
                  Yüklənir…
                </td>
              </tr>
            )}
            {rows?.map((r) => (
              <tr key={r.id} className="border-b border-rule-2 last:border-0 hover:bg-paper/60">
                <td className="tnum px-5 py-3 font-bold">№ {r.sessionNo}</td>
                <td className="px-5 py-3">
                  <Link href={`/patients/${r.patientId}`} className="font-semibold hover:text-breath hover:underline">
                    {r.patient}
                  </Link>
                </td>
                <td className="px-5 py-3 text-slate">{r.stateLabel}</td>
                <td className="tnum px-5 py-3 text-slate">{r.date}</td>
                <td className="tnum px-5 py-3">
                  <span style={{ color: Math.abs(r.worstZ) >= 1.5 ? "#C2410C" : "#17A673" }} className="font-semibold">
                    {r.worstZ.toFixed(2)}
                  </span>{" "}
                  <span className="text-[11px] text-slate">({r.worstBand})</span>
                </td>
                <td className="px-5 py-3 text-right">
                  <Link href={`/report/${r.id}`} className="btn btn-primary py-1.5">
                    <FileText size={14} /> Hesabatı aç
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
