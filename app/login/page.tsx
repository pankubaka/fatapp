"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    setBusy(false);
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      setError("Nieprawidłowy PIN");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-xs">
        <p className="font-display text-xs tracking-[0.3em] uppercase text-fog mb-2">
          Skład ciała
        </p>
        <h1 className="font-display text-2xl mb-6">Podaj PIN</h1>
        <input
          type="password"
          inputMode="numeric"
          autoFocus
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && pin && submit()}
          placeholder="PIN"
          aria-label="PIN"
        />
        {error && <p className="text-fat text-sm mt-2">{error}</p>}
        <button
          onClick={submit}
          disabled={busy || !pin}
          className="mt-4 w-full bg-pulse text-ink font-display font-medium rounded-lg py-2 disabled:opacity-40"
        >
          {busy ? "Sprawdzam…" : "Wejdź"}
        </button>
      </div>
    </main>
  );
}
