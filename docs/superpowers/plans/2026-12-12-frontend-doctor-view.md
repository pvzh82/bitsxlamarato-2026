# Doctor View (frontend + patient persistence) — Implementation Plan

> **Execution note:** this plan is implemented by hand, by you, line by
> line — not with subagents, not with Claude writing it for you. Each
> task gives the exact interface and how to verify it; if a task gets
> heavy, ask for a hand and we work through it together from there.

**Goal:** Build the doctor view (home with alerts, patient list,
per-patient prediction dashboard, create patient) — visual shell first
against hardcoded sample data, then wire in the mock data layer, then
the small backend (Postgres + FastAPI) that makes it persist for real.

**Architecture:** React Router with 5 routes. Shared TypeScript types
(`PatientInput`, `Patient`, `PredictionResponse`) are the contract
between components and the `api/` layer (mock now, real `fetch` at
task 15). Backend: FastAPI + `psycopg` (no ORM), one Postgres table.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind, React Router,
Recharts — frontend. FastAPI, psycopg, Postgres — backend.

**Spec:** [docs/superpowers/specs/2026-12-11-frontend-doctor-view-design.md](../specs/2026-12-11-frontend-doctor-view-design.md)

## Real model alignment (read before backend work)

Full detail: [docs/machine_learning/model_input_and_events.md](../../machine_learning/model_input_and_events.md).
Trained artifacts already exist: `backend/src/backend/ml/models/nutrition_model.joblib`
(event N) and `respiratory_model.joblib` (event R), produced by
`backend/src/backend/ml/train_models.py`. Each is a joblib-dumped dict:

```python
{
  "model": <sklearn Pipeline: SimpleImputer -> StandardScaler -> CoxPHSurvivalAnalysis or RandomSurvivalForest>,
  "model_name": str,
  "features": [...],       # exact column order the pipeline expects
  "event_col": str,
  "time_unit": "months",
  "output": "cause-specific relative-risk score (not a probability)",
  ...
}
```

Call `bundle["model"].predict(X)` where `X` is a `pandas.DataFrame` with
columns in `bundle["features"]` order. That returns **one risk score per
row per model** — higher means the event is expected sooner — **not**
a 0-1 probability and **not** a curve over time.

**Real input features** (`FEATURES` in `train_models.py`, same for both
models today): `Age`, `sex_male`, `is_bulbar`, `symptom_duration_days`,
`Q1_Speech`, `Q2_Salivation`, `Q3_Swallowing`, `R_1_Dyspnea`,
`R_2_Orthopnea`, `base_weight_kg`, `baseline_fvc_pct`.

**Mapping to our mocked `PatientInput`** (built in tasks 2-8, before this
was known):

| Real feature | Status in our `PatientInput` | What to do |
|---|---|---|
| `Age` | have it (`age`) | no change |
| `Q3_Swallowing` | have it (`alsfrs.q3Swallowing`) | no change |
| `riluzoleUse` | have it, but it's **not** a model feature | keep collecting (clinical context), just don't feed it to the model |
| `is_bulbar` | we have a 3-way `siteOfOnset` (`bulbar`/`limb`/`bulbar_and_limb`), model doc itself recommends this UI shape | backend derives `is_bulbar = (siteOfOnset === 'bulbar')` — no frontend change |
| `symptom_duration_days` | we have `monthsSinceOnset` | backend derives `symptom_duration_days = monthsSinceOnset * 30.44` — no frontend change |
| `baseline_fvc_pct` | we have `fvcPercent` **and** `svcPercent` separately | backend derives `baseline_fvc_pct = max(fvcPercent, svcPercent)` (doc: "max of the three trials; FVC preferred") — no frontend change |
| `sex_male`, `Q1_Speech`, `Q2_Salivation`, `R_1_Dyspnea`, `R_2_Orthopnea`, `base_weight_kg` | **missing entirely** | new fields, task 16 |
| `alsfrs.q10Respiratory` | we have it, model doesn't use it | drop it, task 16 (it's the original ALSFRS item, not ALSFRS-R; doc §6 excludes it on purpose) |

**Output semantics — do not build an endpoint that promises what the
model can't give.** Doc §9: show a **relative risk** (e.g. a percentile
or tier vs. the training cohort) per event, never "X% chance within N
months." Our mock `RiskCurveChart`/`summarize()`/`AlertList` (tasks 4-9)
show exactly that forbidden framing — kept **as an illustrative mock**
for the hackathon demo (clearly disclaimed) until task 18 lands. The
real `/predict` endpoint (task 17) returns the two raw risk scores
honestly; task 18 adds a real Aalen-Johansen competing-risks estimator
(doc §9's own suggested fix) so the curve UI becomes genuinely
calibrated instead of illustrative — same component props, no
frontend rewrite needed.

**Event definitions** (for context, not frontend inputs — never put
these in a form, doc §5): N = gastrostomy marker or ≥10% weight loss;
R = FVC/SVC% < 50% or `R_3_Respiratory_Insufficiency <= 3` (labeled an
**NIV indication proxy**, not a confirmed NIV start); D = death, a third
competing event. Eligibility screening (doc §7) should reject patients
already past an event at baseline — out of scope for this plan too, flag
it forward.

## Global Constraints

- Stack fixed: React 19 + TypeScript + Vite + Recharts. New dependencies
  allowed: `react-router-dom`, `tailwindcss`. Nothing else (no
  Vitest/RTL on the frontend, no new ORM or test framework on the
  backend) — manual verification via browser / `curl`.
- All text in English (code, UI copy, routes, commits) — translation
  to Catalan comes later, as a separate pass.
- Field names must match real PRO-ACT columns / real model features
  (`Age`, `sex_male`, `Q1_Speech`, `Q2_Salivation`, `Q3_Swallowing`,
  `R_1_Dyspnea`, `R_2_Orthopnea`, `base_weight_kg`, `pct_of_Normal_*`
  for FVC/SVC, `Site_of_Onset___Bulbar`/`___Limb`). `Q10_Respiratory`
  is deliberately **not** used — see "Real model alignment" above.
- Never show real PRO-ACT patients in the UI. Never commit real patient
  data to the repo.
- Prediction copy always in estimate/trend tone, never a categorical
  claim. Visible disclaimer that the model is simulated/in development
  — mandatory on every screen that shows a prediction.
- `drivers[].contribution`: positive pushes toward gastrostomy,
  negative toward NIV.
- Curve colors (colorblind-validated palette): light `#2a78d6`
  (gastrostomy) / `#eb6834` (NIV); dark `#3987e5` (gastrostomy) /
  `#d95926` (NIV); picked via `prefers-color-scheme`, never forced dark.
- Backend with FastAPI (already in the stack) + plain `psycopg`, no ORM.
- Editing a patient at `/patients/:id` is a local preview until "Save"
  is pressed — it doesn't save itself.

## Review Focus

- **Zero patients created yet**: `/home` and `/patients` must not crash
  or sit in a confusing blank state — clear empty state required.
- **Navigating directly to `/patients/:id` with an id that doesn't
  exist** (broken link, or deleted patient): page must show "patient
  not found", not crash reading `undefined`.
- **`riluzoleUse` checkbox**: the boolean must survive
  create→edit→save without turning into a string or flipping.
- **Numeric inputs out of range** (negative age, FVC% above 100 or
  negative, negative months): the form must constrain this with
  `min`/`max`, not accept any number.
- **Backend receiving a `siteOfOnset` that isn't one of the 3 valid
  values**: must respond 422, not store it anyway.

---

### Task 1: Route skeleton + Tailwind — DONE

(Completed: routes, stub pages, Tailwind + React Router installed and wired.)

---

### Task 2: Shared types — DONE

(Completed: `frontend/src/types/patient.ts` with `PatientInput`,
`Patient`, `PredictionResponse`.)

---

### Task 3: `PatientForm`

**Files:**
- Create: `frontend/src/components/PatientForm.tsx`

**Interfaces:**
- Consumes: `PatientInput` (task 2).
- Produces: `<PatientForm value={PatientInput} onChange={(next: PatientInput) => void} />`.

- [ ] **Step 1: Implement the controlled form**

One input per `PatientInput` field (age, `siteOfOnset` select with the
3 options, months since onset, Q3, Q10, FVC%, SVC%, riluzole checkbox).
Numeric inputs with `min={0}` (age, months, FVC%, SVC%), `max={100}` on
FVC%/SVC%, `max={4}` on Q3/Q10. Every change calls `onChange` with the
whole updated `PatientInput` object (not just the changed field).

- [ ] **Step 2: Verify manually**

Mount temporarily in `PatientDetailView` with a local `useState`,
confirm every input updates state and you can't type a number outside
`min`/`max`.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/PatientForm.tsx
git commit -m "feat: add PatientForm"
```

---

### Task 4: `RiskCurveChart` and `DriverList`

**Files:**
- Create: `frontend/src/components/RiskCurveChart.tsx`, `frontend/src/components/DriverList.tsx`, `frontend/src/hooks/useChartColors.ts`

**Interfaces:**
- Consumes: `PredictionResponse` (task 2).
- Produces: `<RiskCurveChart data={PredictionResponse} />`, `<DriverList drivers={PredictionResponse['drivers']} />`, `useChartColors(): { gastrostomy: string; niv: string }`.

- [ ] **Step 1: `useChartColors`**

```ts
export function useChartColors() {
  const dark = typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return dark
    ? { gastrostomy: '#3987e5', niv: '#d95926' }
    : { gastrostomy: '#2a78d6', niv: '#eb6834' };
}
```

- [ ] **Step 2: `RiskCurveChart`** with Recharts `LineChart`: X axis =
  `timesMonths`, two `Line`s (`cifGastrostomy` with
  `colors.gastrostomy`, `cifNiv` with `colors.niv`), `Legend` with
  labels "Gastrostomy" / "NIV".

- [ ] **Step 3: `DriverList`** — one row per driver, bar width
  proportional to `Math.abs(contribution)`, color `colors.gastrostomy`
  if `contribution > 0`, `colors.niv` if `< 0`.

- [ ] **Step 4: Verify manually**

Mount temporarily with this sample `PredictionResponse` (reference
case we'll reuse through the rest of the plan — age 55, bulbar onset,
10 months, Q3 Swallowing 2, Q10 Respiratory 3, FVC% 65, SVC% 70,
riluzole true):

```ts
const SAMPLE_PREDICTION: PredictionResponse = {
  timesMonths: [0, 6, 12, 18, 24],
  cifGastrostomy: [0, 0.259, 0.451, 0.593, 0.699],
  cifNiv: [0, 0.199, 0.359, 0.486, 0.589],
  drivers: [
    { feature: 'Q3 Swallowing', contribution: 0.2 },
    { feature: 'Q10 Respiratory', contribution: -0.1 },
    { feature: 'FVC %', contribution: -0.05 },
  ],
};
```

Confirm both lines render, legend correct, and `DriverList` shows "Q3
Swallowing" longer than "FVC %" (since `0.2 > 0.05` in absolute value).

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/RiskCurveChart.tsx frontend/src/components/DriverList.tsx frontend/src/hooks/useChartColors.ts
git commit -m "feat: add RiskCurveChart and DriverList"
```

---

### Task 5: `PatientDashboard` — visual shell (hardcoded sample)

**Files:**
- Create: `frontend/src/components/PatientDashboard.tsx`
- Modify: `frontend/src/pages/PatientDetailView.tsx`, `frontend/src/pages/NewPatientView.tsx`

**Interfaces:**
- Consumes: `PatientForm` (3), `RiskCurveChart`/`DriverList` (4), `Patient`/`PatientInput`/`PredictionResponse` (2).
- Produces: `<PatientDashboard patient={Patient} onSaved={(p: Patient) => void} />`, `summarize(prediction: PredictionResponse): string`.

No `getPrediction`/`createPatient`/`updatePatient` calls yet — this
task is the shell: form + live local recompute + chart + summary +
disclaimer, feeding on a hardcoded sample prediction. Real wiring to
the mock API happens in task 9.

- [ ] **Step 1: `summarize(prediction: PredictionResponse): string`**

```ts
export function summarize(prediction: PredictionResponse): string {
  const { timesMonths, cifGastrostomy, cifNiv } = prediction;
  for (let i = 0; i < timesMonths.length; i++) {
    if (cifGastrostomy[i] > cifNiv[i]) return `At ${timesMonths[i]} months, gastrostomy risk exceeds NIV risk`;
    if (cifNiv[i] > cifGastrostomy[i]) return `At ${timesMonths[i]} months, NIV risk exceeds gastrostomy risk`;
  }
  return 'Similar risk between gastrostomy and NIV';
}
```

Always estimate/trend tone — never "gastrostomy likely" or any other
categorical claim (spec anti-goal).

- [ ] **Step 2: Implement `PatientDashboard`**

Local state `input: PatientInput`, initialized from `patient.
For now, derive the displayed prediction with a **hardcoded, fixed
function** `fakePredict(input: PatientInput): PredictionResponse` in
the same file — same shape as the `SAMPLE_PREDICTION` from task 4, but
you can just return that same constant regardless of `input` for now
(it becomes real in task 9; don't try to make it react to input yet).
Renders: fixed disclaimer ("Prediction based on a model still in
development/simulated"), sidebar with
`PatientForm value={input} onChange={setInput}`, main area with the
summary text (`summarize`) followed by `RiskCurveChart`/`DriverList`,
"Save" button that for now just calls `onSaved(patient)` unchanged
(no real save logic yet — that's task 10).

- [ ] **Step 3: `PatientDetailView` and `NewPatientView` render it with a hardcoded sample patient**

```ts
const SAMPLE_PATIENT: Patient = {
  id: 'sample-1',
  createdAt: new Date().toISOString(),
  name: 'Jane Doe',
  age: 55,
  siteOfOnset: 'bulbar',
  monthsSinceOnset: 10,
  alsfrs: { q3Swallowing: 2, q10Respiratory: 3 },
  fvcPercent: 65,
  svcPercent: 70,
  riluzoleUse: true,
};
```

**Superseded during build:** `NewPatientView` ended up NOT using
`PatientDashboard` — showing a live prediction over example data while
creating a patient was confusing, not helpful. `PatientDetailView`
renders `<PatientDashboard patient={SAMPLE_PATIENT} onSaved={() => {}} />`
as planned (ignore the route's `:id` param for now, task 10 replaces
the hardcoded patient with the real one). `NewPatientView` instead
renders `PatientForm` directly with a blank `PatientInput` (no chart,
no driver list) and a "Save" button that currently just
`navigate('/patients')` — no real persistence yet, that's task 10's
`createPatient()` wiring.

- [ ] **Step 4: Verify manually**

Visit `/patients/anything`: shows the dashboard with the sample
patient's data pre-filled, the sample prediction's curve/drivers, and
the disclaimer. Changing a form field updates the form's own state
even though the chart won't react yet (expected — `fakePredict`
ignores `input` for now). Visit `/patients/new`: shows a blank form,
no chart, "Save" navigates to `/patients`.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/PatientDashboard.tsx frontend/src/pages/PatientDetailView.tsx frontend/src/pages/NewPatientView.tsx
git commit -m "feat: add PatientDashboard visual shell"
```

---

### Task 6: Patient list — visual shell (hardcoded sample)

**Files:**
- Create: `frontend/src/components/PatientRow.tsx`
- Modify: `frontend/src/pages/PatientListView.tsx`

**Interfaces:**
- Consumes: `Patient` (2).
- Produces: `<PatientRow patient={Patient} />`.

- [ ] **Step 1: `PatientRow`** — a clickable row (`<Link to={`/patients/${patient.id}`}>`) showing `patient.name`, plus a short formatted `createdAt` and `siteOfOnset` as secondary detail.

- [ ] **Step 2: `PatientListView`** with a hardcoded array of 2 sample patients (reuse the shape from task 5's `SAMPLE_PATIENT`, plus one more with healthier values — e.g. `name: 'John Smith'`, age 48, `siteOfOnset: 'limb'`, `monthsSinceOnset: 4`, `alsfrs: { q3Swallowing: 4, q10Respiratory: 4 }`, `fvcPercent: 95`, `svcPercent: 95`, `riluzoleUse: false`). Render one `PatientRow` per sample patient, plus a "New patient" link to `/patients/new`. Also render the empty-state message ("You haven't added any patients yet.") in a comment or temporarily toggle the array to `[]` to eyeball it — real empty-state logic (based on an actually-empty list) lands in task 10.

- [ ] **Step 3: Verify manually**

Visit `/patients`: see the 2 sample rows, click one, lands on
`/patients/:id` (shows the dashboard from task 5, still with its own
hardcoded sample for now — expected, not wired together yet).

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/PatientRow.tsx frontend/src/pages/PatientListView.tsx
git commit -m "feat: add patient list visual shell"
```

---

### Task 7: Alerts and `/home` — visual shell (hardcoded sample)

**Files:**
- Create: `frontend/src/components/AlertList.tsx`
- Modify: `frontend/src/pages/HomeView.tsx`

**Interfaces:**
- Consumes: `Patient` (2).
- Produces: `<AlertList alerts={{ patient: Patient; monthsToEvent: number }[]} />`.

- [ ] **Step 1: `AlertList`** — one row per alert
  (`<Link to={`/patients/${patient.id}`}>`), shows `monthsToEvent`.
  Caller is responsible for sorting (component just renders the array
  order it's given). If `alerts` is empty: "No alerts right now."

- [ ] **Step 2: `HomeView`**

`<h1>Hello, Bob</h1>` (hardcoded name). Hardcoded array of 2 sample
alerts reusing the two sample patients from task 6, with made-up
`monthsToEvent` values (e.g. `6` and `20`) just to see the list laid
out, sorted ascending by `monthsToEvent`. Real derivation (from actual
predictions, filtered by horizon) lands in task 11.

- [ ] **Step 3: Verify manually**

Visit `/home`: see "Hello, Bob" and the 2 hardcoded alerts, closest
first. Clicking one lands on `/patients/:id`.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/AlertList.tsx frontend/src/pages/HomeView.tsx
git commit -m "feat: add alerts and home view visual shell"
```

---

### Task 8: Visual language

**Decision reversal (superseding the original spec):** dark theme is
the only theme, not an OS-triggered toggle — `prefers-color-scheme` is
no longer consulted. Brand accent is emerald green (not violet→blue).
Fonts are DM Sans (body) + Space Grotesk (display/headings) via Google
Fonts (already wired in `index.html`/`index.css`), not system sans —
a deliberate branded look, not neutral-clinical.

**Files:**
- Create: `frontend/src/components/icons/LungIcon.tsx`, `frontend/src/components/icons/StomachIcon.tsx`
- Modify: `frontend/src/hooks/useChartColors.ts` (drop the light/dark branch, always return the dark pair), `frontend/src/App.tsx` / `AppHeader.tsx` (already exist — add the status badge), `frontend/src/components/PatientForm.tsx` (`InfoIcon` tooltip on Q3/Q10 — `InfoIcon` already exists from earlier work), `frontend/src/components/RiskCurveChart.tsx` (legend with icons)

**Interfaces:**
- Produces: 2 new SVG icons (`size?: number`, color via `currentColor`), updated `useChartColors(): { gastrostomy: string; niv: string }` (dark pair only).

- [ ] **Step 1: Simplify `useChartColors`** — drop the `matchMedia` branch entirely, always return `{ gastrostomy: '#3987e5', niv: '#d95926' }` (the dark-mode pair; no light pair needed anymore).

- [ ] **Step 2: `AppHeader` status badge** — add a pill badge next to the
  title, e.g. "Simulated model · Research use only" with an `InfoIcon`,
  rounded-full, subtle border, matches the reference mockup's header
  layout (title | subtitle | badge, right-aligned).

- [ ] **Step 3: `LungIcon`/`StomachIcon`** — same simple-line-SVG pattern
  as the existing `InfoIcon` (`stroke="currentColor" fill="none"`,
  default size 18px). Exact shape is your call — not an architecture
  decision.

- [ ] **Step 4: Apply**

`InfoIcon` next to "Q3 Swallowing"/"Q10 Respiratory" labels in
`PatientForm`, with `title="..."` (native tooltip). `LungIcon`/
`StomachIcon` in `RiskCurveChart`'s legend, next to "NIV"/"Gastrostomy".
Sweep every component built so far (`PatientForm`, `PatientDashboard`,
`PatientRow`, `AlertList`, `PatientListView`, `HomeView`) and drop any
leftover `dark:` — prefixed classes now that there's no light mode to
fall back to; the "dark" colors become the only colors.

- [ ] **Step 5: Verify manually**

No OS-theme toggle to test anymore — just confirm the whole app reads
consistently dark, no stray light-background patches left over from
earlier `bg-white`/`dark:bg-neutral-900` pairs. Hover the form's `i`
icons and see the tooltip.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/icons frontend/src/components/AppHeader.tsx frontend/src/hooks/useChartColors.ts frontend/src/components/RiskCurveChart.tsx frontend/src/components/PatientForm.tsx frontend/src/components/PatientDashboard.tsx frontend/src/components/PatientRow.tsx frontend/src/components/AlertList.tsx frontend/src/pages/PatientListView.tsx frontend/src/pages/HomeView.tsx
git commit -m "feat: commit to dark-only emerald visual language"
```

---

### Task 9: Mock prediction API — wire into the dashboard

**Files:**
- Create: `frontend/src/api/prediction.ts`
- Modify: `frontend/src/components/PatientDashboard.tsx` (remove `fakePredict`, call the real mock)

**Interfaces:**
- Consumes: `PatientInput`, `PredictionResponse` (task 2).
- Produces: `getPrediction(input: PatientInput): Promise<PredictionResponse>`.

- [ ] **Step 1: Implement `getPrediction`**

```ts
const TIMES_MONTHS = [0, 6, 12, 18, 24];

export async function getPrediction(input: PatientInput): Promise<PredictionResponse> {
  const gastroRate = 0.02 + (4 - input.alsfrs.q3Swallowing) * 0.015;
  const nivRate =
    0.02 +
    (4 - input.alsfrs.q10Respiratory) * 0.012 +
    Math.max(0, 70 - input.fvcPercent) * 0.001;

  const cifGastrostomy = TIMES_MONTHS.map((t) => 1 - Math.exp(-gastroRate * t));
  const cifNiv = TIMES_MONTHS.map((t) => 1 - Math.exp(-nivRate * t));

  const drivers = [
    { feature: 'Q3 Swallowing', contribution: (4 - input.alsfrs.q3Swallowing) * 0.1 },
    { feature: 'Q10 Respiratory', contribution: -(4 - input.alsfrs.q10Respiratory) * 0.1 },
    { feature: 'FVC %', contribution: -Math.max(0, 70 - input.fvcPercent) * 0.01 },
  ];

  return { timesMonths: TIMES_MONTHS, cifGastrostomy, cifNiv, drivers };
}
```

Clearly fake formula (simple exponential) — never presents itself as a
validated clinical model; that's why the UI disclaimer is mandatory.

- [ ] **Step 2: Verify the formula in isolation**

With the reference input from task 4/5 (`age: 55, siteOfOnset:
'bulbar', monthsSinceOnset: 10, alsfrs: { q3Swallowing: 2,
q10Respiratory: 3 }, fvcPercent: 65, svcPercent: 70, riluzoleUse:
true`), confirm the output matches the `SAMPLE_PREDICTION` from task 4
(±0.01 rounding).

- [ ] **Step 3: Wire into `PatientDashboard`**

Remove `fakePredict`. Add a `useEffect` that calls
`getPrediction(input)` whenever `input` changes and stores the result
in state; render the chart/driver list/summary from that instead of
the hardcoded constant.

- [ ] **Step 4: Verify manually**

At `/patients/new` (still showing the hardcoded sample patient from
task 5 — that's fixed in task 10): change Q3 Swallowing and watch the
gastrostomy curve and the summary text actually move now.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/api/prediction.ts frontend/src/components/PatientDashboard.tsx
git commit -m "feat: add mock prediction and wire it into the dashboard"
```

---

### Task 10: Mock patients API — wire into list, detail, new, home

**Files:**
- Create: `frontend/src/api/patients.ts`
- Modify: `frontend/src/pages/PatientListView.tsx`, `frontend/src/pages/PatientDetailView.tsx`, `frontend/src/pages/NewPatientView.tsx`, `frontend/src/components/PatientDashboard.tsx`

**Interfaces:**
- Consumes: `PatientInput`, `Patient` (task 2).
- Produces: `listPatients(): Promise<Patient[]>`, `getPatient(id: string): Promise<Patient | undefined>`, `createPatient(input: PatientInput): Promise<Patient>`, `updatePatient(id: string, input: PatientInput): Promise<Patient>`.

- [ ] **Step 1: Implement with an in-memory array inside the module**

Exact signatures (body: `let patients: Patient[] = []` inside the
module; `createPatient` generates `id` with `crypto.randomUUID()` and
`createdAt` with `new Date().toISOString()`; `updatePatient` throws if
the `id` doesn't exist).

- [ ] **Step 2: Verify in isolation**

From the browser console (or a temporary call): create a patient,
confirm `listPatients()` returns it, `getPatient(id)` returns it,
`getPatient('does-not-exist')` returns `undefined`, `updatePatient`
changes a field and `listPatients()` reflects it.

- [ ] **Step 3: Wire into `PatientListView`**

Replace the hardcoded array with `listPatients()` in a `useEffect`.
Real empty state now applies when the list is actually `[]`.

- [ ] **Step 4: Wire into `PatientDetailView` and `NewPatientView`**

`PatientDetailView` reads `id` from the route (`useParams<{ id: string }>()`),
calls `getPatient(id)`. While loading: "Loading...". If `getPatient`
returns `undefined`: "Patient not found". Otherwise renders
`<PatientDashboard patient={patient} onSaved={...} />` — `PatientDashboard`'s
"Save" button calls `updatePatient(patient.id, input)`, then `onSaved`.

`NewPatientView` does **not** go through `PatientDashboard` (see task 9's
note — it's form-only by design). Its own "Save" button calls
`createPatient(input)` directly, then `navigate('/patients')` — lands on
the list, not the new patient's detail page (matches the "fill in, save,
find it in the list, click in" flow decided during the glassmorphism
brainstorm).

- [ ] **Step 5: Verify manually**

At `/patients`: empty state with zero patients, create one from
`/patients/new`, it now appears in the list for real, clicking it
shows its real data. At `/patients/:id`: change a value, do NOT press
Save, refresh — value reverts (confirms edits are preview-only).
Toggle the riluzole checkbox, Save, refresh — stays checked (boolean
round-trip). Visit `/patients/some-fake-id` → "Patient not found".

- [ ] **Step 6: Commit**

```bash
git add frontend/src/api/patients.ts frontend/src/pages/PatientListView.tsx frontend/src/pages/PatientDetailView.tsx frontend/src/pages/NewPatientView.tsx frontend/src/components/PatientDashboard.tsx
git commit -m "feat: add mock patient persistence and wire it into the app"
```

---

### Task 11: Real alerts

**Files:**
- Create: `frontend/src/lib/alerts.ts`
- Modify: `frontend/src/pages/HomeView.tsx`

**Interfaces:**
- Consumes: `listPatients` (task 10), `getPrediction` (task 9), `Patient`/`PredictionResponse` (task 2).
- Produces: `monthsToNearestEvent(prediction: PredictionResponse): number | null`.

- [ ] **Step 1: `monthsToNearestEvent` in `alerts.ts`**

```ts
const EVENT_THRESHOLD = 0.5;

export function monthsToNearestEvent(prediction: PredictionResponse): number | null {
  for (let i = 0; i < prediction.timesMonths.length; i++) {
    if (prediction.cifGastrostomy[i] >= EVENT_THRESHOLD || prediction.cifNiv[i] >= EVENT_THRESHOLD) {
      return prediction.timesMonths[i];
    }
  }
  return null;
}
```

- [ ] **Step 2: Wire into `HomeView`**

Remove the hardcoded alerts array. `useEffect`: `listPatients()`, for
each patient call `getPrediction(patient)`, compute
`monthsToNearestEvent`, filter to `!== null && <= 12` (constant
`ALERT_HORIZON_MONTHS = 12`), sort ascending, pass to `AlertList`.

- [ ] **Step 3: Verify manually**

With zero patients: "No alerts right now." Create a patient with low
`q3Swallowing` (e.g. 0) and low `fvcPercent`: should appear on `/home`
(its gastrostomy curve crosses 0.5 before 12 months with these values
— check against task 9's formula). Create a "healthy" patient (Q3=4,
Q10=4, FVC=100): should NOT appear.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/lib/alerts.ts frontend/src/pages/HomeView.tsx
git commit -m "feat: compute real alerts from predictions"
```

---

### Task 12: Backend — schema and connection

**Files:**
- Create: `backend/src/backend/app/db.py`, `backend/src/backend/app/models.py`

**Interfaces:**
- Produces: `get_connection()`, `init_db()`, Pydantic `AlsfrsScores`, `PatientInput`, `Patient`.

- [ ] **Step 1: `.env`** — add `DATABASE_URL=postgresql://<user>:<pass>@localhost:5432/<db>`
  (local Postgres setup — docker or local install — is your call,
  whatever's easiest on your machine).

- [ ] **Step 2: `db.py`**

```python
import os
import psycopg

def get_connection():
    return psycopg.connect(os.environ["DATABASE_URL"])

def init_db() -> None:
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS patients (
                id UUID PRIMARY KEY,
                name TEXT NOT NULL,
                age INTEGER NOT NULL,
                sex_male BOOLEAN NOT NULL,
                site_of_onset TEXT NOT NULL,
                months_since_onset NUMERIC NOT NULL,
                q1_speech INTEGER NOT NULL,
                q2_salivation INTEGER NOT NULL,
                q3_swallowing INTEGER NOT NULL,
                r1_dyspnea INTEGER NOT NULL,
                r2_orthopnea INTEGER NOT NULL,
                base_weight_kg NUMERIC NOT NULL,
                fvc_percent NUMERIC NOT NULL,
                svc_percent NUMERIC NOT NULL,
                riluzole_use BOOLEAN NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
        """)
```

Columns here match the real model's 11 features (`Age`, `sex_male`,
`is_bulbar` derived from `site_of_onset`, `symptom_duration_days`
derived from `months_since_onset`, `Q1_Speech`, `Q2_Salivation`,
`Q3_Swallowing`, `R_1_Dyspnea`, `R_2_Orthopnea`, `base_weight_kg`,
`baseline_fvc_pct` derived from `max(fvc_percent, svc_percent)`) plus
`name`/`riluzole_use` which aren't model inputs but are worth keeping
for clinical context. No `q10_respiratory` column — real model doesn't
use it (see "Real model alignment" above).

- [ ] **Step 3: `models.py`** — Pydantic with the same camelCase field
  names as the TS types (so the JSON needs no translation):

```python
from typing import Literal
from pydantic import BaseModel

class AlsfrsScores(BaseModel):
    q1Speech: int
    q2Salivation: int
    q3Swallowing: int
    r1Dyspnea: int
    r2Orthopnea: int

class PatientInput(BaseModel):
    name: str
    age: int
    sexMale: bool
    siteOfOnset: Literal['bulbar', 'limb', 'bulbar_and_limb']
    monthsSinceOnset: float
    alsfrs: AlsfrsScores
    baseWeightKg: float
    fvcPercent: float
    svcPercent: float
    riluzoleUse: bool

class Patient(PatientInput):
    id: str
    createdAt: str
```

- [ ] **Step 4: Verify manually**

With Postgres running and `DATABASE_URL` set: run
`uv run python -c "from backend.app.db import init_db; init_db()"`
from `backend/`. Check with `psql $DATABASE_URL -c '\d patients'` that
the table exists with the expected columns.

- [ ] **Step 5: Commit**

```bash
git add backend/src/backend/app/db.py backend/src/backend/app/models.py
git commit -m "feat: add Postgres schema and patient models"
```

---

### Task 13: Backend — patient repository

**Files:**
- Create: `backend/src/backend/app/patients_repo.py`

**Interfaces:**
- Consumes: `get_connection` (12), `PatientInput`, `Patient` (12).
- Produces: `list_patients() -> list[Patient]`, `get_patient(id: str) -> Patient | None`, `create_patient(input: PatientInput) -> Patient`, `update_patient(id: str, input: PatientInput) -> Patient | None`.

- [ ] **Step 1: Implement the 4 functions with `psycopg`**

Parametrized SQL (`%s`, never string interpolation — SQL injection).
`create_patient` generates `id = str(uuid.uuid4())` in Python before
inserting. Each function reconstructs the `Patient` object (with
nested `alsfrs`) from the table's flat columns.

- [ ] **Step 2: Verify manually**

Temporary script or REPL (`uv run python`) calling the 4 functions in
order: create a patient, list (shows up), get by id, update a field,
list again (reflects the change), get with a fake id (returns `None`).

- [ ] **Step 3: Commit**

```bash
git add backend/src/backend/app/patients_repo.py
git commit -m "feat: add patient repository (Postgres CRUD)"
```

---

### Task 14: Backend — FastAPI endpoints

**Files:**
- Modify: `backend/src/backend/app/main.py`

**Interfaces:**
- Consumes: `patients_repo` (13), `models` (12), `init_db` (12).
- Produces: `GET /patients`, `GET /patients/{id}`, `POST /patients`, `PUT /patients/{id}`.

- [ ] **Step 1: Implement the FastAPI app**

`CORSMiddleware` with `allow_origins=["http://localhost:5173"]` (Vite's
default port). `@app.on_event("startup")` calls `init_db()`.
`GET /patients/{id}` and `PUT /patients/{id}` return 404
(`HTTPException(status_code=404)`) if `get_patient`/`update_patient`
return `None`.

- [ ] **Step 2: Verify manually**

`uv run uvicorn backend.app.main:app --reload` from `backend/`.

```bash
curl -X POST localhost:8000/patients -H 'Content-Type: application/json' \
  -d '{"name":"Jane Doe","age":55,"sexMale":false,"siteOfOnset":"bulbar","monthsSinceOnset":10,"alsfrs":{"q1Speech":3,"q2Salivation":3,"q3Swallowing":2,"r1Dyspnea":3,"r2Orthopnea":4},"baseWeightKg":58,"fvcPercent":65,"svcPercent":70,"riluzoleUse":true}'
# Expected: 200, JSON with id and createdAt

curl localhost:8000/patients
# Expected: array with the created patient

curl localhost:8000/patients/does-not-exist
# Expected: 404

curl -X POST localhost:8000/patients -H 'Content-Type: application/json' \
  -d '{"name":"Jane Doe","age":55,"sexMale":false,"siteOfOnset":"invalid","monthsSinceOnset":10,"alsfrs":{"q1Speech":3,"q2Salivation":3,"q3Swallowing":2,"r1Dyspnea":3,"r2Orthopnea":4},"baseWeightKg":58,"fvcPercent":65,"svcPercent":70,"riluzoleUse":true}'
# Expected: 422 (invalid siteOfOnset)
```

- [ ] **Step 3: Commit**

```bash
git add backend/src/backend/app/main.py
git commit -m "feat: add FastAPI patient endpoints"
```

---

### Task 15: Connect frontend to the real backend

**Files:**
- Modify: `frontend/src/api/patients.ts`

**Interfaces:**
- Consumes: endpoints from task 14.
- Produces: same signatures as task 10, now backed by `fetch`.

- [ ] **Step 1: Replace the body of the 4 functions with `fetch` to `http://localhost:8000/patients...`**

Signatures identical to task 10 — no other file changes.

- [ ] **Step 2: Verify manually (end to end)**

With backend (`uvicorn`) and frontend (`pnpm dev`) both running: create
a patient from `/patients/new`, confirm it shows up on `/patients` and
`/home` (if within the alert horizon). Stop and restart the frontend
(`Ctrl+C`, `pnpm dev` again) — the patient is still in the list (proves
it now really persists, not the old in-memory array).

- [ ] **Step 3: Commit**

```bash
git add frontend/src/api/patients.ts
git commit -m "feat: connect frontend to real patient backend"
```

---

### Task 16: Align `PatientInput` with the real model's features — SUPERSEDED

Superseded by task 19's request contract (section 1), which is more
complete (nullable `r1Dyspnea`/`r2Orthopnea`/`baseWeightKg`/
`fvcPercent`/`svcPercent`, matching what the real backend actually
needs for "unknown" vs "zero"). Don't do this task standalone — go
straight to task 19 instead, which absorbs it.

---

### Task 17: Backend — real prediction endpoint — DONE (by teammate, commit `0410842`)

Built as `backend/src/backend/app/predict.py` + `main.py` wiring.
Richer than what was planned here: adds an eligibility check (FVC/SVC
< 50% → `eligible: false`, matching doc §7), percentiles against a
reference cohort, per-feature drivers (Cox coefficient contributions,
not a placeholder), and a third **death** model as a competing event.
`is_bulbar` already uses `siteOfOnset in ("bulbar", "bulbar_and_limb")`
(the stale `== "bulbar"` example originally here is wrong — don't
copy it from an old local checkout).

---

### Task 18: Backend — personalized risk curves — DONE (by teammate, commit `0410842`)

Built as `backend/src/backend/app/cif.py`. Better than the plan below:
instead of Aalen-Johansen (cohort-only, can't personalize) or naive
`1 - S(t)` (biased under competing risks), it combines the per-patient
cumulative hazard from all three Cox models (`predict_cumulative_hazard_function`)
via the correct cause-specific-hazards → CIF construction, so curves
are both personalized **and** properly adjusted for competing risks
(`CIF_N + CIF_R + CIF_D <= 1` by construction). Solves exactly the
tension flagged below without the tradeoff. Original plan kept for
context, not to be re-implemented:

<details>
<summary>Original Task 18 plan (superseded, kept for context)</summary>

### Task 18 (superseded): Backend — personalized risk curves (+ optional cohort reference)

**Why two tiers, not one:** Aalen-Johansen (doc §9's suggested fix) is
the *statistically correct* way to estimate cumulative incidence under
competing risks — but it's fit on a cohort's `(duration, event)` pairs,
so it only ever produces a **population-level** curve. It cannot be
fit per single incoming patient (there's no "cohort" of one). The
already-trained Cox models (`nutrition_model.joblib`/
`respiratory_model.joblib`) *can* give a genuinely personalized curve
per patient, because their baseline hazard was already estimated on
the full cohort during training (`train_models.py`) — evaluating it for
a new patient at request time needs no cohort, just that one row. The
honest tradeoff: that per-patient curve is a **cause-specific hazard**
curve, treating the competing event as censoring — not adjusted for
competing risks the way Aalen-Johansen is. Label it as such; don't call
it a calibrated probability.

**Files:**
- Create: `backend/src/backend/app/cif.py` (serving code — per-patient curve from the existing Cox bundles, no new training script)
- Modify: `backend/src/backend/app/predict.py` / `main.py` (extend `/predict` response)
- Optional/stretch: `backend/src/backend/ml/train_cif.py` (Aalen-Johansen cohort reference, separate training script)

**Interfaces:**
- Consumes: `nutrition_model.joblib`/`respiratory_model.joblib` (already trained, task 17's bundles — `sksurv`'s `CoxPHSurvivalAnalysis` pipeline, already a dependency), `PatientInput` (task 16 shape).
- Produces: `/predict` response gains `timesMonths: number[]`, `cifGastrostomy: number[]`, `cifNiv: number[]` (cause-specific, per-patient — see caveat above), alongside the existing `nutritionRiskScore`/`respiratoryRiskScore` (task 17). `RiskCurveChart`/`summarize()`/alert-ranking (task 11) keep their exact shape and props unchanged — only `api/prediction.ts`'s body changes (mock formula → `fetch`), same pattern as task 15.

- [ ] **Step 1: Evaluate the per-patient cumulative hazard from the existing Cox pipeline**

```python
X = to_features(patient)  # same helper as task 17

def cif_curve(bundle, X_row, times_months):
    model = bundle["model"]  # the fitted sklearn Pipeline
    cox = model.named_steps["coxphsurvivalanalysis"]  # last pipeline step
    X_transformed = model[:-1].transform(X_row)  # run imputer + scaler, skip final predict
    surv_fns = cox.predict_survival_function(X_transformed)
    survival_at_t = surv_fns[0](times_months)
    return [1 - s for s in survival_at_t]  # cause-specific cumulative incidence (not competing-risk-adjusted)
```

Adjust `named_steps` key to match the actual pipeline step name printed
by `bundle["model"].named_steps.keys()` — don't guess it blind, check
in a REPL first.

- [ ] **Step 2: Wire into `/predict`**

Call `cif_curve` once per model (nutrition → `cifGastrostomy`, respiratory
→ `cifNiv`) at `timesMonths = [0, 6, 12, 18, 24]` (same points as task
9's mock, for continuity), add both arrays to the existing response dict.

- [ ] **Step 3: Verify manually**

```bash
curl -X POST localhost:8000/predict -H 'Content-Type: application/json' -d '{...same body as task 17...}'
# Expected: response now also has timesMonths/cifGastrostomy/cifNiv,
# non-decreasing over time (0 to 1), AND the curve changes when you
# change alsfrs.q3Swallowing or fvcPercent in the body — proves it's
# per-patient, not a fixed cohort curve.
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/backend/app/cif.py backend/src/backend/app/predict.py backend/src/backend/app/main.py
git commit -m "feat: add per-patient cause-specific risk curves to /predict"
```

- [ ] **Step 5 (stretch, only if time): Aalen-Johansen cohort reference**

For a statistically correct, competing-risk-adjusted *population*
curve to sanity-check the per-patient one against (not a replacement —
it can't be personalized): fit once, offline, on the full training
cohort (`lifelines.AalenJohansenFitter`, already a dependency, no new
install):

```python
from lifelines import AalenJohansenFitter

ajf_n = AalenJohansenFitter()
ajf_n.fit(durations=df["event_time_months"], event_observed=df["event_type"], event_of_interest=1)  # N

ajf_r = AalenJohansenFitter()
ajf_r.fit(durations=df["event_time_months"], event_observed=df["event_type"], event_of_interest=2)  # R
```

Save as a separate joblib bundle (`train_cif.py` → `cif_estimator.joblib`),
expose as a distinct field (e.g. `cohortCifGastrostomy`/`cohortCifNiv`)
so it's never confused with the per-patient curve from steps 1-2. This
step is genuinely optional — steps 1-4 alone are already a real,
honest upgrade over the task 9 mock.

</details>

---

### Task 19: Frontend — adapt to the real `/predict` contract

**Why:** the backend (tasks 17-18, done) no longer returns the mock's
shape. Differences that break the UI if ignored: the response can be
"not applicable" (curves become `null`), `timesMonths` can have fewer
than 5 points, a third curve (death) can appear, `drivers` can be
empty, and several request fields are now nullable. This is a small
change per component, but it is **not** zero: types, the API layer,
the chart, the dashboard, the alert logic and the legend copy all move.

> Source of truth for the contract: `backend/src/backend/app/predict.py`
> (`PredictionRequest`, `RiskPrediction`). If the backend changes,
> update the types below first, then run `tsc -b` and fix every error
> it reports.

**Files:**
- Modify: `frontend/src/types/patient.ts`, `frontend/src/api/prediction.ts`, `frontend/src/components/PatientForm.tsx`, `frontend/src/components/RiskCurveChart.tsx`, `frontend/src/components/PatientDashboard.tsx`, `frontend/src/components/DriverList.tsx`, `frontend/src/hooks/useChartColors.ts`, `frontend/src/components/AppHeader.tsx`, the alert/summary logic from task 11 (`AlertList`, `summarize()`), `PatientRow`/`PatientListView`/`HomeView`, and every hardcoded sample.
- Create: `frontend/src/components/NotApplicableNotice.tsx`, `frontend/src/lib/curves.ts` (the `valueAt` helper), optionally `frontend/src/api/mockPrediction.ts` (the old mock, kept behind a flag).

---

#### 1. Request contract (`PatientInput`) — supersedes task 16's types

Unknown must be `null`, never `0`: an ALSFRS-R item of 0 means "worst",
so a blank field silently sent as 0 corrupts the prediction.

```ts
export interface PatientInput {
  name: string;                       // stays in the patient record only
  age: number;
  sexMale: boolean;
  siteOfOnset: 'bulbar' | 'limb' | 'bulbar_and_limb';
  monthsSinceOnset: number;
  alsfrs: {
    q1Speech: number;
    q2Salivation: number;
    q3Swallowing: number;
    r1Dyspnea: number | null;         // ALSFRS-R only; null = unknown
    r2Orthopnea: number | null;       // ALSFRS-R only; null = unknown
  };
  baseWeightKg: number | null;        // null = unknown
  fvcPercent: number | null;          // at least one of fvc / svc is required
  svcPercent: number | null;
  riluzoleUse: boolean;               // clinical record only, never a model input
}
```

`PatientForm`:
- An empty numeric input produces `null`, not `0` or `NaN`. Check this in the browser's Network tab.
- FVC and SVC: both optional, but at least one must be filled; show an inline error otherwise. Helper text: "If both are entered, FVC is used."
- Constrain inputs to training-compatible ranges, not to arbitrary maxima (FVC/SVC % can legitimately exceed 100; backend accepts up to 160).
- Weight `min > 20`, age `1-120`, months since onset `> 0`; ALSFRS items `0-4` integers.
- Add an "Unknown" affordance for R1, R2 and weight (for example an "Unknown" checkbox that disables the input and sets `null`).

#### 2. Response contract (`PredictionResponse`) — discriminated union

```ts
interface PredictionBase {
  ineligibleReasons: string[];
  warnings: string[];
  models: Record<string, string>;
  note: string;
}

export type PredictionResponse =
  | (PredictionBase & { eligible: false })
  | (PredictionBase & {
      eligible: true;
      timesMonths: number[];              // 1 to 5 points, starts at 0, may stop before 24
      cifGastrostomy: number[];           // same length as timesMonths, values 0-1
      cifNiv: number[];
      cifDeath: number[] | null;          // null if no death model is loaded
      horizonMonths: number | null;       // curves are cut where training follow-up runs out
      competingEventsModeled: string[];
      nutritionRiskScore: number;         // raw cause-specific score, not a probability
      respiratoryRiskScore: number;
      nutritionPercentile: number | null; // 0-100 in the reference cohort; null on old bundles
      respiratoryPercentile: number | null;
      drivers: { feature: string; contribution: number }[];
      driversAvailable: boolean;
    });
```

Because it is a union on `eligible`, TypeScript forces every consumer
to check `eligible` before touching a curve. Do not weaken it to
optional fields.

#### 3. API layer (`api/prediction.ts`)

- Keep the signature `getPrediction(input, signal?) => Promise<PredictionResponse>`; replace the body with a real `POST /predict`.
- Strip fields that are not model inputs before sending: `name` and `riluzoleUse` must not go to this endpoint.
- Base URL from `import.meta.env.VITE_API_URL` (default `http://localhost:8000`). The backend only allows the origin `http://localhost:5173` and the headers `Content-Type`; keep the dev server on that port.
- Error handling: `422` becomes a form-level error listing the invalid fields; network failure and `5xx` become a retryable error state, never a blank chart.
- Keep the old mock in `mockPrediction.ts` behind `VITE_USE_MOCK=true` for offline demos, with the existing "illustrative" disclaimer. It must never be served as real output.

```ts
export async function getPrediction(
  input: PatientInput,
  signal?: AbortSignal,
): Promise<PredictionResponse> {
  const { name: _name, riluzoleUse: _riluzole, ...modelInput } = input;
  const res = await fetch(`${API_URL}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(modelInput),
    signal,
  });
  if (res.status === 422) throw new PredictionInputError(await res.json());
  if (!res.ok) throw new Error(`Prediction failed (${res.status})`);
  return res.json();
}
```

#### 4. Dashboard (`PatientDashboard`)

- If predictions refresh while the user edits the form: debounce (about 400 ms) and cancel the previous request with `AbortController`; ignore out-of-order responses.
- Render by state: loading, error (with retry), `eligible === false` → `NotApplicableNotice`, `eligible === true` → chart + drivers.
- `NotApplicableNotice`: show `ineligibleReasons`; hide the chart, the drivers and any score or percentile. Do not show an empty chart.
- Always render `warnings[]` in a visible, non-dismissible list next to the chart, and `note` under the chart.
- Optional: a small "relative position" line from the percentiles ("percentile among reference-cohort patients; higher = higher relative risk"). If not displayed in this iteration, leave the fields in the type but do not render them.

#### 5. Chart (`RiskCurveChart`)

- Do not hardcode 0-24 months or 5 points. Derive the x-axis from `timesMonths`; y-axis is 0-1 shown as a percentage.
- If `timesMonths.length < 2` (follow-up support too short), show "Not enough follow-up data to draw curves" instead of the chart.
- If `horizonMonths` is set and below the usual 24 months, annotate "Curves shown up to {horizonMonths} months (limit of the training follow-up)".
- Third series for `cifDeath`, drawn only when it is non-null. Colour: a neutral grey that is distinct from the blue/orange pair, verified for contrast on the dark background (`useChartColors` returns `{ gastrostomy, niv, death }`).
- Legend and title use first-event wording. Replace the current "Gastrostomy" / "NIV" labels:
  - Title: "Probability that each event is the first to occur"
  - Nutrition: "Nutrition event (gastrostomy marker or ≥10% weight loss)"
  - Respiratory: "Respiratory event (NIV indication proxy)"
  - Death: "Death before either event" (this is **not** overall death risk, and it will look low; keep the wording exact)
- Tooltip: show the percentage with one decimal and the month.

#### 6. Drivers (`DriverList`)

- Props and sign convention are unchanged (positive = pushes toward the nutrition event, negative = toward the respiratory event); only relabel the axis ends accordingly.
- Add an empty state for `driversAvailable === false` (empty list): "Driver breakdown is not available for this model."
- Do not assume exactly 5 items.

#### 7. Alerts, list and summaries (task 11 and `summarize()`)

- A patient with `eligible === false` is never ranked or alerted on; show a "Not applicable" badge in `PatientRow` and skip the patient in `AlertList`.
- Reading a value at a given horizon (for example "risk at 12 months") must go through a helper, because the array may not contain that point:

```ts
// frontend/src/lib/curves.ts
export function valueAt(times: number[], values: number[], t: number): number {
  const tt = Math.min(t, times[times.length - 1]);
  for (let i = 1; i < times.length; i++) {
    if (tt <= times[i]) {
      const f = (tt - times[i - 1]) / (times[i] - times[i - 1]);
      return values[i - 1] + f * (values[i] - values[i - 1]);
    }
  }
  return values[values.length - 1];
}
```

- When `horizonMonths` is below the alert horizon, evaluate at the horizon and say so in the row ("risk at 9 months, last supported point").
- Home and list pages request one prediction per patient: run them concurrently with `Promise.allSettled`, cache results in memory for the session, show a per-row loading/error state; one failed patient must not blank the page.
- `summarize()` compares the two first-event probabilities at the same time point. Keep the estimate/trend tone, name the time point explicitly, and handle ineligible patients and short horizons.
- Copy: prefer "Needs attention" over "Alert" (a research model must not read like a clinical alarm). The 0.5 threshold now applies to a first-event probability; confirm it is the intended rule.

#### 8. Copy and constraints to update in this plan

- Global Constraints: replace "disclaimer that the model is simulated/in development" with "research prototype, not validated for clinical use". Apply the same change to the `AppHeader` badge ("Simulated model · Research use only" → "Research prototype · Not validated").
- Global Constraints: "`drivers[].contribution`: positive pushes toward gastrostomy, negative toward NIV" → "toward the nutrition event / toward the respiratory event".
- Add `Task 16` note: ALSFRS-R items, weight, FVC and SVC are nullable (section 1 above).

#### 9. Samples

Update every hardcoded sample to the new types. Add one sample patient with `r1Dyspnea`, `r2Orthopnea` and `baseWeightKg` set to `null`, one with only `svcPercent`, and one ineligible sample (FVC below 50%) to exercise the empty states without the backend.

---

#### Verification (manual, browser + Network tab)

- [ ] `tsc -b` is clean; no `any` introduced to get around the union.
- [ ] Typical patient: chart shows nutrition and respiratory curves, non-decreasing, values between 0 and 1; changing Q3 or FVC changes the curves.
- [ ] Clear R1, R2 and weight: the request body contains `null` for them (not `0`); response is 200.
- [ ] Fill only SVC: accepted; fill neither FVC nor SVC: inline error, no request sent.
- [ ] FVC below 50: `NotApplicableNotice` with the backend's reason; no chart, drivers or scores.
- [ ] Payload sent to `/predict` has no `name` and no `riluzoleUse`.
- [ ] Fewer than 5 time points (use a sample JSON constant): axis and tooltips still correct; 1 point shows the "not enough data" message.
- [ ] `cifDeath: null`: no third series and no legend entry.
- [ ] `driversAvailable: false`: empty-state text, no crash.
- [ ] Backend stopped: error state with retry, no blank page. Invalid body: 422 message shown on the form.
- [ ] Typing quickly in the form does not fire a request per keystroke and a stale response never overwrites a newer one.
- [ ] Home/list with one ineligible patient and one failing request: both rows render, the rest of the page is intact.
- [ ] Every screen that shows a prediction shows the `note` and the `warnings`.

**Out of scope, flag forward:** eligibility questions for "already has a gastrostomy" and "already on ventilation" (the backend only checks FVC below 50% today and ignores extra fields); authentication; the Catalan translation pass; calibration of the curves against Aalen-Johansen on the real cohort (backend side).

```bash
git add frontend/src
git commit -m "feat: adapt frontend to the real /predict contract (eligibility, variable horizon, death curve, nullable inputs)"
```

---

### Task 20: Figma visual alignment (patient list + patient details)

**Context:** a teammate's agent already restyled the app shell, nav, forms
and dashboard cards against a Figma reference (commit `af5cc44`, visual
only — verified no logic touched). The Figma export lives at `code/`
(gitignored, reference only, not built). This task covers what that pass
didn't: the patient list table and the delete feature (Task 5 of the
login plan).

**Scientific-honesty constraint, carried over from the design doc:** the
Figma reference's patient-list columns (`Monthly Change`, `Last
Assessment` read as a longitudinal trend, `Current Score X/48`) assume
multi-visit ALSFRS-R tracking we don't have — our `alsfrs` is a
single current snapshot over 5 items (`q1`–`q3`, `r1`, `r2`; max 20, not
the full 12-item/48-point scale). Do not reproduce those columns as if
they were real trend data.

- [ ] **Step 1: `PatientListView.tsx` + `PatientRow.tsx`** — table-style
  list like Figma: columns `Patient` (avatar initial + name + site of
  onset, as now), `Age` (real, `patient.age`), `Status` (real — reuse the
  existing `eligible`/alert logic: "Needs attention" if an alert fired
  for this patient within the horizon, else "Monitoring"), `Added` (real,
  `createdAt`, as now). No `Current Score` or `Monthly Change` column —
  we don't have the data to back them honestly.
- [ ] **Step 2: Search + filter** — client-side only: a search input
  filtering by `name`, and a status filter (`All` / `Monitoring` / `Needs
  attention`) over the array already in memory. No new backend endpoint.
- [ ] **Step 3: `AppHeader.tsx`** — add the `Family Support` nav link
  (route already exists: `/family-view`). Skip the Figma light-mode
  toggle — this project is dark-theme-only by design (see CLAUDE.md).

- [ ] **Step 4: Verify manually** — list renders with real ages and
  statuses; typing in search narrows the list; status filter works;
  clearing the search restores the full list; `Family Support` nav link
  goes to the existing stub.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/pages/PatientListView.tsx frontend/src/components/PatientRow.tsx frontend/src/components/AppHeader.tsx
git commit -m "ui: patient list search/filter, honest status column"
```
