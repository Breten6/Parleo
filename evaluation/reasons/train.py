"""Local online training for a separate topic reviewer. Only synthetic text goes to Ollama."""
from collections import Counter
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import random
import re
import time

import httpx
import local_model
from reason_model import LABELS, features, rank, predict

# Each source row provides several multilingual anchors. No exam text or user data.
ANCHORS={
 "verb":"subject verb agreement|conjugate for the subject|verb ending depends on person|accord du verbe avec le sujet|conjugaison selon la personne|terminaison du verbe|动词随主语人称变位|主谓一致|主语决定动词词尾",
 "number":"plural noun after a numeral|several objects require a plural|number agreement on the noun|nom au pluriel après un nombre|plusieurs objets|accord en nombre du nom|数量大于一用复数名词|名词复数|数词后面的名词要用复数",
 "article":"article agrees with noun gender|choose a feminine article|masculine singular determiner|genre du nom et article|article masculin ou féminin|déterminant féminin singulier|冠词与名词的性配合|阳性单数名词用阳性冠词|阴性名词用阴性冠词",
 "elision":"elision before a vowel|drop the vowel and use an apostrophe|silent h triggers elision|élision devant une voyelle|apostrophe devant un h muet|supprimer la voyelle finale|元音前使用省音符号|哑音前发生省音|省去元音并加撇号",
 "possessive":"possessive determiner follows the noun|possessive before a vowel sound|possessive adjective keeps the owner|déterminant possessif|adjectif possessif devant une voyelle|possessif selon le nom|物主限定词形式|物主形容词与名词配合|元音前物主词的选择",
 "age":"express age with avoir|years old in French|use avoir for age|donner son âge|âge avec avoir|indiquer son âge en années|用动词 avoir 表达年龄|表示年龄用 avoir|法语中说几岁用 avoir"
}
DEV={
 "verb":["Le sujet impose la forme du verbe.","看主语的人称选择动词形式","The verb is conjugated for this subject."],
 "article":["Un article doit correspondre au genre du nom.","定冠词的阴阳性取决于名词","The article must match the gender."],
 "number":["Le nom prend la marque du pluriel.","数词修饰的名词改为复数","Use the plural because there are several."],
 "possessive":["C'est le possessif qui varie ici.","物主限定词不能随意更换所属人","Keep the same possessor in the possessive."],
 "age":["Pour dire mon âge je choisis avoir.","问年龄也用 avoir","To tell someone's age we use avoir."],
 "elision":["On met une apostrophe pour signaler une élision.","这里需要省音，写上撇号","An apostrophe indicates elision here."]
}
CUES={
 "verb":r"conjug|subject|sujet|verb ending|主谓|主语|变位",
 "article":r"article|déterminant|冠词",
 "number":r"plural|pluriel|复数",
 "elision":r"[ée]lision|apostroph|省音|撇号",
 "possessive":r"possess|物主|所属",
 "age":r"\bage\b|âge|years old|年龄|岁"
}


def train(weights,text,label,rate):
    target=LABELS.index(label)
    scores=rank(weights,text)
    for key in features(text):
        row=weights.setdefault(key,[0.]*len(LABELS))
        for i,v in enumerate(scores):
            row[i]=row[i]*.99998+rate*((i==target)-v)
    return -math.log(max(scores[target],1e-12))


def evaluate(weights):
    rows=[(k,predict(x,weights)) for k,items in DEV.items() for x in items]
    return sum(k==label for k,(label,_) in rows),len(rows)


def paraphrase(label,seed,language,style,timeout):
    body=dict(model="qwen3.5:9b",think=False,stream=False,
              options=dict(num_ctx=2048,num_predict=90,temperature=.85,seed=seed),
              messages=[dict(role="system",content="Restate one French grammar topic. One sentence in "+language+
                ". Focus only on the supplied topic. No concrete examples, labels, quotes or markdown."),
                dict(role="user",content=style+" "+ANCHORS[label].split("|")[seed%9])])
    response=httpx.post(local_model.ENDPOINT,json=body,timeout=timeout,trust_env=False)
    response.raise_for_status()
    return response.json()["message"]["content"].strip()


def save(path,data):
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False,sort_keys=True))
    tmp.replace(path)


def run(folder,deadline):
    assert local_model.MODEL=="qwen3.5:9b"
    os.umask(0o077)
    folder.mkdir(exist_ok=True,parents=True)
    state=folder/"checkpoint.json"
    old=json.loads(state.read_text()) if state.exists() else {}
    start=old.get("start",time.time())
    end=min(start+32400,deadline,old.get("end",deadline))
    weights=old.get("weights",{})
    rows=old.get("rows",{})
    counts=Counter(old.get("counts",{}))
    step=old.get("step",0)
    seen=set(old.get("seen",[]))
    styles=["Explain briefly to a beginner.","Describe the grammatical cause.","State this rule in plain words.",
            "Use an informal teaching voice.","Use precise terminology.","Paraphrase concisely."]
    if not weights:
        for _ in range(25):
            for label in LABELS:
                for text in ANCHORS[label].split("|"):
                    train(weights,text,label,.12)
        counts["seeds"]=54
    while time.time()<end and not (folder/"STOP").exists():
        tick=time.time()
        rng=random.Random(7919+step)
        label=LABELS[step%len(LABELS)]
        pause=folder/"EVAL"
        if (end-tick>35 and not (pause.exists() and tick-pause.stat().st_mtime<1800)):
            try:
                text=paraphrase(label,rng.randrange(2**30),["English","French","Simplified Chinese"][(step//6)%3],rng.choice(styles),25)
                counts["generated"]+=1
                key=hashlib.sha256(text.casefold().encode()).hexdigest()
                cues={k for k,pat in CUES.items() if re.search(pat,text,re.I)}
                if key in seen:
                    counts["duplicates"]+=1
                elif 5<len(text)<240 and cues=={label} and not re.search(r"\d|https?://|@|\n",text):
                    # This is a topic label only. Never reuse generated claims as grammar evidence.
                    rows[text]=label
                    train(weights,text,label,.09)
                    counts["accepted"]+=1
                else:
                    counts["filtered"]+=1
                seen.add(key)
            except (httpx.HTTPError,ValueError,KeyError,TypeError):
                counts["errors"]+=1
        else:
            counts["replay_only"]+=1
        samples=[(t,l) for l in LABELS for t in ANCHORS[l].split("|")]+list(rows.items())
        batch=rng.sample(samples,min(48,len(samples)))
        hard=sorted(batch,key=lambda row:rank(weights,row[0])[LABELS.index(row[1])])[:6]
        losses=[train(weights,x,y,.034/math.sqrt(1+step/750)) for x,y in hard+batch[:12]]
        counts["updates"]+=len(losses)
        step+=1
        dev=evaluate(weights)
        status=dict(start=start,end=end,updated=time.time(),step=step,counts=counts,dev=dev,
                    loss=round(sum(losses)/len(losses),5),features=len(weights))
        save(state,dict(status,weights=weights,rows=rows,seen=sorted(seen)))
        save(folder/"progress.json",status)
        with (folder/"curve.ndjson").open("a") as out:
            print(json.dumps(status),file=out)
        if step%120==0 or step==1:
            save(folder/f"weights-{step}.json",weights)
        until=min(end,tick+15)
        while time.time()<until and not (folder/"STOP").exists():
            time.sleep(min(1,max(0,until-time.time())))
    save(folder/"finished.json",dict(end=time.time(),steps=step,stopped=(folder/"STOP").exists(),counts=counts))


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("folder",type=Path)
    cli.add_argument("--until",type=int,required=True)
    args=cli.parse_args()
    run(args.folder,args.until)
