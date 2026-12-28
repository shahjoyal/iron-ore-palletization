from __future__ import annotations

import io
import re
import time
import unicodedata
import warnings
from datetime import datetime, timezone

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.base import clone
from sklearn.ensemble import ExtraTreesRegressor, HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import KFold

warnings.filterwarnings("ignore")
SEED = 42

BASE_INPUTS = ["fe", "sio2", "al2o3", "coal", "blaine", "filterCakeMoisture", "bentoniteDosage", "flux"]
MIDS = ["greenBallMoisture", "gcs", "dropNumber"]
OUTPUTS = ["ccs", "tumbler", "abrasion", "feOut", "cracked", "porosity", "recycle"]
FURNACE_INPUTS = ["bedLevel", "drmTemp", "bttTemp", "fluePressure"]
KILN_INPUTS = ["bedLevel", "mcTemp", "coolerTemp", "hoodPressure"]

_NORMAL = {"label": "Induration furnace", "inputs": BASE_INPUTS + ["mixMoisture"] + FURNACE_INPUTS, "machine": FURNACE_INPUTS, "mids": MIDS, "outputs": OUTPUTS}
_GRATE = {"label": "Grate kiln", "inputs": BASE_INPUTS + ["mixMoisture", "tgCcs"] + KILN_INPUTS, "machine": KILN_INPUTS, "mids": MIDS,
          "outputs": ["ccs", "tumbler", "abrasion", "feOut", "porosity", "fines", "recycle"]}


def _with_ob(base: dict) -> dict:
    return {**base, "label": base["label"] + " + OB", "inputs": base["inputs"] + ["ob"]}


SCHEMAS = {
    "normal": {**_NORMAL, "base": "normal", "ob": False},
    "normal_ob": {**_with_ob(_NORMAL), "base": "normal", "ob": True},
    "grate": {**_GRATE, "base": "grate", "ob": False},
    "grate_ob": {**_with_ob(_GRATE), "base": "grate", "ob": True},
}

LABELS = {
    "fe": ("Fe", "%"), "sio2": ("SiO₂", "%"), "al2o3": ("Al₂O₃", "%"), "coal": ("Coal", "kg/t"),
    "blaine": ("Blaine number", "cm²/g"), "filterCakeMoisture": ("Filter cake moisture", "%"),
    "bentoniteDosage": ("Bentonite dosage", "kg/t"), "flux": ("Flux (limestone / dolomite)", "kg/t"),
    "mixMoisture": ("Mix material moisture", "%"), "tgCcs": ("TG CCS", ""), "ob": ("OB consumption", "g/t"),
    "greenBallMoisture": ("Green ball moisture", "%"), "gcs": ("GCS", "kg/pellet"), "dropNumber": ("Drop number", "drops"),
    "ccs": ("Cold crushing strength", "kg/pellet"), "tumbler": ("Tumbler index", "%"), "abrasion": ("Abrasion index", "%"),
    "feOut": ("Fe content (output)", "%"), "cracked": ("Cracked pellets", "%"), "porosity": ("Porosity", "%"),
    "fines": ("Fines (<5 mm)", "%"), "recycle": ("Recycle material", ""),
    "bedLevel": ("Bed level", ""), "drmTemp": ("DRM temp", "°C"), "bttTemp": ("Brought through temp", "°C"),
    "fluePressure": ("Exhaust flue pressure", ""), "mcTemp": ("Multi cyclone temp", "°C"),
    "coolerTemp": ("Cooler temp", "°C"), "hoodPressure": ("Exhaust hood pressure", ""),
}

_ALIASES = [
    ("bedlevel", "bedLevel"), ("drmtemp", "drmTemp"), ("broughtthrough", "bttTemp"), ("exustflue", "fluePressure"),
    ("exhaustflue", "fluePressure"), ("multicyclone", "mcTemp"), ("coolertemp", "coolerTemp"),
    ("exusthood", "hoodPressure"), ("exhausthood", "hoodPressure"), ("recycle", "recycle"),
    ("feoutput", "feOut"), ("fe", "fe"), ("sio2", "sio2"), ("al2o3", "al2o3"), ("coal", "coal"), ("blaine", "blaine"),
    ("filtercake", "filterCakeMoisture"), ("bentonite", "bentoniteDosage"), ("flux", "flux"),
    ("obconsumption", "ob"), ("mixmaterial", "mixMoisture"), ("mixmoisture", "mixMoisture"), ("greenballmoisture", "greenBallMoisture"),
    ("gcs", "gcs"), ("dropnumber", "dropNumber"), ("tgccs", "tgCcs"), ("ccs", "ccs"), ("coldcompress", "ccs"),
    ("tumbler", "tumbler"), ("abrasion", "abrasion"), ("cracked", "cracked"), ("cracks", "cracked"), ("porosity", "porosity"), ("fines", "fines"),
]


def _norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", str(s)).lower()
    return re.sub(r"[^a-z0-9]", "", s)


def map_columns(columns) -> dict:
    out, used = {}, set()
    for col in columns:
        n = _norm(col)
        for alias, key in _ALIASES:
            hit = (n == alias) if alias == "fe" else n.startswith(alias)
            if hit and key not in used:
                out[col] = key
                used.add(key)
                break
    return out


def targets_of(tech: str) -> list[str]:
    s = SCHEMAS[tech]
    return s["mids"] + s["outputs"]


def required_keys(tech: str) -> list[str]:
    s = SCHEMAS[tech]
    return s["inputs"] + s["mids"] + s["outputs"]


def base_inputs(sch: dict) -> list[str]:
    """Inputs known before the furnace / kiln: the only ones green-ball models may use."""
    return [k for k in sch["inputs"] if k not in sch.get("machine", [])]


def read_table(source, filename: str | None = None) -> pd.DataFrame:
    name = (filename or (source if isinstance(source, str) else "")).lower()
    if isinstance(source, (bytes, bytearray)):
        source = io.BytesIO(source)
    if name.endswith((".xlsx", ".xlsm", ".xls")):
        return pd.read_excel(source)
    return pd.read_csv(source)


def to_model_frame(raw: pd.DataFrame, tech: str, strict: bool = True) -> pd.DataFrame:
    mapping = map_columns(raw.columns)
    df = raw.rename(columns=mapping)
    need = required_keys(tech)
    missing = [k for k in need if k not in df.columns]
    if missing and strict:
        names = ", ".join(f"{LABELS[k][0]}" for k in missing)
        raise ValueError(f"The data is missing column(s) needed for the {SCHEMAS[tech]['label']} model: {names}.")
    keep = [k for k in need if k in df.columns]
    df = df[keep].apply(pd.to_numeric, errors="coerce")
    return df


def clean(df: pd.DataFrame, tech: str) -> tuple[pd.DataFrame, dict]:
    info = {"rows_in": int(len(df)), "dropped_missing": 0, "dropped_outliers": 0, "outlier_notes": []}
    before = len(df)
    df = df.dropna(subset=targets_of(tech), how="all").reset_index(drop=True)
    info["dropped_missing"] = int(before - len(df))
    keep = np.ones(len(df), dtype=bool)
    for k in SCHEMAS[tech]["mids"]:
        x = df[k].to_numpy(float)
        if np.isnan(x).all():
            continue
        med = np.nanmedian(x)
        mad = np.nanmedian(np.abs(x - med)) * 1.4826
        mad = max(mad, 0.05 * np.nanstd(x), 1e-9)
        bad = np.abs(x - med) / mad > 8
        for i in np.where(bad & keep)[0]:
            info["outlier_notes"].append(f"row {int(i) + 2}: {LABELS[k][0]} = {x[i]:g} (typical {med:g})")
        keep &= ~bad
    info["dropped_outliers"] = int((~keep).sum())
    df = df[keep].reset_index(drop=True)
    info["rows_used"] = int(len(df))
    return df, info


def _candidates():
    return {
        "ExtraTrees": ExtraTreesRegressor(n_estimators=250, random_state=SEED, n_jobs=-1),
        "ExtraTrees (wide)": ExtraTreesRegressor(n_estimators=250, max_features=0.7, random_state=SEED, n_jobs=-1),
        "RandomForest": RandomForestRegressor(n_estimators=250, min_samples_leaf=2, random_state=SEED, n_jobs=-1),
        "GradientBoosting": HistGradientBoostingRegressor(max_iter=300, learning_rate=0.03, max_depth=3, min_samples_leaf=5, random_state=SEED),
    }


def _cv_r2(est, X, y, kf) -> float:
    pred = np.zeros(len(y))
    for tr, va in kf.split(X):
        m = clone(est).fit(X[tr], y[tr])
        pred[va] = m.predict(X[va])
    return float(r2_score(y, pred))


def train(df: pd.DataFrame, tech: str, source: str = "", cleaning: dict | None = None, log=print) -> dict:
    t0 = time.time()
    sch = SCHEMAS[tech]
    ins, mids, outs = sch["inputs"], sch["mids"], sch["outputs"]
    if len(df) < 30:
        raise ValueError(f"Only {len(df)} usable rows: at least 30 are needed to train a model.")
    empty = [k for k in sch.get("machine", []) if df[k].notna().sum() < 10]
    for k in empty:
        log(f"  [{tech}] {k}: only {int(df[k].notna().sum())} values, not used as an input yet (needs 10)")
    ins = [k for k in ins if k not in empty]
    sch = {**sch, "inputs": ins}
    X = df[ins].to_numpy(float)
    XB = df[base_inputs(sch)].to_numpy(float)
    M = df[mids].to_numpy(float)
    XM = np.hstack([X, M])
    has = {k: ~np.isnan(df[k].to_numpy(float)) for k in mids + outs}
    mid_ok = np.all([has[k] for k in mids], axis=0)
    rows_ok = {k: (has[k] if k in mids else has[k] & mid_ok) for k in mids + outs}
    min_rows = {"recycle": 20}  # fewer rows have this output, so it has a lower minimum
    skipped = [k for k in outs if k == "recycle" and rows_ok[k].sum() < min_rows[k]]
    for k in skipped:
        log(f"  [{tech}] {k}: only {int(rows_ok[k].sum())} rows, output not trained (needs {min_rows[k]})")
    outs = [k for k in outs if k not in skipped]
    sch = {**sch, "outputs": outs}
    for k in mids + outs:
        m = rows_ok[k]
        if m.sum() < min_rows.get(k, 30):
            raise ValueError(f"Only {int(m.sum())} rows have {LABELS[k][0]} (and green-ball values): at least 30 are needed.")
    n_splits = 5 if len(df) >= 50 else 3
    kf = KFold(n_splits, shuffle=True, random_state=SEED)

    chosen, scores = {}, {}
    for k in mids + outs:
        m = rows_ok[k]
        feats = (XB if k in mids else XM)[m]
        y = df[k].to_numpy(float)[m]
        res = {name: _cv_r2(est, feats, y, kf) for name, est in _candidates().items()}
        best = max(res, key=res.get)
        chosen[k], scores[k] = best, res
        log(f"  [{tech}] {k:18s} best={best:18s} cv r2={res[best]:.3f}  rows={int(m.sum())}")

    oof = {k: np.full(len(df), np.nan) for k in mids + outs}
    for tr, va in kf.split(X):
        Mp = np.zeros((len(va), len(mids)))
        for j, k in enumerate(mids):
            t = tr[rows_ok[k][tr]]
            Mp[:, j] = clone(_candidates()[chosen[k]]).fit(XB[t], df[k].to_numpy(float)[t]).predict(XB[va])
            oof[k][va] = Mp[:, j]
        for k in outs:
            t = tr[rows_ok[k][tr]]
            m = clone(_candidates()[chosen[k]]).fit(XM[t], df[k].to_numpy(float)[t])
            oof[k][va] = m.predict(np.hstack([X[va], Mp]))
    metrics = {}
    for k in mids + outs:
        ev = has[k]
        y = df[k].to_numpy(float)[ev]
        p = oof[k][ev]
        r2 = float(r2_score(y, p))
        metrics[k] = {
            "r2": round(r2, 4),
            "mae": round(float(mean_absolute_error(y, p)), 4),
            "rmse": round(float(np.sqrt(np.mean((y - p) ** 2))), 4),
            "model": chosen[k], "n": int(ev.sum()),
            "confidence": "high" if r2 >= 0.85 else "good" if r2 >= 0.65 else "moderate" if r2 >= 0.4 else "low",
        }

    models = {}
    for k in mids:
        m = rows_ok[k]
        models[k] = clone(_candidates()[chosen[k]]).fit(XB[m], df[k].to_numpy(float)[m])
    for k in outs:
        m = rows_ok[k]
        models[k] = clone(_candidates()[chosen[k]]).fit(XM[m], df[k].to_numpy(float)[m])

    stats = {}
    for k in ins + mids + outs:
        x = df[k].dropna().to_numpy(float)
        if len(x) == 0:
            continue
        stats[k] = {"min": float(x.min()), "max": float(x.max()), "mean": float(x.mean()), "std": float(x.std()),
                    "p10": float(np.percentile(x, 10)), "p90": float(np.percentile(x, 90)), "n": int(len(x))}
    importances = {}
    for k in outs:
        imp = getattr(models[k], "feature_importances_", None)
        if imp is not None:
            names = ins + mids
            order = np.argsort(imp)[::-1][:5]
            importances[k] = [{"key": names[i], "weight": round(float(imp[i]), 3)} for i in order]

    relation = ob_relation(df) if sch.get("ob") else None

    return {
        "tech": tech, "label": sch["label"], "schema": sch, "models": models, "relation": relation, "metrics": metrics, "stats": stats,
        "importances": importances, "scores_by_candidate": scores,
        "n_rows": int(len(df)), "source": source, "cleaning": cleaning or {},
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "train_seconds": round(time.time() - t0, 1), "sklearn": sklearn.__version__,
    }


def ob_relation(df: pd.DataFrame) -> dict:
    both = df[["ob", "bentoniteDosage"]].dropna()
    ob = both["ob"].to_numpy(float)
    bent = both["bentoniteDosage"].to_numpy(float)
    slope, intercept = np.polyfit(ob, bent, 1)
    r = float(np.corrcoef(ob, bent)[0, 1])
    return {
        "slope": round(float(slope), 5), "intercept": round(float(intercept), 4), "r": round(r, 3), "n": int(len(df)),
        "ob_min": float(ob.min()), "ob_max": float(ob.max()), "bentonite_min": float(bent.min()), "bentonite_max": float(bent.max()),
        "bentonite_mean": round(float(bent.mean()), 3), "ob_mean": round(float(ob.mean()), 3),
        "strength": "strong" if abs(r) >= 0.7 else "moderate" if abs(r) >= 0.4 else "weak",
    }


def save(bundle: dict, path: str) -> None:
    joblib.dump(bundle, path, compress=3)


def load(path: str) -> dict:
    bundle = joblib.load(path)
    for m in bundle["models"].values():
        if hasattr(m, "n_jobs"):
            m.n_jobs = 1
    return bundle


def _vector(bundle: dict, inputs: dict, keys: list[str] | None = None) -> np.ndarray:
    ins = keys or bundle["schema"]["inputs"]
    optional = bundle["schema"].get("machine", [])
    missing = [LABELS[k][0] for k in ins if k not in optional and inputs.get(k) in (None, "")]
    if missing:
        raise ValueError("Missing input(s): " + ", ".join(missing))
    try:
        return np.array([[np.nan if inputs.get(k) in (None, "") else float(inputs[k]) for k in ins]])
    except (TypeError, ValueError):
        raise ValueError("Every input must be a number.")


def range_warnings(bundle: dict, values: dict) -> list[dict]:
    out = []
    for k, v in values.items():
        st = bundle["stats"].get(k)
        if st is None or v in (None, ""):
            continue
        v = float(v)
        if v < st["min"] or v > st["max"]:
            out.append({"key": k, "label": LABELS[k][0], "value": v, "min": round(st["min"], 3), "max": round(st["max"], 3)})
    return out


def predict_mids(bundle: dict, inputs: dict) -> dict:
    X = _vector(bundle, inputs, base_inputs(bundle["schema"]))
    res = {k: float(bundle["models"][k].predict(X)[0]) for k in bundle["schema"]["mids"]}
    return {"mids": res, "warnings": range_warnings(bundle, inputs)}


def predict(bundle: dict, inputs: dict, mids: dict | None = None) -> dict:
    sch = bundle["schema"]
    X = _vector(bundle, inputs)
    XB = _vector(bundle, inputs, base_inputs(sch))
    mids = mids or {}
    mid_vals, mid_src = {}, {}
    for k in sch["mids"]:
        if mids.get(k) not in (None, ""):
            mid_vals[k], mid_src[k] = float(mids[k]), "manual"
        else:
            mid_vals[k], mid_src[k] = float(bundle["models"][k].predict(XB)[0]), "model"
    XM = np.hstack([X, np.array([[mid_vals[k] for k in sch["mids"]]])])
    outs = {k: float(bundle["models"][k].predict(XM)[0]) for k in sch["outputs"]}
    return {
        "mids": {k: {"value": mid_vals[k], "source": mid_src[k]} for k in sch["mids"]},
        "outputs": outs,
        "warnings": range_warnings(bundle, {**inputs, **{k: v for k, v in mid_vals.items()}}),
    }


def evaluate(bundle: dict, df: pd.DataFrame, max_rows: int = 300) -> dict:
    sch = bundle["schema"]
    X = df[sch["inputs"]].to_numpy(float)
    XB = df[base_inputs(sch)].to_numpy(float)
    Mp = np.column_stack([bundle["models"][k].predict(XB) for k in sch["mids"]])
    XM = np.hstack([X, Mp])
    pred = {k: Mp[:, i] for i, k in enumerate(sch["mids"])}
    for k in sch["outputs"]:
        pred[k] = bundle["models"][k].predict(XM)
    metrics = {}
    for k in sch["mids"] + sch["outputs"]:
        y_all = df[k].to_numpy(float)
        ok = ~np.isnan(y_all)
        y, p = y_all[ok], pred[k][ok]
        ss = float(((y - y.mean()) ** 2).sum()) if len(y) else 0.0
        r2 = float(1 - ((y - p) ** 2).sum() / ss) if ss > 0 and len(y) > 1 else None
        metrics[k] = {"r2": None if r2 is None else round(r2, 4),
                      "mae": round(float(np.mean(np.abs(y - p))), 4) if len(y) else None,
                      "rmse": round(float(np.sqrt(np.mean((y - p) ** 2))), 4) if len(y) else None}
    n = min(len(df), max_rows)
    rows = [{"i": int(i) + 1, **{k: {"actual": None if np.isnan(df[k].iloc[i]) else round(float(df[k].iloc[i]), 4),
                                      "predicted": round(float(pred[k][i]), 4)}
                                   for k in sch["mids"] + sch["outputs"]}} for i in range(n)]
    return {"n_rows": int(len(df)), "metrics": metrics, "rows": rows}


def public_info(bundle: dict) -> dict:
    sch = bundle["schema"]
    return {
        "tech": bundle["tech"], "label": bundle["label"], "base": sch.get("base"), "ob": bool(sch.get("ob")), "relation": bundle.get("relation"),
        "inputs": sch["inputs"], "mids": sch["mids"], "outputs": sch["outputs"],
        "labels": {k: {"label": LABELS[k][0], "unit": LABELS[k][1]} for k in sch["inputs"] + sch["mids"] + sch["outputs"]},
        "metrics": bundle["metrics"], "stats": bundle["stats"], "importances": bundle.get("importances", {}),
        "n_rows": bundle["n_rows"], "source": bundle.get("source", ""), "cleaning": bundle.get("cleaning", {}),
        "trained_at": bundle["trained_at"], "train_seconds": bundle.get("train_seconds"),
    }
