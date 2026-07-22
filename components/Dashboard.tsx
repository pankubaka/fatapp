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
  | "bmi";

const METRICS: { key: MetricKey; label: string; unit: string; color: string; goodDown?: boolean }[] = [
  { key: "weight", label: "Waga", unit: "kg", color: "#5FA8F5" },
  { key: "body_fat_pct", label: "Tkanka tłuszczowa", unit: "%", color: "#F0A44B", goodDown: true },
  { key: "muscle_mass", label: "Masa mięśniowa", unit: "kg", color: "#37D4B5" },
  { key: "fat_mass", label: "Masa tłuszczu", unit: "kg", color: "#F0A44B", goodDown: true },
  { key: "tbw_pct", label: "Woda", unit: "%", color: "#5FA8F5" },
  { key: "bone_mass", label: "Masa kostna", unit: "kg", color: "#C9D4E0" },
  { key: "visceral_fat", label: "Tłuszcz trzewny", unit: "", color: "#F0A44B", goodDown: true },
  { key: "bmr", label: "BMR", unit: "kcal", color: "#37D4B5" },
  { key: "metabolic_age", label: "Wiek metaboliczny", unit: "lat", color: "#C9D4E0", goodDown: true },
  { key: "bmi", label: "BMI", unit: "", color: "#C9D4E0" },
];

const FORM_FIELDS: { key: string; label: string; step: string; required?: boolean }[] = [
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

function fmt(v: number | null | undefined, digits = 1) {
  if (v === null || v === undefined) return "—";
  return v.toLocaleString("pl-PL", { maximumFractionDigits: digits });
}

function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function Delta({ curr, prev, goodDown }: { curr: number | null; prev: number | null; goodDown?: boolean }) {
  if (curr === null || prev === null) return null;
  const diff = curr - prev;
  if (Math.abs(diff) < 0.05) return <span className="text-fog text-xs">bez zmian</span>;
  const improving = goodDown ? diff < 0 : diff > 0;
  return (
    <span className={`text-xs font-display ${improving ? "text-pulse" : "text-fat"}`}>
      {diff > 0 ? "▲" : "▼"} {fmt(Math.abs(diff))}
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

  const latest = entries[entries.length - 1] ?? null;
  const previous = entries[entries.length - 2] ?? null;
  const activeMetric = METRICS.find((m) => m.key === metric)!;

  const chartData = useMemo(
    () =>
      entries
        .filter((e) => e[metric] !== null && e[metric] !== undefined)
        .map((e) => ({ date: fmtDate(e.measured_on), value: e[metric] as number })),
    [entries, metric]
  );

  async function refresh() {
    const res = await fetch("/api/entries", { cache: "no-store" });
    if (res.ok) setEntries(await res.json());
  }

  async function save() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Nie udało się zapisać pomiaru");
      return;
    }
    setForm({ measured_on: new Date().toISOString().slice(0, 10) });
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
    await refresh();
  }

  return (
    <main className="max-w-3xl mx-auto p-4 sm:p-6 pb-16">
      <header className="mb-6">
        <p className="font-display text-[11px] tracking-[0.3em] uppercase text-fog">
          Dziennik pomiarów · Tanita
        </p>
        <h1 className="font-display text-3xl mt-1">Skład ciała</h1>
      </header>

      {/* Aktualny stan */}
      {latest && (
        <section className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
          {(["weight", "body_fat_pct", "muscle_mass"] as MetricKey[]).map((k) => {
            const m = METRICS.find((x) => x.key === k)!;
            return (
              <div key={k} className="bg-panel border border-edge rounded-xl p-3 sm:p-4">
                <p className="text-fog text-[11px] uppercase tracking-wider">{m.label}</p>
                <p className="font-display text-xl sm:text-2xl mt-1" style={{ color: m.color }}>
                  {fmt(latest[k] as number | null)}
                  <span className="text-xs text-fog ml-1">{m.unit}</span>
                </p>
                <Delta
                  curr={latest[k] as number | null}
                  prev={previous ? (previous[k] as number | null) : null}
                  goodDown={m.goodDown}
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
        <div className="flex flex-wrap gap-1.5 mb-4">
          {METRICS.map((m) => (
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
                    `${fmt(v)} ${activeMetric.unit}`,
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
            Dodaj co najmniej dwa pomiary, żeby zobaczyć trend.
          </p>
        )}
      </section>

      {/* Formularz */}
      <section className="bg-panel border border-edge rounded-xl p-4 mb-6">
        <button
          onClick={() => setFormOpen(!formOpen)}
          className="w-full flex items-center justify-between font-display text-sm"
        >
          <span>Nowy pomiar</span>
          <span className="text-fog">{formOpen ? "−" : "+"}</span>
        </button>
        {formOpen && (
          <div className="mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="text-xs text-fog col-span-2 sm:col-span-1">
                Data pomiaru
                <input
                  type="date"
                  className="mt-1"
                  value={form.measured_on ?? ""}
                  onChange={(e) => setForm({ ...form, measured_on: e.target.value })}
                />
              </label>
              {FORM_FIELDS.map((f) => (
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
              <label className="text-xs text-fog col-span-2 sm:col-span-3">
                Notatki
                <textarea
                  rows={2}
                  className="mt-1"
                  value={form.notes ?? ""}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="np. pomiar rano, na czczo"
                />
              </label>
            </div>
            {error && <p className="text-fat text-sm mt-3">{error}</p>}
            <button
              onClick={save}
              disabled={saving || !form.weight}
              className="mt-4 bg-pulse text-ink font-display font-medium rounded-lg px-6 py-2 disabled:opacity-40"
            >
              {saving ? "Zapisuję…" : "Zapisz pomiar"}
            </button>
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
                  <th className="px-3 py-2 font-normal">Woda %</th>
                  <th className="px-3 py-2 font-normal">Trzewny</th>
                  <th className="px-3 py-2 font-normal">BMR</th>
                  <th className="px-3 py-2 font-normal">Wiek met.</th>
                  <th className="px-3 py-2 font-normal"></th>
                </tr>
              </thead>
              <tbody>
                {[...entries].reverse().map((e) => (
                  <tr key={e.id} className="border-t border-edge">
                    <td className="px-3 py-2 font-display">{fmtDate(e.measured_on)}</td>
                    <td className="px-3 py-2">{fmt(e.weight)}</td>
                    <td className="px-3 py-2">{fmt(e.body_fat_pct)}</td>
                    <td className="px-3 py-2">{fmt(e.muscle_mass)}</td>
                    <td className="px-3 py-2">{fmt(e.tbw_pct)}</td>
                    <td className="px-3 py-2">{fmt(e.visceral_fat)}</td>
                    <td className="px-3 py-2">{fmt(e.bmr, 0)}</td>
                    <td className="px-3 py-2">{fmt(e.metabolic_age, 0)}</td>
                    <td className="px-3 py-2 text-right">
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
