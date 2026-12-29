"""Keep report integrity independent of future changes in runtime model behavior."""
from unittest import TestCase
from evaluation.report import cases, questions, measure, failed, components, ROOT, load, SUITES


class EvaluationTests(TestCase):
    def test_unique_targets(self):
        bank = cases()
        prompts = [item["q"] for item in bank]
        for suite in SUITES:
            prompts += [row[1] for row in questions(suite)]
        self.assertEqual(len(set(x.strip().casefold() for x in prompts)),600)
        self.assertEqual(len(bank)+len(questions("live")),500)

    def test_complete_logs(self):
        log=load(ROOT/"records/live-before.ndjson")
        with self.assertRaises(ValueError):
            measure("live",log[1:])
        log[0].update(grade="P",status=503)
        with self.assertRaises(ValueError):
            measure("live",log)
        log[0]["grade"]="M"
        score=measure("live",log)
        self.assertEqual(score["right"]+score["missed"]+score["false"],50)
        with self.assertRaises(ValueError):
            components(load(ROOT/"records/skills-before.ndjson")[:-1])

    def test_no_tradeoff_between_tail_and_accuracy(self):
        old=dict(right=30,false=5,safe=7,p50=3000,p95=5000)
        new=dict(right=48,false=1,safe=10,p50=8,p95=5001)
        self.assertEqual(failed(old,new),["p95"])
        self.assertEqual(failed(old,dict(new,p95=5000)),[])
        self.assertIn("evidence",failed(old,dict(new,safe=9)))
        self.assertIn("hallucinations",failed(old,dict(new,false=5)))
