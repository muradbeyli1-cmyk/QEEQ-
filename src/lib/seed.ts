import { db } from "@/db";
import { patients, sessions } from "@/db/schema";
import { simulate, type StateKey } from "@/lib/eeg";

interface SeedSpec {
  first: string;
  last: string;
  age: number;
  gender: string;
  examDate: string;
  complaint: string;
  psychologist: string;
  state: StateKey;
  count: number;
  seed: number;
}

const SPECS: SeedSpec[] = [
  {
    first: "Aysel",
    last: "Məmmədova",
    age: 27,
    gender: "Qadın",
    examDate: "2026-01-12",
    complaint:
      "Uzun müddətli diqqət çatışmazlığı, axşam yorğunluğu, yuxuya getməkdə çətinlik. İş qabiliyyətinin azalması.",
    psychologist: "Nigar Əliyeva",
    state: "adhd",
    count: 10,
    seed: 104729,
  },
  {
    first: "Rəşad",
    last: "Hüseynov",
    age: 34,
    gender: "Kişi",
    examDate: "2026-02-03",
    complaint:
      "Davamlı iş gərginliyi, əzələ gərginliyi, yuxusuzluq və özünü nəzarətdə çətinlik.",
    psychologist: "Nigar Əliyeva",
    state: "stress",
    count: 4,
    seed: 224737,
  },
  {
    first: "Günay",
    last: "Vəliyeva",
    age: 41,
    gender: "Qadın",
    examDate: "2026-02-19",
    complaint: "Xroniki yorğunluq, motivasiyanın azalması, səhər oyanmaqda çətinlik.",
    psychologist: "Elvin Quliyev",
    state: "drowsy",
    count: 2,
    seed: 333757,
  },
];

function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T09:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** İlk yüklənmədə demo bazanı yaradır (10 seanslıq tam korreksiya tarixçəsi ilə). */
export async function ensureSeed(): Promise<void> {
  const existing = await db.select({ id: patients.id }).from(patients).limit(1);
  if (existing.length > 0) return;

  for (const spec of SPECS) {
    const [p] = await db
      .insert(patients)
      .values({
        firstName: spec.first,
        lastName: spec.last,
        age: spec.age,
        gender: spec.gender,
        examDate: spec.examDate,
        complaint: spec.complaint,
        psychologist: spec.psychologist,
      })
      .returning();

    for (let s = 1; s <= spec.count; s++) {
      const { analysis } = simulate({
        state: spec.state,
        sessionNo: s,
        seed: spec.seed + s * 131,
        seconds: 4,
        source: "Simulyator (demo)",
      });
      await db.insert(sessions).values({
        patientId: p.id,
        sessionNo: s,
        state: spec.state,
        source: "Simulyator (demo)",
        psychologistNote: "",
        analysis,
        createdAt: new Date(addDays(spec.examDate, (s - 1) * 7) + "T10:15:00"),
      });
    }
  }
}
