import { NextResponse } from "next/server";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const rows = await db.select().from(patients).orderBy(patients.id);
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.firstName || !body.lastName) {
    return NextResponse.json({ error: "Ad və soyad məcburidir." }, { status: 400 });
  }
  const [row] = await db
    .insert(patients)
    .values({
      firstName: String(body.firstName).trim(),
      lastName: String(body.lastName).trim(),
      age: Number(body.age) || 25,
      gender: body.gender || "Qadın",
      examDate: body.examDate || new Date().toISOString().slice(0, 10),
      complaint: body.complaint || "",
      psychologist: body.psychologist || "",
    })
    .returning();
  return NextResponse.json(row, { status: 201 });
}
