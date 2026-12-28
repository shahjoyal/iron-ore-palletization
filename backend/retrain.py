import os
import shutil
import time

import pandas as pd

import ml_core as ml
from paths import BACKUP_DIR, DATA_FILES, MODEL_DIR, MODEL_FILES


def _backup(tech: str) -> str | None:
    src = MODEL_FILES[tech]
    if not os.path.exists(src):
        return None
    os.makedirs(BACKUP_DIR, exist_ok=True)
    dst = os.path.join(BACKUP_DIR, f"{tech}_{time.strftime('%Y%m%d_%H%M%S')}.pkl")
    shutil.copy2(src, dst)
    old = sorted(f for f in os.listdir(BACKUP_DIR) if f.startswith(tech + "_"))
    for f in old[:-5]:
        os.remove(os.path.join(BACKUP_DIR, f))
    return dst


def retrain_from_frame(tech: str, raw: pd.DataFrame | None, mode: str = "replace", source: str = "", log=print) -> dict:
    stored_path = DATA_FILES[tech]
    stored_raw = pd.read_csv(stored_path) if os.path.exists(stored_path) else None
    if mode == "same":
        if stored_raw is None:
            raise ValueError("No stored data to retrain on. Upload a data file.")
        new_frame = ml.to_model_frame(stored_raw, tech)
        out_raw = stored_raw
    else:
        if raw is None:
            raise ValueError("Upload a data file (xlsx or csv).")
        new_frame = ml.to_model_frame(raw, tech)
        if mode == "append" and stored_raw is not None:
            old_frame = ml.to_model_frame(stored_raw, tech)
            new_frame = pd.concat([old_frame, new_frame], ignore_index=True).drop_duplicates().reset_index(drop=True)
        out_raw = None
    df, cleaning = ml.clean(new_frame, tech)
    sch = ml.SCHEMAS[tech]
    if sch["ob"]:
        base_path = DATA_FILES[sch["base"]]
        if os.path.exists(base_path):
            base_df, _ = ml.clean(ml.to_model_frame(pd.read_csv(base_path), sch["base"]), sch["base"])
            base_df["ob"] = 0.0
            df = pd.concat([df, base_df.reindex(columns=df.columns)], ignore_index=True)
            cleaning = {**cleaning, "pooled_without_ob_rows": int(len(base_df)), "rows_used": int(len(df))}
            log(f"  OB model is trained on the with-OB rows plus the {len(base_df)} without-OB rows (OB = 0) so the OB effect is learned inside one model")
    bundle = ml.train(df, tech, source=source, cleaning=cleaning, log=log)

    os.makedirs(MODEL_DIR, exist_ok=True)
    _backup(tech)
    if mode != "same":
        new_frame.rename(columns={k: _stored_header(k) for k in new_frame.columns}).to_csv(stored_path, index=False, encoding="utf-8")
    ml.save(bundle, MODEL_FILES[tech])
    return ml.public_info(bundle)


_HEADERS = {
    "fe": "Fe %", "sio2": "SiO₂ %", "al2o3": "Al₂O₃ %", "coal": "Coal (kg/ton)", "blaine": "Blaine Number",
    "filterCakeMoisture": "Filter Cake Moisture", "bentoniteDosage": "Bentonite Dosage (kg/ton)",
    "flux": "Flux (Limestone/Dolomite)(kg/ton)", "mixMoisture": "Mix Material Moisture %",
    "greenBallMoisture": "Green Ball Moisture %", "gcs": "GCS (Green Compressive Strength)", "dropNumber": "Drop Number",
    "tgCcs": "TG CCS", "ccs": "CCS (Cold Compressive Strength)", "tumbler": "Tumbler Index (TI)", "abrasion": "Abrasion Index (AI)",
    "feOut": "Fe % (Output)", "cracked": "Cracked Pellets %", "porosity": "Porosity", "fines": "Fines (<5mm) %", "ob": "OB_Consumption(GPT)",
    "bedLevel": "Bed level", "drmTemp": "DRM Temp", "bttTemp": "Brought through Temp.", "fluePressure": "Exust flue pressure",
    "mcTemp": "Multi cyclone Temp", "coolerTemp": "Cooler temp.", "hoodPressure": "Exust hood pressure", "recycle": "Recycle material",
}


def _stored_header(key: str) -> str:
    return _HEADERS.get(key, key)


def template_csv(tech: str) -> str:
    cols = [_HEADERS[k] for k in ml.required_keys(tech)]
    return ",".join(cols) + "\n"
