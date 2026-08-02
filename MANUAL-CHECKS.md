# MANUAL-CHECKS

Everything the offline build could not verify itself. Work top to bottom once the services are
linked. Each item says exactly what to run and what "good" looks like.

**Prerequisites for most of this list**

```bash
cp .env.example .env.local     # then fill in real values
npm i -g supabase              # Supabase CLI is not currently on PATH
supabase link --project-ref <ref>
supabase db push
npm run seed
npm run dev
```

---

## 1. Visual smoke test of the scaffold (prompt 01)

```bash
npm run dev
```

- `/` — header shows the horizontal lockup and an amber phone button at every width; footer shows
  "Insured · Police-checked · Billed monthly, never a season ahead".
- `/portal`, `/admin` — placeholder pages render inside their own shells.
- Body copy is Georgia at 19px on the warm `#fdfcfa` background.
