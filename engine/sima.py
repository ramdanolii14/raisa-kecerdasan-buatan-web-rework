"""SIMA: local JSON request on stdin, result on stdout. No database access."""
import json
import math
import re
import sys
from fractions import Fraction
from random import SystemRandom


def prepare(questions, policy):
    rng = SystemRandom()
    selected = list(questions)
    if policy["shuffle"]:
        rng.shuffle(selected)
    selected = selected[:policy["limit"] or None]
    if policy["mixOptions"]:
        selected = [dict(q, options=rng.sample(q["options"], len(q["options"]))) for q in selected]
    return selected


def number(value):
    text = value.strip().replace(",", ".")
    if not re.fullmatch(r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)", text) or not math.isfinite(float(text)):
        raise ValueError("Invalid decimal")
    return Fraction(text)


def credit_for(q, answer, partial):
    kind, keys = q["kind"], q["keys"]
    if not (isinstance(answer, list) and answer and
            all(isinstance(x, str) and x.strip() and len(x) <= 1000 for x in answer)
            and len(set(answer)) == len(answer) and (kind == "multi" or len(answer) == 1)):
        raise ValueError("Invalid answer")
    if kind == "number":
        return int(abs(number(answer[0]) - number(keys[0])) <= Fraction(str(q["tolerance"])))
    if kind == "text":
        def normalize(s):
            return s.strip() if q["exact"] else " ".join(s.split()).lower()
        return int(normalize(answer[0]) in map(normalize, keys))
    choices = set(answer)
    if kind not in ("multi", "single") or not choices.issubset(q["options"]):
        raise ValueError("Invalid option")
    if kind == "multi" and partial:
        hits = len(choices.intersection(keys))
        return max(0, Fraction(2 * hits - len(choices), len(keys)))
    return int(choices == set(keys))


def grade(questions, answers, policy):
    if not 1 <= len(questions) <= 200 or len({q["id"] for q in questions}) != len(questions):
        raise ValueError("Invalid bank")
    points = maximum = Fraction(0)
    penalty = Fraction(str(policy["penalty"])) / 100
    rows = []
    for q in questions:
        answer = answers.get(q["id"])
        credit = credit_for(q, answer, policy["partial"])
        weight = Fraction(1) if policy["method"] == "equal" else Fraction(str(q["weight"]))
        earned = weight * (credit or -penalty)
        points += earned
        maximum += weight
        rows.append(dict(q=q, answer=answer, weight=float(weight), credit=float(credit), points=float(earned)))
    # Round half up once, after combining all exact rational contributions.
    scale = 10 ** policy["decimals"]
    score = math.floor(max(0, points) * 100 * scale / maximum + Fraction(1, 2)) / scale
    return dict(rows=rows, correct=sum(r["credit"] == 1 for r in rows), total=len(rows),
                points=float(points), max=float(maximum), score=score, passed=score >= policy["pass"])


def feedback(q, credit):
    if credit == 1:
        return q.get("correctFeedback", "Kamu sudah menjawab soal ini dengan tepat.")
    return q.get("wrongFeedback", "Tinjau kembali submateri ini sebelum mencoba lagi.")


def decide(lesson, result):
    credits = {r["q"]["id"]: r["credit"] for r in result["rows"]}
    bank = lesson["questions"]
    if not credits.keys() <= {q["id"] for q in bank}:
        raise ValueError("Unknown question")
    steps = []
    missed = None
    pending = next((q for q in bank if q["id"] not in credits), None)
    for q in bank:
        if q["id"] not in credits:
            continue
        credit = credits[q["id"]]
        steps.append(dict(id=q["id"], topic=q["topic"], credit=credit, feedback=feedback(q, credit)))
        if credit != 1:
            missed = q
            break
    decision = dict(name="Pohon keputusan topik", demo=False, error="", steps=steps,
                    incomplete=bool(pending and not missed),
                    details="\n".join(s["topic"] + (" dijawab benar." if s["credit"] == 1
                                       else " perlu ditinjau.") for s in steps))
    if missed:
        apache = (lesson["id"] == "diagnostik" and missed["id"] == "d4"
                  and all(credits.get(key) == 1 for key in ("d1", "d2", "d3")))
        route = "practice" if apache else "remedial"
        title = "Pelajari " + missed["topic"][:140]
        decision.update(focus=missed["topic"], reading=missed.get("reading") or lesson["summary"])
    elif pending:
        route, title = "practice", "Lanjutkan pemeriksaan submateri"
        decision.update(focus=pending["topic"], reading="Sebagian soal belum diujikan. Pelajari bagian ini sebelum melanjutkan.")
    else:
        route, title = "advanced", "Semua prasyarat terpenuhi"
    decision["label"] = dict(value=route, title=title, target=route)
    return decision


def recommend(modules, module_id, decision, routes):
    route = decision["label"]["target"]
    index = next(i for i, m in enumerate(modules) if m["id"] == module_id)
    fixed = routes[route] if module_id == "diagnostik" and not decision["incomplete"] else ""
    if fixed:
        target = next(m for m in modules if m["id"] == fixed)
    elif route == "advanced":
        target = modules[min(index + 1, len(modules) - 1)]
    else:
        target = modules[index]
    last = route == "advanced" and not fixed and target["id"] == module_id
    reason = decision.get("reading") or ("Semua submateri telah diperiksa. Ulangi praktik dengan skenario lain."
                                        if last else "Lanjutkan ke materi berikutnya.")
    return dict(moduleId=target["id"], action="read", reason=reason, title=target["title"])


def quiz_status(prediction=None, attempts=0, reviewed=False):
    advanced = prediction == "Tinggi"
    exhausted = attempts >= 3 and not advanced
    review = not advanced and not exhausted and attempts > 0 and not reviewed
    return dict(canContinue=advanced, exhausted=exhausted, needsReview=review,
                canOpen=not advanced and not exhausted and not review)


def evaluate(lesson, modules, routes, questions, answers, policy, attempt=1):
    if __package__:
        from .model_ai import predict
    else:
        from model_ai import predict
    result = grade(questions, answers, policy)
    prediction = predict(result["score"], result["correct"])
    decision = decide(lesson, result)
    suggestion = recommend(modules, lesson["id"], decision, routes)
    review = []
    if policy["review"]:
        for row in result["rows"]:
            q, credit = row["q"], row["credit"]
            review.append(dict(prompt=q["prompt"], answer=row["answer"], credit=credit,
                               feedback=feedback(q, credit), explanation=q["explanation"]))
    # Preserve teacher order independently of the shuffled quiz and early tree exit.
    credits = {row["q"]["id"]: row["credit"] for row in result["rows"]}
    gaps = [dict(topic=q["topic"], credit=credits[q["id"]]) for q in lesson["questions"]
            if credits.get(q["id"], 1) < 1] if policy["review"] else []
    return dict(title=lesson["title"], gaps=gaps, decision=decision, suggestion=suggestion, review=review,
                engine="python-v2", passMark=policy["pass"], prediction=prediction, attempt=attempt,
                **quiz_status(prediction, attempt),
                **{key: value for key, value in result.items() if key != "rows"})


def study_plan(modules, reports):
    items = []
    for index, module in enumerate(modules):
        record = reports.get(module["id"])
        item = dict(moduleId=module["id"], title=module["title"], number=index + 1, score=None,
                    prediction=None, gaps=[], priority=None)
        items.append(item)
        if not record:
            continue
        r = record["report"]
        prediction = r.get("prediction")
        if not prediction:
            if __package__:
                from .model_ai import predict
            else:
                from model_ai import predict
            prediction = predict(r["score"], r["correct"])
        decision = r.get("decision") or {}
        gaps = r.get("gaps") or []
        if not gaps:
            gaps = [dict(topic=s["topic"], credit=s["credit"])
                    for s in decision.get("steps", []) if s["credit"] < 1]
        if not gaps and decision.get("focus") and not decision.get("incomplete") and r["correct"] < r["total"]:
            gaps = [dict(topic=decision["focus"], credit=None)]
        item.update(resultId=record["id"], score=r["score"], prediction=prediction,
                    correct=r["correct"], total=r["total"], gaps=gaps,
                    reading=decision.get("reading"), exhausted=r.get("exhausted", False),
                    pending=decision.get("focus") if decision.get("incomplete") else None)
    completed = [i for i in items if i["score"] is not None]
    levels = {"Rendah": 0, "Sedang": 1, "Tinggi": 2}
    priorities = sorted((i for i in completed if i["correct"] < i["total"]),
                        key=lambda i: (levels[i["prediction"]], i["score"], i["number"]))
    for rank, item in enumerate(priorities, 1):
        item["priority"] = rank
    return dict(items=items, completed=len(completed), high=sum(i["prediction"] == "Tinggi" for i in completed),
                average=round(sum(i["score"] for i in completed) / len(completed), 2) if completed else None)


def verify(history):
    for attempt in history:
        old = attempt["result"]
        rows = old["rows"]
        new = grade([r["q"] for r in rows], {r["q"]["id"]: r["answer"] for r in rows}, attempt["policy"])
        if any(old[k] != new[k] for k in ("total", "correct", "passed", "score")):
            return False
        # Old exports use binary floating point for intermediate totals.
        if any(not math.isclose(old[k], new[k], abs_tol=1e-10, rel_tol=1e-12) for k in ("max", "points")):
            return False
        for a, b in zip(rows, new["rows"]):
            if any(not math.isclose(a[k], b[k], abs_tol=1e-12, rel_tol=1e-12)
                   for k in ("weight", "credit", "points")):
                return False
    return True


def progress(available, submitted):
    return dict(count=len(set(available).intersection(submitted)), total=len(available))


def participation(attempts):
    completed = sum(n > 0 for n in attempts)
    return dict(total=len(attempts), completed=completed, pending=len(attempts) - completed)


if __name__ == "__main__":
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    operations = dict(study_plan=study_plan, quiz_status=quiz_status, prepare=prepare, evaluate=evaluate, verify=verify,
                      progress=progress, participation=participation)
    request = json.load(sys.stdin)
    output = operations[request["operation"]](**request["data"])
    json.dump(output, sys.stdout, ensure_ascii=False, allow_nan=False)
