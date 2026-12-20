import unittest
from coverage_demo import measure


class TestCoverage(unittest.TestCase):
    def test_boundary(self):
        self.assertTrue(measure("chat " * 19 + "pain", ["chat"])["passes_95"])
        self.assertFalse(measure("chat " * 18 + "pain", ["chat"])["passes_95"])

    def test_repetition(self):
        result = measure("chat chat pain pain", ["chat"])
        self.assertEqual(result["coverage"], .5)
        self.assertEqual(result["unknown_forms"], ["pain"])

    def test_unicode(self):
        result = measure("Jeune, jeûne ! L’hôtel", ["jeune", "l'hôtel"])
        self.assertEqual(result["unknown_forms"], ["jeûne"])

    def test_empty(self):
        with self.assertRaises(ValueError):
            measure("... !", [])
