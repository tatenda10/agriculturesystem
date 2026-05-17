from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
import os
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from joblib import dump, load
from sklearn import __version__ as SKLEARN_VERSION
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


DATASET_PATH = Path(__file__).resolve().parent.parent / "assets" / "zimbabwe_horticulture_price_dataset_6000.csv"
DEFAULT_ARTIFACT_PATH = Path(__file__).resolve().parent.parent / "assets" / "price_insight_artifacts.joblib"
ARTIFACT_VERSION = 1
CATEGORICAL_FEATURES = ["crop_type", "province", "season"]
NUMERICAL_FEATURES = [
    "week_of_year",
    "previous_price_last_week_usd_per_kg",
    "previous_price_last_month_usd_per_kg",
    "average_price_last_90_days_usd_per_kg",
    "quantity_kg",
]
FEATURE_COLUMNS = CATEGORICAL_FEATURES + NUMERICAL_FEATURES
TARGET_COLUMN = "current_estimated_price_usd_per_kg"


def _artifact_path() -> Path:
    configured_path = os.getenv("PRICE_AI_ARTIFACT_PATH", "").strip()
    if configured_path:
        return Path(configured_path).expanduser().resolve()
    return DEFAULT_ARTIFACT_PATH


def _training_fallback_enabled() -> bool:
    value = os.getenv("PRICE_AI_ALLOW_TRAINING_FALLBACK", "1").strip().lower()
    return value not in {"0", "false", "no", "off"}


def _clean_dataframe() -> pd.DataFrame:
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

    frame = pd.read_csv(DATASET_PATH)
    frame["date"] = pd.to_datetime(frame["date"], errors="coerce")
    for column in NUMERICAL_FEATURES + [
        "minimum_price_usd_per_kg",
        "maximum_price_usd_per_kg",
        TARGET_COLUMN,
    ]:
        frame[column] = pd.to_numeric(frame[column], errors="coerce")

    frame = frame.dropna(subset=["crop_type", "province", "season", TARGET_COLUMN]).copy()
    frame["crop_type"] = frame["crop_type"].astype(str).str.strip()
    frame["province"] = frame["province"].astype(str).str.strip()
    frame["season"] = frame["season"].astype(str).str.strip()
    frame["week_of_year"] = frame["week_of_year"].fillna(frame["date"].dt.isocalendar().week.astype(float))
    frame["quantity_kg"] = frame["quantity_kg"].fillna(frame["quantity_kg"].median())
    return frame


def _build_pipeline() -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[
            (
                "categorical",
                Pipeline(
                    steps=[
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        ("encoder", OneHotEncoder(handle_unknown="ignore")),
                    ]
                ),
                CATEGORICAL_FEATURES,
            ),
            (
                "numerical",
                Pipeline(steps=[("imputer", SimpleImputer(strategy="median"))]),
                NUMERICAL_FEATURES,
            ),
        ]
    )

    return Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=320,
                    min_samples_leaf=2,
                    random_state=42,
                    n_jobs=1,
                ),
            ),
        ]
    )


@dataclass
class TrainingArtifacts:
    dataframe: pd.DataFrame
    model: Pipeline
    feature_frame: pd.DataFrame
    target: pd.Series
    test_frame: pd.DataFrame
    test_target: pd.Series
    evaluation: dict[str, Any]
    residual_std: float
    category_order: list[str]
    province_order: list[str]


def _train_artifacts() -> TrainingArtifacts:
    dataframe = _clean_dataframe()
    feature_frame = dataframe[FEATURE_COLUMNS].copy()
    target = dataframe[TARGET_COLUMN].copy()

    X_train, X_test, y_train, y_test = train_test_split(
        feature_frame,
        target,
        test_size=0.2,
        random_state=42,
    )

    model = _build_pipeline()
    model.fit(X_train, y_train)

    predictions = model.predict(X_test)
    baseline_value = float(y_train.mean())
    baseline_predictions = np.full(shape=len(y_test), fill_value=baseline_value)

    model_mae = float(mean_absolute_error(y_test, predictions))
    model_r2 = float(r2_score(y_test, predictions))
    baseline_mae = float(mean_absolute_error(y_test, baseline_predictions))
    baseline_r2 = float(r2_score(y_test, baseline_predictions))
    residual_std = float(np.std(y_test - predictions))

    evaluation = {
        "dataset": {
            "path": str(DATASET_PATH),
            "artifact_path": str(_artifact_path()),
            "total_records": int(len(dataframe)),
            "train_records": int(len(X_train)),
            "test_records": int(len(X_test)),
            "target_unit": "USD/kg",
            "feature_columns": FEATURE_COLUMNS,
        },
        "random_forest": {
            "mae": round(model_mae, 4),
            "r2": round(model_r2, 4),
        },
        "baseline_mean_estimator": {
            "mae": round(baseline_mae, 4),
            "r2": round(baseline_r2, 4),
        },
        "hypothesis_test": {
            "baseline_outperformed": model_mae < baseline_mae and model_r2 > baseline_r2,
            "mae_improvement": round(baseline_mae - model_mae, 4),
            "r2_improvement": round(model_r2 - baseline_r2, 4),
        },
        "target_thresholds": {
            "mae_under_0_10": model_mae < 0.10,
            "r2_at_least_0_70": model_r2 >= 0.70,
        },
        "dissertation_readiness": {
            "objective_2_supported": True,
            "objective_3_supported": model_mae < baseline_mae and model_r2 > baseline_r2,
            "objective_4_support_artifacts_ready": True,
        },
    }

    category_order = sorted(dataframe["crop_type"].dropna().unique().tolist())
    province_order = sorted(dataframe["province"].dropna().unique().tolist())

    return TrainingArtifacts(
        dataframe=dataframe,
        model=model,
        feature_frame=feature_frame,
        target=target,
        test_frame=X_test.copy(),
        test_target=y_test.copy(),
        evaluation=evaluation,
        residual_std=residual_std,
        category_order=category_order,
        province_order=province_order,
    )


def load_price_insight_artifacts(path: Path | None = None) -> TrainingArtifacts:
    artifact_path = path or _artifact_path()
    if not artifact_path.exists():
        raise FileNotFoundError(f"Price insight artifact not found at {artifact_path}")

    payload = load(artifact_path)
    if isinstance(payload, TrainingArtifacts):
        return payload
    if isinstance(payload, dict) and payload.get("version") == ARTIFACT_VERSION and isinstance(payload.get("artifacts"), TrainingArtifacts):
        artifact_sklearn_version = payload.get("sklearn_version")
        if artifact_sklearn_version and artifact_sklearn_version != SKLEARN_VERSION:
            raise RuntimeError(
                "Price insight artifact was built with scikit-learn "
                f"{artifact_sklearn_version}, but the current environment has {SKLEARN_VERSION}. "
                "Rebuild the artifact with the deployed version or pin the server to the matching version."
            )
        return payload["artifacts"]
    raise ValueError(f"Unsupported price insight artifact format at {artifact_path}")


def save_price_insight_artifacts(path: Path | None = None) -> Path:
    artifact_path = path or _artifact_path()
    artifact_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "version": ARTIFACT_VERSION,
        "sklearn_version": SKLEARN_VERSION,
        "artifacts": _train_artifacts(),
    }
    dump(payload, artifact_path)
    return artifact_path


class PriceInsightService:
    def __init__(self, artifacts: TrainingArtifacts | None = None) -> None:
        self._artifacts = artifacts or self._load_artifacts()

    def _load_artifacts(self) -> TrainingArtifacts:
        artifact_path = _artifact_path()
        if artifact_path.exists():
            return load_price_insight_artifacts(artifact_path)
        if _training_fallback_enabled():
            return _train_artifacts()
        raise FileNotFoundError(
            f"Price insight artifact not found at {artifact_path}. "
            "Generate it with `python manage.py build_price_model_artifact` before deploying."
        )

    @property
    def evaluation(self) -> dict[str, Any]:
        return self._artifacts.evaluation

    def list_crop_options(self) -> list[str]:
        return self._artifacts.category_order

    def list_province_options(self) -> list[str]:
        return self._artifacts.province_order

    def _season_for_date(self, date_value: pd.Timestamp) -> str:
        month = int(date_value.month)
        if month in (12, 1, 2):
            return "Summer"
        if month in (3, 4, 5):
            return "Autumn"
        if month in (6, 7, 8):
            return "Winter"
        return "Spring"

    def _prediction_bands(self, frame: pd.DataFrame) -> pd.DataFrame:
        transformed = self._artifacts.model.named_steps["preprocessor"].transform(frame)
        tree_predictions = np.stack(
            [tree.predict(transformed) for tree in self._artifacts.model.named_steps["regressor"].estimators_],
            axis=1,
        )
        median = np.median(tree_predictions, axis=1)
        low = np.percentile(tree_predictions, 20, axis=1)
        high = np.percentile(tree_predictions, 80, axis=1)

        return pd.DataFrame(
            {
                "predicted_low": np.maximum(low, 0),
                "predicted_mid": np.maximum(median, 0),
                "predicted_high": np.maximum(high, 0),
            },
            index=frame.index,
        )

    def generate_insights(self, produce_name: str = "all", province: str = "all") -> list[dict[str, Any]]:
        dataset = self._artifacts.dataframe.copy()
        if produce_name != "all":
            dataset = dataset[dataset["crop_type"].str.lower() == produce_name.lower()]
        if province != "all":
            dataset = dataset[dataset["province"].str.lower() == province.lower()]

        if dataset.empty:
            return []

        latest_snapshot = dataset.sort_values("date").groupby("crop_type", as_index=False).tail(6)
        bands = self._prediction_bands(latest_snapshot[FEATURE_COLUMNS])
        latest_snapshot = latest_snapshot.join(bands)

        insights: list[dict[str, Any]] = []
        for crop_type, group in latest_snapshot.groupby("crop_type"):
            current_price = float(group[TARGET_COLUMN].mean())
            suggested_price = float(group["predicted_mid"].mean())
            low_band = float(group["predicted_low"].mean())
            high_band = float(group["predicted_high"].mean())
            baseline_price = float(group["previous_price_last_week_usd_per_kg"].mean())
            change_percentage = ((suggested_price - baseline_price) / baseline_price * 100) if baseline_price else 0.0
            confidence_width = max(high_band - low_band, 0.0001)
            confidence_score = max(55, min(98, round(100 - (confidence_width / max(suggested_price, 0.01) * 100))))
            quantity_mean = float(group["quantity_kg"].mean())
            quantity_median = float(dataset[dataset["crop_type"] == crop_type]["quantity_kg"].median())
            demand = "high" if change_percentage >= 4 else "medium" if change_percentage >= -2 else "low"
            supply = "high" if quantity_mean > quantity_median * 1.1 else "medium" if quantity_mean >= quantity_median * 0.8 else "low"
            trend = "up" if change_percentage > 1.5 else "down" if change_percentage < -1.5 else "stable"

            insights.append(
                {
                    "id": crop_type.lower().replace(" ", "-"),
                    "produce_name": crop_type,
                    "current_price": round(current_price, 4),
                    "suggested_price": round(suggested_price, 4),
                    "price_change_percentage": round(change_percentage, 2),
                    "trend": trend,
                    "confidence_score": confidence_score,
                    "market_demand": demand,
                    "supply_level": supply,
                    "factors": [
                        f"Predicted using crop type, province, season, week of year, and lagged prices.",
                        f"Low-mid-high band: {low_band:.2f}-{suggested_price:.2f}-{high_band:.2f} USD/kg.",
                        f"Average observed price in latest sample: {current_price:.2f} USD/kg.",
                    ],
                    "price_range_min": round(low_band, 4),
                    "price_range_max": round(high_band, 4),
                    "price_range_avg": round(suggested_price, 4),
                    "last_updated": group["date"].max(),
                    "prediction_bands": {
                        "low": round(low_band, 4),
                        "mid": round(suggested_price, 4),
                        "high": round(high_band, 4),
                    },
                    "dominant_provinces": sorted(group["province"].dropna().unique().tolist()),
                }
            )

        return sorted(insights, key=lambda item: item["produce_name"])

    def generate_recommendations(self, produce_name: str = "all", province: str = "all") -> list[dict[str, Any]]:
        insights = self.generate_insights(produce_name=produce_name, province=province)
        recommendations: list[dict[str, Any]] = []

        for insight in insights[:5]:
            low = insight["prediction_bands"]["low"]
            mid = insight["prediction_bands"]["mid"]
            high = insight["prediction_bands"]["high"]
            potential_gain = max(mid - insight["current_price"], 0)
            priority = "high" if insight["confidence_score"] >= 85 else "medium" if insight["confidence_score"] >= 70 else "low"

            recommendations.append(
                {
                    "type": "pricing",
                    "priority": priority,
                    "title": f"Optimize {insight['produce_name']} pricing",
                    "description": (
                        f"The Random Forest model suggests a {insight['price_change_percentage']:.2f}% "
                        f"{'increase' if insight['price_change_percentage'] >= 0 else 'decrease'} from the latest lagged baseline."
                    ),
                    "action": f"Target {mid:.2f} USD/kg, with a realistic band of {low:.2f} to {high:.2f} USD/kg.",
                    "potential_gain": f"{potential_gain:.2f} USD/kg above the current average price." if potential_gain else "Hold close to the current market average to avoid overpricing.",
                    "produce_name": insight["produce_name"],
                    "province_scope": province,
                    "prediction_bands": insight["prediction_bands"],
                }
            )

        return recommendations

    def generate_trends(self, produce_name: str = "all", time_range: str = "30days", province: str = "all") -> dict[str, list[dict[str, Any]]]:
        dataset = self._artifacts.dataframe.copy()
        if province != "all":
            dataset = dataset[dataset["province"].str.lower() == province.lower()]
        if produce_name != "all":
            dataset = dataset[dataset["crop_type"].str.lower() == produce_name.lower()]

        if dataset.empty:
            return {}

        date_window_days = {
            "7days": 7,
            "30days": 30,
            "90days": 90,
            "1year": 365,
        }.get(time_range, 30)

        max_date = dataset["date"].max()
        min_date = max_date - pd.Timedelta(days=date_window_days)
        dataset = dataset[dataset["date"] >= min_date]

        trends: dict[str, list[dict[str, Any]]] = {}
        for crop_type, group in dataset.groupby("crop_type"):
            series = (
                group.sort_values("date")
                .groupby("date", as_index=False)[TARGET_COLUMN]
                .mean()
                .rename(columns={TARGET_COLUMN: "price"})
            )
            trends[crop_type] = [
                {
                    "date": row["date"].date().isoformat(),
                    "price": round(float(row["price"]), 4),
                    "is_forecast": False,
                }
                for _, row in series.iterrows()
            ]
        return trends

    def generate_projected_trends(
        self,
        produce_name: str = "all",
        time_range: str = "30days",
        province: str = "all",
        forecast_days: int = 7,
    ) -> dict[str, list[dict[str, Any]]]:
        forecast_days = max(0, min(int(forecast_days), 30))
        trends = self.generate_trends(
            produce_name=produce_name,
            time_range=time_range,
            province=province,
        )
        if forecast_days == 0:
            return trends

        dataset = self._artifacts.dataframe.copy()
        if province != "all":
            dataset = dataset[dataset["province"].str.lower() == province.lower()]
        if produce_name != "all":
            dataset = dataset[dataset["crop_type"].str.lower() == produce_name.lower()]

        if dataset.empty:
            return trends

        projected: dict[str, list[dict[str, Any]]] = {}
        for crop_type, group in dataset.groupby("crop_type"):
            latest_row = group.sort_values("date").tail(1).iloc[0].copy()
            history_prices = group.sort_values("date")[TARGET_COLUMN].astype(float).tolist()
            running_prices = history_prices[-90:] if history_prices else [float(latest_row[TARGET_COLUMN])]
            current_row = latest_row.copy()
            future_points: list[dict[str, Any]] = []

            for day_offset in range(1, forecast_days + 1):
                future_date = pd.Timestamp(current_row["date"]) + pd.Timedelta(days=1)
                feature_row = {
                    "crop_type": crop_type,
                    "province": current_row["province"],
                    "season": self._season_for_date(future_date),
                    "week_of_year": int(future_date.isocalendar().week),
                    "previous_price_last_week_usd_per_kg": float(running_prices[-1]),
                    "previous_price_last_month_usd_per_kg": float(np.mean(running_prices[-30:])),
                    "average_price_last_90_days_usd_per_kg": float(np.mean(running_prices[-90:])),
                    "quantity_kg": float(current_row["quantity_kg"]),
                }
                feature_frame = pd.DataFrame([feature_row], columns=FEATURE_COLUMNS)
                predicted_mid = float(self._artifacts.model.predict(feature_frame)[0])
                bands = self._prediction_bands(feature_frame).iloc[0]

                future_points.append(
                    {
                        "date": future_date.date().isoformat(),
                        "price": round(max(predicted_mid, 0), 4),
                        "is_forecast": True,
                        "prediction_bands": {
                            "low": round(float(bands["predicted_low"]), 4),
                            "mid": round(max(predicted_mid, 0), 4),
                            "high": round(float(bands["predicted_high"]), 4),
                        },
                    }
                )

                running_prices.append(predicted_mid)
                running_prices = running_prices[-90:]
                current_row["date"] = future_date

            projected[crop_type] = trends.get(crop_type, []) + future_points

        return projected

    def evaluation_payload(self) -> dict[str, Any]:
        return {
            **self.evaluation,
            "supported_produce_categories": self.list_crop_options(),
            "supported_provinces": self.list_province_options(),
            "functional_test_guidance": [
                "Verify price insights list loads for authenticated farmer and buyer users.",
                "Verify produce filter changes insight cards and trend chart.",
                "Verify recommendations endpoint returns low, mid, and high price bands.",
                "Verify evaluation endpoint reports Random Forest and baseline metrics.",
            ],
            "sus_assessment_template": {
                "instrument": "System Usability Scale (SUS)",
                "recommended_sample": "Pilot users from farmer and buyer groups",
                "analysis_note": "Collect the 10 standard SUS responses, convert to 0-100 scores, and report the mean score with qualitative interpretation.",
            },
        }


@lru_cache(maxsize=1)
def get_price_insight_service() -> PriceInsightService:
    return PriceInsightService()
