import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";

export const dynamic = "force-dynamic";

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
