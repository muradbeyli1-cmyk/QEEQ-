import { NextResponse } from "next/server";
import { db } from "@/db";
import { patients, sessions } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { ensureSeed } from "@/lib/seed";
import { BANDS, STATE_MAP, type AnalysisResult, type BandKey } from "@/lib/eeg";

export const dynamic = "force-dynamic";

export interface OverviewTrend {
  sessionNo: number;
  bands: Record<BandKey, number>;
  worst: number;
  problemCount: number;
  date: string;
}

export async function GET() {
  await ensureSeed();

  const allSessions = await db
    .select({
      id: sessions.id,
      sessionNo: sessions.sessionNo,
      state: sessions.state,
      source: sessions.source,
      createdAt: sessions.createdAt,
      analysis: sessions.analysis,
      patientId: patients.id,
      firstName: patients.firstName,
      lastName: patients.lastName,
    })
    .from(sessions)
    .innerJoin(patients, eq(sessions.patientId, patients.id))
    .orderBy(desc(sessions.createdAt));

  const [pCount, sCount] = await Promise.all([
    db.select({ c: sql<number>`count(*)::int` }).from(patients),
    db.select({ c: sql<number>`count(*)::int` }).from(sessions),
  ]);

  // Ən çox seansı olan pasient → korreksiya dinamikası
  const byPatient = new Map<number, typeof allSessions>();
  for (const s of allSessions) {
    const arr = byPatient.get(s.patientId) ?? [];
    arr.push(s);
    byPatient.set(s.patientId, arr);
  }
  let bestId = 0;
  for (const [pid, arr] of byPatient) if (arr.length > (byPatient.get(bestId)?.length ?? 0)) bestId = pid;

  const trend: OverviewTrend[] = (byPatient.get(bestId) ?? [])
    .slice()
    .sort((a, b) => a.sessionNo - b.sessionNo)
    .map((s) => {
      const an = s.analysis as AnalysisResult;
      const bands = {} as Record<BandKey, number>;
      let worst = 0;
      for (const b of BANDS) {
        const z = an.global.bands[b.key].z;
        bands[b.key] = Math.round(z * 100) / 100;
        worst = Math.max(worst, Math.abs(z));
      }
      return {
        sessionNo: s.sessionNo,
        bands,
        worst: Math.round(worst * 100) / 100,
        problemCount: an.problems.length,
        date: (s.createdAt as Date).toISOString().slice(0, 10),
      };
    });

  const trendPatient = byPatient.get(bestId)?.[0];
  const latest = allSessions.slice(0, 8).map((s) => {
    const an = s.analysis as AnalysisResult;
    const worstBand = [...BANDS].sort(
      (a, b) => Math.abs(an.global.bands[b.key].z) - Math.abs(an.global.bands[a.key].z),
    )[0];
    return {
      id: s.id,
      sessionNo: s.sessionNo,
      state: s.state,
      stateLabel: STATE_MAP[an.state]?.short ?? an.state,
      patient: `${s.firstName} ${s.lastName}`,
      patientId: s.patientId,
      date: (s.createdAt as Date).toISOString().slice(0, 10),
      problems: an.problems.length,
      worstZ: Math.round(Math.abs(an.global.bands[worstBand.key].z) * 100) / 100,
      worstBand: worstBand.label,
      worstColor: an.global.bands[worstBand.key].z >= 0 ? "#C2410C" : "#2E9BE0",
    };
  });

  const recovered = trend.length
    ? trend[trend.length - 1].worst <= 1.5 && trend[0].worst > trend[trend.length - 1].worst
    : false;

  return NextResponse.json({
    counts: { patients: pCount[0].c, sessions: sCount[0].c, analyses: sCount[0].c },
    latest,
    trend,
    trendPatient: trendPatient
      ? { id: trendPatient.patientId, name: `${trendPatient.firstName} ${trendPatient.lastName}` }
      : null,
    bands: BANDS.map((b) => ({ key: b.key, label: b.label, range: b.range, color: b.color })),
    recovered,
  });
}
