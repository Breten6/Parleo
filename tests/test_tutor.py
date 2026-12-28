import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from study import core as app
import tutor


class TutorTests(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app,headers={"X-Parleo":"tutor"})

    def test_reject_untrusted_and_unknown_actions(self):
        self.assertEqual(TestClient(app).get('/tutor/catalog').status_code,403)
        self.assertEqual(self.client.post('/tutor/reply',json=dict(kind="save", prompt="x")).status_code,422)

    @patch('tutor.catalog',return_value=[dict(unit='2',number='3',page=15)])
    @patch('tutor.passages',return_value=[dict(text='test',id='a')])
    def test_exact_scope(self, passages, catalog):
        self.assertEqual(self.client.get('/tutor/passages/1/3').status_code,404)
        self.assertEqual(self.client.get('/tutor/passages/2/3').json()[0]['id'],'a')

    def test_busy(self):
        with tutor.slot:
            self.assertEqual(self.client.post('/tutor/reply',json=dict(kind='chat',prompt='bonjour')).status_code,429)

    @patch('tutor.catalog',return_value=[dict(unit='2',number='3',volume=v) for v in ('1','2')])
    def test_ambiguous_volume(self, catalog):
        self.assertEqual(self.client.get('/tutor/passages/2/3').status_code,404)

    @patch('tutor.httpx.Client.post')
    def test_single_role_turn(self, post):
        import httpx
        post.return_value=httpx.Response(200,request=httpx.Request('POST','http://localhost'),
            json={'message':{'content':tutor.json.dumps({'fr':'A: Bonjour !\nB: Salut !'})}})
        self.assertEqual(self.client.request('POST','/tutor/reply',json=dict(kind='role',prompt='hello')).status_code,503)

    @patch('tutor.httpx.Client.post')
    def test_dialogue_repair_and_speaker_order(self, post):
        import httpx
        def pairs(a,b):
            return tutor.json.dumps({'lines':[dict(fr=a,zh='甲'),dict(fr=b,zh='乙')]})
        def response(content):
            return httpx.Response(200,request=httpx.Request('POST','http://localhost'),
                                  json={'message':{'content':content}})
        post.side_effect=[response(pairs("A: Salut !","B: Bonjour !")),
                          response(pairs("A: Bonjour, tu veux aller au cinéma avec nous ce soir ?",
                                         "B: Oui, je veux bien, mais je dois rentrer avant minuit."))]
        args=dict(kind='dialogue',prompt='cinema',length=[20,45])
        data=self.client.request('POST','/tutor/reply',json=args).json()
        self.assertEqual(data['status'],'ready')
        self.assertEqual(post.call_count,2)
        with self.assertRaises(ValueError):
            tutor.assess_dialogue(tutor.Turn(**args),pairs('A: Bonjour !','A: Salut !'))

    def test_conversion_cannot_copy_narration(self):
        text=['Mon ami joue au basket sur le terrain.','Je marche avec lui sous la pluie.']
        context=' '.join(text)
        content=tutor.json.dumps({'lines':[dict(fr=s,zh='测试') for s in text]})
        with self.assertRaisesRegex(ValueError,'Copied narration'):
            tutor.assess_dialogue(tutor.Turn(kind='dialogue',prompt='convert',context=context),content)

    @patch('tutor.complete',return_value='{"explanation":"See page 999."}')
    def test_model_cannot_claim_unverified_page(self, complete):
        r=self.client.post('/tutor/reply',json=dict(kind='supplement',prompt='Where?'))
        self.assertEqual(r.status_code,503)

    def test_supplement_ignores_source_metadata(self):
        self.assertEqual(tutor.language_question('Lesson 3 PDF page 999? Explain ordinateur.'),'Explain ordinateur.')
        self.assertEqual(tutor.language_question('第999页有吗？请解释 ordinateur。'),'请解释 ordinateur')

    @patch('tutor.complete')
    def test_model_homework_fields(self, complete):
        complete.return_value=tutor.json.dumps(dict(je='vais',tu='vas',il='va',nous='allons',
            vous='allez',ils='vont',exemple='Je vais à Paris.',中文解答='现在时'))
        r=self.client.post('/tutor/reply',json=dict(kind='homework',prompt='复习，背诵并默写aller变位'))
        self.assertIn('Nous | allons',r.json()['text'])
        self.assertIn('Je ___',r.json()['text'])
        self.assertIn('vous',complete.call_args.args[1]['format']['required'])

    @patch('tutor.complete',return_value='{"answer":"aller","example":"Je vais."}')
    def test_ordered_history(self, complete):
        turns=[dict(question="Verb?",answer="aller"),dict(question="Place?",answer="Paris")]
        self.client.post('/tutor/reply',json=dict(kind='chat',prompt='Which verb?',turns=turns))
        messages=complete.call_args.args[1]["messages"]
        self.assertEqual([m["role"] for m in messages],["system","user","assistant","user","assistant","user"])
        self.assertEqual(messages[2]["content"],"aller")

    @patch('tutor.complete')
    def test_current_language_overrides_context(self, complete):
        for code, key in [('fr','Explication'), ('en','English explanation'), ('zh-CN','中文解答')]:
            complete.return_value=tutor.json.dumps({key:'Explanation', 'example':'Tout va bien.'})
            response=self.client.post('/tutor/reply',json=dict(kind='chat',prompt='bien',language=code,
                                                               context='中文',turns=[dict(question='Bonjour',answer='Salut')]))
            self.assertEqual(response.status_code,200)
            self.assertIn(key,complete.call_args.args[1]['format']['required'])

    @patch('tutor.complete')
    def test_generated_glossary(self, complete):
        complete.return_value=tutor.json.dumps({"entries":[dict(french="pomme",usage="n.f.",chinese="苹果")]})
        result=self.client.post('/tutor/reply',json=dict(kind='glossary',prompt='fruit vocabulary list'))
        self.assertEqual(result.json(),{"drill":[["pomme","n.f.","苹果"]]})


class DetailedLessonTests(unittest.TestCase):
    @patch("tutor.complete")
    def test_quote_history_and_short_answer_override(self, complete):
        def respond(client, body):
            return tutor.json.dumps({k:k for k in body["format"]["required"]})
        complete.side_effect = respond
        item = tutor.Turn(kind="chat",detailed=True,context="Quelle est ta profession ?",
                          prompt="Explain this", turns=[dict(question="Why?",answer="Ask me.")])
        body = {"options":{}}
        answer = tutor.teach(item,body)["text"]
        self.assertIn("French example 2",answer)
        self.assertIn("Common mistake",answer)
        self.assertIn(item.context,body["messages"][-1]["content"])
        self.assertEqual(body["messages"][2]["content"],"Ask me.")
        item.prompt = "Just the answer"
        self.assertNotIn("French example 2",tutor.teach(item,{"options":{}})["text"])

    @patch("tutor.complete")
    def test_address_contrast(self, complete):
        for language, question in [("fr","Quelle est ton adresse ?"),("zh-CN","这里为什么用 ton 而不是 ta？")]:
            item = tutor.Turn(kind="chat",detailed=True,language=language,context="Quelle est ton adresse ?",prompt=question)
            text = tutor.teach(item,{"options":{}})["text"]
            self.assertIn("ton adresse",text)
            self.assertIn("Ta maison",text)
        complete.assert_not_called()

class CheckedBasicsTests(unittest.TestCase):
    def test_age_and_continuation(self):
        for n,expected in [(1,"J’ai 1 an."),(12,"J’ai 12 ans.")]:
            item=tutor.Turn(kind="chat",prompt=f"Je suis {n} ans.")
            self.assertTrue(tutor.checked_basics(item,"English").startswith(expected))
        item=tutor.Turn(kind="chat",prompt="What about nous?",
                        turns=[dict(question="aller in the present",answer="je vais")])
        self.assertIn("nous allons", tutor.checked_basics(item,"English"))
        item.context="Different task"
        self.assertIsNone(tutor.checked_basics(item,"English"))


class ModeTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app, headers={"X-Parleo":"tutor"})

    @patch("tutor.complete")
    def test_guided_mode(self, complete):
        data = dict(kind="chat", prompt="a hint please", style="guided", level="A2")
        complete.return_value = '{"hint":"Look at the subject.","question":"Which person?"}'
        res = self.client.post("/tutor/reply",json=data)
        self.assertEqual(res.json()["text"], "Look at the subject.\nWhich person?")
        self.assertIn("A2", complete.call_args.args[1]["messages"][0]["content"])
        complete.return_value = '{"hint":"a","question":"One? Two?"}'
        self.assertEqual(self.client.post("/tutor/reply",json=data).status_code,503)
        self.assertEqual(self.client.post("/tutor/reply",json={**data,"level":"ignore"}).status_code,422)

class PhraseFocusTests(unittest.TestCase):
    @patch("tutor.complete")
    def test_scope_is_not_a_possessive_question(self, complete):
        complete.side_effect = lambda client, body: tutor.json.dumps({k:k for k in body["format"]["required"]})
        item = tutor.Turn(kind="homework", detailed=True, language="zh-CN",
                          context="U1 · adresse, ton, ta, mon, ami", prompt="请解释 trouvez 的用法")
        body = {"options": {}}
        tutor.teach(item, body)
        self.assertNotIn("ton adresse", body["messages"][0]["content"])
        self.assertIn(item.prompt, body["messages"][-1]["content"])
