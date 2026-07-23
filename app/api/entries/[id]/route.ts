import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { parseEntryBody } from "@/lib/entry-fields";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Nieprawidłowe id" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = parseEntryBody(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const d = parsed.data;

  try {
    await ensureSchema();
    const rows = await sql`
      UPDATE entries SET
        measured_on     = ${d.measured_on},
        weight          = ${d.weight},
        body_fat_pct    = ${d.body_fat_pct},
        fat_mass        = ${d.fat_mass},
        muscle_mass     = ${d.muscle_mass},
        tbw_pct         = ${d.tbw_pct},
        bone_mass       = ${d.bone_mass},
        visceral_fat    = ${d.visceral_fat},
        bmr             = ${d.bmr},
        metabolic_age   = ${d.metabolic_age},
        bmi             = ${d.bmi},
        physique_rating = ${d.physique_rating},
        waist           = ${d.waist},
        abdomen         = ${d.abdomen},
        hips            = ${d.hips},
        thigh           = ${d.thigh},
        arm             = ${d.arm},
        notes           = ${d.notes}
      WHERE id = ${id}
      RETURNING id
    `;
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Nie znaleziono pomiaru o tym id." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, id: rows[0].id });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Błąd zapisu zmian" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Nieprawidłowe id" }, { status: 400 });
  }
  try {
    await ensureSchema();
    const rows = await sql`DELETE FROM entries WHERE id = ${id} RETURNING id`;
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Nie znaleziono pomiaru o tym id — prawdopodobnie już go nie ma." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, deleted: rows.length });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Błąd usuwania" },
      { status: 500 }
    );
  }
}
