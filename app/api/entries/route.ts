import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, getEntries } from "@/lib/db";

export const dynamic = "force-dynamic";

const NUMERIC_FIELDS = [
  "weight",
  "body_fat_pct",
  "fat_mass",
  "muscle_mass",
  "tbw_pct",
  "bone_mass",
  "visceral_fat",
  "bmr",
  "metabolic_age",
  "bmi",
  "physique_rating",
  "waist",
  "abdomen",
  "hips",
  "thigh",
  "arm",
] as const;

function parseBody(body: Record<string, unknown>) {
  const out: Record<string, number | string | null> = {};
  for (const f of NUMERIC_FIELDS) {
    const raw = body[f];
    if (raw === "" || raw === null || raw === undefined) {
      out[f] = null;
      continue;
    }
    const n = Number(String(raw).replace(",", "."));
    if (!Number.isFinite(n)) return { error: `Nieprawidłowa wartość pola: ${f}` };
    out[f] = n;
  }
  const date = String(body.measured_on ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Nieprawidłowa data" };
  if (out.weight === null) return { error: "Waga jest wymagana" };
  out.measured_on = date;
  out.notes = body.notes ? String(body.notes).slice(0, 2000) : null;
  return { data: out };
}

export async function GET() {
  return NextResponse.json(await getEntries());
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = parseBody(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const d = parsed.data!;
  try {
    await ensureSchema();
    const rows = await sql`
    INSERT INTO entries (
      measured_on, weight, body_fat_pct, fat_mass, muscle_mass, tbw_pct,
      bone_mass, visceral_fat, bmr, metabolic_age, bmi, physique_rating,
      waist, abdomen, hips, thigh, arm, notes
    ) VALUES (
      ${d.measured_on}, ${d.weight}, ${d.body_fat_pct}, ${d.fat_mass},
      ${d.muscle_mass}, ${d.tbw_pct}, ${d.bone_mass}, ${d.visceral_fat},
      ${d.bmr}, ${d.metabolic_age}, ${d.bmi}, ${d.physique_rating},
      ${d.waist}, ${d.abdomen}, ${d.hips}, ${d.thigh}, ${d.arm}, ${d.notes}
    ) RETURNING id
  `;
    return NextResponse.json({ ok: true, id: rows[0].id });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Błąd zapisu do bazy" },
      { status: 500 }
    );
  }
}
