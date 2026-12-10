import { NextResponse } from "next/server";
import { db } from "@/db";
import { patients, sessions } from "@/db/schema";
import { eq, asc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const pid = Number(id);
  const [patient] = await db.select().from(patients).where(eq(patients.id, pid));
  if (!patient) return NextResponse.json({ error: "Pasient tapılmadı." }, { status: 404 });
  const list = await db
    .select()
    .from(sessions)
    .where(eq(sessions.patientId, pid))
    .orderBy(asc(sessions.sessionNo));
  return NextResponse.json({ patient, sessions: list });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json();
  const [row] = await db
    .update(patients)
    .set({
      complaint: String(body.complaint ?? ""),
      psychologist: body.psychologist !== undefined ? String(body.psychologist) : undefined,
    })
    .where(eq(patients.id, Number(id)))
    .returning();
  return NextResponse.json(row);
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  await db.delete(patients).where(eq(patients.id, Number(id)));
  return NextResponse.json({ ok: true });
}
