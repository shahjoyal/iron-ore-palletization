import os
import threading

from flask import Flask, Response, jsonify, request, send_from_directory

import ml_core as ml
from paths import DATA_FILES, MODEL_FILES
from retrain import retrain_from_frame, template_csv

DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dist"))
app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024

_lock = threading.RLock()
_cache: dict[str, dict] = {}


def bundle(tech: str) -> dict:
    if tech not in ml.SCHEMAS:
        raise ValueError(f"Unknown technology '{tech}'. Use one of: " + ", ".join(ml.SCHEMAS) + ".")
    with _lock:
        path = MODEL_FILES[tech]
        if not os.path.exists(path):
            raise FileNotFoundError(f"No trained model for '{tech}'. Run: python train.py --tech {tech}")
        mtime = os.path.getmtime(path)
        hit = _cache.get(tech)
        if not hit or hit["mtime"] != mtime:
            _cache[tech] = {"mtime": mtime, "bundle": ml.load(path)}
        return _cache[tech]["bundle"]


def _err(msg: str, code: int = 400):
    return jsonify({"error": msg}), code


@app.errorhandler(ValueError)
def _value_error(e):
    return _err(str(e), 400)


@app.errorhandler(FileNotFoundError)
def _missing(e):
    return _err(str(e), 503)


@app.errorhandler(413)
def _too_big(e):
    return _err("That file is too large (limit 25 MB).", 413)


@app.errorhandler(Exception)
def _any(e):
    app.logger.exception("unhandled")
    return _err(f"Something went wrong: {e}", 500)


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "models": {t: os.path.exists(p) for t, p in MODEL_FILES.items()}})


@app.get("/api/models")
def models():
    return jsonify({t: ml.public_info(bundle(t)) for t in ml.SCHEMAS if os.path.exists(MODEL_FILES[t])})


@app.get("/api/models/<tech>")
def model_info(tech):
    return jsonify(ml.public_info(bundle(tech)))


@app.post("/api/predict/intermediate")
def predict_intermediate():
    body = request.get_json(silent=True) or {}
    return jsonify(ml.predict_mids(bundle(body.get("tech", "normal")), body.get("inputs") or {}))


@app.post("/api/predict")
def predict():
    body = request.get_json(silent=True) or {}
    b = bundle(body.get("tech", "normal"))
    res = ml.predict(b, body.get("inputs") or {}, body.get("mids") or {})
    res["metrics"] = {k: b["metrics"][k] for k in b["schema"]["outputs"] + b["schema"]["mids"]}
    res["stats"] = {k: b["stats"][k] for k in b["schema"]["outputs"] + b["schema"]["mids"]}
    res["drivers"] = b.get("importances", {})
    return jsonify(res)


def _uploaded_frame():
    f = request.files.get("file")
    if not f or not f.filename:
        return None, ""
    if not f.filename.lower().endswith((".xlsx", ".xls", ".xlsm", ".csv")):
        raise ValueError("Upload an Excel (.xlsx) or CSV file.")
    try:
        return ml.read_table(f.read(), f.filename), f.filename
    except Exception as e:
        raise ValueError(f"Could not read that file: {e}")


@app.post("/api/retrain")
def retrain():
    tech = request.form.get("tech", "normal")
    mode = request.form.get("mode", "same")
    if tech not in ml.SCHEMAS:
        raise ValueError("Unknown technology.")
    if mode not in ("same", "replace", "append"):
        raise ValueError("mode must be same, replace or append.")
    raw, name = _uploaded_frame()
    if mode == "same":
        raw, name = None, os.path.basename(DATA_FILES[tech])
    with _lock:
        info = retrain_from_frame(tech, raw, mode=mode, source=name, log=app.logger.info)
        _cache.pop(tech, None)
    return jsonify(info)


@app.post("/api/test")
def test():
    tech = request.form.get("tech", "normal")
    raw, _ = _uploaded_frame()
    if raw is None:
        raise ValueError("Upload a file to test the model on.")
    df = ml.to_model_frame(raw, tech)
    n0 = len(df)
    sch = ml.SCHEMAS[tech]
    df = df.dropna(subset=ml.base_inputs(sch) + sch["mids"]).reset_index(drop=True)
    if len(df) < 2:
        raise ValueError("The file needs at least 2 complete rows.")
    res = ml.evaluate(bundle(tech), df)
    res["rows_skipped"] = int(n0 - len(df))
    res["labels"] = {k: {"label": ml.LABELS[k][0], "unit": ml.LABELS[k][1]} for k in ml.targets_of(tech)}
    res["model_trained_at"] = bundle(tech)["trained_at"]
    return jsonify(res)


@app.get("/api/models/<tech>/data")
def stored_data(tech):
    if tech not in ml.SCHEMAS:
        raise ValueError("Unknown technology.")
    with open(DATA_FILES[tech], "rb") as fh:
        return Response(fh.read(), mimetype="text/csv", headers={"Content-Disposition": f"attachment; filename={tech}_training_data.csv"})


@app.get("/api/models/<tech>/template")
def template(tech):
    if tech not in ml.SCHEMAS:
        raise ValueError("Unknown technology.")
    return Response(template_csv(tech), mimetype="text/csv", headers={"Content-Disposition": f"attachment; filename={tech}_template.csv"})


@app.get("/")
@app.get("/<path:path>")
def ui(path="index.html"):
    if path.startswith("api/"):
        return _err("Not found", 404)
    if not os.path.isdir(DIST):
        return Response("UI not built yet. Run `npm run build` in the project folder, or use `npm run dev`.", status=404)
    full = os.path.join(DIST, path)
    return send_from_directory(DIST, path if os.path.isfile(full) else "index.html")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False, threaded=True)
