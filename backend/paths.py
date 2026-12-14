import os
HERE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(HERE, "data")
MODEL_DIR = os.path.join(HERE, "models")
BACKUP_DIR = os.path.join(MODEL_DIR, "backup")
DATA_FILES = {
    "normal": os.path.join(DATA_DIR, "normal_pellet_data.csv"),
    "normal_ob": os.path.join(DATA_DIR, "normal_ob_data.csv"),
    "grate": os.path.join(DATA_DIR, "grate_kiln_data.csv"),
    "grate_ob": os.path.join(DATA_DIR, "grate_ob_data.csv"),
}
MODEL_FILES = {k: os.path.join(MODEL_DIR, f"{k}.pkl") for k in DATA_FILES}
