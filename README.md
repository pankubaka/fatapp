# Skład ciała — dziennik pomiarów Tanita

Prosta aplikacja do zapisywania i śledzenia pomiarów z analizatora składu ciała (Tanita):
waga, % tkanki tłuszczowej, masa tłuszczu, masa mięśniowa, % wody, masa kostna,
tłuszcz trzewny, BMR, wiek metaboliczny, BMI, ocena budowy + notatki.

Dodatkowo obwody ciała mierzone taśmą: talia, brzuch, biodra, udo, ramię —
wraz z automatycznie liczonym wskaźnikiem talia/biodra (WHR).

- Next.js + Tailwind + Recharts
- Baza: Neon Postgres (darmowy tier) — dane wspólne dla telefonu i komputera
- Dostęp chroniony PIN-em (zmienna `APP_PIN`)

## Wdrożenie na Vercel (ok. 10 minut)

1. **Wrzuć projekt na GitHub** — utwórz nowe repozytorium i wgraj do niego te pliki
   (przez stronę GitHuba: „Add file → Upload files", albo przez `git push`).

2. **Zaimportuj do Vercela** — na [vercel.com](https://vercel.com) kliknij
   „Add New → Project" i wybierz swoje repozytorium. Niczego nie zmieniaj, Vercel sam
   wykryje Next.js. Na razie **nie klikaj Deploy** — najpierw baza.

3. **Podłącz bazę** — w projekcie na Vercelu wejdź w zakładkę **Storage →
   Create Database → Neon (Postgres)**, przejdź przez kreator na darmowym planie.
   Vercel sam doda zmienną `DATABASE_URL` do projektu.
   (Jeśli zmienna nazywa się inaczej, np. `POSTGRES_URL`, skopiuj jej wartość
   i dodaj ręcznie jako `DATABASE_URL` w Settings → Environment Variables.)

4. **Ustaw zmienne** — w **Settings → Environment Variables** dodaj:
   - `APP_PIN` = twój PIN (np. `724913`)

5. **Deploy** — zakładka Deployments → Redeploy (albo pierwszy Deploy).
   Tabela w bazie utworzy się automatycznie przy pierwszym użyciu.

6. **Telefon** — otwórz adres aplikacji w przeglądarce i dodaj do ekranu głównego
   („Dodaj do ekranu głównego" w Chrome/Safari) — będzie działać jak apka.

## Lokalne uruchomienie (opcjonalnie)

```bash
cp .env.example .env.local   # uzupełnij DATABASE_URL i APP_PIN
npm install
npm run dev
```

## Uwagi

- Obwody mierz zawsze w tym samym miejscu i o tej samej porze dnia — inaczej
  wykres pokaże szum zamiast trendu.
- Wszystkie pola poza wagą i datą są opcjonalne — wpisujesz to, co masz na wydruku.
- Przecinek w liczbach jest akceptowany (np. `15,3`).
- Usunięcie pomiaru jest nieodwracalne (przycisk „usuń" w historii).
- To aplikacja jednoosobowa z prostym PIN-em — nie trzymaj w niej niczego poza
  swoimi pomiarami i nie udostępniaj linku publicznie.
