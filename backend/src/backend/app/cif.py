"""Per-patient cumulative incidence under competing risks.

Why not `1 - S(t)` from each model on its own:
  Each model is a cause-specific hazard model: the other events are treated as
  censoring. 1 - S_k(t) is then the risk of event k in a world where the other
  events cannot happen. It over-estimates the probability that k actually
  happens first, and the curves of different events can add up to more than 1.

What this module computes instead (standard cause-specific -> CIF construction):

    S_all(t)  = exp(-(H_N(t) + H_R(t) + H_D(t)))        # nothing has happened yet
    CIF_k(t)  = sum over steps  (S_all(t_prev) - S_all(t_step_end)) * dH_k / dH_total
                                                         # k happens FIRST, by t

with H_k the per-patient cumulative hazard of each cause-specific model.
By construction CIF_N + CIF_R + CIF_D <= 1.

Meaning of a curve: probability that event k is the FIRST of {N, R, D} to occur
within t months. If no death model is available, D is left out and the curves
are slightly too high (death is a competing event that is then ignored).
"""

import numpy as np
import pandas as pd

TIMES_MONTHS = [0, 3, 6, 9, 12, 15, 18, 21, 24]
GRID_STEP = 0.1  # months; fine enough that the left-endpoint sum is accurate


def _cumulative_hazard(
    bundle: dict, X_row: pd.DataFrame, grid: np.ndarray
) -> np.ndarray:
    fn = bundle["model"].predict_cumulative_hazard_function(X_row[bundle["features"]])[
        0
    ]
    lo, hi = float(fn.x[0]), float(fn.x[-1])
    h = np.asarray(fn(np.clip(grid, lo, hi)), dtype=float)
    h[grid < lo] = 0.0  # before the first event time nothing has accumulated
    return h


def support_horizon(bundles: dict[str, dict]) -> float:
    """Latest time (months) up to which the curves are trusted: where most training
    patients were still followed. Bundles trained before this key existed give inf."""
    return min(float(b.get("horizon_months", np.inf)) for b in bundles.values())


def competing_risk_cif(
    bundles: dict[str, dict],
    X_row: pd.DataFrame,
    times_months: list[float] = TIMES_MONTHS,
    step: float = GRID_STEP,
) -> dict[str, list[float]]:
    """bundles maps cause name ("N", "R", optionally "D") to its model bundle.
    Returns cause -> CIF at `times_months`. Times must be inside the support
    horizon (the caller truncates them)."""
    grid = np.round(np.arange(0.0, max(times_months) + step, step), 6)
    hazards = {
        cause: _cumulative_hazard(b, X_row, grid) for cause, b in bundles.items()
    }
    total = sum(hazards.values())
    d_total = np.diff(total)
    # Probability that SOME event happens inside a grid step, split between causes in
    # proportion to their share of the step's hazard. Using S * dH directly can
    # overshoot when a step contains a large hazard jump; this form cannot, and it
    # guarantees CIF_N + CIF_R + CIF_D = 1 - S_all(t) <= 1.
    p_event = np.exp(-total[:-1]) - np.exp(-total[1:])
    curves = {}
    for cause, h in hazards.items():
        share = np.divide(
            np.diff(h), d_total, out=np.zeros_like(d_total), where=d_total > 0
        )
        cif = np.concatenate([[0.0], np.cumsum(p_event * share)])
        curves[cause] = [round(float(np.interp(t, grid, cif)), 4) for t in times_months]
    return curves
