import argparse
import os

import pandas as pd

import ml_core as ml
from paths import DATA_FILES, MODEL_FILES, MODEL_DIR, BACKUP_DIR
from retrain import retrain_from_frame


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tech", choices=[*ml.SCHEMAS, "both", "all"], default="all")
    ap.add_argument("--data", help="xlsx / csv with the columns of the chosen technology")
    ap.add_argument("--append", action="store_true", help="append --data to the stored data instead of replacing it")
    a = ap.parse_args()
    os.makedirs(MODEL_DIR, exist_ok=True)
    techs = list(ml.SCHEMAS) if a.tech in ("both", "all") else [a.tech]
    if a.data and len(techs) != 1:
        ap.error("--data needs a single --tech")
    for t in techs:
        print(f"\n=== {ml.SCHEMAS[t]['label']} ===")
        if a.data:
            raw = ml.read_table(a.data)
            info = retrain_from_frame(t, raw, mode="append" if a.append else "replace", source=os.path.basename(a.data))
        else:
            info = retrain_from_frame(t, None, mode="same", source=os.path.basename(DATA_FILES[t]))
        print(f"rows used: {info['n_rows']}  |  trained {info['trained_at']}")
        for k, m in info["metrics"].items():
            print(f"  {ml.LABELS[k][0]:28s} R2={m['r2']:.3f}  MAE={m['mae']:.3f}  RMSE={m['rmse']:.3f}  ({m['model']})")


if __name__ == "__main__":
    main()
