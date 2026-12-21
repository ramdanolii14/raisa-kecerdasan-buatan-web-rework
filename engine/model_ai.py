"""Train SIMA's three-level classifier from simulated labels only."""
from functools import lru_cache
from pathlib import Path
from tempfile import NamedTemporaryFile

import joblib
import pandas as pd
from sklearn.tree import DecisionTreeClassifier

MODEL = Path(__file__).with_name("model_sima.pkl")
FEATURES = ["nilai_kuis", "jawaban_benar"]


def tentukan_kemampuan(nilai):
    if nilai < 60:
        return "Rendah"
    if nilai < 80:
        return "Sedang"
    return "Tinggi"


def train():
    # Include both sides of each cutoff at the finest supported score precision.
    scores = sorted(set(range(0, 101, 5)) | {59.99, 79.99})
    data = pd.DataFrame([(s, n) for s in scores for n in range(201)], columns=FEATURES)
    labels = data["nilai_kuis"].map(tentukan_kemampuan)
    model = DecisionTreeClassifier(random_state=42)
    model.fit(data, labels)
    if not (model.predict(data) == labels).all():
        raise ValueError("Model tidak sesuai dengan aturan kategori.")
    with NamedTemporaryFile(dir=MODEL.parent, delete=False) as tmp:
        joblib.dump(model, tmp)
    Path(tmp.name).replace(MODEL)
    load_model.cache_clear()


@lru_cache(maxsize=1)
def load_model():
    # Only read the artifact produced locally during setup.
    return joblib.load(MODEL)


def predict(score, correct):
    features = pd.DataFrame([[score, correct]], columns=FEATURES)
    return str(load_model().predict(features)[0])


if __name__ == "__main__":
    train()
    print("Model SIMA tersimpan di", MODEL)
