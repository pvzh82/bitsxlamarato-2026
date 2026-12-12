"""PRO-ACT -> ALS competing-risks cohort.

Events: N = nutrition (gastrostomy / severe weight loss),
        R = respiratory (NIV proxy), D = death.

Design conventions:
- Time origin t0 = ALSFRS baseline visit (earliest full row with Delta <= 30).
  All event times are expressed as Delta - t0.
- Weight / pulmonary-function baseline = most recent full row within the 30 days
  up to and including t0 (no information from after t0).
- Events must occur strictly after t0. Patients who already had an event at
  baseline (prevalent) are excluded.
- Death is not limited by the last follow-up visit; N/R can only come from visits.
- ALSFRS and ALSFRS-R totals are never mixed (two separate columns).
"""

import os

import numpy as np
import pandas as pd

DATA_DIR = os.environ.get("PROACT_DIR", "data/pro_act")
OUT_PATH = os.environ.get("PROACT_OUT", "data/clean_als_cohort.csv")
BASELINE_WINDOW = 30  # days
PFT_TRIALS = ["pct_of_Normal_Trial_1", "pct_of_Normal_Trial_2", "pct_of_Normal_Trial_3"]


# ---------------------------------------------------------------- helpers
def read(name):
    return pd.read_csv(f"{DATA_DIR}/{name}", low_memory=False)


def to_num(df, cols, name):
    """Convert to numeric in place. Non-numeric values are printed first, then
    become NaN, so nothing is silently dropped."""
    for c in cols:
        raw = df[c]
        num = pd.to_numeric(raw, errors="coerce")
        bad = raw[raw.notna() & num.isna()]
        if len(bad):
            print(
                f"[check] {name}.{c} non-numeric values:",
                bad.astype(str).value_counts().head(10).to_dict(),
            )
        df[c] = num


def first_visit(df, delta_col, window=BASELINE_WINDOW):
    """ALSFRS baseline: earliest full row with Delta <= window
    (NOT a column-wise groupby().first())."""
    return (
        df[df[delta_col] <= window]
        .sort_values(["subject_id", delta_col])
        .groupby("subject_id")
        .head(1)
    )


def last_visit_before(df, delta_col, t0, tol=BASELINE_WINDOW):
    """Baseline for other tables: most recent full row at or before t0 and
    within `tol` days of it."""
    t = df["subject_id"].map(t0)
    ok = t.notna() & (df[delta_col] <= t) & (df[delta_col] >= t - tol)
    return df[ok].sort_values(["subject_id", delta_col]).groupby("subject_id").tail(1)


def after_t0(df, delta_col, t0):
    """Keep only visits strictly after each subject's own t0."""
    t = df["subject_id"].map(t0)
    return df[t.notna() & (df[delta_col] > t)]


# ---------------------------------------------------------------- per-table processing
def load_demographics():
    df = read("F_PROACT_DEMOGRAPHICS.csv")
    df = df[["subject_id", "Age", "Sex"]].dropna(subset=["subject_id"])
    df = df.drop_duplicates(subset=["subject_id"], keep="first")
    to_num(df, ["Age"], "DEMO")
    sex = df["Sex"].astype("string").str.strip().str.upper()
    # Missing sex stays NaN instead of being silently coded as female.
    df["sex_male"] = np.where(
        sex.isna(), np.nan, sex.str.startswith("M").fillna(False).astype(float)
    )
    return df[["subject_id", "Age", "sex_male"]]


def load_history():
    df = read("F_PROACT_ALSHISTORY.csv")
    cols = ["subject_id", "Site_of_Onset", "Site_of_Onset___Bulbar", "Onset_Delta"]
    df = df[cols].drop_duplicates(subset=["subject_id"], keep="first")
    to_num(df, ["Onset_Delta"], "HISTORY")
    site = df["Site_of_Onset"].astype("string")
    bulbar = (
        pd.to_numeric(df["Site_of_Onset___Bulbar"], errors="coerce") == 1
    ) | site.str.contains("Bulbar", case=False, na=False)
    df["is_bulbar"] = bulbar.astype(int)
    # Check the sign of Onset_Delta against the data (typically negative =
    # onset before baseline). Kept as-is here.
    return df[["subject_id", "is_bulbar", "Onset_Delta"]]


def process_alsfrs():
    df = read("F_PROACT_ALSFRS.csv")
    to_num(
        df,
        [
            "ALSFRS_Delta",
            "Q1_Speech",
            "Q2_Salivation",
            "Q3_Swallowing",
            "Q5b_Cutting_with_Gastrostomy",
            "Q10_Respiratory",
            "R_1_Dyspnea",
            "R_2_Orthopnea",
            "R_3_Respiratory_Insufficiency",
            "ALSFRS_R_Total",
            "ALSFRS_Total",
        ],
        "ALSFRS",
    )
    df = df.dropna(subset=["subject_id", "ALSFRS_Delta"])
    print(
        "Q5b values:",
        df["Q5b_Cutting_with_Gastrostomy"].value_counts(dropna=False).head(8).to_dict(),
    )
    print(
        "R_3 values:",
        df["R_3_Respiratory_Insufficiency"].value_counts(dropna=False).to_dict(),
    )

    base = first_visit(df, "ALSFRS_Delta").copy()
    base["t0"] = base["ALSFRS_Delta"]
    base["baseline_alsfrs_r"] = base["ALSFRS_R_Total"]  # max 48
    base["baseline_alsfrs_orig"] = base[
        "ALSFRS_Total"
    ]  # max 40, never mixed with the above
    base["prev_peg"] = base["Q5b_Cutting_with_Gastrostomy"].notna()
    base["prev_niv"] = base["R_3_Respiratory_Insufficiency"] <= 3
    base_cols = [
        "subject_id",
        "t0",
        "Q1_Speech",
        "Q2_Salivation",
        "Q3_Swallowing",
        "Q10_Respiratory",
        "R_1_Dyspnea",
        "R_2_Orthopnea",
        "baseline_alsfrs_r",
        "baseline_alsfrs_orig",
        "prev_peg",
        "prev_niv",
    ]
    base_df = base[base_cols]
    t0 = base_df.set_index("subject_id")["t0"]

    # Event N1: first non-null Q5b after t0
    peg = after_t0(df[df["Q5b_Cutting_with_Gastrostomy"].notna()], "ALSFRS_Delta", t0)
    t_peg = peg.groupby("subject_id")["ALSFRS_Delta"].min().rename("t_peg")

    # Event R2: R_3 <= 3 after t0 (verify the scoring meaning against the official ALSFRS-R manual)
    niv = after_t0(df[df["R_3_Respiratory_Insufficiency"] <= 3], "ALSFRS_Delta", t0)
    t_r3 = niv.groupby("subject_id")["ALSFRS_Delta"].min().rename("t_r3")

    last_alsfrs = (
        df.groupby("subject_id")["ALSFRS_Delta"].max().rename("last_alsfrs_delta")
    )
    return base_df, t_peg, t_r3, last_alsfrs


def process_vitals(t0):
    df = read("F_PROACT_VITALSIGNS.csv")
    to_num(df, ["Weight", "Height", "Vital_Signs_Delta"], "VITALS")
    df = df.dropna(subset=["subject_id", "Vital_Signs_Delta"])

    w_units = df["Weight_Units"].astype("string").str.strip().str.lower()
    h_units = df["Height_Units"].astype("string").str.strip().str.lower()
    print("Weight_Units values:", w_units.value_counts(dropna=False).to_dict())
    print("Height_Units values:", h_units.value_counts(dropna=False).to_dict())

    is_lb = w_units.str.contains("lb|pound", na=False).to_numpy()
    df["weight_kg"] = np.where(is_lb, df["Weight"] * 0.453592, df["Weight"])
    is_in = h_units.isin(["in", "inch", "inches"]).to_numpy()
    df["height_cm"] = np.where(is_in, df["Height"] * 2.54, df["Height"])

    # Height is often recorded at only a few visits: use the per-subject median.
    height = df.groupby("subject_id")["height_cm"].median().rename("height_cm_subj")

    base = last_visit_before(df.dropna(subset=["weight_kg"]), "Vital_Signs_Delta", t0)
    base = base.rename(columns={"weight_kg": "base_weight_kg"})
    base = base.merge(height, on="subject_id", how="left")
    base["base_bmi"] = base["base_weight_kg"] / ((base["height_cm_subj"] / 100.0) ** 2)
    base_df = base[["subject_id", "base_weight_kg", "base_bmi"]]

    # Event N2: weight loss >= 10% relative to baseline, strictly after t0
    later = after_t0(df, "Vital_Signs_Delta", t0).merge(
        base_df[["subject_id", "base_weight_kg"]], on="subject_id", how="inner"
    )
    later["weight_loss_pct"] = (
        (later["base_weight_kg"] - later["weight_kg"]) / later["base_weight_kg"] * 100.0
    )
    wl = later[later["weight_loss_pct"] >= 10.0]
    t_wl10 = wl.groupby("subject_id")["Vital_Signs_Delta"].min().rename("t_wl10")

    last_vitals = (
        df.groupby("subject_id")["Vital_Signs_Delta"].max().rename("last_vitals_delta")
    )
    return base_df, t_wl10, last_vitals


def process_respiratory_pft(t0):
    fvc = read("F_PROACT_FVC.csv")
    to_num(fvc, PFT_TRIALS + ["Forced_Vital_Capacity_Delta"], "FVC")
    fvc["pft_pct"] = fvc[PFT_TRIALS].max(axis=1)
    fvc = fvc.rename(columns={"Forced_Vital_Capacity_Delta": "pft_delta"})
    fvc = fvc[["subject_id", "pft_delta", "pft_pct"]].assign(
        src=1
    )  # FVC preferred on same day

    svc = read("F_PROACT_SVC.csv")
    to_num(svc, PFT_TRIALS + ["Slow_vital_Capacity_Delta"], "SVC")
    svc["pft_pct"] = svc[PFT_TRIALS].max(axis=1)
    svc = svc.rename(columns={"Slow_vital_Capacity_Delta": "pft_delta"})
    svc = svc[["subject_id", "pft_delta", "pft_pct"]].assign(src=0)

    pft = pd.concat([fvc, svc], ignore_index=True).dropna(
        subset=["subject_id", "pft_delta", "pft_pct"]
    )
    pft = pft.sort_values(["subject_id", "pft_delta", "src"])

    base = last_visit_before(pft, "pft_delta", t0)
    base_df = base[["subject_id", "pft_pct"]].rename(
        columns={"pft_pct": "baseline_fvc_pct"}
    )

    # Event R1: first pulmonary value < 50% of normal, strictly after t0
    low = after_t0(pft[pft["pft_pct"] < 50.0], "pft_delta", t0)
    t_fvc50 = low.groupby("subject_id")["pft_delta"].min().rename("t_fvc50")

    last_pft = pft.groupby("subject_id")["pft_delta"].max().rename("last_pft_delta")
    return base_df, t_fvc50, last_pft


def load_death():
    df = read("F_PROACT_DEATHDATA.csv")
    to_num(df, ["Death_Days"], "DEATH")
    print(
        "Subject_Died values:", df["Subject_Died"].value_counts(dropna=False).to_dict()
    )
    died = df[df["Subject_Died"].astype("string").str.strip().str.lower() == "yes"]
    died = died.dropna(subset=["Death_Days"])
    return died.groupby("subject_id")["Death_Days"].min().rename("t_death")


# ---------------------------------------------------------------- main
def main():
    out_dir = os.path.dirname(OUT_PATH)
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)

    demo = load_demographics()
    hist = load_history()
    als_base, t_peg, t_r3, last_als = process_alsfrs()
    t0 = als_base.set_index("subject_id")["t0"]
    vit_base, t_wl10, last_vit = process_vitals(t0)
    pft_base, t_fvc50, last_pft = process_respiratory_pft(t0)
    t_death = load_death()

    # One baseline row per table, so no Cartesian product; report exclusions at each step.
    cohort = demo.merge(hist, on="subject_id", how="left")
    cohort = cohort.merge(als_base, on="subject_id", how="inner")
    print(f"Subjects with an ALSFRS baseline: {len(cohort)}")
    cohort = cohort.merge(vit_base, on="subject_id", how="left")
    n = len(cohort)
    cohort = cohort.merge(pft_base, on="subject_id", how="inner")
    print(f"Excluded, no baseline pulmonary function: {n - len(cohort)}")
    assert cohort["subject_id"].is_unique, "Duplicate subject_id in baseline tables"

    events = pd.concat(
        [t_peg, t_wl10, t_fvc50, t_r3, t_death, last_als, last_vit, last_pft], axis=1
    )
    cohort = cohort.merge(events, left_on="subject_id", right_index=True, how="left")

    # Exclude prevalent events (already present at baseline)
    n = len(cohort)
    prevalent = (
        cohort["prev_peg"].astype(bool)
        | cohort["prev_niv"].fillna(False).astype(bool)
        | (cohort["baseline_fvc_pct"] < 50)
    )
    print(
        f"Baseline PEG: {int(cohort['prev_peg'].sum())}, baseline R_3<=3: "
        f"{int(cohort['prev_niv'].fillna(False).sum())}, baseline FVC<50%: "
        f"{int((cohort['baseline_fvc_pct'] < 50).sum())} (may overlap)"
    )
    cohort = cohort[~prevalent].copy()
    print(f"Excluded, event already present at baseline: {n - len(cohort)}")

    # Express all times relative to t0
    abs_cols = [
        "t_peg",
        "t_wl10",
        "t_fvc50",
        "t_r3",
        "t_death",
        "last_alsfrs_delta",
        "last_vitals_delta",
        "last_pft_delta",
    ]
    for c in abs_cols:
        cohort[c] = cohort[c] - cohort["t0"]

    n = len(cohort)
    cohort = cohort[~(cohort["t_death"] <= 0)].copy()
    print(f"Excluded, death before or at baseline: {n - len(cohort)}")

    cohort["T_N"] = cohort[["t_peg", "t_wl10"]].min(axis=1)
    cohort["T_R"] = cohort[["t_fvc50", "t_r3"]].min(axis=1)
    cohort["T_D"] = cohort["t_death"]
    cohort["T_C"] = cohort[
        ["last_alsfrs_delta", "last_vitals_delta", "last_pft_delta"]
    ].max(axis=1)

    # Diagnostics: data quality and observation windows
    print(
        f"[check] Patients with death before their last visit: "
        f"{int((cohort['T_D'] < cohort['T_C']).sum())}"
    )
    gap = cohort["T_C"] - cohort["last_alsfrs_delta"]
    print(
        f"[check] Patients whose ALSFRS ends >90 days before last follow-up "
        f"(N1/R2 may be under-observed): {int((gap > 90).sum())} / {len(cohort)}"
    )
    print(
        f"[check] Baseline R_1 missing rate: {cohort['R_1_Dyspnea'].isna().mean():.1%}"
    )

    times = cohort[["T_N", "T_R", "T_D"]]
    has_event = times.notna().any(axis=1)
    first_col = times.fillna(np.inf).idxmin(
        axis=1
    )  # ties resolved in order N -> R -> D
    earliest = times.min(axis=1)
    print(
        f"[check] Patients with tied first events: "
        f"{int((times.eq(earliest, axis=0).sum(axis=1) > 1).sum())}"
    )

    # 0 = censored, 1 = N first, 2 = R first, 3 = death first
    cohort["event_type"] = np.where(
        has_event, first_col.map({"T_N": 1, "T_R": 2, "T_D": 3}), 0
    ).astype(int)
    cohort["event_time_days"] = np.where(has_event, earliest, cohort["T_C"])
    cohort["event_time_months"] = (cohort["event_time_days"] / 30.4375).round(2)

    n = len(cohort)
    cohort = cohort[cohort["event_time_days"] > 0].copy()
    print(f"Excluded, follow-up <= 0 days: {n - len(cohort)}")

    # Binary cause-specific indicators for Cox / RSF
    for k, name in {1: "N", 2: "R", 3: "D"}.items():
        cohort[f"event_observed_{name}"] = (cohort["event_type"] == k).astype(int)

    keep_cols = [
        "subject_id",
        "Age",
        "sex_male",
        "is_bulbar",
        "Onset_Delta",
        "Q1_Speech",
        "Q2_Salivation",
        "Q3_Swallowing",
        "Q10_Respiratory",
        "R_1_Dyspnea",
        "R_2_Orthopnea",
        "baseline_alsfrs_r",
        "baseline_alsfrs_orig",
        "base_weight_kg",
        "base_bmi",
        "baseline_fvc_pct",
        "event_time_days",
        "event_time_months",
        "event_type",
        "event_observed_N",
        "event_observed_R",
        "event_observed_D",
    ]
    n = len(cohort)
    final_df = cohort[keep_cols].dropna(
        subset=["Age", "sex_male", "Q3_Swallowing", "baseline_fvc_pct"]
    )
    print(f"Excluded, missing core covariates: {n - len(final_df)}")
    final_df.to_csv(OUT_PATH, index=False)

    print(f"Done. Patients kept: {len(final_df)}")
    print(
        "Competing-event distribution "
        "(0=censored, 1=nutrition/gastrostomy first, 2=respiratory/NIV first, 3=death first):"
    )
    print(final_df["event_type"].value_counts().sort_index())
    print("Missing rate per column:")
    print(final_df.isna().mean().round(3).to_string())


if __name__ == "__main__":
    main()
