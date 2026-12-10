import { pgTable, serial, integer, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import type { AnalysisResult } from "@/lib/eeg";

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  examDate: text("exam_date").notNull(),
  complaint: text("complaint").notNull().default(""),
  psychologist: text("psychologist").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  sessionNo: integer("session_no").notNull(),
  state: text("state").notNull(),
  source: text("source").notNull().default("Simulyator"),
  psychologist: text("psychologist").notNull().default(""),
  psychologistNote: text("psychologist_note").notNull().default(""),
  analysis: jsonb("analysis").$type<AnalysisResult>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Patient = typeof patients.$inferSelect;
export type Session = typeof sessions.$inferSelect;
