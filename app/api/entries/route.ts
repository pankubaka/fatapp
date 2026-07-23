import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, getEntries } from "@/lib/db";
import { parseEntryBody } from "@/lib/entry-fields";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getEntries());
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Błąd odczytu z bazy" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = parseEntryBody(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const d = parsed.data;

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
