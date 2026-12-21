"""Reproduksi demo sintetis KecerdasanBuatan-Raisa, bukan model Tugas 4."""
from pathlib import Path
import json
import numpy as np
from sklearn.tree import DecisionTreeClassifier

ROOT = Path(__file__).resolve().parents[1]


def train():
    rng = np.random.default_rng(42)
    features = []
    labels = []
    for _ in range(1200):
        score = float(rng.uniform(0, 100))
        previous_average = float(rng.uniform(0, 100))
        attempts = int(rng.integers(0, 16))
        if score < 55 or (score < 68 and previous_average < 60):
            label = "remedial"
        elif score >= 82 and previous_average >= 75 and attempts >= 1:
            label = "advanced"
        else:
            label = "practice"
        features.append([score, previous_average, attempts])
        labels.append(label)

    model = DecisionTreeClassifier(max_depth=5, random_state=42, min_samples_leaf=8)
    model.fit(np.asarray(features), np.asarray(labels))
    return {
        "model": model,
        "feature_names": ["quiz_score", "previous_average", "attempt_count"],
        "labels": {
            "remedial": "Perlu penguatan konsep",
            "practice": "Latihan terarah",
            "advanced": "Siap ke materi lanjutan",
        },
        "artifact_type": "synthetic_demo_only",
        "training_rows": len(features),
        "random_state": 42,
    }

def export():
    artifact = train()
    model = artifact["model"]
    t = model.tree_

    def node(i):
        if t.children_left[i] == t.children_right[i]:
            return {"label": str(model.classes_[t.value[i][0].argmax()])}
        return {"index": int(t.feature[i]), "at": float(t.threshold[i]),
                "left": node(t.children_left[i]), "right": node(t.children_right[i])}

    data = {
        "format": "raisa-1", "name": "Pohon keputusan sintetis", "demo": True,
        "features": [{"name": k, "source": k} for k in artifact["feature_names"]],
        "labels": [{"value": k, "title": v, "target": k}
                   for k, v in artifact["labels"].items()],
        "tree": node(0)
    }
    cases = [[s, a, n] for s in [0, 35, 55, 65, 68, 82, 90, 100]
             for a in [0, 40, 60, 75, 100] for n in [0, 1, 9]]
    expected = list(zip(cases, model.predict(cases).tolist()))
    (ROOT / "src" / "demo.ts").write_text(
        "// Dibuat oleh tools/train_demo.py dari data sintetis.\n"
        "import type { Model } from './model.ts'\nexport const demo: Model = "
        + json.dumps(data, indent=2) + "\n", encoding="utf-8")
    (ROOT / "tests" / "reference.json").write_text(json.dumps(expected) + "\n", encoding="utf-8")


if __name__ == "__main__":
    export()
