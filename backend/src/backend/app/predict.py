"""POST /predict: per-patient risk output from the trained cause-specific models.

Returns (see RiskPrediction):
  * raw cause-specific risk scores + their percentile in the training cohort;
  * cumulative-incidence curves for the nutrition (N) and respiratory (R) events,
    computed under competing risks (see cif.py), truncated to the time range the
    training data supports;
  * drivers: which inputs push the profile toward nutrition vs respiratory.

The request model only holds what the models need. `name` and `riluzoleUse` are
deliberately absent: the frontend may still POST its whole PatientInput because
Pydantic ignores unknown fields, but they never reach this code.
"""

import logging
from pathlib import Path
from typing import Literal, Optional

import joblib
import numpy as np
import pandas as pd
import sklearn
import sksurv
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field, model_validator

from .cif import TIMES_MONTHS, competing_risk_cif, support_horizon

logger = logging.getLogger(__name__)

MODEL_DIR = Path(__file__).parent.parent / "ml" / "models"

DAYS_PER_MONTH = 30.4375  # same constant clean_proact.py uses for months
MIN_ELIGIBLE_PFT_PCT = 50.0  # training cohort excluded baseline FVC/SVC < 50%

# Mixed onset counts as bulbar. This matches clean_proact.py
# (Site_of_Onset___Bulbar == 1 OR Site_of_Onset contains "Bulbar") ONLY IF the raw
# PRO-ACT data flags mixed onset as bulbar. Verify with value_counts on ALSHISTORY.
BULBAR_SITES = ("bulbar", "bulbar_and_limb")

FEATURE_COLUMNS = [
    "Age",
    "sex_male",
    "is_bulbar",
    "symptom_duration_days",
    "Q1_Speech",
    "Q2_Salivation",
    "Q3_Swallowing",
    "R_1_Dyspnea",
    "R_2_Orthopnea",
    "base_weight_kg",
    "baseline_fvc_pct",
]
DRIVER_LABELS = {
    "Age": "Age",
    "sex_male": "Sex (male)",
    "is_bulbar": "Bulbar onset",
    "symptom_duration_days": "Time since onset",
    "Q1_Speech": "Q1 Speech",
    "Q2_Salivation": "Q2 Salivation",
    "Q3_Swallowing": "Q3 Swallowing",
    "R_1_Dyspnea": "R1 Dyspnea",
    "R_2_Orthopnea": "R2 Orthopnea",
    "base_weight_kg": "Baseline weight",
    "baseline_fvc_pct": "FVC / SVC %",
}
RANGE_LABELS = {
    "Age": "age",
    "symptom_duration_days": "time since symptom onset",
    "base_weight_kg": "weight",
    "baseline_fvc_pct": "pulmonary function (% predicted)",
}
NOTE = (
    "Curves show the estimated probability that each event is the first of "
    "nutrition / respiratory / death to occur within the given time. Respiratory = "
    "NIV indication proxy; nutrition = gastrostomy marker or >=10% weight loss. "
    "Estimates from a research model, not validated for clinical use."
)


# ---------------------------------------------------------------- schemas
class AlsfrsScores(BaseModel):
    q1Speech: int = Field(..., ge=0, le=4)
    q2Salivation: int = Field(..., ge=0, le=4)
    q3Swallowing: int = Field(..., ge=0, le=4)
    r1Dyspnea: Optional[int] = Field(None, ge=0, le=4)  # ALSFRS-R only; None = unknown
    r2Orthopnea: Optional[int] = Field(
        None, ge=0, le=4
    )  # ALSFRS-R only; None = unknown


class PredictionRequest(BaseModel):
    age: int = Field(..., gt=0, le=120)
    sexMale: bool
    siteOfOnset: Literal["bulbar", "limb", "bulbar_and_limb"]
    monthsSinceOnset: float = Field(..., gt=0)
    alsfrs: AlsfrsScores
    baseWeightKg: Optional[float] = Field(None, gt=20, le=250)  # None = unknown
    fvcPercent: Optional[float] = Field(None, gt=0, le=160)
    svcPercent: Optional[float] = Field(None, gt=0, le=160)

    @model_validator(mode="after")
    def need_one_pulmonary_value(self):
        if self.fvcPercent is None and self.svcPercent is None:
            raise ValueError("Provide fvcPercent or svcPercent (at least one).")
        return self


class Driver(BaseModel):
    feature: str
    contribution: float  # >0 pushes toward nutrition, <0 toward respiratory


class RiskPrediction(BaseModel):
    eligible: bool
    ineligibleReasons: list[str]
    nutritionRiskScore: Optional[float]
    respiratoryRiskScore: Optional[float]
    nutritionPercentile: Optional[
        float
    ]  # None if the bundle has no reference quantiles
    respiratoryPercentile: Optional[float]
    timesMonths: Optional[list[float]]
    cifGastrostomy: Optional[list[float]]
    cifNiv: Optional[list[float]]
    cifDeath: Optional[list[float]]  # None if no death model is loaded
    horizonMonths: Optional[float]
    competingEventsModeled: list[str]
    drivers: list[Driver]
    driversAvailable: bool
    warnings: list[str]
    models: dict[str, str]
    note: str


# ---------------------------------------------------------------- feature building
def baseline_pft_pct(p: PredictionRequest) -> float:
    """Training used ONE test per patient (the most recent one at baseline, FVC
    preferred over SVC on the same day), never the max across tests. So prefer
    FVC and fall back to SVC."""
    return p.fvcPercent if p.fvcPercent is not None else p.svcPercent


def to_features(p: PredictionRequest) -> pd.DataFrame:
    row = {
        "Age": float(p.age),
        "sex_male": float(p.sexMale),
        "is_bulbar": float(p.siteOfOnset in BULBAR_SITES),
        "symptom_duration_days": p.monthsSinceOnset * DAYS_PER_MONTH,
        "Q1_Speech": float(p.alsfrs.q1Speech),
        "Q2_Salivation": float(p.alsfrs.q2Salivation),
        "Q3_Swallowing": float(p.alsfrs.q3Swallowing),
        # Unknown stays NaN (never 0): the imputer and its missing-indicators handle it.
        "R_1_Dyspnea": np.nan
        if p.alsfrs.r1Dyspnea is None
        else float(p.alsfrs.r1Dyspnea),
        "R_2_Orthopnea": np.nan
        if p.alsfrs.r2Orthopnea is None
        else float(p.alsfrs.r2Orthopnea),
        "base_weight_kg": np.nan if p.baseWeightKg is None else float(p.baseWeightKg),
        "baseline_fvc_pct": float(baseline_pft_pct(p)),
    }
    return pd.DataFrame([row], columns=FEATURE_COLUMNS)


# ---------------------------------------------------------------- predictor
class Predictor:
    REQUIRED_KEYS = ("model", "model_name", "features")

    def __init__(
        self, nutrition: dict, respiratory: dict, death: Optional[dict] = None
    ):
        bundles = {"nutrition": nutrition, "respiratory": respiratory}
        if death is not None:
            bundles["death"] = death
        for name, bundle in bundles.items():
            missing = [k for k in self.REQUIRED_KEYS if k not in bundle]
            if missing:
                raise ValueError(f"{name} bundle is missing keys: {missing}")
            unknown = set(bundle["features"]) - set(FEATURE_COLUMNS)
            if unknown:
                raise ValueError(
                    f"{name} bundle expects features this API cannot build: {sorted(unknown)}"
                )
            self._check_versions(name, bundle)
            self._single_thread(bundle["model"])
        self.nutrition, self.respiratory, self.death = nutrition, respiratory, death

    @classmethod
    def load(cls, model_dir: Path) -> "Predictor":
        death_path = model_dir / "death_model.joblib"
        if not death_path.exists():
            logger.warning(
                "No death_model.joblib: curves will ignore death as a competing event."
            )
        return cls(
            joblib.load(model_dir / "nutrition_model.joblib"),
            joblib.load(model_dir / "respiratory_model.joblib"),
            joblib.load(death_path) if death_path.exists() else None,
        )

    @staticmethod
    def _check_versions(name: str, bundle: dict) -> None:
        trained = bundle.get("versions", {})
        installed = {
            "scikit-learn": sklearn.__version__,
            "scikit-survival": sksurv.__version__,
        }
        for lib, version in installed.items():
            if lib in trained and trained[lib] != version:
                logger.warning(
                    "%s bundle trained with %s %s, running %s",
                    name,
                    lib,
                    trained[lib],
                    version,
                )

    @staticmethod
    def _single_thread(model) -> None:
        # A forest trained with n_jobs=-1 would spin up a worker pool for every
        # single-row request. One row does not need it.
        final = model[-1] if hasattr(model, "steps") else model
        if hasattr(final, "n_jobs"):
            final.n_jobs = 1

    # ---- metadata
    def model_names(self) -> dict[str, str]:
        names = {
            "nutrition": self.nutrition["model_name"],
            "respiratory": self.respiratory["model_name"],
        }
        if self.death is not None:
            names["death"] = self.death["model_name"]
        return names

    def describe(self) -> dict:
        return {
            "models": self.model_names(),
            "deathModelLoaded": self.death is not None,
            "referenceQuantiles": all(
                "reference_score_quantiles" in b
                for b in (self.nutrition, self.respiratory)
            ),
        }

    # ---- pieces
    @staticmethod
    def _score(bundle: dict, X: pd.DataFrame) -> tuple[float, Optional[float]]:
        score = float(bundle["model"].predict(X[bundle["features"]])[0])
        if not np.isfinite(score):
            raise ValueError("Model returned a non-finite score")
        quantiles = bundle.get("reference_score_quantiles")
        percentile = (
            None
            if quantiles is None
            else float(np.interp(score, quantiles, np.linspace(0, 100, len(quantiles))))
        )
        return score, percentile

    @staticmethod
    def _contributions(bundle: dict, X: pd.DataFrame) -> dict[str, float]:
        """Cox only: per-feature contribution to the log-hazard (standardized value x
        coefficient), with each missing-indicator folded into its own feature."""
        pipe = bundle["model"]
        names = pipe[:-1].get_feature_names_out()
        z = pipe[:-1].transform(X[bundle["features"]])[0]
        out: dict[str, float] = {}
        for name, zi, ci in zip(names, z, pipe[-1].coef_):
            base = name.removeprefix("missingindicator_")
            out[base] = out.get(base, 0.0) + float(zi * ci)
        return out

    def _drivers(self, X: pd.DataFrame) -> list[Driver]:
        """Difference of the two models' contributions: positive = the input pushes the
        patient toward the nutrition event more than toward the respiratory one. An input
        that raises both risks equally shows ~0 here; use the percentiles for overall level."""
        if (
            self.nutrition["model_name"] != "CoxPH"
            or self.respiratory["model_name"] != "CoxPH"
        ):
            return []
        nut = self._contributions(self.nutrition, X)
        resp = self._contributions(self.respiratory, X)
        drivers = [
            Driver(
                feature=DRIVER_LABELS[f],
                contribution=round(nut.get(f, 0.0) - resp.get(f, 0.0), 3),
            )
            for f in FEATURE_COLUMNS
        ]
        drivers.sort(key=lambda d: abs(d.contribution), reverse=True)
        return drivers[:5]

    def _range_warnings(self, X: pd.DataFrame) -> list[str]:
        out = []
        for feat, r in self.nutrition.get("training_ranges", {}).items():
            value = X[feat].iloc[0]
            if pd.notna(value) and not (r["p1"] <= value <= r["p99"]):
                out.append(
                    f"Value for {RANGE_LABELS.get(feat, feat)} is outside the range "
                    "covered by most training patients; the estimate is less reliable."
                )
        return out

    # ---- main entry
    def predict(self, p: PredictionRequest) -> RiskPrediction:
        models = self.model_names()
        pft = baseline_pft_pct(p)
        if pft < MIN_ELIGIBLE_PFT_PCT:
            return RiskPrediction(
                eligible=False,
                ineligibleReasons=[
                    "Baseline pulmonary function is already below 50% predicted; "
                    "the model was trained on patients above that threshold."
                ],
                nutritionRiskScore=None,
                respiratoryRiskScore=None,
                nutritionPercentile=None,
                respiratoryPercentile=None,
                timesMonths=None,
                cifGastrostomy=None,
                cifNiv=None,
                cifDeath=None,
                horizonMonths=None,
                competingEventsModeled=[],
                drivers=[],
                driversAvailable=False,
                warnings=[],
                models=models,
                note=NOTE,
            )

        X = to_features(p)
        nut_score, nut_pct = self._score(self.nutrition, X)
        resp_score, resp_pct = self._score(self.respiratory, X)

        cause_bundles = {"N": self.nutrition, "R": self.respiratory}
        if self.death is not None:
            cause_bundles["D"] = self.death
        horizon = support_horizon(cause_bundles)
        times = [t for t in TIMES_MONTHS if t <= horizon]
        curves = competing_risk_cif(cause_bundles, X, times)

        warnings = self._range_warnings(X)
        if self.death is None:
            warnings.append(
                "Death is not modeled as a competing event; curves may be too high."
            )
        if len(times) < len(TIMES_MONTHS):
            warnings.append(
                f"Curves stop at {times[-1]:g} months: beyond that the training data "
                "has too little follow-up."
            )
        drivers = self._drivers(X)

        return RiskPrediction(
            eligible=True,
            ineligibleReasons=[],
            nutritionRiskScore=round(nut_score, 4),
            respiratoryRiskScore=round(resp_score, 4),
            nutritionPercentile=None if nut_pct is None else round(nut_pct, 1),
            respiratoryPercentile=None if resp_pct is None else round(resp_pct, 1),
            timesMonths=[float(t) for t in times],
            cifGastrostomy=curves["N"],
            cifNiv=curves["R"],
            cifDeath=curves.get("D"),
            horizonMonths=None if not np.isfinite(horizon) else round(horizon, 1),
            competingEventsModeled=sorted(curves),
            drivers=drivers,
            driversAvailable=bool(drivers),
            warnings=warnings,
            models=models,
            note=NOTE,
        )


# ---------------------------------------------------------------- router
router = APIRouter()


def get_predictor(request: Request) -> Predictor:
    return request.app.state.predictor


@router.post("/predict", response_model=RiskPrediction)
def predict(
    patient: PredictionRequest, predictor: Predictor = Depends(get_predictor)
) -> RiskPrediction:
    return predictor.predict(patient)
