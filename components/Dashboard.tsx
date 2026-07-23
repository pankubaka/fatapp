"use client";

import { useMemo, useState } from "react";
import type { Entry } from "@/lib/db";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

type MetricKey =
  | "weight"
  | "body_fat_pct"
  | "fat_mass"
  | "muscle_mass"
  | "tbw_pct"
  | "bone_mass"
  | "visceral_fat"
  | "bmr"
  | "metabolic_age"
  | "bmi"
  | "waist"
  | "abdomen"
  | "hips"
  | "thigh"
  | "arm"
  | "whr";

type Metric = {
  key: MetricKey;
  label: string;
  unit: string;
  color: string;
  goodDown?: boolean;
  group: "tanita" | "obwody";
};

const METRICS: Metric[] = [
  { key: "weight", label: "Waga", unit: "kg", color: "#5FA8F5", group: "tanita" },
  { key: "body_fat_pct", label: "Tkanka tłuszczowa", unit: "%", color: "#F0A44B", goodDown: true, group: "tanita" },
  { key: "muscle_mass", label: "Masa mięśniowa", unit: "kg", color: "#37D4B5", group: "tanita" },
  { key: "fat_mass", label: "Masa tłuszczu", unit: "kg", color: "#F0A44B", goodDown: true, group: "tanita" },
  { key: "tbw_pct", label: "Woda", unit: "%", color: "#5FA8F5", group: "tanita" },
  { key: "bone_mass", label: "Masa kostna", unit: "kg", color: "#C9D4E0", group: "tanita" },
  { key: "visceral_fat", label: "Tłuszcz trzewny", unit: "", color: "#F0A44B", goodDown: true, group: "tanita" },
  { key: "bmr", label: "BMR", unit: "kcal", color: "#37D4B5", group: "tanita" },
  { key: "metabolic_age", label: "Wiek metaboliczny", unit: "lat", color: "#C9D4E0", goodDown: true, group: "tanita" },
  { key: "bmi", label: "BMI", unit: "", color: "#C9D4E0", group: "tanita" },
  { key: "waist", label: "Talia", unit: "cm", color: "#F0A44B", goodDown: true, group: "obwody" },
  { key: "abdomen", label: "Brzuch", unit: "cm", color: "#F0A44B", goodDown: true, group: "obwody" },
  { key: "hips", label: "Biodra", unit: "cm", color: "#5FA8F5", group: "obwody" },
  { key: "thigh", label: "Udo", unit: "cm", color: "#37D4B5", group: "obwody" },
  { key: "arm", label: "Ramię", unit: "cm", color: "#37D4B5", group: "obwody" },
  { key: "whr", label: "Talia / biodra", unit: "", color: "#F0A44B", goodDown: true, group: "obwody" },
];

type Field = { key: string; label: string; step: string; required?: boolean };

const TANITA_FIELDS: Field[] = [
  { key: "weight", label: "Waga (kg)", step: "0.1", required: true },
  { key: "body_fat_pct", label: "Tkanka tłuszczowa (%)", step: "0.1" },
  { key: "fat_mass", label: "Masa tłuszczu (kg)", step: "0.1" },
  { key: "muscle_mass", label: "Masa mięśniowa (kg)", step: "0.1" },
  { key: "tbw_pct", label: "Woda (%)", step: "0.1" },
  { key: "bone_mass", label: "Masa kostna (kg)", step: "0.1" },
  { key: "visceral_fat", label: "Tłuszcz trzewny", step: "0.5" },
  { key: "bmr", label: "BMR (kcal)", step: "1" },
  { key: "metabolic_age", label: "Wiek metaboliczny", step: "1" },
  { key: "bmi", label: "BMI", step: "0.1" },
  { key: "physique_rating", label: "Ocena budowy (1–9)", step: "1" },
];

const BODY_FIELDS: Field[] = [
  { key: "waist", label: "Talia (cm)", step: "0.5" },
  { key: "abdomen", label: "Brzuch (cm)", step: "0.5" },
  { key: "hips", label: "Biodra (cm)", step: "0.5" },
  { key: "thigh", label: "Udo (cm)", step: "0.5" },
  { key: "arm", label: "Ramię (cm)", step: "0.5" },
];

function fmt(v: number | null | undefined, digits = 1) {
  if (v === null || v === undefined) return "—";
  return v.toLocaleString("pl-PL", { maximumFractionDigits: digits });
}

function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/** Wskaźnik talia/biodra — liczony, nie zapisywany w bazie. */
function whr(e: Entry): number | null {
  if (!e.waist || !e.hips) return null;
  return Math.round((e.waist / e.hips) * 100) / 100;
}

function valueOf(e: Entry, key: MetricKey): number | null {
  if (key === "whr") return whr(e);
  return e[key as keyof Entry] as number | null;
}

function Delta({
  curr,
  prev,
  goodDown,
  digits = 1,
}: {
  curr: number | null;
  prev: number | null;
  goodDown?: boolean;
  digits?: number;
}) {
  if (curr === null || prev === null) return null;
  const diff = curr - prev;
  if (Math.abs(diff) < 0.05) return <span className="text-fog text-xs">bez zmian</span>;
  const improving = goodDown ? diff < 0 : diff > 0;
  return (
    <span className={`text-xs font-display ${improving ? "text-pulse" : "text-fat"}`}>
      {diff > 0 ? "▲" : "▼"} {fmt(Math.abs(diff), digits)}
    </span>
  );
}

export default function Dashboard({ initialEntries }: { initialEntries: Entry[] }) {
  const [entries, setEntries] = useState<Entry[]>(initialEntries);
  const [metric, setMetric] = useState<MetricKey>("weight");
  const [form, setForm] = useState<Record<string, string>>({
    measured_on: new Date().toISOString().slice(0, 10),
  });
  const [formOpen, setFormOpen] = useState(initialEntries.length === 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"tanita" | "obwody">("tanita");
  const [editingId, setEditingId] = useState<number | null>(null);

  const latest = entries[entries.length - 1] ?? null;
  const previous = entries[entries.length - 2] ?? null;
  const activeMetric = METRICS.find((m) => m.key === metric)!;

  const chartData = useMemo(
    () =>
      entries
        .map((e) => ({ date: fmtDate(e.measured_on), value: valueOf(e, metric) }))
        .filter((p): p is { date: string; value: number } => p.value !== null),
    [entries, metric]
  );

  // Kafelki: skład ciała + talia, jeśli jest mierzona.
  const cards: MetricKey[] = latest?.waist
    ? ["weight", "body_fat_pct", "muscle_mass", "waist", "hips", "whr"]
    : ["weight", "body_fat_pct", "muscle_mass"];

  async function refresh() {
    const res = await fetch("/api/entries", { cache: "no-store" });
    if (res.ok) setEntries(await res.json());
  }

  function blankForm() {
    return { measured_on: new Date().toISOString().slice(0, 10) };
  }

  function startEdit(e: Entry) {
    const next: Record<string, string> = { measured_on: e.measured_on };
    for (const f of [...TANITA_FIELDS, ...BODY_FIELDS]) {
      const v = e[f.key as keyof Entry];
      next[f.key] = v === null || v === undefined ? "" : String(v);
    }
    next.notes = e.notes ?? "";
    setForm(next);
    setEditingId(e.id);
    setFormOpen(true);
    setError(null);
    document.getElementById("formularz")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(blankForm());
    setError(null);
  }

  async function save() {
    setSaving(true);
    setError(null);
    const res = await fetch(
      editingId ? `/api/entries/${editingId}` : "/api/entries",
      {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(form),
      }
    );
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Nie udało się zapisać pomiaru");
      return;
    }
    setEditingId(null);
    setForm(blankForm());
    await refresh();
  }

  async function remove(id: number) {
    if (!confirm("Usunąć ten pomiar?")) return;
    setError(null);
    const res = await fetch(`/api/entries/${id}`, {
      method: "DELETE",
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Nie udało się usunąć pomiaru");
    }
    if (editingId === id) cancelEdit();
    await refresh();
  }

  const fields = tab === "tanita" ? TANITA_FIELDS : BODY_FIELDS;

  return (
    <main className="max-w-3xl mx-auto p-4 sm:p-6 pb-16">
      <header className="mb-6">
        <p className="font-display text-[11px] tracking-[0.3em] uppercase text-fog">
          Dziennik pomiarów
        </p>
        <h1 className="font-display text-3xl mt-1">Skład ciała</h1>
      </header>

      {/* Aktualny stan */}
      {latest && (
        <section className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
          {cards.map((k) => {
            const m = METRICS.find((x) => x.key === k)!;
            const digits = k === "whr" ? 2 : 1;
            return (
              <div key={k} className="bg-panel border border-edge rounded-xl p-3 sm:p-4">
                <p className="text-fog text-[11px] uppercase tracking-wider">{m.label}</p>
                <p className="font-display text-xl sm:text-2xl mt-1" style={{ color: m.color }}>
                  {fmt(valueOf(latest, k), digits)}
                  {m.unit && <span className="text-xs text-fog ml-1">{m.unit}</span>}
                </p>
                <Delta
                  curr={valueOf(latest, k)}
                  prev={previous ? valueOf(previous, k) : null}
                  goodDown={m.goodDown}
                  digits={digits}
                />
              </div>
            );
          })}
          <p className="col-span-3 text-fog text-xs">
            Ostatni pomiar: {fmtDate(latest.measured_on)}
            {previous ? ` · zmiana względem ${fmtDate(previous.measured_on)}` : ""}
          </p>
        </section>
      )}

      {/* Wykres */}
      <section className="bg-panel border border-edge rounded-xl p-4 mb-6">
        <div className="space-y-2 mb-4">
          {(["tanita", "obwody"] as const).map((g) => (
            <div key={g} className="flex flex-wrap gap-1.5 items-center">
              <span className="text-[10px] uppercase tracking-wider text-fog w-full sm:w-auto sm:mr-1">
                {g === "tanita" ? "Analizator" : "Obwody"}
              </span>
              {METRICS.filter((m) => m.group === g).map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMetric(m.key)}
                  className={`text-xs font-display rounded-full px-3 py-1 border transition-colors ${
                    metric === m.key
                      ? "border-pulse text-pulse"
                      : "border-edge text-fog hover:text-paper"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          ))}
        </div>
        {chartData.length >= 2 ? (
          <div className="h-56 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid stroke="#232B36" strokeDasharray="2 4" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#8A96A3", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "#232B36" }}
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fill: "#8A96A3", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  domain={["auto", "auto"]}
                />
                <Tooltip
                  contentStyle={{
                    background: "#151B23",
                    border: "1px solid #232B36",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  labelStyle={{ color: "#8A96A3" }}
                  formatter={(v: number) => [
                    `${fmt(v, metric === "whr" ? 2 : 1)} ${activeMetric.unit}`,
                    activeMetric.label,
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={activeMetric.color}
                  strokeWidth={2}
                  dot={{ r: 3, fill: activeMetric.color, strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-fog text-sm py-10 text-center">
            Za mało danych dla tej metryki — potrzebne co najmniej dwa pomiary.
          </p>
        )}
      </section>

      {/* Formularz */}
      <section
        id="formularz"
        className={`bg-panel border rounded-xl p-4 mb-6 scroll-mt-4 ${
          editingId ? "border-pulse/60" : "border-edge"
        }`}
      >
        <button
          onClick={() => setFormOpen(!formOpen)}
          className="w-full flex items-center justify-between font-display text-sm"
        >
          <span>
            {editingId ? (
              <>
                Edycja pomiaru
                <span className="text-fog font-body text-xs ml-2">
                  {form.measured_on ? fmtDate(form.measured_on) : ""}
                </span>
              </>
            ) : (
              "Nowy pomiar"
            )}
          </span>
          <span className="text-fog">{formOpen ? "−" : "+"}</span>
        </button>
        {formOpen && (
          <div className="mt-4">
            <label className="text-xs text-fog block mb-4 max-w-[200px]">
              Data pomiaru
              <input
                type="date"
                className="mt-1"
                value={form.measured_on ?? ""}
                onChange={(e) => setForm({ ...form, measured_on: e.target.value })}
              />
            </label>

            <div className="flex gap-1.5 mb-4 border-b border-edge">
              {(
                [
                  ["tanita", "Analizator"],
                  ["obwody", "Obwody ciała"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`text-sm font-display px-3 py-2 -mb-px border-b-2 transition-colors ${
                    tab === k
                      ? "border-pulse text-pulse"
                      : "border-transparent text-fog hover:text-paper"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {fields.map((f) => (
                <label key={f.key} className="text-xs text-fog">
                  {f.label}
                  {f.required && <span className="text-pulse"> *</span>}
                  <input
                    type="number"
                    inputMode="decimal"
                    step={f.step}
                    className="mt-1"
                    value={form[f.key] ?? ""}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                </label>
              ))}
            </div>

            {tab === "obwody" && (
              <p className="text-fog text-xs mt-3 leading-relaxed">
                Mierz zawsze w tym samym miejscu i o tej samej porze — talię w najwęższym
                punkcie, brzuch na wysokości pępka, biodra w najszerszym miejscu. Taśma
                przylega, ale nie wciska się w skórę.
              </p>
            )}

            <label className="text-xs text-fog block mt-3">
              Notatki
              <textarea
                rows={2}
                className="mt-1"
                value={form.notes ?? ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="np. pomiar rano, na czczo"
              />
            </label>

            {error && <p className="text-fat text-sm mt-3">{error}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={save}
                disabled={saving || !form.weight}
                className="bg-pulse text-ink font-display font-medium rounded-lg px-6 py-2 disabled:opacity-40"
              >
                {saving
                  ? "Zapisuję…"
                  : editingId
                  ? "Zapisz zmiany"
                  : "Zapisz pomiar"}
              </button>
              {editingId && (
                <button
                  onClick={cancelEdit}
                  className="text-fog hover:text-paper text-sm"
                >
                  Anuluj
                </button>
              )}
            </div>
            {!form.weight && (
              <p className="text-fog text-xs mt-2">
                Waga jest wymagana — pozostałe pola uzupełnij tym, co masz.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Historia */}
      {entries.length > 0 && (
        <section>
          <h2 className="font-display text-sm text-fog uppercase tracking-wider mb-3">
            Historia ({entries.length})
          </h2>
          <div className="overflow-x-auto border border-edge rounded-xl">
            <table className="w-full text-sm whitespace-nowrap">
              <thead>
                <tr className="text-left text-fog text-xs bg-panel">
                  <th className="px-3 py-2 font-normal">Data</th>
                  <th className="px-3 py-2 font-normal">Waga</th>
                  <th className="px-3 py-2 font-normal">Tłuszcz %</th>
                  <th className="px-3 py-2 font-normal">Mięśnie</th>
                  <th className="px-3 py-2 font-normal">Talia</th>
                  <th className="px-3 py-2 font-normal">Brzuch</th>
                  <th className="px-3 py-2 font-normal">Biodra</th>
                  <th className="px-3 py-2 font-normal">Udo</th>
                  <th className="px-3 py-2 font-normal">Ramię</th>
                  <th className="px-3 py-2 font-normal"></th>
                </tr>
              </thead>
              <tbody>
                {[...entries].reverse().map((e) => (
                  <tr
                    key={e.id}
                    className={`border-t border-edge ${
                      editingId === e.id ? "bg-pulse/10" : ""
                    }`}
                  >
                    <td className="px-3 py-2 font-display">{fmtDate(e.measured_on)}</td>
                    <td className="px-3 py-2">{fmt(e.weight)}</td>
                    <td className="px-3 py-2">{fmt(e.body_fat_pct)}</td>
                    <td className="px-3 py-2">{fmt(e.muscle_mass)}</td>
                    <td className="px-3 py-2">{fmt(e.waist)}</td>
                    <td className="px-3 py-2">{fmt(e.abdomen)}</td>
                    <td className="px-3 py-2">{fmt(e.hips)}</td>
                    <td className="px-3 py-2">{fmt(e.thigh)}</td>
                    <td className="px-3 py-2">{fmt(e.arm)}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={() => startEdit(e)}
                        className="text-fog hover:text-pulse text-xs mr-3"
                        aria-label={`Edytuj pomiar z ${fmtDate(e.measured_on)}`}
                      >
                        edytuj
                      </button>
                      <button
                        onClick={() => remove(e.id)}
                        className="text-fog hover:text-fat text-xs"
                        aria-label={`Usuń pomiar z ${fmtDate(e.measured_on)}`}
                      >
                        usuń
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
