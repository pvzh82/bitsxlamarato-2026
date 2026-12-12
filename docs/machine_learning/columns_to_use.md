# Columns from dataset to use

## Files (7 Core Tables)

- `pro_act/F_PROACT_ALSFRS.csv`
- `pro_act/F_PROACT_FVC.csv`
- `pro_act/F_PROACT_SVC.csv`
- `pro_act/F_PROACT_VITALSIGNS.csv`
- `pro_act/F_PROACT_DEMOGRAPHICS.csv`
- `pro_act/F_PROACT_ALSHISTORY.csv`
- `pro_act/F_PROACT_DEATHDATA.csv` (`Subject_Died`, `Death_Days`) — **competing event, not optional** (see Operational Definitions)

## Demographics & Disease History (Baseline Covariates)

- `subject_id`
- `Age` (from `F_PROACT_DEMOGRAPHICS.csv`)
- `Sex` (from `F_PROACT_DEMOGRAPHICS.csv`)
- `Site_of_Onset` (from `F_PROACT_ALSHISTORY.csv`)
- `Site_of_Onset___Bulbar` (from `F_PROACT_ALSHISTORY.csv`)
- `Site_of_Onset___Limb` (from `F_PROACT_ALSHISTORY.csv`)
- `Onset_Delta` (from `F_PROACT_ALSHISTORY.csv` — days from symptom onset to baseline)
- `Diagnosis_Delta` (from `F_PROACT_ALSHISTORY.csv`)

## Nutrition & Swallowing (Target Event N: PEG / Severe Weight Loss)

- `subject_id`
- `Q1_Speech` (from `F_PROACT_ALSFRS.csv`)
- `Q2_Salivation` (from `F_PROACT_ALSFRS.csv`)
- `Q3_Swallowing` (from `F_PROACT_ALSFRS.csv`)
- `Q5a_Cutting_without_Gastrostomy` (from `F_PROACT_ALSFRS.csv`)
- `Q5b_Cutting_with_Gastrostomy` (from `F_PROACT_ALSFRS.csv` — **Event N marker: first non-null**)
- `ALSFRS_Delta` (from `F_PROACT_ALSFRS.csv`)
- `ALSFRS_Total` (from `F_PROACT_ALSFRS.csv`)
- `ALSFRS_R_Total` (from `F_PROACT_ALSFRS.csv`)
- `Weight` (from `F_PROACT_VITALSIGNS.csv`)
- `Weight_Units` (from `F_PROACT_VITALSIGNS.csv` — convert `lbs` * 0.453592 to `kg`)
- `Baseline_Weight` (from `F_PROACT_VITALSIGNS.csv`)
- `Endpoint_Weight` (from `F_PROACT_VITALSIGNS.csv`)
- `Height` (from `F_PROACT_VITALSIGNS.csv` — optional for BMI calculation)
- `Height_Units` (from `F_PROACT_VITALSIGNS.csv`)
- `Vital_Signs_Delta` (from `F_PROACT_VITALSIGNS.csv`)

## Respiration Function (Target Event R: NIV Indication Proxy)

- `subject_id`
- `pct_of_Normal_Trial_1` (from `F_PROACT_FVC.csv` & `F_PROACT_SVC.csv`)
- `pct_of_Normal_Trial_2` (from `F_PROACT_FVC.csv` & `F_PROACT_SVC.csv`)
- `pct_of_Normal_Trial_3` (from `F_PROACT_FVC.csv` & `F_PROACT_SVC.csv`)
- `Forced_Vital_Capacity_Delta` (from `F_PROACT_FVC.csv`)
- `Slow_vital_Capacity_Delta` (from `F_PROACT_SVC.csv` — note lowercase `vital`)
- `Q10_Respiratory` (from `F_PROACT_ALSFRS.csv`)
- `R_1_Dyspnea` (from `F_PROACT_ALSFRS.csv`)
- `R_2_Orthopnea` (from `F_PROACT_ALSFRS.csv`)
- `R_3_Respiratory_Insufficiency` (from `F_PROACT_ALSFRS.csv` — **Event R clinical marker, see verification note below**)

## Operational Definitions (Zero Ambiguity)

- **Competing Event N (Nutrition / Gastrostomy Indication, $T_N$)**:
  - Defined as the **earliest time** (`Delta` in days) when EITHER:
    1. **Gastrostomy proxy**: `Q5b_Cutting_with_Gastrostomy` becomes non-null for the first time, OR
    2. **Severe weight loss threshold (EFNS 2012 guideline)**: Weight loss $\ge 10\%$ compared to `Baseline_Weight`.
- **Competing Event R (Respiratory / NIV Indication Proxy, $T_R$)**:
  - Note: PRO-ACT lacks a direct `NIV_start_date` column; therefore, we use clinical guideline proxies — **not real NIV event dates**, must be presented as such in the report, not as confirmed NIV initiation. Defined as the **earliest time** (`Delta` in days) when EITHER:
    1. **Pulmonary threshold (US practice / Medicare reimbursement criterion, not EFNS)**: `pct_of_Normal` (from FVC or SVC) drops below **$50\%$** for the first time. _(Correction: EFNS 2012 actually recommends <80%, not <50% — the <50% cutoff comes from US clinical practice / reimbursement criteria, per our own research in `docs/medical-background.md`. Do not cite this as EFNS.)_
    2. **Clinical respiratory insufficiency**: `R_3_Respiratory_Insufficiency` drops to **$\le 3$**. ⚠️ **Verify before using**: if the official ALSFRS-R scoring rubric defines `3 = intermittent BiPAP use` (not confirmed with certainty here), this item would actually be the **most direct** NIV-initiation proxy available — more direct than the FVC threshold. Check the official ALSFRS-R scoring manual before finalizing this cutoff.
- **Competing Event D (Death, $T_D$)**:
  - Defined by `Subject_Died == "Yes"` and `Death_Days`. Treated as a **third competing event** (not simple censoring) — dying before N or R is not "nothing happened", it's informative (sicker patients carry higher risk of both). `event_type` uses 4 codes: `0`=true censoring, `1`=N first, `2`=R first, `3`=death first.
- **Right Censoring ($C$, código `0`)**:
  - Patients who experience **none** of N, R, or Death are right-censored at their last recorded visit (`max(Delta)` across tables).

## Temporal Alignment & Unit Normalization Rules

- **Preventing Cartesian Product**: Never perform a naive `merge` on `subject_id` across longitudinal tables.
  - _Baseline features ($X_{\text{base}}$)_: Extract earliest visit within `Delta <= 30` days per table (1 row per `subject_id`), then merge.
  - _Longitudinal visits ($X_t$)_: Anchor on `ALSFRS_Delta` and use `pd.merge_asof(..., direction="backward", tolerance=30)` to attach the most recent FVC/SVC and Weight within 30 days prior to the visit (zero future data leakage).
  - ⚠️ **Verify before relying on this rule**: it assumes `Delta=0` means the same temporal reference point across all tables (`ALSFRS_Delta`, `Forced_Vital_Capacity_Delta`, `Vital_Signs_Delta`...). Confirm against the official PRO-ACT data dictionary that all `Delta` columns share the same day-0, rather than each form having its own.
- **Unit Standardization (`F_PROACT_VITALSIGNS.csv`)**:
  - `Weight`: If `Weight_Units == "lbs"`, multiply by `0.453592` to convert to `kg`.
  - `Height`: If `Height_Units == "Inches"` (or `"in"`), multiply by `2.54` to convert to `cm`.
