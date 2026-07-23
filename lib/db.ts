import { neon } from "@neondatabase/serverless";

let _sql: ReturnType<typeof neon> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function sql(strings: TemplateStringsArray, ...values: unknown[]): Promise<Record<string, any>[]> {
  if (!_sql) {
    const url =
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.DATABASE_URL_UNPOOLED ||
      process.env.POSTGRES_URL_NON_POOLING ||
      process.env.POSTGRES_PRISMA_URL;
    if (!url) {
      throw new Error(
        "Brak connection stringa do bazy. Sprawdź /api/health — zmienna DATABASE_URL nie jest ustawiona."
      );
    }
    _sql = neon(url);
  }
  return _sql(strings, ...values) as Promise<Record<string, any>[]>;
}

let ready: Promise<unknown> | null = null;

export function ensureSchema() {
  if (!ready) {
    ready = sql`
      CREATE TABLE IF NOT EXISTS entries (
        id SERIAL PRIMARY KEY,
        measured_on DATE NOT NULL,
        weight NUMERIC(5,2) NOT NULL,
        body_fat_pct NUMERIC(4,1),
        fat_mass NUMERIC(5,2),
        muscle_mass NUMERIC(5,2),
        tbw_pct NUMERIC(4,1),
        bone_mass NUMERIC(4,2),
        visceral_fat NUMERIC(4,1),
        bmr INTEGER,
        metabolic_age INTEGER,
        bmi NUMERIC(4,1),
        physique_rating INTEGER,
        waist NUMERIC(5,1),
        abdomen NUMERIC(5,1),
        hips NUMERIC(5,1),
        thigh NUMERIC(5,1),
        arm NUMERIC(5,1),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT now()
      )
    `.then(() =>
      // Kolumny dodane po pierwszym wdrożeniu — bezpieczne dla istniejących baz.
      sql`
        ALTER TABLE entries
          ADD COLUMN IF NOT EXISTS waist   NUMERIC(5,1),
          ADD COLUMN IF NOT EXISTS abdomen NUMERIC(5,1),
          ADD COLUMN IF NOT EXISTS hips    NUMERIC(5,1),
          ADD COLUMN IF NOT EXISTS thigh   NUMERIC(5,1),
          ADD COLUMN IF NOT EXISTS arm     NUMERIC(5,1)
      `
    );
  }
  return ready;
}

export type Entry = {
  id: number;
  measured_on: string;
  weight: number;
  body_fat_pct: number | null;
  fat_mass: number | null;
  muscle_mass: number | null;
  tbw_pct: number | null;
  bone_mass: number | null;
  visceral_fat: number | null;
  bmr: number | null;
  metabolic_age: number | null;
  bmi: number | null;
  physique_rating: number | null;
  waist: number | null;
  abdomen: number | null;
  hips: number | null;
  thigh: number | null;
  arm: number | null;
  notes: string | null;
};

function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function getEntries(): Promise<Entry[]> {
  await ensureSchema();
  const rows = await sql`SELECT * FROM entries ORDER BY measured_on ASC, id ASC`;
  return rows.map((r) => ({
    id: r.id,
    measured_on:
      r.measured_on instanceof Date
        ? r.measured_on.toISOString().slice(0, 10)
        : String(r.measured_on).slice(0, 10),
    weight: Number(r.weight),
    body_fat_pct: num(r.body_fat_pct),
    fat_mass: num(r.fat_mass),
    muscle_mass: num(r.muscle_mass),
    tbw_pct: num(r.tbw_pct),
    bone_mass: num(r.bone_mass),
    visceral_fat: num(r.visceral_fat),
    bmr: num(r.bmr),
    metabolic_age: num(r.metabolic_age),
    bmi: num(r.bmi),
    physique_rating: num(r.physique_rating),
    waist: num(r.waist),
    abdomen: num(r.abdomen),
    hips: num(r.hips),
    thigh: num(r.thigh),
    arm: num(r.arm),
    notes: r.notes ?? null,
  }));
}
