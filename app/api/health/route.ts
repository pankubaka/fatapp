import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";

export const dynamic = "force-dynamic";

const HEADERS = { "Content-Type": "application/json; charset=utf-8" };

export async function GET() {
  const envNames = Object.keys(process.env).filter((k) =>
    /^(DATABASE|POSTGRES|PG)/.test(k)
  );

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        ok: false,
        problem:
          "Brak zmiennej DATABASE_URL. Znalezione zmienne bazodanowe poniżej — skopiuj wartość jednej z nich do nowej zmiennej o nazwie DATABASE_URL i zrób Redeploy.",
        found_env_names: envNames,
      },
      { status: 500, headers: HEADERS }
    );
  }

  try {
    await ensureSchema();
    const rows = await sql`SELECT count(*)::int AS n FROM entries`;
    const db = await sql`SELECT current_database() AS name`;
    return NextResponse.json(
      {
        ok: true,
        rows_in_database: rows[0].n,
        database: db[0].name,
        found_env_names: envNames,
      },
      { headers: HEADERS }
    );
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        problem: "Połączenie z bazą nie działa.",
        detail: e instanceof Error ? e.message : String(e),
        found_env_names: envNames,
      },
      { status: 500, headers: HEADERS }
    );
  }
}
