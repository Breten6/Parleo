"""Private acceptance test. Run with PYTHONPATH=. and an independent OCR corpus."""
import json
from pathlib import Path

from fastapi.testclient import TestClient

import study
import tutor
import workbook_index

COUNTS = [8,7,8,3,7,8,8,2,7,8,7,2,9,10,10,3,10,11,11,5,9,9,10,4,10,9,8,4,9,9,9,4,9,12,11,4]


def evaluate(client, root):
    guide = workbook_index.load(root)
    assert guide and len(guide.pages) == 91
    clips = set()
    keys = set()
    tested = 0

    def match(file, lessons=None):
        lines = json.loads(file.read_text())
        result = client.post("/tutor/workbook-match", headers={"X-Parleo":"tutor"},
                             json={"text":"\n".join(lines), "lessons":lessons})
        assert result.status_code == 200, file
        return result.json()

    for pdf in [1, 2, 3, 4, 5, 97]:
        assert not match(root / f"fresh/{pdf:02}.json")
    for lesson, count in enumerate(COUNTS, 1):
        ids = []
        for p in range(tutor.workbook[lesson-1], (tutor.workbook+[94])[lesson]):
            file = root / f"fresh/{p+3:02}.json"
            response = match(file)
            assert response and response["printed"] == p and response["pdf"] == p+3, p
            assert response["lesson"] == f"{(lesson-1)//4+1}:{lesson}"
            assert response["exercises"] == guide.pages[str(p)]["exercises"], p
            assert not {"matches","text","files"}.intersection(response)
            assert not match(file, ["0:1"])
            for n, row in response["exercises"].items():
                ids.append(int(n))
                assert row["question"] and row["answer"] and row["hintZh"]
                assert row["study"]["vocabulary"]
                assert row["clip"]["id"] == f"{p}-{n}"
                for key, printed in row["keyPages"]:
                    assert 1 <= key <= 11 and key+211 == printed
                    keys.add(key)
                for suffix in ["q"] + [f"a{i}" for i in range(row["clip"]["pieces"])]:
                    name = f"{p}-{n}-{suffix}.jpg"
                    image = client.get("/tutor/workbook-clip/"+name)
                    assert image.status_code == 200 and image.content.startswith(bytes.fromhex("ffd8")), name
                    assert "no-store" in image.headers["cache-control"]
                    clips.add(name)
                crop = match(root / f"crops/{p}-{n}-q.jpg.json")
                assert crop and crop["printed"] == p and list(crop["exercises"]) == [n], (p,n)
                tested += 1
        assert ids == list(range(1,count+1)), lesson
    assert len(clips) == len(guide.files) == 564 and len(keys) == 11 and tested == 274
    print("PASS 36 lessons, 91 whole pages, 274 isolated exercises, 11 key pages, 564 images")


if __name__ == "__main__":
    with TestClient(study.core) as client:
        evaluate(client, Path("private"))
