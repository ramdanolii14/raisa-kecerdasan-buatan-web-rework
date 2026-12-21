"""Ekspor dari proses pelatihan tepercaya. Tidak membuka pickle atau joblib."""
from pathlib import Path
import json
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

SOURCES = {"quiz_score", "previous_average", "attempt_count", "total", "correct", "incorrect"}
ROUTES = {"advanced", "remedial", "practice"}


def export_model(estimator, features, mapping, name, output, *, synthetic=False):
    """features berisi pasangan (nama_asli, sumber_raisa) sesuai urutan fit."""
    if not name.strip() or len(name) > 120 or not 1 <= len(features) <= 32:
        raise ValueError("Periksa nama model dan jumlah fitur")
    names = [k for k, _ in features]
    if len(set(names)) != len(names) or any(src not in SOURCES for _, src in features):
        raise ValueError("Nama fitur ganda atau sumber tidak didukung")
    if len(names) != estimator.n_features_in_ or list(getattr(estimator, "feature_names_in_", names)) != names:
        raise ValueError("Nama atau urutan fitur berbeda dari saat pelatihan")

    model = estimator
    center, scale = np.zeros(len(names)), np.ones(len(names))
    if isinstance(estimator, Pipeline):
        if len(estimator.steps) != 2 or type(estimator[0]) is not StandardScaler:
            raise ValueError("Hanya pipeline StandardScaler diikuti pengklasifikasi yang didukung")
        scaler, model = estimator[0], estimator[1]
        if scaler.with_mean:
            center = scaler.mean_
        if scaler.with_std:
            scale = scaler.scale_
    if type(model) not in (DecisionTreeClassifier, LogisticRegression):
        raise ValueError("Gunakan DecisionTreeClassifier atau LogisticRegression")
    if getattr(model, "n_outputs_", 1) != 1:
        raise ValueError("Hanya satu variabel target yang didukung")
    classes = [str(c) for c in model.classes_]
    if len(classes) < 2 or len(classes) > 50 or set(classes) != set(mapping):
        raise ValueError("Petakan setiap kelas asli tepat sekali")
    if any(not title.strip() or target not in ROUTES for title, target in mapping.values()):
        raise ValueError("Periksa judul dan jalur adaptasi")
    result = {
        "format": "raisa-1", "name": name, "demo": synthetic,
        "features": [{"name": k, "source": source, "center": float(center[i]), "scale": float(scale[i])}
                     for i, (k, source) in enumerate(features)],
        "labels": [{"value": c, "title": mapping[c][0], "target": mapping[c][1]} for c in classes]
    }
    if type(model) is DecisionTreeClassifier:
        t = model.tree_
        if t.max_depth > 48:
            raise ValueError("Kedalaman maksimum pohon adalah 48")

        def export_node(i):
            if t.children_left[i] == t.children_right[i]:
                return {"label": classes[t.value[i][0].argmax()]}
            return {"index": int(t.feature[i]), "at": float(t.threshold[i]),
                    "left": export_node(t.children_left[i]), "right": export_node(t.children_right[i])}

        result["tree"] = export_node(0)
    else:
        weights, bias = model.coef_.tolist(), model.intercept_.tolist()
        if len(weights) == 1:
            weights, bias = [[0.0] * len(names), *weights], [0.0, *bias]
        result["linear"] = {"weights": weights, "bias": bias}
    encoded = json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    if len(encoded.encode()) > 300000:
        raise ValueError("Model lebih besar dari 300.000 bita")
    with Path(output).open("x", encoding="utf-8") as stream:
        stream.write(encoded)
    return result
