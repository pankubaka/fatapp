import { getEntries } from "@/lib/db";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Home() {
  try {
    const entries = await getEntries();
    return <Dashboard initialEntries={entries} />;
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    return (
      <main className="max-w-lg mx-auto p-6 pt-16">
        <p className="font-display text-[11px] tracking-[0.3em] uppercase text-fog">
          Konfiguracja
        </p>
        <h1 className="font-display text-2xl mt-1 mb-4">Baza nie jest podłączona</h1>
        <div className="bg-panel border border-edge rounded-xl p-4 text-sm text-fog leading-relaxed space-y-3">
          <p>Aplikacja działa, ale nie może połączyć się z bazą danych. Sprawdź:</p>
          <ol className="list-decimal ml-5 space-y-1">
            <li>Vercel → Storage → Create Database → Neon (osobna baza dla tego projektu)</li>
            <li>Settings → Environment Variables → czy jest <code className="text-paper">DATABASE_URL</code></li>
            <li>Deployments → Redeploy (zmienne wchodzą dopiero przy nowym buildzie)</li>
          </ol>
          <p>
            Szczegóły diagnostyczne znajdziesz pod adresem{" "}
            <code className="text-paper">/api/health</code>.
          </p>
          <p className="text-xs text-fog/70 border-t border-edge pt-3">{detail}</p>
        </div>
      </main>
    );
  }
}
