# Model Inputs, Event Definitions, and Frontend Field Spec

Purpose: one reference that says **which columns are model inputs (what the website may ask the user for)** and **which columns only define the outcome labels (what the website must never ask for)**, and which input is expected to matter for the **nutrition** model versus the **respiratory** model.

Scope: the pipeline in `clean_proact.py` (cohort building) and `train_models.py` (training), PRO-ACT data.

---

## 0. Status of this document (read first)

| Statement                                                       | Status                                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Which columns are inputs / event definitions                    | **Verified** against the current code                                                                  |
| Which inputs matter for nutrition vs respiratory (Section 3)    | **Hypotheses from clinical reasoning.** Not tested on real data yet. Section 3.3 says how to test them |
| Meaning of `R_3_Respiratory_Insufficiency <= 3` as an NIV proxy | **Unverified.** Check against the official ALSFRS-R scoring manual                                     |
| All `*_Delta` columns share the same day-0                      | **Unverified.** Check against the PRO-ACT data dictionary                                              |
| Sign of `Onset_Delta` (negative = onset before baseline)        | **Unverified.** Check in the data; `train_models.py` flips it automatically if the median is < 0       |
| Missing-rate numbers per feature                                | **Not included on purpose.** Fill them in from the missing-rate table printed by `clean_proact.py`     |

---

## 1. Overview

Two cause-specific survival models are trained, one per event:

| Model | Event                                                     | Label column       | Time column         |
| ----- | --------------------------------------------------------- | ------------------ | ------------------- |
| A     | N: nutrition (gastrostomy or severe weight loss)          | `event_observed_N` | `event_time_months` |
| B     | R: respiratory (NIV **proxy**, not a confirmed NIV start) | `event_observed_R` | `event_time_months` |

Death (D) is a third competing event. It is not predicted by a model here, but a patient who dies first is **censored** in both A and B.

**Current state: both models use the same 11 input features** (`FEATURES` in `train_models.py`). The split between "nutrition inputs" and "respiratory inputs" in this document is a design option, not what the code does today (see Section 4).

**What the models output:** a cause-specific _relative-risk score_ (higher = earlier event). It is **not** a probability of the event. See Section 9.

---

## 2. Model inputs (candidate website fields)

All inputs are **baseline** values (the visit that defines time zero, `t0`). Weight and pulmonary function are taken from the most recent visit within 30 days up to `t0`.

| #   | Feature                 | Meaning / unit                      | Source (PRO-ACT)                                     | How derived                                                     | Suggested web field                                                |
| --- | ----------------------- | ----------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1   | `Age`                   | Age in years                        | `DEMOGRAPHICS.Age`                                   | as provided                                                     | Number                                                             |
| 2   | `sex_male`              | 1 = male, 0 = female                | `DEMOGRAPHICS.Sex`                                   | text starts with "M"                                            | Single choice                                                      |
| 3   | `is_bulbar`             | Bulbar-onset flag                   | `ALSHISTORY.Site_of_Onset___Bulbar`, `Site_of_Onset` | flag == 1 or text contains "Bulbar"                             | Single choice (bulbar / limb / other)                              |
| 4   | `symptom_duration_days` | Days from symptom onset to baseline | `ALSHISTORY.Onset_Delta`                             | `-Onset_Delta` if its median is negative                        | Date of first symptoms; backend computes days to the baseline date |
| 5   | `Q1_Speech`             | ALSFRS item, 0-4                    | `ALSFRS.Q1_Speech`                                   | baseline visit                                                  | Single choice, official item wording                               |
| 6   | `Q2_Salivation`         | ALSFRS item, 0-4                    | `ALSFRS.Q2_Salivation`                               | baseline visit                                                  | Single choice, official item wording                               |
| 7   | `Q3_Swallowing`         | ALSFRS item, 0-4                    | `ALSFRS.Q3_Swallowing`                               | baseline visit                                                  | Single choice, official item wording                               |
| 8   | `R_1_Dyspnea`           | ALSFRS-R item, 0-4                  | `ALSFRS.R_1_Dyspnea`                                 | baseline visit                                                  | Single choice, official item wording; optional                     |
| 9   | `R_2_Orthopnea`         | ALSFRS-R item, 0-4                  | `ALSFRS.R_2_Orthopnea`                               | baseline visit                                                  | Single choice, official item wording; optional                     |
| 10  | `base_weight_kg`        | Weight in kg                        | `VITALSIGNS.Weight`, `Weight_Units`                  | pounds x 0.453592                                               | Number with kg/lb toggle                                           |
| 11  | `baseline_fvc_pct`      | Pulmonary function, % of predicted  | `FVC` / `SVC` `pct_of_Normal_Trial_1..3`             | max of the three trials; FVC preferred over SVC on the same day | Number (%); say "best of up to 3 attempts"                         |

Notes for the frontend:

- Show ALSFRS items with the **official scale wording**, never bare numbers 0-4.
- Items 8-9 exist only in ALSFRS-R. In the training data they are missing for patients from older trials, which is why they are the natural "unknown allowed" fields.
- Item 11 mixes FVC and SVC in training. If a user has only SVC, it is accepted, but the training mix means the value is not a pure FVC.

---

## 3. Which inputs are expected to inform nutrition vs respiratory risk

### 3.1 Expected relevance (hypotheses)

| Feature                 | Model A (nutrition)              | Model B (respiratory)                | Reasoning                                                            |
| ----------------------- | -------------------------------- | ------------------------------------ | -------------------------------------------------------------------- |
| `Q3_Swallowing`         | **Primary**                      | Secondary                            | Swallowing is the direct clinical driver of feeding-tube decisions   |
| `Q1_Speech`             | **Primary**                      | Secondary                            | Marker of bulbar function                                            |
| `Q2_Salivation`         | **Primary**                      | Secondary                            | Marker of bulbar function                                            |
| `is_bulbar`             | **Primary**                      | Secondary                            | Bulbar onset is expected to bring swallowing problems earlier        |
| `base_weight_kg`        | **Primary**                      | Secondary                            | Nutritional status; also the reference for the 10% weight-loss event |
| `R_1_Dyspnea`           | Unlikely (general severity only) | **Primary**                          | Direct respiratory symptom                                           |
| `R_2_Orthopnea`         | Unlikely (general severity only) | **Primary**                          | Direct respiratory symptom                                           |
| `baseline_fvc_pct`      | General                          | **Primary** (see circularity caveat) | Direct respiratory measurement                                       |
| `Age`                   | General                          | General                              | Generic prognostic factor                                            |
| `sex_male`              | General (weak)                   | General (weak)                       | Generic factor                                                       |
| `symptom_duration_days` | General                          | General                              | Generic disease-stage factor                                         |

"General" means expected to carry overall prognostic information for either event, not a mechanism specific to one.

### 3.2 Caveats that affect interpretation

- **Circularity in Model B.** One R trigger is "pulmonary function first below 50%", and `baseline_fvc_pct` is an input. A patient whose baseline is close to 50% will mechanically reach the threshold sooner. A high C-index for B is therefore partly the event definition, not purely clinical prediction. A sensitivity analysis using only the `R_3` trigger would separate the two.
- **Era-dependent ascertainment.** `Q5b` (gastrostomy) and `R_3` exist only in ALSFRS-R-era data. Patients from older trials cannot trigger those two markers, and they are also the ones missing `R_1`/`R_2`. Without care, the model can learn "trial era" instead of biology. `train_models.py` adds missingness indicators and prints the event distribution by `R_1` missingness; `RESTRICT_TO_ALSFRS_R = True` is the fallback.
- **Competing events change what the score means.** In Model A, patients who reach R or die first are censored. The score is the hazard of N _as the first event_, not of N in a world without the other events.

### 3.3 How to test the hypotheses

1. Train A and B with the full 11 features (current behaviour); record CV Uno C.
2. Train A with a nutrition-focused subset (`Q1`, `Q2`, `Q3`, `is_bulbar`, `base_weight_kg`, plus `Age`, `sex_male`, `symptom_duration_days`) and B with a respiratory-focused subset (`R_1`, `R_2`, `baseline_fvc_pct`, plus the three general features). Use the same CV folds.
3. Adopt a subset for a model **only if its CV Uno C is not worse** than the full set (within one standard error). Otherwise keep the full set.
4. Cross-check with permutation importance and Cox hazard ratios; they should be consistent with Section 3.1, and any surprise should be investigated rather than hidden.

### 3.4 Candidate additions to test (not in the model today)

| Candidate                                                                   | For     | Note                                                                |
| --------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------- |
| `base_bmi`                                                                  | A       | Already computed by the cleaning script; dropped from `FEATURES`    |
| Progression rate (e.g. points lost on ALSFRS-R divided by symptom duration) | A and B | Needs `baseline_alsfrs_r` and duration; ALSFRS-R era only           |
| Pre-baseline weight loss                                                    | A       | Needs a premorbid-weight field that the current model does not have |

---

## 4. One form or two? Recommendation

**One input form for the user. Per-model feature lists in the backend.**

- The website should ask for the **union** of fields once (the 11 fields in Section 2). Asking users to fill a different form per outcome is poor UX, and users cannot know which fields "belong" to which model.
- Inside the backend, each field carries a `used_by` list (`["N", "R"]` by default). Today every field is used by both. If the ablation in Section 3.3 justifies it, a field can be changed to `["N"]` or `["R"]` without touching the frontend.
- Respiratory-only inputs (`R_1`, `R_2`, `baseline_fvc_pct`) stay on the form even if Model A ignores them, because Model B needs them.
- If the product later supports only one outcome (for example nutrition only), the form can drop the fields used only by the other model.

---

## 5. Event definition columns (never ask the user for these)

These columns generate labels. They are what the models predict, so putting them in a form would hand the model the answer.

| Event                                 | Definition (first occurrence strictly after `t0`)                                                 | Source columns                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **N1** gastrostomy proxy              | `Q5b_Cutting_with_Gastrostomy` becomes non-null                                                   | `ALSFRS.Q5b_Cutting_with_Gastrostomy`, `ALSFRS_Delta`    |
| **N2** severe weight loss             | weight is at least 10% below the baseline weight                                                  | `VITALSIGNS.Weight`, `Weight_Units`, `Vital_Signs_Delta` |
| **R1** pulmonary threshold            | FVC or SVC `pct_of_Normal` below 50% (US practice / reimbursement criterion, **not** EFNS)        | `FVC`/`SVC` `pct_of_Normal_Trial_1..3`, `*_Delta`        |
| **R2** respiratory insufficiency item | `R_3_Respiratory_Insufficiency <= 3` (**unverified** as the NIV marker; check the official scale) | `ALSFRS.R_3_Respiratory_Insufficiency`, `ALSFRS_Delta`   |
| **D** death                           | `Subject_Died == "Yes"` with `Death_Days`                                                         | `DEATHDATA.Subject_Died`, `Death_Days`                   |

Combined labels:

- `T_N = min(N1, N2)`, `T_R = min(R1, R2)`, `T_D = death time`.
- `event_type`: 0 = censored, 1 = N first, 2 = R first, 3 = death first. Ties are resolved in the order N, R, D.
- Censoring time: the latest follow-up visit across ALSFRS, vitals and pulmonary tests. Death is not limited by it.
- Label wording for reports: R is an **NIV indication proxy**, not a confirmed NIV start date.

---

## 6. Columns deliberately not used as inputs

| Column                                                          | Why not                                                                                                           |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `Q5b_Cutting_with_Gastrostomy`, `R_3_Respiratory_Insufficiency` | Event definitions (Section 5)                                                                                     |
| `Q10_Respiratory`                                               | ALSFRS (original) item; mostly empty for ALSFRS-R patients. Computed but removed from `FEATURES`                  |
| `baseline_alsfrs_r`, `baseline_alsfrs_orig`                     | Different scales (max 48 vs max 40); high missingness; not mixed                                                  |
| `base_bmi`                                                      | Overlaps with weight; high missingness risk because it needs height. Candidate in Section 3.4                     |
| `Q5a_Cutting_without_Gastrostomy`                               | Not selected; relates to dexterity, not nutrition risk                                                            |
| `Baseline_Weight`                                               | No unit information; not used                                                                                     |
| `Endpoint_Weight`                                               | By name it appears to be an end-of-study value, which would leak the future. Verify, and never use it as an input |
| `Diagnosis_Delta`, `Site_of_Onset___Limb`                       | Listed in the planning document, not used in the current code                                                     |
| All `*_Delta` timing columns                                    | Used for alignment and labels only                                                                                |

---

## 7. Eligibility screening (ask before the main form)

The training cohort excluded patients who were already past an event at baseline. The same exclusions apply to both models because they share one cohort. The website should screen for them first and show "model not applicable" instead of a score.

| Screening question                                                       | Why                                                                             |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Does the person already have a feeding tube (gastrostomy)?               | Cohort excluded baseline gastrostomy                                            |
| Do they already use non-invasive or invasive ventilation?                | Cohort excluded baseline `R_3 <= 3` (wording depends on the verified scale)     |
| Is baseline pulmonary function already below 50% of predicted?           | Cohort excluded baseline FVC/SVC below 50%                                      |
| Are the entered values from early disease (close to the baseline visit)? | Models were trained on early baseline values; later values are off-distribution |

---

## 8. Frontend field requirements

| Field                                         | Required? | Unknown allowed? | Validation                                              |
| --------------------------------------------- | --------- | ---------------- | ------------------------------------------------------- |
| `Age`                                         | Required  | No               | Within training range; warn outside it                  |
| `sex_male`                                    | Required  | No               | Rows with missing sex were dropped in training          |
| `is_bulbar`                                   | Required  | No               |                                                         |
| `symptom_duration_days`                       | Required  | No               | Positive; within training range                         |
| `Q1_Speech`, `Q2_Salivation`, `Q3_Swallowing` | Required  | No               | Integer 0-4                                             |
| `R_1_Dyspnea`, `R_2_Orthopnea`                | Optional  | Yes              | Integer 0-4; "unknown" is sent as missing               |
| `base_weight_kg`                              | Required  | No               | Positive, plausible adult range; convert lb to kg       |
| `baseline_fvc_pct`                            | Required  | No               | Plausible percent range; warn if below 50 (eligibility) |

Rule behind these choices: a field may allow "unknown" only if the training data contained real missingness for it, because otherwise the imputer fills it with a median silently and the user is never told. Confirm the "required" column against the missing-rate table printed by the cleaning script before finalizing.

Training ranges (min / max / median per field) should be exported by the training script and loaded by the frontend for the warnings above.

---

## 9. What the website may show

| Do                                                                                                                       | Do not                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Show a **relative risk** (for example a percentile or tier versus the training cohort) for nutrition and for respiratory | Show "X% chance within N months" from these models; they give cause-specific hazards, not absolute risk |
| Label respiratory as an **NIV indication proxy**                                                                         | Say the model predicts NIV initiation dates                                                             |
| State the eligibility rules and that inputs must be early-disease baseline values                                        | Let users enter event columns (Section 5)                                                               |
| Show that the models are research tools                                                                                  | Present them as clinical decision tools                                                                 |

Absolute probabilities would need a competing-risks estimator (Aalen-Johansen or Fine-Gray) plus calibration. That is not implemented.

---

## Appendix: proposed `feature_schema.json` (excerpt)

Single source of truth for field names, so training and the website cannot drift apart. Values marked `null` come from the training data.

```json
{
  "version": 1,
  "time_unit": "months",
  "features": [
    {
      "name": "Age",
      "label": "Age (years)",
      "type": "number",
      "unit": "years",
      "required": true,
      "allow_unknown": false,
      "used_by": ["N", "R"],
      "training_range": null
    },
    {
      "name": "Q3_Swallowing",
      "label": "ALSFRS: Swallowing",
      "type": "ordinal",
      "values": [0, 1, 2, 3, 4],
      "value_labels": "use official ALSFRS wording",
      "required": true,
      "allow_unknown": false,
      "used_by": ["N", "R"],
      "expected_primary_for": ["N"]
    },
    {
      "name": "R_1_Dyspnea",
      "label": "ALSFRS-R: Dyspnea",
      "type": "ordinal",
      "values": [0, 1, 2, 3, 4],
      "value_labels": "use official ALSFRS-R wording",
      "required": false,
      "allow_unknown": true,
      "used_by": ["N", "R"],
      "expected_primary_for": ["R"]
    },
    {
      "name": "baseline_fvc_pct",
      "label": "Forced vital capacity (% of predicted)",
      "type": "number",
      "unit": "percent",
      "required": true,
      "allow_unknown": false,
      "used_by": ["N", "R"],
      "expected_primary_for": ["R"],
      "eligibility_min": 50
    }
  ],
  "events": {
    "N": [
      "Q5b_Cutting_with_Gastrostomy first non-null",
      "weight loss >= 10% from baseline"
    ],
    "R": ["FVC/SVC % of normal < 50", "R_3_Respiratory_Insufficiency <= 3"],
    "D": ["Subject_Died == Yes (Death_Days)"]
  }
}
```
