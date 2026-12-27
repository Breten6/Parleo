import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from study import core as app


class SlideTests(unittest.TestCase):
    def test_requires_local_header_and_image(self):
        with TestClient(app) as client:
            self.assertEqual(client.post("/slides/ocr").status_code, 403)
            response = client.post("/slides/ocr", headers={"X-Parleo":"slides"}, content=b"bad")
            self.assertEqual(response.status_code, 415)

    @patch("study.recognize", return_value=["Leçon 7", "le thé 茶"])
    def test_ocr_endpoint(self, recognize):
        with TestClient(app) as client:
            result = client.post("/slides/ocr", headers={"X-Parleo":"slides"}, content=b"\xff\xd8\xff")
            self.assertEqual(result.json()["lines"][1], "le thé 茶")
            recognize.assert_called_once()
