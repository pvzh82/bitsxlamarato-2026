"""Train cause-specific survival models (Cox PH and Random Survival Forest).

Models:
  A: time to first nutrition event (N)   -> event_observed_N
  B: time to first respiratory event (R) -> event_observed_R
  C: time to death as first event (D)    -> event_observed_D  (competing event; used
     only to build competing-risks cumulative incidence curves for A and B)

What the saved models output:
  A cause-specific relative-risk SCORE (higher = earlier event, other events
  treated as censoring). It is NOT a probability of the event. Absolute risk
  needs a competing-risks estimator (Aalen-Johansen / Fine-Gray).

Evaluation protocol:
  1. Stratified hold-out split (stratified by first-event type), never used for selection.
  2. Stratified K-fold CV on the training part, scored with Uno's C-index, to pick
     between Cox and RSF. RSF is chosen only if it beats Cox by more than one
     standard error of the paired fold differences; otherwise the simpler Cox wins.
  3. Chosen model is refit on the training part and scored once on the hold-out
     (Uno's C with bootstrap CI, time-dependent AUC, permutation importance).
  4. The chosen model is then refit on ALL data for deployment.
"""

import os

import joblib
import numpy as np
import pandas as pd
import sklearn
import sksurv
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sksurv.ensemble import RandomSurvivalForest
from sksurv.linear_model import CoxPHSurvivalAnalysis
from sksurv.metrics import concordance_index_ipcw, cumulative_dynamic_auc
from sksurv.util import Surv

DATA_PATH = os.environ.get("COHORT_PATH", "data/clean_als_cohort.csv")
MODEL_DIR = os.environ.get("MODEL_DIR", "models")

SEED = 42
TEST_SIZE = 0.2
N_SPLITS = 5
TAU_QUANTILE = 0.9  # truncation time for Uno's C = this quantile of training times
N_BOOT = 200
AUC_TIMES_MONTHS = (6, 12, 24)

# If True, keep only patients with ALSFRS-R items (R_1 observed). Use it when the
# structural-missingness check below shows very different event rates.
RESTRICT_TO_ALSFRS_R = False

FEATURES = [
    "Age",
    "sex_male",
    "is_bulbar",
    "symptom_duration_days",  # derived from Onset_Delta, see prepare()
    "Q1_Speech",
    "Q2_Salivation",
    "Q3_Swallowing",
    "R_1_Dyspnea",
    "R_2_Orthopnea",
    "base_weight_kg",
    "baseline_fvc_pct",
]


# ---------------------------------------------------------------- data
def prepare(df):
    df = df.copy()
    # Onset_Delta is typically negative (onset before baseline). Convert it to a
    # positive symptom duration so that hazard ratios read in the natural direction.
    if df["Onset_Delta"].median() < 0:
        df["symptom_duration_days"] = -df["Onset_Delta"]
        print("Onset_Delta median < 0 -> symptom_duration_days = -Onset_Delta")
    else:
        df["symptom_duration_days"] = df["Onset_Delta"]
        print("WARNING: Onset_Delta median >= 0; used as-is. Check its sign convention.")
    assert (df["event_time_months"] > 0).all(), "Non-positive follow-up time in cohort"
    return df


def check_structural_missingness(df):
    """R_1/R_2 exist only in ALSFRS-R; those patients can also have R_3/Q5b events
    that others cannot. If event rates differ by missingness, the model can learn
    the trial era instead of biology."""
    miss = df["R_1_Dyspnea"].isna().rename("R_1_missing")
    print(f"R_1_Dyspnea missing: {miss.mean():.1%}")
    rates = (
        df.groupby(miss)["event_type"]
        .value_counts(normalize=True)
        .unstack(fill_value=0)
        .round(3)
    )
    print("First-event distribution by R_1 missingness "
          "(0=censored, 1=N, 2=R, 3=death):")
    print(rates.to_string())


# ---------------------------------------------------------------- models
def make_imputer():
    # Missingness indicators keep structural missingness visible to the model;
    # keep_empty_features keeps shapes stable if a column is all-NaN in a fold.
    return SimpleImputer(strategy="median", add_indicator=True, keep_empty_features=True)


def make_cox():
    return make_pipeline(
        make_imputer(), StandardScaler(), CoxPHSurvivalAnalysis(alpha=0.1)
    )


def make_rsf():
    return make_pipeline(
        make_imputer(),
        RandomSurvivalForest(
            n_estimators=100,
            min_samples_split=10,
            min_samples_leaf=15,
            n_jobs=-1,
            random_state=SEED,
        ),
    )


MODEL_FACTORIES = {"CoxPH": make_cox, "RSF": make_rsf}


# ---------------------------------------------------------------- metrics
def uno_c(y_train, y_test, risk, tau):
    return concordance_index_ipcw(y_train, y_test, risk, tau=tau)[0]


def bootstrap_ci(y_train, y_test, risk, tau, n_boot=N_BOOT):
    rng = np.random.default_rng(SEED)
    vals = []
    for _ in range(n_boot):
        idx = rng.integers(0, len(y_test), len(y_test))
        try:
            vals.append(uno_c(y_train, y_test[idx], risk[idx], tau))
        except ValueError:  # degenerate resample (e.g. no comparable pairs)
            continue
    if len(vals) < n_boot // 2:
        return None
    return np.percentile(vals, [2.5, 97.5])


def time_dependent_auc(y_train, y_test, risk):
    lo, hi = y_test["time"].min(), y_test["time"].max()
    times = np.array([t for t in AUC_TIMES_MONTHS if lo < t < hi])
    if times.size == 0:
        return {}
    try:
        auc, _ = cumulative_dynamic_auc(y_train, y_test, risk, times)
    except ValueError as e:
        print(f"  time-dependent AUC skipped: {e}")
        return {}
    return {float(t): float(a) for t, a in zip(times, auc)}


# ---------------------------------------------------------------- selection
def cv_select(X_train, y_train, strata):
    skf = StratifiedKFold(N_SPLITS, shuffle=True, random_state=SEED)
    scores = {name: [] for name in MODEL_FACTORIES}
    for fit_idx, val_idx in skf.split(X_train, strata):
        tau = np.quantile(y_train[fit_idx]["time"], TAU_QUANTILE)
        for name, factory in MODEL_FACTORIES.items():
            model = factory()
            model.fit(X_train.iloc[fit_idx], y_train[fit_idx])
            risk = model.predict(X_train.iloc[val_idx])
            scores[name].append(
                uno_c(y_train[fit_idx], y_train[val_idx], risk, tau)
            )
    for name, vals in scores.items():
        print(f"  CV Uno C  {name:6s}: {np.mean(vals):.4f} +/- {np.std(vals, ddof=1):.4f}")

    diff = np.array(scores["RSF"]) - np.array(scores["CoxPH"])
    se = diff.std(ddof=1) / np.sqrt(len(diff))
    chosen = "RSF" if diff.mean() > se else "CoxPH"
    print(f"  RSF - Cox = {diff.mean():+.4f} (SE {se:.4f}) -> choose {chosen}")
    return chosen


# ---------------------------------------------------------------- serving metadata
CONTINUOUS_FEATURES = ["Age", "symptom_duration_days", "base_weight_kg", "baseline_fvc_pct"]


def reference_score_quantiles(chosen, X, y, strata):
    """101 quantiles of OUT-OF-FOLD scores of the chosen model.

    Out-of-fold, because in-sample scores of a forest are more extreme than the
    scores a new patient gets. Only quantiles are stored (no per-patient values).
    The API uses them to turn a raw score into a percentile.
    """
    scores = np.empty(len(X))
    skf = StratifiedKFold(N_SPLITS, shuffle=True, random_state=SEED)
    for fit_idx, val_idx in skf.split(X, strata):
        m = MODEL_FACTORIES[chosen]().fit(X.iloc[fit_idx], y[fit_idx])
        scores[val_idx] = m.predict(X.iloc[val_idx])
    return np.percentile(scores, np.linspace(0, 100, 101)).tolist()


def training_ranges(X):
    """1st-99th percentile of the continuous inputs, for out-of-range warnings."""
    return {
        f: {"p1": float(np.nanpercentile(X[f], 1)), "p99": float(np.nanpercentile(X[f], 99))}
        for f in CONTINUOUS_FEATURES
    }


# ---------------------------------------------------------------- reporting
def print_hazard_ratios(cox_pipe):
    names = cox_pipe[:-1].get_feature_names_out()
    coef = cox_pipe[-1].coef_
    hr = pd.DataFrame({"Feature": names, "HR_per_SD": np.exp(coef).round(3)})
    hr = hr.sort_values("HR_per_SD", ascending=False)
    print("  Cox hazard ratios per +1 SD (ridge-shrunk, alpha=0.1, no CIs;"
          " HR>1 = earlier event):")
    print(hr.to_string(index=False))


def print_permutation_importance(model, X_test, y_test):
    perm = permutation_importance(
        model, X_test, y_test, n_repeats=20, random_state=SEED, n_jobs=-1
    )
    imp = pd.DataFrame(
        {
            "Feature": FEATURES,
            "Importance": perm.importances_mean.round(4),
            "Std": perm.importances_std.round(4),
        }
    ).sort_values("Importance", ascending=False)
    print("  Permutation importance on hold-out (drop in Harrell C; correlated "
          "features share credit, so small values do not mean irrelevant):")
    print(imp.to_string(index=False))


# ---------------------------------------------------------------- pipeline
def train_and_evaluate(df, event_col, time_col, task_name, save_path):
    print(f"\n==================== {task_name} ====================")
    X = df[FEATURES]
    y = Surv.from_arrays(event=df[event_col].astype(bool).to_numpy(),
                         time=df[time_col].to_numpy())  # fields: "event", "time"
    print(f"  n={len(df)}, events={int(y['event'].sum())} "
          f"({y['event'].mean():.1%}), censored incl. competing events="
          f"{int((~y['event']).sum())}")

    idx_train, idx_test = train_test_split(
        np.arange(len(df)),
        test_size=TEST_SIZE,
        stratify=df["event_type"],
        random_state=SEED,
    )
    X_train, X_test = X.iloc[idx_train], X.iloc[idx_test]
    y_train, y_test = y[idx_train], y[idx_test]

    chosen = cv_select(X_train, y_train, df["event_type"].iloc[idx_train])

    # Final hold-out evaluation (chosen model only).
    model = MODEL_FACTORIES[chosen]()
    model.fit(X_train, y_train)
    risk = model.predict(X_test)
    tau = np.quantile(y_train["time"], TAU_QUANTILE)
    c_uno = uno_c(y_train, y_test, risk, tau)
    ci = bootstrap_ci(y_train, y_test, risk, tau)
    ci_txt = f"[{ci[0]:.4f}, {ci[1]:.4f}]" if ci is not None else "n/a"
    print(f"  Hold-out Uno C ({chosen}, tau={tau:.1f} months): {c_uno:.4f}, "
          f"95% bootstrap CI {ci_txt}")
    auc = time_dependent_auc(y_train, y_test, risk)
    for t, a in auc.items():
        print(f"  Hold-out time-dependent AUC at {t:g} months: {a:.4f}")

    cox_train = make_cox().fit(X_train, y_train)
    print_hazard_ratios(cox_train)
    print_permutation_importance(model, X_test, y_test)

    # Refit on all data for deployment; report numbers above come from the hold-out.
    final_model = MODEL_FACTORIES[chosen]().fit(X, y)
    bundle = {
        "model": final_model,
        "model_name": chosen,
        "features": FEATURES,
        "event_col": event_col,
        "time_unit": "months",
        "output": "cause-specific relative-risk score (not a probability)",
        "reference_score_quantiles": reference_score_quantiles(
            chosen, X, y, df["event_type"]
        ),
        "training_ranges": training_ranges(X),
        # Curves are only trusted up to where most patients were still followed.
        "horizon_months": float(np.quantile(y["time"], TAU_QUANTILE)),
        "holdout_uno_c": float(c_uno),
        "holdout_uno_c_ci95": None if ci is None else [float(ci[0]), float(ci[1])],
        "versions": {
            "scikit-learn": sklearn.__version__,
            "scikit-survival": sksurv.__version__,
            "pandas": pd.__version__,
        },
    }
    joblib.dump(bundle, save_path)
    print(f"  Saved bundle to {save_path}")
    return {"task": task_name, "model": chosen, "uno_c": c_uno}


def main():
    os.makedirs(MODEL_DIR, exist_ok=True)
    df = prepare(pd.read_csv(DATA_PATH))
    check_structural_missingness(df)
    if RESTRICT_TO_ALSFRS_R:
        n = len(df)
        df = df[df["R_1_Dyspnea"].notna()].copy()
        print(f"Restricted to ALSFRS-R patients: kept {len(df)} of {n}")

    results = [
        train_and_evaluate(
            df, "event_observed_N", "event_time_months",
            "Model A - nutrition / gastrostomy (event N)",
            f"{MODEL_DIR}/nutrition_model.joblib",
        ),
        train_and_evaluate(
            df, "event_observed_R", "event_time_months",
            "Model B - respiratory / NIV proxy (event R)",
            f"{MODEL_DIR}/respiratory_model.joblib",
        ),
        # Death as first event. Needed so the API can compute competing-risks
        # cumulative incidence for N and R (see app/cif.py).
        train_and_evaluate(
            df, "event_observed_D", "event_time_months",
            "Model C - death as first event (event D, competing event)",
            f"{MODEL_DIR}/death_model.joblib",
        ),
    ]
    print("\nSummary (hold-out Uno C):")
    print(pd.DataFrame(results).to_string(index=False))


if __name__ == "__main__":
    main()
