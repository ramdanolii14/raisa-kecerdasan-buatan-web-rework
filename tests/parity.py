"""Pemeriksaan teknis dua pengklasifikasi dengan masukan sintetis."""
from pathlib import Path
import subprocess
import json
import sys
from tempfile import TemporaryDirectory

from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from export_model import export_model

samples = [[10, 15], [26, 44], [40, 65], [75, 76], [94, 99], [87, 64]]
labels = ["A", "A", "A", "B", "B", "B"]
mapping = {"A": ("Uji A", "practice"), "B": ("Uji B", "advanced")}
features = [("nilai", "quiz_score"), ("rata", "previous_average")]
inputs = [[i, j] for i in range(101) for j in (0, 30, 55, 78, 100)]
js = """
import { predict, features } from './src/model.ts'
import { readFileSync } from 'node:fs'
const [model, rows] = JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(rows.map(([score,avg])=>predict(model,features(score,1,1,[avg])).label.value)))
"""
with TemporaryDirectory() as directory:
    for index, clf in enumerate([DecisionTreeClassifier(random_state=42), LogisticRegression()]):
        pipeline = make_pipeline(StandardScaler(), clf).fit(samples, labels)
        out = Path(directory) / f"uji-{index}.json"
        model = export_model(pipeline, features, mapping, "Contoh sintetis", out, synthetic=True)
        predictions = subprocess.check_output(
            ["node", "--input-type=module", "-e", js], cwd=ROOT,
            input=json.dumps([json.loads(out.read_text(encoding="utf-8")), inputs]), text=True)
        assert json.loads(predictions) == pipeline.predict(inputs).tolist()
        print(type(clf).__name__, len(inputs), "hasil sama")

