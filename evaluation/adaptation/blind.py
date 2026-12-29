"""Print one candidate per unique input and output, masking arm labels."""
import hashlib
import json
from pathlib import Path
import sys


def rows(folder):
    exports=sorted(Path(folder).glob("*.json"))
    if exports:
        for path in exports:
            yield from json.loads(path.read_text())
        return
    for path in sorted(Path(folder).glob("*.jsonl")):
        if path.name!="pairs.jsonl":
            for row in map(json.loads,path.open()):
                yield row


def unique(records):
    def sort(item):
        q,a=item
        return (q,hashlib.sha256(a.encode()).hexdigest())
    return sorted({(r['id'],r['answer']) for r in records},key=sort)


if __name__=='__main__':
    for i,(q,a) in enumerate(unique(rows(sys.argv[1])),1):
        print(i,q,a.replace("\n"," ").replace("  "," "))
