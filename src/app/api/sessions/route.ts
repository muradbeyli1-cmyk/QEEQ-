import { NextResponse } from "next/server";
import { db } from "@/db";
import { patients, sessions } from "@/db/schema";
import { desc, eq, max } from "drizzle-orm";
import { BANDS, STATE_MAP, bandColorOf, type AnalysisResult } from "@/lib/eeg";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db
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
    .orderBy(desc(sessions.createdAt))
    .limit(300);

  const out = rows.map((s) => {
    const an = s.analysis as AnalysisResult;
    const worst = [...BANDS].sort(
      (a, b) => Math.abs(an.global.bands[b.key].z) - Math.abs(an.global.bands[a.key].z),
    )[0];
    return {
      id: s.id,
      sessionNo: s.sessionNo,
      state: s.state,
      stateLabel: STATE_MAP[an.state]?.short ?? an.state,
      source: s.source,
      date: (s.createdAt as Date).toISOString().slice(0, 10),
      patientId: s.patientId,
      patient: `${s.firstName} ${s.lastName}`,
      problems: an.problems.length,
      worstZ: Math.round(Math.abs(an.global.bands[worst.key].z) * 100) / 100,
      worstBand: worst.label,
      worstColor: bandColorOf(an.global.bands[worst.key].z),
      tbr: Math.round(an.global.tbr * 100) / 100,
    };
  });
  return NextResponse.json(out);
}

export async function POST(req: Request) {
  const body = await req.json();
  const analysis = body.analysis as AnalysisResult | undefined;
  if (!body.patientId || !analysis || !Array.isArray(analysis.channels)) {
    return NextResponse.json({ error: "Pasient və analiz nəticəsi məcburidir." }, { status: 400 });
  }

  let sessionNo = Number(body.sessionNo) || 0;
  if (!sessionNo) {
    const [agg] = await db
      .select({ m: max(sessions.sessionNo) })
      .from(sessions)
      .where(eq(sessions.patientId, Number(body.patientId)));
    sessionNo = (agg?.m ?? 0) + 1;
  }

  const [row] = await db
    .insert(sessions)
    .values({
      patientId: Number(body.patientId),
      sessionNo,
      state: body.state || "normal",
      source: analysis.source || "Simulyator",
      psychologist: body.psychologist || "",
      psychologistNote: body.psychologistNote || "",
      analysis,
    })
    .returning();
  return NextResponse.json(row, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Seans ID məcburidir." }, { status: 400 });
  const [row] = await db
    .update(sessions)
    .set({ psychologistNote: String(body.psychologistNote ?? "") })
    .where(eq(sessions.id, Number(body.id)))
    .returning();
  return NextResponse.json(row);
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID yoxdur." }, { status: 400 });
  await db.delete(sessions).where(eq(sessions.id, Number(id)));
  return NextResponse.json({ ok: true });
}
