import json
import subprocess
import unittest
from engine.sima import evaluate, grade, verify, participation, progress


def load_config():
    script = """
    import {initial} from './src/state.ts'
    import {readingFor,subtopic} from './src/topic-tree.ts'
    console.log(JSON.stringify(initial.config,(k,q)=>k==='questions'?
      q.map(v=>({...v,reading:readingFor(v),topic:subtopic(v)})):q))
    """
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script]))


config = load_config()
policy = config["policy"]
modules = config["course"]["lessons"]
lesson = modules[0]
routes = config["setup"]["routes"]


def answer(q, right):
    return q["keys"] if right else [next((x for x in q["options"] if x not in q["keys"]), "0")]


class TestTree(unittest.TestCase):
    def test_every_diagnostic_path(self):
        questions = lesson["questions"][::-1]
        for mask in range(1024):
            answers = {q["id"]: answer(q, mask & (1 << i)) for i, q in enumerate(lesson["questions"])}
            report = evaluate(lesson, modules, routes, questions, answers, policy)
            target = "multi-domain" if mask == 1023 else "praktik-apache" if mask & 15 == 7 else "konsep-web"
            self.assertEqual(report["suggestion"]["moduleId"], target)
            first = next((i for i in range(10) if not mask & (1 << i)), 9)
            self.assertEqual(len(report["decision"]["steps"]), first + 1)
            self.assertEqual(report["correct"], mask.bit_count())
            self.assertNotIn("keys", report["review"][0])

    def test_all_subtopics(self):
        for module in modules:
            questions = module["questions"]
            for i, missed in enumerate(questions):
                answers = {q["id"]: answer(q, q != missed) for q in questions}
                decision = evaluate(module, modules, routes, questions, answers, policy)["decision"]
                self.assertEqual(decision["focus"], missed["topic"])
                self.assertTrue(decision["reading"])
                self.assertEqual(len(decision["steps"]), i + 1)

    def test_sampling(self):
        questions = lesson["questions"][1:4]
        answers = {q["id"]: answer(q, q["id"] != "d4") for q in questions}
        report = evaluate(lesson, modules, routes, questions, answers, policy)
        self.assertEqual(report["decision"]["label"]["target"], "remedial")
        good = {q["id"]: q["keys"] for q in questions}
        report = evaluate(lesson, modules, routes, questions, good, dict(policy, review=False))
        self.assertTrue(report["decision"]["incomplete"])
        self.assertEqual(report["suggestion"]["moduleId"], lesson["id"])
        self.assertFalse(report["review"])

    def test_statistics(self):
        self.assertEqual(progress(["a", "b"], ["a", "a", "removed"]), dict(count=1, total=2))
        self.assertEqual(participation([0, 2, 1]), dict(total=3, completed=2, pending=1))


class TestGrade(unittest.TestCase):
    a = dict(id="a", kind="multi", keys=["A", "B"], options=["A", "B", "C"], weight=3)
    b = dict(id="b", kind="text", keys=["SQL", "structured query language"], exact=False, weight=1)
    answers = {"a": ["A"], "b": [" sql "]}

    def test_scoring(self):
        for opts, expected in [({}, 25), (dict(partial=True), 62.5), (dict(penalty=20), 10),
                               (dict(method="equal", **{"pass": 50}), 50)]:
            p = dict(policy, **opts)
            result = grade([self.a, self.b], self.answers, p)
            self.assertEqual(result["score"], expected)
            self.assertEqual(result["passed"], expected >= p["pass"])
        self.assertEqual(grade([self.a], {"a": ["A", "C"]}, dict(policy, partial=True))["score"], 0)
        self.assertEqual(grade([self.a], {"a": ["B", "A"]}, policy)["score"], 100)
        self.assertEqual(grade([dict(self.b, exact=True)], self.answers, policy)["score"], 0)
        self.assertEqual(grade([self.a], self.answers, dict(policy, penalty=100))["score"], 0)

    def test_half_up_and_decimals(self):
        self.assertEqual(grade([self.a, dict(self.b, weight=5)], self.answers, dict(policy, decimals=0))["score"], 63)
        q = dict(self.b, kind="number", keys=["2.5"], tolerance=0.1)
        for x, score in [("2,6", 100), ("2.4", 100), ("2.60000000000000001", 0), ("3", 0)]:
            self.assertEqual(grade([q], {"b": [x]}, policy)["score"], score)
        for bad in [[], [" "], ["3e"], ["abc"], ["1", "2"]]:
            with self.assertRaises(ValueError):
                grade([q], {"b": bad}, policy)

    def test_invalid(self):
        for questions, answers in [([self.a], {"a": ["A", "A"]}), ([self.a], {"a": ["X"]}),
                                   ([self.a], {}), ([], {}), ([self.a, self.a], self.answers)]:
            with self.assertRaises(ValueError):
                grade(questions, answers, policy)

    def test_backup(self):
        result = grade([self.a, self.b], self.answers, policy)
        history = [dict(policy=policy, result=result)]
        self.assertTrue(verify(history))
        result["score"] = 17
        self.assertFalse(verify(history))


class TestAbility(unittest.TestCase):
    def test_model_edges(self):
        from engine.model_ai import predict
        for score, expected in [(0, "Rendah"), (59.99, "Rendah"), (60, "Sedang"),
                                (79.99, "Sedang"), (80, "Tinggi"), (100, "Tinggi")]:
            for correct in (0, 5, 10, 200):
                self.assertEqual(predict(score, correct), expected)

    def test_attempt_rules(self):
        from engine.sima import quiz_status
        self.assertTrue(quiz_status()["canOpen"])
        for label in ("Rendah", "Sedang"):
            for attempt in (1, 2):
                self.assertFalse(quiz_status(label, attempt)["canOpen"])
                self.assertTrue(quiz_status(label, attempt, True)["canOpen"])
            self.assertTrue(quiz_status(label, 3)["exhausted"])
            self.assertFalse(quiz_status(label, 3, True)["canOpen"])
        self.assertTrue(quiz_status("Tinggi", 3)["canContinue"])
        self.assertFalse(quiz_status("Tinggi", 1, True)["canOpen"])

    def test_weighted_success_and_feedback(self):
        questions = lesson["questions"]
        answers = {q["id"]: answer(q, i >= 2) for i, q in enumerate(questions)}
        report = evaluate(lesson, modules, routes, questions, answers, {**policy, "pass": 85}, 3)
        self.assertEqual(report["score"], 80)
        self.assertFalse(report["passed"])
        self.assertTrue(report["canContinue"])
        self.assertFalse(report["exhausted"])
        self.assertEqual(report["decision"]["steps"][0]["id"], "d1")


class TestStudyPlan(unittest.TestCase):
    def test_latest_modules_sorted_by_need(self):
        from engine.sima import study_plan
        reports = {}
        for module, correct in zip(modules, [10, 6, 3, 3]):
            questions = module["questions"]
            answers = {q["id"]: answer(q, i < correct) for i, q in enumerate(questions)}
            report = evaluate(module, modules, routes, questions[::-1], answers, policy)
            reports[module["id"]] = dict(id="test", report=report)
        plan = study_plan(modules, reports)
        self.assertEqual(plan["average"], 55)
        self.assertEqual(plan["high"], 1)
        self.assertEqual([i["priority"] for i in plan["items"]], [None, 3, 1, 2])
        self.assertEqual(len(plan["items"][2]["gaps"]), 7)
        self.assertEqual(plan["items"][2]["gaps"][0]["topic"], modules[2]["questions"][3]["topic"])

    def test_zero_is_not_missing_and_legacy_uses_first_gap(self):
        from engine.sima import study_plan
        self.assertIsNone(study_plan(modules, {})["average"])
        questions = lesson["questions"]
        answers = {q["id"]: answer(q, False) for q in questions}
        report = evaluate(lesson, modules, routes, questions, answers, dict(policy, review=False))
        self.assertEqual(report["gaps"], [])
        del report["prediction"], report["gaps"]
        plan = study_plan(modules, {lesson["id"]: dict(id="legacy", report=report)})
        self.assertEqual(plan["completed"], 1)
        self.assertEqual(plan["average"], 0)
        self.assertEqual(plan["items"][0]["prediction"], "Rendah")
        self.assertEqual(len(plan["items"][0]["gaps"]), 1)
        self.assertIsNone(plan["items"][1]["score"])
