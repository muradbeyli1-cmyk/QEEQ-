"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { UserPlus, Search, Stethoscope } from "lucide-react";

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
  patientId: number;
  sessionNo: number;
}

const EMPTY = {
  firstName: "",
  lastName: "",
  age: "25",
  gender: "Qadın",
  examDate: new Date().toISOString().slice(0, 10),
  complaint: "",
  psychologist: "",
};

export default function PatientsPage() {
  const [list, setList] = useState<Patient[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch("/api/patients")
      .then((r) => r.json())
      .then(setList)
      .catch(() => setMsg("Baza ilə əlaqə qurulmadı."));
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((rows: SessionRow[]) => setSessions(rows))
      .catch(() => {});
  }, []);

  useEffect(load, [load]);

  const countOf = (id: number) => {
    const arr = sessions.filter((s) => s.patientId === id);
    return arr.length ? Math.max(...arr.map((s) => s.sessionNo)) : 0;
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error();
      setForm({ ...EMPTY, examDate: new Date().toISOString().slice(0, 10) });
      setMsg("Pasient qeydiyyata alındı.");
      load();
    } catch {
      setMsg("Qeydiyyat zamanı xəta baş verdi.");
    } finally {
      setBusy(false);
    }
  }

  const filtered = list.filter((p) =>
    `${p.firstName} ${p.lastName} ${p.complaint}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Siyahı */}
      <section className="lg:col-span-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="micro">Lokal baza · PostgreSQL</span>
            <h2 className="font-display text-3xl font-bold tracking-tight">Pasientlər</h2>
          </div>
          <label className="relative">
            <Search size={14} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-slate" />
            <input
              className="field w-56 pl-8"
              placeholder="Ad / şikayət axtar…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        </div>

        <div className="overflow-x-auto border border-rule bg-sheet">
          <table className="w-full text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-rule">
                <th className="micro px-5 py-2.5 font-normal">Pasient</th>
                <th className="micro px-5 py-2.5 font-normal">Yaş / Cins</th>
                <th className="micro px-5 py-2.5 font-normal">Müayinə</th>
                <th className="micro px-5 py-2.5 font-normal">Psixoloq</th>
                <th className="micro px-5 py-2.5 font-normal">Seans</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate">
                    {list.length === 0 ? "Bazada pasient yoxdur — sağ tərəfdə qeydiyyatdan keçin." : "Uyğun pasient tapılmadı."}
                  </td>
                </tr>
              )}
              {filtered.map((p) => (
                <tr key={p.id} className="border-b border-rule-2 last:border-0 hover:bg-paper/60">
                  <td className="px-5 py-3.5">
                    <Link href={`/patients/${p.id}`} className="font-semibold hover:text-breath hover:underline">
                      {p.firstName} {p.lastName}
                    </Link>
                    <div className="mt-0.5 max-w-[34ch] truncate text-[11.5px] text-slate">
                      {p.complaint || "İlkin şikayət qeyd olunmayıb"}
                    </div>
                  </td>
                  <td className="tnum px-5 py-3.5 text-slate">
                    {p.age} · {p.gender}
                  </td>
                  <td className="tnum px-5 py-3.5 text-slate">{p.examDate}</td>
                  <td className="px-5 py-3.5 text-slate">{p.psychologist || "—"}</td>
                  <td className="tnum px-5 py-3.5 font-semibold">{countOf(p.id)}</td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <Link href={`/patients/${p.id}`} className="mr-3 text-[12px] font-semibold text-breath hover:underline">
                      Profil
                    </Link>
                    <Link
                      href={`/analyze?patient=${p.id}`}
                      className="text-[12px] font-semibold text-ink hover:text-breath hover:underline"
                    >
                      Yeni analiz
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Qeydiyyat formu */}
      <aside className="lg:col-span-4">
        <form onSubmit={submit} className="border border-rule bg-sheet p-5">
          <div className="flex items-center gap-2">
            <UserPlus size={16} className="text-breath" />
            <h3 className="font-display text-lg font-bold">Yeni pasient qeydiyyatı</h3>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="col-span-1">
              <span className="micro">Ad *</span>
              <input
                required
                className="field mt-1"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
            </label>
            <label className="col-span-1">
              <span className="micro">Soyad *</span>
              <input
                required
                className="field mt-1"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </label>
            <label>
              <span className="micro">Yaş</span>
              <input
                type="number"
                min={4}
                max={99}
                className="field mt-1"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
              />
            </label>
            <label>
              <span className="micro">Cins</span>
              <select
                className="field mt-1"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option>Qadın</option>
                <option>Kişi</option>
              </select>
            </label>
            <label className="col-span-2">
              <span className="micro">Müayinə tarixi</span>
              <input
                type="date"
                className="field mt-1"
                value={form.examDate}
                onChange={(e) => setForm({ ...form, examDate: e.target.value })}
              />
            </label>
            <label className="col-span-2">
              <span className="micro">Psixoloq (ad, soyad)</span>
              <input
                className="field mt-1"
                placeholder="Məs. Nigar Əliyeva"
                value={form.psychologist}
                onChange={(e) => setForm({ ...form, psychologist: e.target.value })}
              />
            </label>
            <label className="col-span-2">
              <span className="micro">İlkin şikayət / qeyd</span>
              <textarea
                rows={4}
                className="field mt-1 resize-none"
                placeholder="Diqqət çatışmazlığı, yuxu pozulması, iş gərginliyi…"
                value={form.complaint}
                onChange={(e) => setForm({ ...form, complaint: e.target.value })}
              />
            </label>
          </div>

          <button type="submit" disabled={busy} className="btn btn-primary mt-4 w-full justify-center">
            <Stethoscope size={15} />
            {busy ? "Yadda saxlanılır…" : "Qeydiyyata al"}
          </button>
          {msg && <p className="mt-3 text-[12.5px] text-breath">{msg}</p>}
        </form>
      </aside>
    </div>
  );
}
