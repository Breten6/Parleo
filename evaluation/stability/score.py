"""Compute the frozen study metrics from synthetic logs and masked human-readable marks."""
from pathlib import Path
import sys
import re
import json
import collections

here=Path(__file__).parent
sys.path.insert(0,str(here.parent/'adaptation'))
from report import repeat, costs, marks
from blind import rows


def pairs():
    flags={int(k):[a,b] for k,a,b in (s.split() for s in (here/'pair_marks.txt').read_text().splitlines())}
    records=json.loads((here/'pairs.json').read_text())
    groups=collections.defaultdict(collections.Counter)
    for n,r in enumerate(records):
        assert (r['id'],r['order'])==(1+n%24,n//24)
        tag=re.match(r"(BOTH|A|B)\b",r['answer'].strip(),re.I)[1].upper()
        q=tag==r['key']
        mark=flags[r['id']][r['order']]
        for group in ('all',r['topic'],r['level'],r['order'],'both' if r['key']=='BOTH' else 'one'):
            groups[group].update(count=1,choice=q,reason='R' in mark,repair='M' in mark,
                                 joint=q and 'R' in mark and 'M' in mark,
                                 false_both=tag=='BOTH' and not q)
        r['selected']='both' if tag=='BOTH' else r[tag.lower()]
    print('group count choice reason repair joint false-both')
    for group,g in groups.items():
        print(group,*g.values())
    print('order flips',[a["id"] for a,b in zip(records,records[24:]) if a['selected']!=b['selected']],costs(records))


if __name__=='__main__':
    pairs()
