"""Print Markdown tables. All ratios use the frozen task applicability masks."""
from score import here, costs, dialogues
from report import marks
from blind import rows
import json


def collect(arm,groups):
    results[arm]=groups


def show(tag,batch):
    flags=[]
    for k in "QGELXTPS":
        values=[v[k] for _,v in batch if v[k] is not None]
        flags.append(f"{sum(values)}/{len(values)}" if values else "–")
    rs=[r for r,_ in batch]
    render=[tag,*flags,*costs(rs)]
    print("|"+"|".join(map(str,render))+"|")


def header(title):
    print(f"\n## {title}\n")
    print("|Arm|Task|French|Reason|Fit|Context miss|Similar|Profile|Adapt|Seconds|Median|P95|Calls|Input|Output|")
    print("|"+"---|"*15)


results={}
dialogues(here/'sessions',collect)
arms=[k for k in ('before','frame','continuity','joint','level','final') if k in results]
print("# Longitudinal measurements")
print("\nAll times in seconds. Input and output are provider-reported token sums including revisions. Similarity and context miss are lower-is-better. Adapt counts confusion turns. A dash means no eligible item.")
header("Overall")
for arm in arms:
    show(arm,results[arm]['total'])
for arm in arms:
    header(arm.capitalize())
    for key in [0,1,2,3,"A1","A2","B1"]:
        show(f"Turns {5*key+1}–{5*key+5}" if isinstance(key,int) else key,results[arm][key])
print("\n## Additional transfer controls\n")
print("|Arm|Task|Seconds|Median|P95|Calls|Input|Output|\n|"+"---|"*8)
folder=here/'transfer'
ratings=marks(folder,list(rows(folder)))
for arm in arms:
    rs=json.loads((folder/(arm+'.json')).read_text())
    n=sum('Q' in ratings[r['id'],r['answer']] for r in rs)
    print("|"+"|".join(map(str,[arm,f"{n}/{len(rs)}",*costs(rs)]))+"|")
