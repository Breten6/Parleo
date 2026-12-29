from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient
import chat_quality
from study import core
from tutor import Turn
import verb_context


class DialogueScope(TestCase):
    def test_verified_chain(self):
        turns=[dict(question="conjugate prendre",answer="Elle prend.")]
        with TestClient(core,headers={"X-Parleo":"tutor"}) as client, patch("tutor.complete",side_effect=AssertionError):
            for q,expected in [("那 vous 的未完成过去时呢？","Vous preniez"),
                               ("And ils in the future?", "Ils prendront"),
                               ("改为我们，时态不变","Nous prendrons"),
                               ("What about finir with elles in the present?","Elles finissent"),
                               ("改成否定句","Elles ne finissent pas.")]:
                result=client.post("/tutor/reply",json=dict(kind="chat",turns=turns,prompt=q,detailed=True))
                self.assertIn(expected.casefold(),result.json()["text"].casefold())
                turns.append(dict(question=q,answer=result.json()["text"]))

    def test_boundaries(self):
        turns=[dict(question="conjugate écrire",answer="J’écris.")]
        for q in ["And nous and tu?", "What about je in the conditional?", "Give me two examples with vous.",
                  "je au présent et au futur simple", "Explain tu", "我喜欢唱歌"]:
            self.assertIsNone(verb_context.edit_parts(q),q)
        for q in ("换个话题，那个是什么意思？","New topic. Explain this instead."):
            self.assertEqual(chat_quality.relevant_turns(Turn(kind="chat",prompt=q,turns=turns)),[])
        for args in [dict(turns=turns,context="Je pose."),dict(turns=turns,strict=True),
                     dict(turns=turns,style="guided"),dict(turns=turns+[dict(question="maison",answer="A house.")])]:
            self.assertIsNone(verb_context.resolve(Turn(kind="chat",prompt="And elles?",**args)))
        req=Turn(kind='chat',prompt='Now with nous.',turns=[dict(question='A sentence',answer='Il chante à Bordeaux.')])
        self.assertEqual(verb_context.resolve(req),'Nous chantons à Bordeaux.')
