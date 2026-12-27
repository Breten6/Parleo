import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from study import app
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
