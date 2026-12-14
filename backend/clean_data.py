import argparse
import os
import re
import sys

import numpy as np
import pandas as pd

import ml_core as ml
from paths import DATA_FILES, DATA_DIR

SHEET_TO_TECH = {
    ("tg", False): "normal", ("tg", True): "normal_ob",
    ("grate", False): "grate", ("grate", True): "grate_ob",
}
OUTLIER_Z = 6.0


def which_tech(sheet: str):
    n = re.sub(r"[^a-z]", "", sheet.lower())
    base = "grate" if "grate" in n or "klin" in n or "kiln" in n else "tg" if "tg" in n or "induration" in n or "furnace" in n else None
    if base is None:
        return None
    has_ob = ("withob" in n or "withob" in n.replace("with", "with")) and "without" not in n
    return SHEET_TO_TECH[(base, has_ob)]


def to_number(v):
    if isinstance(v, str):
        s = v.strip().replace(",", ".")
        s = re.sub(r"\.{2,}", ".", s)
        try:
            return float(s)
        except ValueError:
            return np.nan
    return v


def robust_bad(x: np.ndarray) -> np.ndarray:
    med = np.nanmedian(x)
    mad = np.nanmedian(np.abs(x - med)) * 1.4826
    mad = max(mad, 0.05 * np.nanstd(x), 1e-9)
    return np.abs(x - med) / mad > OUTLIER_Z


def clean_sheet(raw: pd.DataFrame, tech: str, say, drop_missing_inputs: bool = False):
    sch = ml.SCHEMAS[tech]
    mapping = ml.map_columns(raw.columns)
    inv = {k: c for c, k in mapping.items()}
    df = raw.rename(columns=mapping)
    keys = ml.required_keys(tech)
    missing_cols = [k for k in keys if k not in df.columns]
    if missing_cols:
        raise ValueError(f"{tech}: column(s) not found: {', '.join(ml.LABELS[k][0] for k in missing_cols)}")
    df = df[keys].map(to_number).apply(pd.to_numeric, errors="coerce")
    say(f"  rows in sheet: {len(df)}")

    n0 = len(df); df = df.drop_duplicates(); say(f"  duplicate rows removed: {n0 - len(df)}")
    targets = sch["mids"] + sch["outputs"]

    raw_means = {k: df[k].mean() for k in sch["outputs"]}
    n0 = len(df); df = df.dropna(subset=targets, how="all"); say(f"  rows with no output / green-ball value at all removed: {n0 - len(df)}")
    if sch["ob"]:
        n0 = len(df); df = df.dropna(subset=["ob"]); say(f"  rows with no OB value removed: {n0 - len(df)}")

    bad = np.zeros(len(df), dtype=bool)
    for k in [m for m in sch["mids"] if m != "dropNumber"]:
        b = robust_bad(df[k].to_numpy(float))
        for i in np.where(b & ~bad)[0]:
            say(f"    outlier dropped: {ml.LABELS[k][0]} = {df[k].iloc[i]:g}")
        bad |= b
    df = df[~bad]
    say(f"  gross outlier rows removed: {int(bad.sum())}")

    ins = [k for k in sch["inputs"] if k != "ob"]
    for k in ins:
        n = int(df[k].isna().sum())
        if n:
            say(f"  blank input left blank: {ml.LABELS[k][0]} ({n} of {len(df)} rows, {100 * n / len(df):.0f}%)")
    if drop_missing_inputs:
        n0 = len(df); df = df.dropna(subset=ins); say(f"  rows with a blank input removed (--drop-missing-inputs): {n0 - len(df)}")
    for k in sch["outputs"]:
        say(f"  mean {ml.LABELS[k][0]}: sheet {raw_means[k]:.3f} -> kept rows {df[k].mean():.3f} ({int(df[k].notna().sum())} values)")
    if len(df) < 30:
        say(f"  WARNING: only {len(df)} rows left, a model needs at least 30")
    say(f"  rows kept: {len(df)}")
    return df.reset_index(drop=True).rename(columns=inv)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("xlsx")
    ap.add_argument("--drop-missing-inputs", action="store_true", help="drop rows with any blank input instead of keeping them")
    a = ap.parse_args()
    sheets = pd.read_excel(a.xlsx, sheet_name=None)
    lines = []

    def say(s):
        print(s); lines.append(s)

    done = set()
    for name, raw in sheets.items():
        tech = which_tech(name)
        if tech is None or tech in done:
            say(f"skipping sheet '{name}'"); continue
        say(f"\n{name}  ->  {tech}")
        out = clean_sheet(raw, tech, say, a.drop_missing_inputs)
        out.to_csv(DATA_FILES[tech], index=False, encoding="utf-8")
        say(f"  written: {os.path.relpath(DATA_FILES[tech], os.path.dirname(DATA_DIR))}")
        done.add(tech)
    absent = set(ml.SCHEMAS) - done
    if absent:
        say(f"\nNot found in the workbook: {', '.join(sorted(absent))} (their CSVs were left as they were)")
    with open(os.path.join(DATA_DIR, "cleaning_report.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


if __name__ == "__main__":
    sys.exit(main())
