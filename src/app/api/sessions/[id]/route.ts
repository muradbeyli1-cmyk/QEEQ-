import { NextResponse } from "next/server";
import { db } from "@/db";
import { patients, sessions } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const [row] = await db.select().from(sessions).where(eq(sessions.id, Number(id)));
  if (!row) return NextResponse.json({ error: "Seans tapılmadı." }, { status: 404 });
  const [patient] = await db.select().from(patients).where(eq(patients.id, row.patientId));
  return NextResponse.json({ session: row, patient });
}
