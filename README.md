


## Prediction models (backend/)

Two scikit-learn models, one per technology, stored as pickles in `backend/models/`:

| | file | inputs | outputs |
|---|---|---|---|
| Induration furnace | `normal.pkl` | Fe, SiO2, Al2O3, coal, Blaine, filter cake moisture, bentonite, flux, mix material moisture | CCS, tumbler, abrasion, Fe, cracked pellets, porosity |
| Grate kiln | `grate.pkl` | same, but TG CCS instead of mix material moisture | same + fines (<5 mm) |

Two stages: inputs -> green ball moisture, GCS, drop number (the yellow columns) -> final outputs.
ExtraTrees / RandomForest / GradientBoosting are cross-validated per target and the best is kept.
Training data: `backend/data/*.csv` (converted from the Excel sheets, original headers).

### Run
```
pip install -r backend/requirements.txt
npm install && npm run build
python backend/app.py            # UI + API on http://localhost:5000
```
Development: `python backend/app.py` and, in another terminal, `npm run dev` (Vite proxies /api to Flask).

### Retrain / test
- In the app: header -> **Models** (retrain on current data, on an uploaded file, or add rows; test on a file).
- Command line: `python backend/train.py` (both), `--tech grate --data new.xlsx [--append]`.
- The old pickle is copied to `backend/models/backup/` before it is replaced.
- Uploaded files need the same column headers as the original sheets (the Models panel has a template download).

### Known data limits
- Grate "Cracked pellets" / "Fines" carry almost no signal in the supplied data (R2 about 0): flagged low confidence in the UI.
- Grate data has no mix material moisture column.
- Green-ball outliers (robust z > 8, e.g. a GCS of 0.12) are left out of training and listed in the Models panel.
- Tree models cannot extrapolate; the UI warns when an input is outside the trained range.
