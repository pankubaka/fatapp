export const NUMERIC_FIELDS = [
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

export type ParsedEntry = Record<string, number | string | null>;

export function parseEntryBody(
  body: Record<string, unknown>
): { data: ParsedEntry } | { error: string } {
  const out: ParsedEntry = {};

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
